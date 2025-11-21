// app/api/admin/conversations/route.js
import { NextResponse } from "next/server";
import { connectToDatabase } from "@/lib/db/mongoose";
import Conversation from "@/models/Conversation";
import {
  requireManager,
  unauthorizedResponse,
  forbiddenResponse,
} from "@/lib/auth/middleware";
import { apiRateLimiter, getClientIdentifier } from "@/lib/security";

// GET /api/admin/conversations - List all conversations (Manager/Admin)
export async function GET(request) {
  try {
    await requireManager(request);

    const clientId = getClientIdentifier(request);
    const rateLimitResult = apiRateLimiter.check(clientId);
    if (!rateLimitResult.allowed) {
      return NextResponse.json({ error: "Too many requests" }, { status: 429 });
    }

    await connectToDatabase();

    const { searchParams } = new URL(request.url);
    const userId = searchParams.get("userId");
    const search = searchParams.get("search");
    const limit = parseInt(searchParams.get("limit") || "50");
    const skip = parseInt(searchParams.get("skip") || "0");

    // Build query
    let query = {};
    if (userId) {
      query.userId = userId;
    }
    if (search) {
      query.name = { $regex: search, $options: "i" };
    }

    const conversations = await Conversation.find(query)
      .populate("userId", "name email")
      .sort({ lastMessageAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean();

    // Add message count to each conversation
    const conversationsWithCount = conversations.map((conv) => ({
      ...conv,
      messageCount: conv.messages?.length || 0,
    }));

    const total = await Conversation.countDocuments(query);

    return NextResponse.json({
      conversations: conversationsWithCount,
      total,
      skip,
      limit,
    });
  } catch (error) {
    if (error.message === "Authentication required") {
      return unauthorizedResponse();
    }
    if (error.message === "Manager access required") {
      return forbiddenResponse();
    }

    console.error("GET /api/admin/conversations error:", error);
    return NextResponse.json(
      { error: "Failed to fetch conversations" },
      { status: 500 }
    );
  }
}
