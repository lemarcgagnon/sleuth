// app/api/user/profile/route.js
import { NextResponse } from "next/server";
import { connectToDatabase } from "@/lib/db/mongoose";
import User from "@/models/User";
import {
  requireAuth,
  unauthorizedResponse,
} from "@/lib/auth/middleware";
import {
  sanitizeInput,
  validateEmail,
  apiRateLimiter,
  getClientIdentifier,
  logSecurityEvent,
} from "@/lib/security";

/**
 * GET /api/user/profile
 * Get current authenticated user's profile
 */
export async function GET(request) {
  try {
    const authUser = await requireAuth(request);

    // Rate limiting
    const clientId = getClientIdentifier(request);
    const rateLimitResult = apiRateLimiter.check(clientId);
    if (!rateLimitResult.allowed) {
      return NextResponse.json({ error: "Too many requests" }, { status: 429 });
    }

    await connectToDatabase();

    const user = await User.findById(authUser.userId)
      .select("-password -emailVerificationToken -passwordResetToken")
      .populate("company_id", "name slug")
      .populate("departmentId", "name")
      .lean();

    if (!user) {
      return NextResponse.json({ error: "User not found" }, { status: 404 });
    }

    return NextResponse.json({
      user,
      stats: {
        tokenBalance: user.tokens?.balance || 0,
        tokenUsed: user.tokens?.used || 0,
        tokenLimit: user.tokens?.limit || 0,
        tokenResetDate: user.tokens?.resetDate || null,
        totalConversations: user.totalConversations || 0,
        totalMessages: user.totalMessages || 0,
        totalTokensUsed: user.totalTokensUsed || 0,
        totalSpent: user.totalSpent || 0,
      },
    });
  } catch (error) {
    if (error.message === "Authentication required") {
      return unauthorizedResponse();
    }

    console.error("GET /api/user/profile error:", error);
    return NextResponse.json(
      { error: "Failed to fetch profile" },
      { status: 500 }
    );
  }
}

/**
 * PUT /api/user/profile
 * Update current authenticated user's profile
 */
export async function PUT(request) {
  try {
    const authUser = await requireAuth(request);

    // Rate limiting
    const clientId = getClientIdentifier(request);
    const rateLimitResult = apiRateLimiter.check(clientId);
    if (!rateLimitResult.allowed) {
      return NextResponse.json({ error: "Too many requests" }, { status: 429 });
    }

    const body = await request.json();
    const { name, firstName, lastName, phone, dateOfBirth, jobTitle, preferences } = body;

    await connectToDatabase();

    const user = await User.findById(authUser.userId);

    if (!user) {
      return NextResponse.json({ error: "User not found" }, { status: 404 });
    }

    // Update profile fields
    if (name !== undefined) {
      if (name.trim().length === 0) {
        return NextResponse.json(
          { error: "Name cannot be empty" },
          { status: 400 }
        );
      }
      user.name = sanitizeInput(name);
    }

    if (firstName !== undefined) {
      user.firstName = sanitizeInput(firstName);
    }

    if (lastName !== undefined) {
      user.lastName = sanitizeInput(lastName);
    }

    if (phone !== undefined) {
      if (phone && !/^[\d\s\-\+\(\)]+$/.test(phone)) {
        return NextResponse.json(
          { error: "Invalid phone number format" },
          { status: 400 }
        );
      }
      user.phone = sanitizeInput(phone);
    }

    if (dateOfBirth !== undefined) {
      user.dateOfBirth = dateOfBirth ? new Date(dateOfBirth) : null;
    }

    if (jobTitle !== undefined) {
      user.jobTitle = sanitizeInput(jobTitle);
    }

    // Update preferences
    if (preferences !== undefined) {
      if (!user.preferences) user.preferences = {};

      if (preferences.theme !== undefined) {
        if (!["light", "dark"].includes(preferences.theme)) {
          return NextResponse.json(
            { error: "Invalid theme value" },
            { status: 400 }
          );
        }
        user.preferences.theme = preferences.theme;
      }

      if (preferences.emailNotifications !== undefined) {
        user.preferences.emailNotifications = !!preferences.emailNotifications;
      }

      if (preferences.usageAlerts !== undefined) {
        user.preferences.usageAlerts = !!preferences.usageAlerts;
      }

      if (preferences.defaultLLMProvider !== undefined) {
        user.preferences.defaultLLMProvider = sanitizeInput(preferences.defaultLLMProvider) || null;
      }
    }

    await user.save();

    logSecurityEvent("USER_PROFILE_UPDATED", {
      userId: authUser.userId,
      updatedFields: {
        name: !!name,
        phone: !!phone,
        jobTitle: !!jobTitle,
        preferences: !!preferences,
      },
    });

    // Return updated profile (without sensitive data)
    const updatedUser = await User.findById(authUser.userId)
      .select("-password -emailVerificationToken -passwordResetToken")
      .populate("company_id", "name slug")
      .populate("departmentId", "name")
      .lean();

    return NextResponse.json({
      message: "Profile updated successfully",
      user: updatedUser,
    });
  } catch (error) {
    if (error.message === "Authentication required") {
      return unauthorizedResponse();
    }

    console.error("PUT /api/user/profile error:", error);
    return NextResponse.json(
      { error: "Failed to update profile" },
      { status: 500 }
    );
  }
}
