// apps/chat/api/chat/route.js
import { NextResponse } from "next/server";
import { connectToDatabase } from "@/lib/db/mongoose";
import { Conversation } from "../../models/index.js";
import Settings from "@/models/Settings";
import User from "@/models/User";
import { createProvider } from "@/lib/llm-providers";
import {
  isValidObjectId,
  validateMessage,
  chatRateLimiter,
  getClientIdentifier,
  logSecurityEvent,
} from "@/lib/security";
import { optionalAuth } from "@/lib/auth/middleware";
import { trackMessageUsage, canPerformAction } from "@/lib/usage/tracker";
import { canConsumeTokens, recordUsageAndDeduct } from "@/lib/billing/usage-tracking";

// POST /api/chat -> send message to LLM and get response
export async function POST(request) {
  const clientId = getClientIdentifier(request);

  try {
    // Optional authentication (get user if logged in)
    const authUser = optionalAuth(request);

    // Rate limiting - CRITICAL for cost control
    const rateLimitResult = chatRateLimiter.check(clientId);

    if (!rateLimitResult.allowed) {
      logSecurityEvent("RATE_LIMIT_EXCEEDED", {
        endpoint: "/api/chat",
        clientId,
        userId: authUser?.userId,
        retryAfter: rateLimitResult.retryAfter,
      });

      return NextResponse.json(
        {
          error: `Too many messages. Please wait ${rateLimitResult.retryAfter} seconds.`,
          retryAfter: rateLimitResult.retryAfter,
        },
        {
          status: 429,
          headers: {
            "Retry-After": rateLimitResult.retryAfter.toString(),
            "X-RateLimit-Remaining": "0",
          },
        }
      );
    }

    let body;
    try {
      body = await request.json();
    } catch (e) {
      return NextResponse.json(
        { error: "Invalid request body" },
        { status: 400 }
      );
    }

    const { message, conversationId } = body;

    // If user is authenticated AND has a company, check if they can consume tokens
    // (checks both company credits AND user budget)
    // NOTE: Users without companies can still use chat (backward compatibility)
    if (authUser?.userId && authUser?.companyId) {
      // Estimate tokens needed (rough estimate before API call)
      const estimatedTokens = Math.ceil(message.length / 4) + 500; // rough estimate

      const canConsume = await canConsumeTokens(authUser.userId, estimatedTokens);
      if (!canConsume.allowed) {
        logSecurityEvent("TOKEN_CONSUMPTION_DENIED", {
          userId: authUser.userId,
          reason: canConsume.reason,
          error: canConsume.error,
        });

        return NextResponse.json(
          {
            error: canConsume.error,
            reason: canConsume.reason,
            details: canConsume.reason === "company_credits"
              ? {
                type: "company_credits",
                message: "Company has insufficient credits",
                available: canConsume.available,
                required: estimatedTokens,
                deficit: canConsume.deficit,
              }
              : canConsume.reason === "user_budget"
                ? {
                  type: "user_budget",
                  message: "Your budget limit has been exceeded",
                  available: canConsume.available,
                  required: estimatedTokens,
                  deficit: canConsume.deficit,
                  usage_percentage: canConsume.usage_percentage,
                }
                : {
                  type: "no_company",
                  message: canConsume.error,
                },
            upgrade: canConsume.reason === "company_credits",
          },
          { status: 402 } // Payment Required
        );
      }
    } else if (authUser?.userId && !authUser?.companyId) {
      // Log warning for users without companies
      logSecurityEvent("USER_WITHOUT_COMPANY", {
        userId: authUser.userId,
        endpoint: "/api/chat",
        message: "User authenticated but has no company - budget enforcement skipped",
      });
    }

    // Validate conversationId against NoSQL injection
    if (!isValidObjectId(conversationId)) {
      logSecurityEvent("INVALID_OBJECT_ID", {
        endpoint: "/api/chat",
        conversationId,
        clientId,
      });
      return NextResponse.json(
        { error: "Invalid conversation ID" },
        { status: 400 }
      );
    }

    // Validate and sanitize message
    const messageValidation = validateMessage(message);
    if (!messageValidation.valid) {
      return NextResponse.json(
        { error: messageValidation.error },
        { status: 400 }
      );
    }

    const sanitizedMessage = messageValidation.sanitized;

    await connectToDatabase();

    // Get the conversation
    const conversation = await Conversation.findById(conversationId);
    if (!conversation) {
      return NextResponse.json(
        { error: "Conversation not found" },
        { status: 404 }
      );
    }

    // Initialize messages array if it doesn't exist (for old conversations)
    if (!conversation.messages) {
      conversation.messages = [];
    }

    // Get active LLM provider settings
    const activeLLM = await Settings.findOne({
      category: "llm",
      isActive: true,
    });

    if (!activeLLM) {
      // Fallback to environment variable for Grok (backward compatibility)
      const grokApiKey = process.env.GROK_API_KEY;
      if (!grokApiKey) {
        return NextResponse.json(
          {
            error:
              "No LLM provider configured. Please configure a provider in settings.",
          },
          { status: 500 }
        );
      }

      // Use default Grok configuration
      const provider = createProvider("grok", {
        apiKey: grokApiKey,
        model: "grok-2-latest",
        temperature: 0.7,
      });

      return await processChat(
        conversation,
        sanitizedMessage,
        provider,
        clientId
      );
    }

    // Create provider from settings
    const providerConfig = activeLLM.value;
    const provider = createProvider(providerConfig.provider, providerConfig);

    // Validate provider configuration
    const validation = provider.validate();
    if (!validation.valid) {
      return NextResponse.json(
        { error: `Provider configuration error: ${validation.error}` },
        { status: 500 }
      );
    }

    return await processChat(
      conversation,
      sanitizedMessage,
      provider,
      clientId,
      authUser
    );
  } catch (error) {
    console.error("POST /api/chat error:", error);
    logSecurityEvent("CHAT_ERROR", {
      error: error.message,
      clientId,
    });

    return NextResponse.json(
      { error: "Failed to process chat" },
      { status: 500 }
    );
  }
}

/**
 * Process chat with LLM provider
 */
async function processChat(
  conversation,
  sanitizedMessage,
  provider,
  clientId,
  authUser = null
) {
  const startTime = Date.now();
  try {
    // Add user message to conversation
    const userMessage = {
      role: "user",
      content: sanitizedMessage,
      timestamp: new Date(),
    };
    conversation.messages.push(userMessage);

    // Prepare messages for LLM API (only recent history to avoid token limits)
    const llmMessages = conversation.messages.slice(-10).map((msg) => ({
      role: msg.role,
      content: msg.content,
    }));

    // Call LLM provider
    const assistantContent = await provider.chat(llmMessages);

    if (!assistantContent) {
      throw new Error("Invalid response from LLM provider");
    }

    // Add assistant message to conversation
    const assistantMessage = {
      role: "assistant",
      content: assistantContent,
      timestamp: new Date(),
    };
    conversation.messages.push(assistantMessage);

    // Update conversation's lastMessageAt and save
    conversation.lastMessageAt = new Date();
    await conversation.save();

    const requestDuration = Date.now() - startTime;

    // Track usage and deduct from company credits + user budget
    let usageData = null;
    if (authUser?.userId && authUser?.companyId) {
      try {
        // Estimate actual tokens used (more accurate after API call)
        const inputTokens = Math.ceil(sanitizedMessage.length / 4);
        const outputTokens = Math.ceil(assistantContent.length / 4);
        const totalTokens = inputTokens + outputTokens;

        // Record usage and deduct from both company credits AND user budget
        const usageResult = await recordUsageAndDeduct(
          authUser.userId,
          totalTokens,
          "chat",
          `Chat message in conversation ${conversation._id}`,
          {
            conversationId: conversation._id.toString(),
            model: provider.model || "grok-beta",
            provider: provider.name,
            inputTokens,
            outputTokens,
            requestDuration,
            unitCost: 0.001, // $0.001 per token
          }
        );

        if (usageResult.success) {
          usageData = {
            tokensUsed: totalTokens,
            tokensRemaining: usageResult.deductions.company_credits.remaining,
            userBudgetRemaining: usageResult.deductions.user_budget.remaining,
            cost: totalTokens * 0.001,
          };
        } else {
          // Log if deduction failed (shouldn't happen since we checked beforehand)
          logSecurityEvent("USAGE_DEDUCTION_FAILED", {
            userId: authUser.userId,
            error: usageResult.error,
            conversationId: conversation._id.toString(),
          });
        }

        // Update user's message count (only for users with companies)
        await User.findByIdAndUpdate(authUser.userId, {
          $inc: { totalMessages: 1 },
        });
      } catch (usageError) {
        console.error("Usage tracking error:", usageError);
        // Don't fail the request if usage tracking fails
        // But log it for admin review
        logSecurityEvent("USAGE_TRACKING_ERROR", {
          userId: authUser.userId,
          error: usageError.message,
          conversationId: conversation._id.toString(),
        });
      }
    }

    // Also keep old usage tracking for ALL authenticated users (backward compatibility)
    // NOTE: This is optional and won't fail the request if it errors
    if (authUser?.userId) {
      try {
        await trackMessageUsage({
          userId: authUser.userId,
          conversationId: conversation._id.toString(),
          inputText: sanitizedMessage,
          outputText: assistantContent,
          model: provider.model || "grok-beta",
          provider: provider.name,
          success: true,
          requestDuration,
        }).catch(err => {
          // Silently ignore errors in old tracking system
          console.log("Old usage tracking skipped:", err.message);
        });
      } catch (trackError) {
        // Silently ignore errors - old tracking system is optional
        console.log("Old usage tracking error:", trackError.message);
      }
    }

    // Log successful chat
    logSecurityEvent("CHAT_SUCCESS", {
      conversationId: conversation._id.toString(),
      provider: provider.name,
      messageLength: sanitizedMessage.length,
      clientId,
      userId: authUser?.userId,
      tokensUsed: usageData?.tokensUsed,
    });

    // Return the last two messages (user + assistant) with their IDs
    const savedMessages = conversation.messages.slice(-2);
    const response = {
      userMessage: {
        _id: savedMessages[0]._id,
        role: savedMessages[0].role,
        content: savedMessages[0].content,
        timestamp: savedMessages[0].timestamp,
      },
      assistantMessage: {
        _id: savedMessages[1]._id,
        role: savedMessages[1].role,
        content: savedMessages[1].content,
        timestamp: savedMessages[1].timestamp,
      },
    };

    // Include usage data if available
    if (usageData) {
      response.usage = {
        tokensUsed: usageData.tokensUsed,
        cost: usageData.cost,
        company: {
          creditsRemaining: usageData.tokensRemaining,
        },
        user: {
          budgetRemaining: usageData.userBudgetRemaining,
        },
      };
    }

    return NextResponse.json(response);
  } catch (error) {
    console.error("processChat error:", error);

    // Track failed usage if authenticated
    if (authUser?.userId) {
      try {
        await trackMessageUsage({
          userId: authUser.userId,
          conversationId: conversation._id.toString(),
          inputText: sanitizedMessage,
          outputText: "",
          model: provider.model || "grok-beta",
          provider: provider.name,
          success: false,
          error: error.message,
          requestDuration: Date.now() - startTime,
        });
      } catch (usageError) {
        console.error("Failed usage tracking error:", usageError);
      }
    }

    throw error;
  }
}
