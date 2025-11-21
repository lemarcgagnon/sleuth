// app/api/users/[id]/approve/route.js
import { NextResponse } from "next/server";
import { connectToDatabase } from "@/lib/db/mongoose";
import User from "@/models/User";
import {
  requireAdmin,
  unauthorizedResponse,
  forbiddenResponse,
} from "@/lib/auth/middleware";
import {
  isValidObjectId,
  apiRateLimiter,
  getClientIdentifier,
  logSecurityEvent,
} from "@/lib/security";

// POST /api/users/:id/approve - Approve user (Admin only)
export async function POST(request, { params }) {
  try {
    const adminUser = await requireAdmin(request);

    const { id } = await params;

    if (!isValidObjectId(id)) {
      logSecurityEvent("INVALID_OBJECT_ID", {
        endpoint: "/api/users/[id]/approve",
        id,
      });
      return NextResponse.json({ error: "Invalid user ID" }, { status: 400 });
    }

    const clientId = getClientIdentifier(request);
    const rateLimitResult = apiRateLimiter.check(clientId);
    if (!rateLimitResult.allowed) {
      return NextResponse.json({ error: "Too many requests" }, { status: 429 });
    }

    await connectToDatabase();

    const user = await User.findById(id);

    if (!user) {
      return NextResponse.json({ error: "User not found" }, { status: 404 });
    }

    if (user.status !== "pending_approval") {
      return NextResponse.json(
        { error: "User is not pending approval" },
        { status: 400 }
      );
    }

    // Approve user
    await user.approve(adminUser.userId);

    logSecurityEvent("USER_APPROVED", {
      adminId: adminUser.userId,
      userId: id,
      userEmail: user.email,
    });

    return NextResponse.json({
      message: "User approved successfully",
      user: user.toJSON(),
    });
  } catch (error) {
    if (error.message === "Authentication required") {
      return unauthorizedResponse();
    }
    if (error.message === "Admin access required") {
      return forbiddenResponse();
    }

    console.error("POST /api/users/[id]/approve error:", error);
    return NextResponse.json(
      { error: "Failed to approve user" },
      { status: 500 }
    );
  }
}
