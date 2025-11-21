// app/api/company/budgets/route.js
import { NextResponse } from "next/server";
import { connectToDatabase } from "@/lib/db/mongoose";
import {
  requireManager,
  unauthorizedResponse,
  forbiddenResponse,
} from "@/lib/auth/middleware";
import {
  getCompanyBudgets,
  getCompanyBudgetStatistics,
  bulkSetBudgets,
} from "@/lib/billing/user-budgets";
import {
  apiRateLimiter,
  getClientIdentifier,
  isValidObjectId,
} from "@/lib/security";

/**
 * GET /api/company/budgets
 * Get all user budgets in company (manager/admin)
 */
export async function GET(request) {
  try {
    const user = await requireManager(request);

    // Rate limiting
    const clientId = getClientIdentifier(request);
    const rateLimitResult = apiRateLimiter.check(clientId);
    if (!rateLimitResult.allowed) {
      return NextResponse.json({ error: "Too many requests" }, { status: 429 });
    }

    const companyId = user.companyId;
    if (!companyId) {
      return NextResponse.json(
        { error: "User does not belong to a company" },
        { status: 400 }
      );
    }

    await connectToDatabase();

    const { searchParams } = new URL(request.url);
    const includeStats = searchParams.get("include_stats") === "true";

    // Get budgets
    const result = await getCompanyBudgets(companyId);

    if (!result.success) {
      return NextResponse.json(
        { error: result.error },
        { status: 400 }
      );
    }

    const response = {
      budgets: result.budgets,
      count: result.count,
    };

    // Get statistics if requested
    if (includeStats) {
      const statsResult = await getCompanyBudgetStatistics(companyId);
      if (statsResult.success) {
        response.statistics = statsResult.statistics;
      }
    }

    return NextResponse.json(response);
  } catch (error) {
    if (error.message === "Authentication required") {
      return unauthorizedResponse();
    }
    if (error.message === "Manager access required") {
      return forbiddenResponse();
    }

    console.error("GET /api/company/budgets error:", error);
    return NextResponse.json(
      { error: "Failed to fetch budgets" },
      { status: 500 }
    );
  }
}

/**
 * POST /api/company/budgets
 * Bulk set budgets for multiple users (manager/admin)
 */
export async function POST(request) {
  try {
    const user = await requireManager(request);

    // Rate limiting
    const clientId = getClientIdentifier(request);
    const rateLimitResult = apiRateLimiter.check(clientId);
    if (!rateLimitResult.allowed) {
      return NextResponse.json({ error: "Too many requests" }, { status: 429 });
    }

    const companyId = user.companyId;
    if (!companyId) {
      return NextResponse.json(
        { error: "User does not belong to a company" },
        { status: 400 }
      );
    }

    const body = await request.json();
    const { budgets } = body;

    if (!Array.isArray(budgets) || budgets.length === 0) {
      return NextResponse.json(
        { error: "Budgets array is required and cannot be empty" },
        { status: 400 }
      );
    }

    // Validate each budget entry
    for (const budget of budgets) {
      if (!budget.userId || !isValidObjectId(budget.userId)) {
        return NextResponse.json(
          { error: `Invalid user ID: ${budget.userId}` },
          { status: 400 }
        );
      }

      if (typeof budget.maxTokens !== "number" || budget.maxTokens < 0) {
        return NextResponse.json(
          { error: `Invalid maxTokens for user ${budget.userId}` },
          { status: 400 }
        );
      }
    }

    await connectToDatabase();

    const result = await bulkSetBudgets(companyId, budgets, user.userId);

    if (!result.success) {
      return NextResponse.json(
        { error: result.error },
        { status: 400 }
      );
    }

    return NextResponse.json({
      message: "Budgets updated successfully",
      results: result.results,
      summary: {
        total: result.total,
        succeeded: result.succeeded,
        failed: result.failed,
      },
    });
  } catch (error) {
    if (error.message === "Authentication required") {
      return unauthorizedResponse();
    }
    if (error.message === "Manager access required") {
      return forbiddenResponse();
    }

    console.error("POST /api/company/budgets error:", error);
    return NextResponse.json(
      { error: "Failed to set budgets" },
      { status: 500 }
    );
  }
}
