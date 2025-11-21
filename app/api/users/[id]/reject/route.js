// app/api/users/[id]/reject/route.js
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
  sanitizeInput,
  apiRateLimiter,
  getClientIdentifier,
  logSecurityEvent,
} from "@/lib/security";

// POST /api/users/:id/reject - Reject user (Admin only)
export async function POST(request, { params }) {
  try {
    const adminUser = await requireAdmin(request);

    const { id } = await params;

    if (!isValidObjectId(id)) {
      logSecurityEvent("INVALID_OBJECT_ID", {
        endpoint: "/api/users/[id]/reject",
        id,
      });
      return NextResponse.json({ error: "Invalid user ID" }, { status: 400 });
    }

    const clientId = getClientIdentifier(request);
    const rateLimitResult = apiRateLimiter.check(clientId);
    if (!rateLimitResult.allowed) {
      return NextResponse.json({ error: "Too many requests" }, { status: 429 });
    }

    const { reason } = await request.json();

    if (!reason || reason.trim().length === 0) {
      return NextResponse.json(
        { error: "Rejection reason is required" },
        { status: 400 }
      );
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

    // Reject user
    await user.reject(adminUser.userId, sanitizeInput(reason));

    logSecurityEvent("USER_REJECTED", {
      adminId: adminUser.userId,
      userId: id,
      userEmail: user.email,
      reason: sanitizeInput(reason),
    });

    return NextResponse.json({
      message: "User rejected successfully",
      user: user.toJSON(),
    });
  } catch (error) {
    if (error.message === "Authentication required") {
      return unauthorizedResponse();
    }
    if (error.message === "Admin access required") {
      return forbiddenResponse();
    }

    console.error("POST /api/users/[id]/reject error:", error);
    return NextResponse.json(
      { error: "Failed to reject user" },
      { status: 500 }
    );
  }
}
