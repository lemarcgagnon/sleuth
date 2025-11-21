// app/api/auth/verify-email/route.js
import { NextResponse } from "next/server";
import { connectToDatabase } from "@/lib/db/mongoose";
import User from "@/models/User";
import { logAuthEvent, logSecurityEvent } from "@/lib/security";
import { sendWelcomeEmail } from "@/lib/email/sender";

/**
 * Verify email address
 * GET /api/auth/verify-email?token=xxx
 */
export async function GET(request) {
  try {
    const { searchParams } = new URL(request.url);
    const token = searchParams.get("token");

    if (!token) {
      return NextResponse.json(
        { error: "Verification token is required" },
        { status: 400 }
      );
    }

    await connectToDatabase();

    // Find user with this verification token
    const user = await User.findOne({
      emailVerificationToken: token,
      emailVerificationExpires: { $gt: new Date() },
    });

    if (!user) {
      logSecurityEvent("VERIFICATION_INVALID_TOKEN", { token });
      return NextResponse.json(
        {
          error: "Invalid or expired verification token",
          expired: true,
        },
        { status: 400 }
      );
    }

    // Check if already verified
    if (user.emailVerified) {
      return NextResponse.json(
        {
          message: "Email already verified",
          alreadyVerified: true,
        },
        { status: 200 }
      );
    }

    // Update user
    user.emailVerified = true;
    user.status = "active";
    user.emailVerificationToken = undefined;
    user.emailVerificationExpires = undefined;
    await user.save();

    // Send welcome email
    try {
      await sendWelcomeEmail(user);
    } catch (emailError) {
      console.error("Failed to send welcome email:", emailError);
      // Don't fail verification if welcome email fails
    }

    logAuthEvent("EMAIL_VERIFIED", user._id, {
      email: user.email,
    });

    return NextResponse.json(
      {
        success: true,
        message: "Email verified successfully! Your account is now active.",
        user: user.toJSON(),
      },
      { status: 200 }
    );
  } catch (error) {
    console.error("GET /api/auth/verify-email error:", error);
    logSecurityEvent("VERIFICATION_ERROR", {
      error: error.message,
    });

    return NextResponse.json(
      { error: "Failed to verify email" },
      { status: 500 }
    );
  }
}
