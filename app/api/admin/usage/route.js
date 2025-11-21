// app/api/admin/usage/route.js
import { NextResponse } from "next/server";
import { connectToDatabase } from "@/lib/db/mongoose";
import {
  requireAdmin,
  unauthorizedResponse,
  forbiddenResponse,
} from "@/lib/auth/middleware";
import {
  getUsageRecords,
  getUsageTrends,
} from "@/lib/billing/usage-tracking";
import {
  isValidObjectId,
  apiRateLimiter,
  getClientIdentifier,
} from "@/lib/security";
import UsageRecord from "@/models/UsageRecord";

/**
 * GET /api/admin/usage
 * Get platform-wide usage statistics (admin only)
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
    const view = searchParams.get("view") || "summary"; // summary | records | trends
    const companyId = searchParams.get("company_id");
    const userId = searchParams.get("user_id");
    const startDate = searchParams.get("start_date");
    const endDate = searchParams.get("end_date");
    const limit = parseInt(searchParams.get("limit") || "50", 10);
    const page = parseInt(searchParams.get("page") || "1", 10);

    // Validate IDs if provided
    if (companyId && !isValidObjectId(companyId)) {
      return NextResponse.json(
        { error: "Invalid company ID" },
        { status: 400 }
      );
    }

    if (userId && !isValidObjectId(userId)) {
      return NextResponse.json(
        { error: "Invalid user ID" },
        { status: 400 }
      );
    }

    if (view === "summary") {
      // Build query
      const query = {};
      if (companyId) query.company_id = companyId;
      if (userId) query.userId = userId;
      if (startDate || endDate) {
        query.createdAt = {};
        if (startDate) query.createdAt.$gte = new Date(startDate);
        if (endDate) query.createdAt.$lte = new Date(endDate);
      } else {
        // Default to current month
        const now = new Date();
        const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
        query.createdAt = { $gte: monthStart };
      }

      // Aggregate usage
      const summary = await UsageRecord.aggregate([
        { $match: query },
        {
          $group: {
            _id: null,
            total_tokens: { $sum: "$amount" },
            total_cost: { $sum: "$totalCost" },
            total_records: { $sum: 1 },
          },
        },
      ]);

      // By company
      const byCompany = await UsageRecord.aggregate([
        { $match: query },
        {
          $group: {
            _id: "$company_id",
            tokens: { $sum: "$amount" },
            cost: { $sum: "$totalCost" },
            count: { $sum: 1 },
          },
        },
        { $sort: { tokens: -1 } },
        { $limit: 10 },
      ]);

      // By source
      const bySource = await UsageRecord.aggregate([
        { $match: query },
        {
          $group: {
            _id: "$source",
            tokens: { $sum: "$amount" },
            cost: { $sum: "$totalCost" },
            count: { $sum: 1 },
          },
        },
        { $sort: { tokens: -1 } },
      ]);

      return NextResponse.json({
        summary: summary[0] || { total_tokens: 0, total_cost: 0, total_records: 0 },
        by_company: byCompany,
        by_source: bySource,
        filters: {
          company_id: companyId,
          user_id: userId,
          start_date: startDate,
          end_date: endDate,
        },
      });
    } else if (view === "records") {
      // Get detailed records
      const result = await getUsageRecords(
        {
          companyId,
          userId,
          startDate,
          endDate,
        },
        {
          limit,
          skip: (page - 1) * limit,
        }
      );

      if (!result.success) {
        return NextResponse.json({ error: result.error }, { status: 400 });
      }

      return NextResponse.json({
        records: result.records,
        pagination: {
          total: result.total,
          page: result.page,
          pages: result.pages,
          limit,
        },
      });
    } else if (view === "trends") {
      // Get usage trends
      const days = parseInt(searchParams.get("days") || "30", 10);

      const result = await getUsageTrends(companyId, days);

      if (!result.success) {
        return NextResponse.json({ error: result.error }, { status: 400 });
      }

      return NextResponse.json({
        trends: result.trends,
        period: result.period,
      });
    } else {
      return NextResponse.json(
        { error: "Invalid view parameter. Use: summary, records, or trends" },
        { status: 400 }
      );
    }
  } catch (error) {
    if (error.message === "Authentication required") {
      return unauthorizedResponse();
    }
    if (error.message === "Admin access required") {
      return forbiddenResponse();
    }

    console.error("GET /api/admin/usage error:", error);
    return NextResponse.json(
      { error: "Failed to fetch usage data" },
      { status: 500 }
    );
  }
}
