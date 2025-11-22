// apps/chat/api/conversations/route.js
import { NextResponse } from "next/server";
import { connectToDatabase } from "@/lib/db/mongoose";
import { Conversation } from "../../models/index.js";
import {
  validateConversationName,
  apiRateLimiter,
  getClientIdentifier,
  logSecurityEvent,
} from "@/lib/security";

// GET /api/conversations -> list all conversations
export async function GET(request) {
  try {
    // Rate limiting
    const clientId = getClientIdentifier(request);
    const rateLimitResult = apiRateLimiter.check(clientId);

    if (!rateLimitResult.allowed) {
      logSecurityEvent("RATE_LIMIT_EXCEEDED", {
        endpoint: "/api/conversations",
        clientId,
      });
      return NextResponse.json(
        { error: "Too many requests" },
        { status: 429 }
      );
    }

    await connectToDatabase();

    const conversations = await Conversation.find()
      .sort({ lastMessageAt: -1 })
      .lean();

    // Add message count from messages array
    const conversationsWithCount = conversations.map((conv) => ({
      ...conv,
      messageCount: conv.messages?.length || 0,
    }));

    return NextResponse.json(conversationsWithCount);
  } catch (error) {
    console.error("GET /api/conversations error:", error);
    return NextResponse.json(
      { error: "Failed to fetch conversations" },
      { status: 500 }
    );
  }
}

// POST /api/conversations -> create a new conversation
export async function POST(request) {
  try {
    // Rate limiting
    const clientId = getClientIdentifier(request);
    const rateLimitResult = apiRateLimiter.check(clientId);

    if (!rateLimitResult.allowed) {
      logSecurityEvent("RATE_LIMIT_EXCEEDED", {
        endpoint: "/api/conversations",
        clientId,
      });
      return NextResponse.json(
        { error: "Too many requests" },
        { status: 429 }
      );
    }

    const { name } = await request.json();

    // Validate and sanitize conversation name
    const validation = validateConversationName(name || "New Conversation");
    if (!validation.valid) {
      return NextResponse.json({ error: validation.error }, { status: 400 });
    }

    await connectToDatabase();

    const created = await Conversation.create({
      name: validation.sanitized,
      lastMessageAt: new Date(),
      messages: [], // Initialize empty messages array
    });

    return NextResponse.json(created, { status: 201 });
  } catch (error) {
    console.error("POST /api/conversations error:", error);
    return NextResponse.json(
      { error: "Failed to create conversation" },
      { status: 500 }
    );
  }
}
