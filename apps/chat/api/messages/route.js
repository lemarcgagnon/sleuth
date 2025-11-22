// apps/chat/api/messages/route.js
import { NextResponse } from "next/server";
import { connectToDatabase } from "@/lib/db/mongoose";
import { Conversation } from "../../models/index.js";

// GET /api/messages -> list all messages for a conversation
export async function GET(request) {
  try {
    await connectToDatabase();

    const { searchParams } = new URL(request.url);
    const conversationId = searchParams.get("conversationId");

    if (!conversationId) {
      return NextResponse.json(
        { error: "Conversation ID is required" },
        { status: 400 }
      );
    }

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
      await conversation.save();
    }

    return NextResponse.json(conversation.messages || []);
  } catch (error) {
    console.error("GET /api/messages error:", error);
    return NextResponse.json(
      { error: "Failed to fetch messages" },
      { status: 500 }
    );
  }
}

// POST /api/messages -> add a message to a conversation
export async function POST(request) {
  try {
    const { role, content, conversationId } = await request.json();

    if (!content || !content.trim()) {
      return NextResponse.json(
        { error: "Content is required" },
        { status: 400 }
      );
    }

    if (!role || !["user", "assistant", "system"].includes(role)) {
      return NextResponse.json(
        { error: "Valid role is required (user, assistant, or system)" },
        { status: 400 }
      );
    }

    if (!conversationId) {
      return NextResponse.json(
        { error: "Conversation ID is required" },
        { status: 400 }
      );
    }

    await connectToDatabase();

    const conversation = await Conversation.findById(conversationId);
    if (!conversation) {
      return NextResponse.json(
        { error: "Conversation not found" },
        { status: 404 }
      );
    }

    const newMessage = {
      role,
      content: content.trim(),
      timestamp: new Date(),
    };

    conversation.messages.push(newMessage);
    await conversation.save();

    return NextResponse.json(
      conversation.messages[conversation.messages.length - 1],
      { status: 201 }
    );
  } catch (error) {
    console.error("POST /api/messages error:", error);
    return NextResponse.json(
      { error: "Failed to create message" },
      { status: 500 }
    );
  }
}

// DELETE /api/messages -> clear all messages for a conversation
export async function DELETE(request) {
  try {
    await connectToDatabase();

    const { searchParams } = new URL(request.url);
    const conversationId = searchParams.get("conversationId");

    if (!conversationId) {
      return NextResponse.json(
        { error: "Conversation ID is required" },
        { status: 400 }
      );
    }

    const conversation = await Conversation.findById(conversationId);
    if (!conversation) {
      return NextResponse.json(
        { error: "Conversation not found" },
        { status: 404 }
      );
    }

    conversation.messages = [];
    await conversation.save();

    return NextResponse.json({ message: "Messages cleared" });
  } catch (error) {
    console.error("DELETE /api/messages error:", error);
    return NextResponse.json(
      { error: "Failed to clear messages" },
      { status: 500 }
    );
  }
}
