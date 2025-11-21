// app/api/company/usage/route.js
import { NextResponse } from "next/server";
import { connectToDatabase } from "@/lib/db/mongoose";
import {
  requireManager,
  unauthorizedResponse,
  forbiddenResponse,
} from "@/lib/auth/middleware";
import {
  getCompanyUsageSummary,
  getTopConsumers,
  getUsageTrends,
} from "@/lib/billing/usage-tracking";
import {
  apiRateLimiter,
  getClientIdentifier,
} from "@/lib/security";

/**
 * GET /api/company/usage
 * Get company-wide usage statistics (manager/admin)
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
    const view = searchParams.get("view") || "summary"; // summary | top_consumers | trends
    const startDate = searchParams.get("start_date");
    const endDate = searchParams.get("end_date");
    const days = parseInt(searchParams.get("days") || "30", 10);
    const limit = parseInt(searchParams.get("limit") || "10", 10);

    if (view === "summary") {
      // Get company usage summary
      const result = await getCompanyUsageSummary(companyId, {
        startDate,
        endDate,
      });

      if (!result.success) {
        return NextResponse.json(
          { error: result.error },
          { status: 400 }
        );
      }

      return NextResponse.json({
        summary: result.summary,
        by_user: result.by_user,
        by_source: result.by_source,
        period: {
          start_date: startDate,
          end_date: endDate,
        },
      });
    } else if (view === "top_consumers") {
      // Get top consumers in company
      const result = await getTopConsumers(companyId, {
        limit,
        startDate,
        endDate,
      });

      if (!result.success) {
        return NextResponse.json(
          { error: result.error },
          { status: 400 }
        );
      }

      return NextResponse.json({
        top_consumers: result.top_consumers,
        period: {
          start_date: startDate,
          end_date: endDate,
        },
      });
    } else if (view === "trends") {
      // Get usage trends
      const result = await getUsageTrends(companyId, days);

      if (!result.success) {
        return NextResponse.json(
          { error: result.error },
          { status: 400 }
        );
      }

      return NextResponse.json({
        trends: result.trends,
        period: result.period,
      });
    } else {
      return NextResponse.json(
        { error: "Invalid view parameter. Use: summary, top_consumers, or trends" },
        { status: 400 }
      );
    }
  } catch (error) {
    if (error.message === "Authentication required") {
      return unauthorizedResponse();
    }
    if (error.message === "Manager access required") {
      return forbiddenResponse();
    }

    console.error("GET /api/company/usage error:", error);
    return NextResponse.json(
      { error: "Failed to fetch company usage" },
      { status: 500 }
    );
  }
}
