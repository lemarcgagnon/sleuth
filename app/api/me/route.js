// app/api/me/route.js
import { NextResponse } from "next/server";
import { connectToDatabase } from "@/lib/db/mongoose";
import User from "@/models/User";
import UserSubscription from "@/models/UserSubscription";
import PaymentAccount from "@/models/PaymentAccount";
import Company from "@/models/Company";
import {
  requireAuth,
  unauthorizedResponse,
} from "@/lib/auth/middleware";
import {
  apiRateLimiter,
  getClientIdentifier,
} from "@/lib/security";
import { getUserBudgetReport } from "@/lib/billing/user-budgets";
import { getCompanyCreditBalance } from "@/lib/billing/company-credits";

/**
 * GET /api/me
 * Get current authenticated user with billing/subscription info
 */
export async function GET(request) {
  try {
    const user = await requireAuth(request);

    // Rate limiting
    const clientId = getClientIdentifier(request);
    const rateLimitResult = apiRateLimiter.check(clientId);
    if (!rateLimitResult.allowed) {
      return NextResponse.json({ error: "Too many requests" }, { status: 429 });
    }

    await connectToDatabase();

    // Get user with full details
    const userDoc = await User.findById(user.userId)
      .select("-password -emailVerificationToken -passwordResetToken")
      .populate("company_id", "name slug status plan")
      .lean();

    if (!userDoc) {
      return NextResponse.json({ error: "User not found" }, { status: 404 });
    }

    // Get current subscription
    const subscription = await UserSubscription.findOne({
      userId: user.userId,
    })
      .sort({ createdAt: -1 })
      .populate("planId")
      .lean();

    // Get payment account
    const paymentAccount = await PaymentAccount.findOne({
      userId: user.userId,
    }).lean();

    // Get user budget (if in a company)
    let budget = null;
    if (userDoc.company_id) {
      const budgetResult = await getUserBudgetReport(user.userId, userDoc.company_id._id);
      if (budgetResult.success && budgetResult.has_budget) {
        budget = budgetResult.report;
      }
    }

    // Get company credits (if in a company)
    let companyCredits = null;
    if (userDoc.company_id) {
      const creditsResult = await getCompanyCreditBalance(userDoc.company_id._id);
      if (creditsResult.success) {
        companyCredits = {
          remaining: creditsResult.balance.remaining,
          status: creditsResult.balance.status,
        };
      }
    }

    // Get plan limits
    const planLimits = userDoc.getPlanLimits
      ? userDoc.getPlanLimits()
      : null;

    // Build response
    const response = {
      user: {
        id: userDoc._id,
        email: userDoc.email,
        name: userDoc.name,
        firstName: userDoc.firstName,
        lastName: userDoc.lastName,
        phone: userDoc.phone,
        company: userDoc.company, // DEPRECATED: for backward compatibility
        company_id: userDoc.company_id, // New company reference
        jobTitle: userDoc.jobTitle,
        role: userDoc.role,
        status: userDoc.status,
        emailVerified: userDoc.emailVerified,
        createdAt: userDoc.createdAt,
        updatedAt: userDoc.updatedAt,
        lastLoginAt: userDoc.lastLoginAt,
      },
      company: userDoc.company_id
        ? {
            id: userDoc.company_id._id,
            name: userDoc.company_id.name,
            slug: userDoc.company_id.slug,
            status: userDoc.company_id.status,
            plan: userDoc.company_id.plan,
            credits: companyCredits,
          }
        : null,
      subscription: subscription
        ? {
            id: subscription._id,
            plan: subscription.planId,
            status: subscription.status,
            billingCycle: subscription.billingCycle,
            currentPeriodStart: subscription.currentPeriodStart,
            currentPeriodEnd: subscription.currentPeriodEnd,
            cancelAtPeriodEnd: subscription.cancelAtPeriodEnd,
            canceledAt: subscription.canceledAt,
            trialEnd: subscription.trialEnd,
            amount: subscription.amount,
            currency: subscription.currency,
            isActive: ["active", "trialing"].includes(subscription.status),
          }
        : null,
      billing: {
        profile: userDoc.billing || {},
        shipping: userDoc.shipping || {},
        hasPaymentMethod: paymentAccount
          ? paymentAccount.hasPaymentMethod()
          : false,
        defaultProvider: paymentAccount?.defaultPaymentProvider || null,
      },
      usage: {
        tokens: {
          balance: userDoc.tokens?.balance || 0,
          used: userDoc.tokens?.used || 0,
          limit: userDoc.tokens?.limit || 0,
          resetDate: userDoc.tokens?.resetDate,
        },
        totals: {
          conversations: userDoc.totalConversations || 0,
          messages: userDoc.totalMessages || 0,
          tokensUsed: userDoc.totalTokensUsed || 0,
          spent: userDoc.totalSpent || 0,
        },
      },
      budget: budget,
      limits: planLimits,
    };

    return NextResponse.json(response);
  } catch (error) {
    if (error.message === "Authentication required") {
      return unauthorizedResponse();
    }

    console.error("GET /api/me error:", error);
    return NextResponse.json(
      { error: "Failed to fetch user data" },
      { status: 500 }
    );
  }
}

/**
 * PUT /api/me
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
      user.name = name.trim();
    }

    if (firstName !== undefined) {
      user.firstName = firstName?.trim() || "";
    }

    if (lastName !== undefined) {
      user.lastName = lastName?.trim() || "";
    }

    if (phone !== undefined) {
      if (phone && !/^[\d\s\-\+\(\)]+$/.test(phone)) {
        return NextResponse.json(
          { error: "Invalid phone number format" },
          { status: 400 }
        );
      }
      user.phone = phone?.trim() || "";
    }

    if (dateOfBirth !== undefined) {
      user.dateOfBirth = dateOfBirth ? new Date(dateOfBirth) : null;
    }

    if (jobTitle !== undefined) {
      user.jobTitle = jobTitle?.trim() || "";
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
        user.preferences.defaultLLMProvider = preferences.defaultLLMProvider?.trim() || null;
      }
    }

    await user.save();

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

    console.error("PUT /api/me error:", error);
    return NextResponse.json(
      { error: "Failed to update profile" },
      { status: 500 }
    );
  }
}
