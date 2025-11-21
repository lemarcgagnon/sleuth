// app/api/company/credits/route.js
import { NextResponse } from "next/server";
import { connectToDatabase } from "@/lib/db/mongoose";
import {
  requireManager,
  unauthorizedResponse,
  forbiddenResponse,
} from "@/lib/auth/middleware";
import {
  getCompanyCreditBalance,
  getCompanyCreditHistory,
} from "@/lib/billing/company-credits";
import {
  apiRateLimiter,
  getClientIdentifier,
} from "@/lib/security";

/**
 * GET /api/company/credits
 * Get company credit balance and history (manager/admin)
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
    const includeHistory = searchParams.get("include_history") === "true";
    const limit = parseInt(searchParams.get("limit") || "50", 10);
    const page = parseInt(searchParams.get("page") || "1", 10);

    // Get balance
    const balanceResult = await getCompanyCreditBalance(companyId);
    if (!balanceResult.success) {
      return NextResponse.json(
        { error: balanceResult.error },
        { status: 400 }
      );
    }

    const response = {
      balance: balanceResult.balance,
      lifetime: balanceResult.lifetime,
      dates: balanceResult.dates,
    };

    // Get history if requested
    if (includeHistory) {
      const historyResult = await getCompanyCreditHistory(companyId, {
        limit,
        skip: (page - 1) * limit,
      });

      if (historyResult.success) {
        response.history = {
          transactions: historyResult.transactions,
          pagination: {
            total: historyResult.total,
            page: historyResult.page,
            pages: historyResult.pages,
            limit,
          },
        };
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

    console.error("GET /api/company/credits error:", error);
    return NextResponse.json(
      { error: "Failed to fetch company credits" },
      { status: 500 }
    );
  }
}
