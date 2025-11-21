// app/api/admin/credits/[companyId]/route.js
import { NextResponse } from "next/server";
import { connectToDatabase } from "@/lib/db/mongoose";
import {
  requireAdmin,
  unauthorizedResponse,
  forbiddenResponse,
} from "@/lib/auth/middleware";
import {
  getCompanyCreditBalance,
  getCompanyCreditHistory,
} from "@/lib/billing/company-credits";
import {
  isValidObjectId,
  apiRateLimiter,
  getClientIdentifier,
} from "@/lib/security";

/**
 * GET /api/admin/credits/[companyId]
 * Get credit balance and history for a company (admin only)
 */
export async function GET(request, { params }) {
  try {
    const user = await requireAdmin(request);

    // Rate limiting
    const clientId = getClientIdentifier(request);
    const rateLimitResult = apiRateLimiter.check(clientId);
    if (!rateLimitResult.allowed) {
      return NextResponse.json({ error: "Too many requests" }, { status: 429 });
    }

    const { companyId } = params;

    // Validate company ID
    if (!isValidObjectId(companyId)) {
      return NextResponse.json(
        { error: "Invalid company ID" },
        { status: 400 }
      );
    }

    await connectToDatabase();

    const { searchParams } = new URL(request.url);
    const includeHistory = searchParams.get("include_history") === "true";
    const limit = parseInt(searchParams.get("limit") || "50", 10);

    // Get balance
    const balanceResult = await getCompanyCreditBalance(companyId);
    if (!balanceResult.success) {
      return NextResponse.json(
        { error: balanceResult.error },
        { status: 400 }
      );
    }

    const response = {
      company_id: companyId,
      balance: balanceResult.balance,
      lifetime: balanceResult.lifetime,
      dates: balanceResult.dates,
    };

    // Get history if requested
    if (includeHistory) {
      const historyResult = await getCompanyCreditHistory(companyId, { limit });
      if (historyResult.success) {
        response.history = {
          transactions: historyResult.transactions,
          total: historyResult.total,
        };
      }
    }

    return NextResponse.json(response);
  } catch (error) {
    if (error.message === "Authentication required") {
      return unauthorizedResponse();
    }
    if (error.message === "Admin access required") {
      return forbiddenResponse();
    }

    console.error("GET /api/admin/credits/[companyId] error:", error);
    return NextResponse.json(
      { error: "Failed to fetch company credits" },
      { status: 500 }
    );
  }
}
