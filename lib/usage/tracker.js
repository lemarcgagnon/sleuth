// lib/usage/tracker.js - Track usage and consume tokens

import Usage from "@/models/Usage";
import User from "@/models/User";
import { estimateTokens, calculateTokenCost } from "../subscription/plans";

/**
 * Track message usage and consume tokens
 */
export async function trackMessageUsage(params) {
  const {
    userId,
    conversationId,
    inputText,
    outputText,
    model = "grok-beta",
    provider = "grok",
    success = true,
    error = null,
    requestDuration = 0,
  } = params;

  try {
    // Estimate tokens
    const tokensInput = estimateTokens(inputText);
    const tokensOutput = estimateTokens(outputText);
    const tokensUsed = tokensInput + tokensOutput;

    // Get user to calculate cost based on their plan
    const user = await User.findById(userId);
    if (!user) {
      throw new Error("User not found");
    }

    // Check token reset
    await user.checkTokenReset();

    // Check if user has enough tokens
    if (!user.hasTokens(tokensUsed)) {
      throw new Error(
        `Insufficient tokens. You need ${tokensUsed} tokens but only have ${user.tokens.balance}`
      );
    }

    // Calculate cost
    const cost = calculateTokenCost(tokensUsed, user.subscription.plan);

    // Consume tokens
    await user.consumeTokens(tokensUsed, cost);

    // Create usage record
    const usage = await Usage.create({
      userId,
      conversationId,
      type: "message",
      tokensUsed,
      tokensInput,
      tokensOutput,
      cost,
      model,
      provider,
      requestDuration,
      success,
      error: error || undefined,
      metadata: {
        inputLength: inputText.length,
        outputLength: outputText.length,
      },
    });

    return {
      success: true,
      tokensUsed,
      tokensRemaining: user.tokens.balance,
      cost,
      usage,
    };
  } catch (error) {
    console.error("Token tracking error:", error);

    // Still create usage record for failed attempts
    try {
      await Usage.create({
        userId,
        conversationId,
        type: "message",
        tokensUsed: 0,
        success: false,
        error: error.message,
        model,
        provider,
      });
    } catch (usageError) {
      console.error("Failed to create usage record:", usageError);
    }

    throw error;
  }
}

/**
 * Get user's remaining tokens
 */
export async function getUserTokens(userId) {
  const user = await User.findById(userId);
  if (!user) {
    throw new Error("User not found");
  }

  await user.checkTokenReset();

  return {
    balance: user.tokens.balance,
    used: user.tokens.used,
    limit: user.tokens.limit,
    resetDate: user.tokens.resetDate,
    plan: user.subscription.plan,
  };
}

/**
 * Check if user can perform action
 */
export async function canPerformAction(userId, estimatedTokens = 100) {
  const user = await User.findById(userId);
  if (!user) {
    return { allowed: false, reason: "User not found" };
  }

  await user.checkTokenReset();

  // Check tokens
  if (!user.hasTokens(estimatedTokens)) {
    return {
      allowed: false,
      reason: "Insufficient tokens",
      tokensNeeded: estimatedTokens,
      tokensAvailable: user.tokens.balance,
    };
  }

  // Check subscription status
  if (!user.hasActiveSubscription() && user.subscription.plan !== "free") {
    return {
      allowed: false,
      reason: "Subscription expired",
    };
  }

  // Check plan limits
  const limits = user.getPlanLimits();

  // Check conversation limit
  if (limits.conversations !== -1 && user.totalConversations >= limits.conversations) {
    return {
      allowed: false,
      reason: "Conversation limit reached",
      limit: limits.conversations,
    };
  }

  // Check message limit
  if (limits.messages !== -1 && user.totalMessages >= limits.messages) {
    return {
      allowed: false,
      reason: "Message limit reached",
      limit: limits.messages,
    };
  }

  return { allowed: true };
}

/**
 * Get usage statistics for a user
 */
export async function getUserUsageStats(userId, period = "month") {
  const now = new Date();
  let startDate;

  switch (period) {
    case "day":
      startDate = new Date(now.getFullYear(), now.getMonth(), now.getDate());
      break;
    case "week":
      startDate = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
      break;
    case "month":
      startDate = new Date(now.getFullYear(), now.getMonth(), 1);
      break;
    case "year":
      startDate = new Date(now.getFullYear(), 0, 1);
      break;
    default:
      startDate = new Date(now.getFullYear(), now.getMonth(), 1);
  }

  const usage = await Usage.find({
    userId,
    createdAt: { $gte: startDate },
  });

  const stats = {
    totalRequests: usage.length,
    successfulRequests: usage.filter((u) => u.success).length,
    failedRequests: usage.filter((u) => !u.success).length,
    totalTokens: usage.reduce((sum, u) => sum + u.tokensUsed, 0),
    totalCost: usage.reduce((sum, u) => sum + u.cost, 0),
    avgTokensPerRequest:
      usage.length > 0
        ? Math.round(
            usage.reduce((sum, u) => sum + u.tokensUsed, 0) / usage.length
          )
        : 0,
    avgDuration:
      usage.length > 0
        ? Math.round(
            usage.reduce((sum, u) => sum + (u.requestDuration || 0), 0) /
              usage.length
          )
        : 0,
    byModel: {},
    byDay: {},
  };

  // Group by model
  usage.forEach((u) => {
    if (!stats.byModel[u.model]) {
      stats.byModel[u.model] = {
        count: 0,
        tokens: 0,
        cost: 0,
      };
    }
    stats.byModel[u.model].count++;
    stats.byModel[u.model].tokens += u.tokensUsed;
    stats.byModel[u.model].cost += u.cost;
  });

  // Group by day
  usage.forEach((u) => {
    const day = u.createdAt.toISOString().split("T")[0];
    if (!stats.byDay[day]) {
      stats.byDay[day] = {
        count: 0,
        tokens: 0,
        cost: 0,
      };
    }
    stats.byDay[day].count++;
    stats.byDay[day].tokens += u.tokensUsed;
    stats.byDay[day].cost += u.cost;
  });

  return stats;
}
