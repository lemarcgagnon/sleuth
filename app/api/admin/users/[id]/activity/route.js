// app/api/admin/users/[id]/activity/route.js
import { NextResponse } from "next/server";
import { connectToDatabase } from "@/lib/db/mongoose";
import User from "@/models/User";
import {
  requireAdmin,
  unauthorizedResponse,
  forbiddenResponse,
} from "@/lib/auth/middleware";
import { isValidObjectId } from "@/lib/security";
import mongoose from "mongoose";

// GET /api/admin/users/[id]/activity - Get user activity logs (Admin only)
export async function GET(request, { params }) {
  try {
    await requireAdmin(request);

    const { id } = await params;

    if (!isValidObjectId(id)) {
      return NextResponse.json({ error: "Invalid user ID" }, { status: 400 });
    }

    await connectToDatabase();

    // Check if user exists
    const user = await User.findById(id).select("name email");
    if (!user) {
      return NextResponse.json({ error: "User not found" }, { status: 404 });
    }

    // Check if Conversation model exists (it should if user has conversations)
    const Conversation = mongoose.models.Conversation;
    const Message = mongoose.models.Message;

    let conversations = [];
    let messages = [];
    let recentActivity = [];

    if (Conversation) {
      // Get user's conversations
      conversations = await Conversation.find({ userId: id })
        .sort({ lastMessageAt: -1 })
        .limit(20)
        .select("name lastMessageAt messageCount createdAt")
        .lean();
    }

    if (Message) {
      // Get recent messages
      messages = await Message.find({ userId: id })
        .sort({ createdAt: -1 })
        .limit(50)
        .select("content role createdAt conversationId")
        .lean();
    }

    // Build activity log
    recentActivity = [
      ...conversations.map((conv) => ({
        type: "conversation",
        action: "updated",
        timestamp: conv.lastMessageAt || conv.createdAt,
        details: {
          conversationName: conv.name,
          messageCount: conv.messageCount,
        },
      })),
    ].sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));

    // Add login activity
    if (user.lastLoginAt) {
      recentActivity.push({
        type: "login",
        action: "logged_in",
        timestamp: user.lastLoginAt,
        details: {
          action: "User logged in",
        },
      });
    }

    // Add account creation
    recentActivity.push({
      type: "account",
      action: "created",
      timestamp: user.createdAt,
      details: {
        action: "Account created",
      },
    });

    // Sort all activity by timestamp
    recentActivity.sort(
      (a, b) => new Date(b.timestamp) - new Date(a.timestamp)
    );

    return NextResponse.json({
      user: {
        name: user.name,
        email: user.email,
      },
      conversations: conversations.length,
      messages: messages.length,
      recentActivity: recentActivity.slice(0, 50), // Last 50 activities
    });
  } catch (error) {
    if (error.message === "Authentication required") {
      return unauthorizedResponse();
    }
    if (error.message === "Admin access required") {
      return forbiddenResponse();
    }

    console.error("GET /api/admin/users/[id]/activity error:", error);
    return NextResponse.json(
      { error: "Failed to fetch user activity" },
      { status: 500 }
    );
  }
}
