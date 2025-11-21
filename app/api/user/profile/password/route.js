// app/api/user/profile/password/route.js
import { NextResponse } from "next/server";
import { connectToDatabase } from "@/lib/db/mongoose";
import User from "@/models/User";
import { hashPassword, comparePassword } from "@/lib/auth/password";
import {
  requireAuth,
  unauthorizedResponse,
} from "@/lib/auth/middleware";
import {
  validatePassword,
  apiRateLimiter,
  getClientIdentifier,
  logSecurityEvent,
} from "@/lib/security";

/**
 * PUT /api/user/profile/password
 * Change current user's password
 */
export async function PUT(request) {
  try {
    const authUser = await requireAuth(request);

    // Rate limiting - stricter for password changes
    const clientId = getClientIdentifier(request);
    const rateLimitResult = apiRateLimiter.check(clientId);
    if (!rateLimitResult.allowed) {
      return NextResponse.json({ error: "Too many requests" }, { status: 429 });
    }

    const body = await request.json();
    const { currentPassword, newPassword, confirmPassword } = body;

    // Validate inputs
    if (!currentPassword || !newPassword || !confirmPassword) {
      return NextResponse.json(
        { error: "All fields are required" },
        { status: 400 }
      );
    }

    if (newPassword !== confirmPassword) {
      return NextResponse.json(
        { error: "New passwords do not match" },
        { status: 400 }
      );
    }

    if (currentPassword === newPassword) {
      return NextResponse.json(
        { error: "New password must be different from current password" },
        { status: 400 }
      );
    }

    // Validate new password strength
    const passwordValidation = validatePassword(newPassword);
    if (!passwordValidation.valid) {
      return NextResponse.json(
        { error: passwordValidation.error },
        { status: 400 }
      );
    }

    await connectToDatabase();

    const user = await User.findById(authUser.userId);

    if (!user) {
      return NextResponse.json({ error: "User not found" }, { status: 404 });
    }

    // Verify current password
    const isValidPassword = await comparePassword(currentPassword, user.password);
    if (!isValidPassword) {
      logSecurityEvent("INVALID_PASSWORD_ATTEMPT", {
        userId: authUser.userId,
        type: "password_change",
      });
      return NextResponse.json(
        { error: "Current password is incorrect" },
        { status: 401 }
      );
    }

    // Hash and update new password
    user.password = await hashPassword(newPassword);
    await user.save();

    logSecurityEvent("PASSWORD_CHANGED", {
      userId: authUser.userId,
    });

    return NextResponse.json({
      message: "Password changed successfully",
    });
  } catch (error) {
    if (error.message === "Authentication required") {
      return unauthorizedResponse();
    }

    console.error("PUT /api/user/profile/password error:", error);
    return NextResponse.json(
      { error: "Failed to change password" },
      { status: 500 }
    );
  }
}
