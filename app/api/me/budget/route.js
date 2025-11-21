// app/api/me/budget/route.js
import { NextResponse } from "next/server";
import { connectToDatabase } from "@/lib/db/mongoose";
import {
  requireAuth,
  unauthorizedResponse,
} from "@/lib/auth/middleware";
import User from "@/models/User";
import { getUserBudgetReport } from "@/lib/billing/user-budgets";
import {
  apiRateLimiter,
  getClientIdentifier,
} from "@/lib/security";

/**
 * GET /api/me/budget
 * Get current user's budget information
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

    // Get user's company
    const userDoc = await User.findById(user.userId).select("company_id");
    if (!userDoc) {
      return NextResponse.json(
        { error: "User not found" },
        { status: 404 }
      );
    }

    if (!userDoc.company_id) {
      return NextResponse.json({
        has_budget: false,
        unlimited: true,
        message: "User does not belong to a company. No budget restrictions.",
      });
    }

    // Get budget report
    const result = await getUserBudgetReport(user.userId, userDoc.company_id);

    if (!result.success) {
      return NextResponse.json(
        { error: result.error },
        { status: 400 }
      );
    }

    // If no budget set, user has unlimited access (within company credits)
    if (!result.has_budget) {
      return NextResponse.json({
        has_budget: false,
        unlimited: true,
        message: "No budget restrictions. Limited only by company credits.",
      });
    }

    return NextResponse.json(result.report);
  } catch (error) {
    if (error.message === "Authentication required") {
      return unauthorizedResponse();
    }

    console.error("GET /api/me/budget error:", error);
    return NextResponse.json(
      { error: "Failed to fetch budget" },
      { status: 500 }
    );
  }
}
