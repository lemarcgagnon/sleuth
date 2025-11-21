// app/api/admin/conversations/[id]/route.js
import { NextResponse } from "next/server";
import { connectToDatabase } from "@/lib/db/mongoose";
import Conversation from "@/models/Conversation";
import {
  requireManager,
  unauthorizedResponse,
  forbiddenResponse,
} from "@/lib/auth/middleware";
import { isValidObjectId, logSecurityEvent } from "@/lib/security";

// GET /api/admin/conversations/:id - Get single conversation with all messages (Manager/Admin)
export async function GET(request, { params }) {
  try {
    await requireManager(request);

    const { id } = await params;

    if (!isValidObjectId(id)) {
      logSecurityEvent("INVALID_OBJECT_ID", {
        endpoint: "/api/admin/conversations/[id]",
        id,
      });
      return NextResponse.json(
        { error: "Invalid conversation ID" },
        { status: 400 }
      );
    }

    await connectToDatabase();

    const conversation = await Conversation.findById(id)
      .populate("userId", "name email role")
      .lean();

    if (!conversation) {
      return NextResponse.json(
        { error: "Conversation not found" },
        { status: 404 }
      );
    }

    return NextResponse.json(conversation);
  } catch (error) {
    if (error.message === "Authentication required") {
      return unauthorizedResponse();
    }
    if (error.message === "Manager access required") {
      return forbiddenResponse();
    }

    console.error("GET /api/admin/conversations/[id] error:", error);
    return NextResponse.json(
      { error: "Failed to fetch conversation" },
      { status: 500 }
    );
  }
}

// DELETE /api/admin/conversations/:id - Delete conversation (Manager/Admin)
export async function DELETE(request, { params }) {
  try {
    const adminUser = await requireManager(request);

    const { id } = await params;

    if (!isValidObjectId(id)) {
      logSecurityEvent("INVALID_OBJECT_ID", {
        endpoint: "/api/admin/conversations/[id]",
        id,
      });
      return NextResponse.json(
        { error: "Invalid conversation ID" },
        { status: 400 }
      );
    }

    await connectToDatabase();

    const conversation = await Conversation.findById(id);

    if (!conversation) {
      return NextResponse.json(
        { error: "Conversation not found" },
        { status: 404 }
      );
    }

    await conversation.deleteOne();

    logSecurityEvent("CONVERSATION_DELETED_BY_ADMIN", {
      adminId: adminUser.userId,
      conversationId: id,
      userId: conversation.userId,
    });

    return NextResponse.json({
      message: "Conversation deleted successfully",
    });
  } catch (error) {
    if (error.message === "Authentication required") {
      return unauthorizedResponse();
    }
    if (error.message === "Manager access required") {
      return forbiddenResponse();
    }

    console.error("DELETE /api/admin/conversations/[id] error:", error);
    return NextResponse.json(
      { error: "Failed to delete conversation" },
      { status: 500 }
    );
  }
}
