// apps/chat/api/conversations/[id]/route.js
import { NextResponse } from "next/server";
import { connectToDatabase } from "@/lib/db/mongoose";
import { Conversation } from "../../../models/index.js";
import {
  isValidObjectId,
  validateConversationName,
  apiRateLimiter,
  getClientIdentifier,
  logSecurityEvent,
} from "@/lib/security";

// GET /api/conversations/:id -> get one conversation
export async function GET(request, { params }) {
  try {
    const { id } = await params;

    // Validate ObjectId
    if (!isValidObjectId(id)) {
      logSecurityEvent("INVALID_OBJECT_ID", {
        endpoint: "/api/conversations/[id]",
        id,
      });
      return NextResponse.json(
        { error: "Invalid conversation ID" },
        { status: 400 }
      );
    }

    // Rate limiting
    const clientId = getClientIdentifier(request);
    const rateLimitResult = apiRateLimiter.check(clientId);

    if (!rateLimitResult.allowed) {
      return NextResponse.json(
        { error: "Too many requests" },
        { status: 429 }
      );
    }

    await connectToDatabase();

    const conversation = await Conversation.findById(id).lean();

    if (!conversation) {
      return NextResponse.json(
        { error: "Conversation not found" },
        { status: 404 }
      );
    }

    return NextResponse.json(conversation);
  } catch (error) {
    console.error("GET /api/conversations/[id] error:", error);
    return NextResponse.json(
      { error: "Failed to fetch conversation" },
      { status: 500 }
    );
  }
}

// PUT /api/conversations/:id -> update conversation name
export async function PUT(request, { params }) {
  try {
    const { id } = await params;

    // Validate ObjectId
    if (!isValidObjectId(id)) {
      logSecurityEvent("INVALID_OBJECT_ID", {
        endpoint: "/api/conversations/[id]",
        id,
      });
      return NextResponse.json(
        { error: "Invalid conversation ID" },
        { status: 400 }
      );
    }

    // Rate limiting
    const clientId = getClientIdentifier(request);
    const rateLimitResult = apiRateLimiter.check(clientId);

    if (!rateLimitResult.allowed) {
      return NextResponse.json(
        { error: "Too many requests" },
        { status: 429 }
      );
    }

    const body = await request.json();
    const { name } = body;

    // Validate and sanitize conversation name
    const validation = validateConversationName(name);
    if (!validation.valid) {
      return NextResponse.json({ error: validation.error }, { status: 400 });
    }

    await connectToDatabase();

    const updated = await Conversation.findByIdAndUpdate(
      id,
      { name: validation.sanitized },
      { new: true }
    ).lean();

    if (!updated) {
      return NextResponse.json(
        { error: "Conversation not found" },
        { status: 404 }
      );
    }

    return NextResponse.json(updated);
  } catch (error) {
    console.error("PUT /api/conversations/[id] error:", error);
    return NextResponse.json(
      { error: "Failed to update conversation" },
      { status: 500 }
    );
  }
}

// DELETE /api/conversations/:id -> delete conversation (messages are deleted automatically)
export async function DELETE(request, { params }) {
  try {
    const { id } = await params;

    // Validate ObjectId
    if (!isValidObjectId(id)) {
      logSecurityEvent("INVALID_OBJECT_ID", {
        endpoint: "/api/conversations/[id]",
        id,
      });
      return NextResponse.json(
        { error: "Invalid conversation ID" },
        { status: 400 }
      );
    }

    // Rate limiting
    const clientId = getClientIdentifier(request);
    const rateLimitResult = apiRateLimiter.check(clientId);

    if (!rateLimitResult.allowed) {
      return NextResponse.json(
        { error: "Too many requests" },
        { status: 429 }
      );
    }

    await connectToDatabase();

    // Delete the conversation (messages are embedded, so they get deleted too)
    const deleted = await Conversation.findByIdAndDelete(id).lean();

    if (!deleted) {
      return NextResponse.json(
        { error: "Conversation not found" },
        { status: 404 }
      );
    }

    return NextResponse.json({ message: "Conversation deleted" });
  } catch (error) {
    console.error("DELETE /api/conversations/[id] error:", error);
    return NextResponse.json(
      { error: "Failed to delete conversation" },
      { status: 500 }
    );
  }
}
