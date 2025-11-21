// app/api/auth/login/route.js
import { NextResponse } from "next/server";
import { connectToDatabase } from "@/lib/db/mongoose";
import User from "@/models/User";
import { verifyPassword } from "@/lib/auth/password";
import { createToken } from "@/lib/auth/session";
import { validateEmail } from "@/lib/security";
import { authRateLimiter, getClientIdentifier } from "@/lib/security";
import { logAuthEvent, logSecurityEvent } from "@/lib/security";

export async function POST(request) {
  const clientId = getClientIdentifier(request);

  try {
    // Rate limiting for auth (5 attempts per 15 minutes)
    const rateLimitResult = authRateLimiter.check(clientId);
    if (!rateLimitResult.allowed) {
      logSecurityEvent("RATE_LIMIT_EXCEEDED", {
        endpoint: "/api/auth/login",
        clientId,
      });
      return NextResponse.json(
        { error: `Too many login attempts. Please try again in ${rateLimitResult.retryAfter} seconds.` },
        { status: 429 }
      );
    }

    const { email, password } = await request.json();

    // Validate email
    const emailValidation = validateEmail(email);
    if (!emailValidation.valid) {
      return NextResponse.json(
        { error: "Invalid email or password" },
        { status: 401 }
      );
    }

    if (!password) {
      return NextResponse.json(
        { error: "Invalid email or password" },
        { status: 401 }
      );
    }

    await connectToDatabase();

    // Find user
    const user = await User.findOne({ email: emailValidation.sanitized });

    if (!user) {
      logAuthEvent("LOGIN_FAILED_NO_USER", null, {
        email: emailValidation.sanitized,
        clientId,
      });
      return NextResponse.json(
        { error: "Invalid email or password" },
        { status: 401 }
      );
    }

    // Check if user is suspended or deleted
    if (user.status === "suspended") {
      logAuthEvent("LOGIN_FAILED_SUSPENDED", user._id, { clientId });
      return NextResponse.json(
        { error: "Account is suspended. Contact administrator." },
        { status: 403 }
      );
    }

    if (user.status === "deleted") {
      logAuthEvent("LOGIN_FAILED_DELETED", user._id, { clientId });
      return NextResponse.json(
        { error: "Account not found." },
        { status: 404 }
      );
    }

    // Verify password
    const isPasswordValid = await verifyPassword(password, user.password);

    if (!isPasswordValid) {
      logAuthEvent("LOGIN_FAILED_WRONG_PASSWORD", user._id, { clientId });
      return NextResponse.json(
        { error: "Invalid email or password" },
        { status: 401 }
      );
    }

    // Check email verification status
    const emailVerified = user.emailVerified || false;
    const requiresVerification = !emailVerified;

    // Update last login
    user.lastLoginAt = new Date();
    await user.save();

    // Create token
    const token = createToken(user);

    logAuthEvent("LOGIN_SUCCESS", user._id, {
      clientId,
      emailVerified,
    });

    // Return response with verification status
    const response = {
      user: user.toJSON(),
      token,
    };

    // Add verification warning if not verified
    if (requiresVerification) {
      response.requiresVerification = true;
      response.message =
        "Please verify your email address. Check your inbox for the verification link.";
    }

    return NextResponse.json(response);
  } catch (error) {
    console.error("POST /api/auth/login error:", error);
    logSecurityEvent("LOGIN_ERROR", {
      error: error.message,
      clientId,
    });

    return NextResponse.json(
      { error: "Failed to login" },
      { status: 500 }
    );
  }
}
