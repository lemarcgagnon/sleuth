// app/api/company/budgets/[userId]/route.js
import { NextResponse } from "next/server";
import { connectToDatabase } from "@/lib/db/mongoose";
import {
  requireManager,
  unauthorizedResponse,
  forbiddenResponse,
} from "@/lib/auth/middleware";
import User from "@/models/User";
import {
  getUserBudgetReport,
  setUserBudget,
  setUnlimitedBudget,
  removeBudget,
} from "@/lib/billing/user-budgets";
import {
  isValidObjectId,
  sanitizeInput,
  apiRateLimiter,
  getClientIdentifier,
} from "@/lib/security";

/**
 * GET /api/company/budgets/[userId]
 * Get budget for specific user (manager/admin)
 */
export async function GET(request, { params }) {
  try {
    const user = await requireManager(request);

    // Rate limiting
    const clientId = getClientIdentifier(request);
    const rateLimitResult = apiRateLimiter.check(clientId);
    if (!rateLimitResult.allowed) {
      return NextResponse.json({ error: "Too many requests" }, { status: 429 });
    }

    const { userId } = params;

    if (!isValidObjectId(userId)) {
      return NextResponse.json(
        { error: "Invalid user ID" },
        { status: 400 }
      );
    }

    const companyId = user.companyId;
    if (!companyId) {
      return NextResponse.json(
        { error: "User does not belong to a company" },
        { status: 400 }
      );
    }

    await connectToDatabase();

    // Verify target user is in same company
    const targetUser = await User.findById(userId).select("company_id");
    if (!targetUser) {
      return NextResponse.json(
        { error: "User not found" },
        { status: 404 }
      );
    }

    if (user.role !== "admin" && targetUser.company_id?.toString() !== companyId) {
      return forbiddenResponse("Cannot access budgets of users in other companies");
    }

    const result = await getUserBudgetReport(userId, companyId);

    if (!result.success) {
      return NextResponse.json(
        { error: result.error },
        { status: 400 }
      );
    }

    return NextResponse.json(result.report);
  } catch (error) {
    if (error.message === "Authentication required") {
      return unauthorizedResponse();
    }
    if (error.message === "Manager access required") {
      return forbiddenResponse();
    }

    console.error("GET /api/company/budgets/[userId] error:", error);
    return NextResponse.json(
      { error: "Failed to fetch user budget" },
      { status: 500 }
    );
  }
}

/**
 * PUT /api/company/budgets/[userId]
 * Set or update budget for user (manager/admin)
 */
export async function PUT(request, { params }) {
  try {
    const user = await requireManager(request);

    // Rate limiting
    const clientId = getClientIdentifier(request);
    const rateLimitResult = apiRateLimiter.check(clientId);
    if (!rateLimitResult.allowed) {
      return NextResponse.json({ error: "Too many requests" }, { status: 429 });
    }

    const { userId } = params;

    if (!isValidObjectId(userId)) {
      return NextResponse.json(
        { error: "Invalid user ID" },
        { status: 400 }
      );
    }

    const companyId = user.companyId;
    if (!companyId) {
      return NextResponse.json(
        { error: "User does not belong to a company" },
        { status: 400 }
      );
    }

    await connectToDatabase();

    // Verify target user is in same company
    const targetUser = await User.findById(userId).select("company_id");
    if (!targetUser) {
      return NextResponse.json(
        { error: "User not found" },
        { status: 404 }
      );
    }

    if (user.role !== "admin" && targetUser.company_id?.toString() !== companyId) {
      return forbiddenResponse("Cannot set budgets for users in other companies");
    }

    const body = await request.json();
    const { max_tokens, is_unlimited, period_type, notes } = body;

    let result;

    if (is_unlimited === true) {
      // Set unlimited budget
      result = await setUnlimitedBudget(userId, companyId, user.userId);
    } else {
      // Set specific budget
      if (typeof max_tokens !== "number" || max_tokens < 0) {
        return NextResponse.json(
          { error: "max_tokens must be a positive number" },
          { status: 400 }
        );
      }

      const options = {};
      if (period_type) {
        if (!["daily", "weekly", "monthly", "yearly"].includes(period_type)) {
          return NextResponse.json(
            { error: "Invalid period_type" },
            { status: 400 }
          );
        }
        options.period_type = period_type;
      }
      if (notes) {
        options.notes = sanitizeInput(notes);
      }

      result = await setUserBudget(userId, companyId, max_tokens, user.userId, options);
    }

    if (!result.success) {
      return NextResponse.json(
        { error: result.error },
        { status: 400 }
      );
    }

    return NextResponse.json({
      message: "Budget set successfully",
      budget: result.budget,
    });
  } catch (error) {
    if (error.message === "Authentication required") {
      return unauthorizedResponse();
    }
    if (error.message === "Manager access required") {
      return forbiddenResponse();
    }

    console.error("PUT /api/company/budgets/[userId] error:", error);
    return NextResponse.json(
      { error: "Failed to set user budget" },
      { status: 500 }
    );
  }
}

/**
 * DELETE /api/company/budgets/[userId]
 * Remove/deactivate budget for user (manager/admin)
 */
export async function DELETE(request, { params }) {
  try {
    const user = await requireManager(request);

    // Rate limiting
    const clientId = getClientIdentifier(request);
    const rateLimitResult = apiRateLimiter.check(clientId);
    if (!rateLimitResult.allowed) {
      return NextResponse.json({ error: "Too many requests" }, { status: 429 });
    }

    const { userId } = params;

    if (!isValidObjectId(userId)) {
      return NextResponse.json(
        { error: "Invalid user ID" },
        { status: 400 }
      );
    }

    const companyId = user.companyId;
    if (!companyId) {
      return NextResponse.json(
        { error: "User does not belong to a company" },
        { status: 400 }
      );
    }

    await connectToDatabase();

    // Verify target user is in same company
    const targetUser = await User.findById(userId).select("company_id");
    if (!targetUser) {
      return NextResponse.json(
        { error: "User not found" },
        { status: 404 }
      );
    }

    if (user.role !== "admin" && targetUser.company_id?.toString() !== companyId) {
      return forbiddenResponse("Cannot remove budgets for users in other companies");
    }

    const result = await removeBudget(userId, companyId);

    if (!result.success) {
      return NextResponse.json(
        { error: result.error },
        { status: 400 }
      );
    }

    return NextResponse.json({
      message: "Budget removed successfully",
    });
  } catch (error) {
    if (error.message === "Authentication required") {
      return unauthorizedResponse();
    }
    if (error.message === "Manager access required") {
      return forbiddenResponse();
    }

    console.error("DELETE /api/company/budgets/[userId] error:", error);
    return NextResponse.json(
      { error: "Failed to remove user budget" },
      { status: 500 }
    );
  }
}
