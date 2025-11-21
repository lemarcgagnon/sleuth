// app/api/auth/resend-verification/route.js
import { NextResponse } from "next/server";
import { connectToDatabase } from "@/lib/db/mongoose";
import User from "@/models/User";
import { validateEmail } from "@/lib/security";
import { authRateLimiter, getClientIdentifier } from "@/lib/security";
import { logAuthEvent, logSecurityEvent } from "@/lib/security";
import {
  generateVerificationToken,
  sendVerificationEmail,
} from "@/lib/email/sender";

/**
 * Resend verification email
 * POST /api/auth/resend-verification
 */
export async function POST(request) {
  const clientId = getClientIdentifier(request);

  try {
    // Rate limiting
    const rateLimitResult = authRateLimiter.check(clientId);
    if (!rateLimitResult.allowed) {
      logSecurityEvent("RATE_LIMIT_EXCEEDED", {
        endpoint: "/api/auth/resend-verification",
        clientId,
      });
      return NextResponse.json(
        {
          error: "Too many requests. Please try again later.",
        },
        { status: 429 }
      );
    }

    const { email } = await request.json();

    // Validate email
    const emailValidation = validateEmail(email);
    if (!emailValidation.valid) {
      return NextResponse.json(
        { error: emailValidation.error },
        { status: 400 }
      );
    }

    await connectToDatabase();

    // Find user
    const user = await User.findOne({
      email: emailValidation.sanitized,
    });

    // Don't reveal if user exists or not (security)
    if (!user) {
      // Still return success to prevent email enumeration
      return NextResponse.json(
        {
          success: true,
          message:
            "If an account with this email exists and is not verified, a verification email has been sent.",
        },
        { status: 200 }
      );
    }

    // Check if already verified
    if (user.emailVerified) {
      return NextResponse.json(
        {
          error: "Email is already verified",
          alreadyVerified: true,
        },
        { status: 400 }
      );
    }

    // Generate new verification token
    const verificationToken = generateVerificationToken();
    const verificationExpires = new Date(Date.now() + 24 * 60 * 60 * 1000); // 24 hours

    // Update user
    user.emailVerificationToken = verificationToken;
    user.emailVerificationExpires = verificationExpires;
    await user.save();

    // Send verification email
    try {
      await sendVerificationEmail(user, verificationToken);
      logAuthEvent("VERIFICATION_EMAIL_RESENT", user._id, {
        clientId,
        email: user.email,
      });
    } catch (emailError) {
      console.error("Failed to send verification email:", emailError);
      return NextResponse.json(
        { error: "Failed to send verification email. Please try again later." },
        { status: 500 }
      );
    }

    return NextResponse.json(
      {
        success: true,
        message: "Verification email sent. Please check your inbox.",
      },
      { status: 200 }
    );
  } catch (error) {
    console.error("POST /api/auth/resend-verification error:", error);
    logSecurityEvent("RESEND_VERIFICATION_ERROR", {
      error: error.message,
      clientId,
    });

    return NextResponse.json(
      { error: "Failed to resend verification email" },
      { status: 500 }
    );
  }
}
