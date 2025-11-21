// app/api/admin/credits/route.js
import { NextResponse } from "next/server";
import { connectToDatabase } from "@/lib/db/mongoose";
import {
  requireAdmin,
  unauthorizedResponse,
  forbiddenResponse,
} from "@/lib/auth/middleware";
import CompanyCreditAccount from "@/models/CompanyCreditAccount";
import {
  getLowBalanceCompanies,
} from "@/lib/billing/company-credits";
import {
  isValidObjectId,
  apiRateLimiter,
  getClientIdentifier,
} from "@/lib/security";

/**
 * GET /api/admin/credits
 * Get all company credit accounts or low balance companies (admin only)
 */
export async function GET(request) {
  try {
    const user = await requireAdmin(request);

    // Rate limiting
    const clientId = getClientIdentifier(request);
    const rateLimitResult = apiRateLimiter.check(clientId);
    if (!rateLimitResult.allowed) {
      return NextResponse.json({ error: "Too many requests" }, { status: 429 });
    }

    await connectToDatabase();

    const { searchParams } = new URL(request.url);
    const filter = searchParams.get("filter"); // "low_balance" | "all"
    const threshold = parseInt(searchParams.get("threshold") || "5000", 10);

    if (filter === "low_balance") {
      const result = await getLowBalanceCompanies(threshold);

      if (!result.success) {
        return NextResponse.json({ error: result.error }, { status: 400 });
      }

      return NextResponse.json({
        companies: result.companies,
        count: result.count,
        threshold,
      });
    }

    // Get all company credit accounts
    const accounts = await CompanyCreditAccount.find()
      .populate("company_id", "name slug status plan")
      .sort({ remaining_credits: 1 })
      .lean();

    // Calculate statistics
    const stats = await CompanyCreditAccount.getStatistics();

    return NextResponse.json({
      accounts,
      statistics: stats,
    });
  } catch (error) {
    if (error.message === "Authentication required") {
      return unauthorizedResponse();
    }
    if (error.message === "Admin access required") {
      return forbiddenResponse();
    }

    console.error("GET /api/admin/credits error:", error);
    return NextResponse.json(
      { error: "Failed to fetch credit accounts" },
      { status: 500 }
    );
  }
}
