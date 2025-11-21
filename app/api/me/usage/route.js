// app/api/me/usage/route.js
import { NextResponse } from "next/server";
import { connectToDatabase } from "@/lib/db/mongoose";
import {
  requireAuth,
  unauthorizedResponse,
} from "@/lib/auth/middleware";
import { getUserUsageSummary } from "@/lib/billing/usage-tracking";
import {
  apiRateLimiter,
  getClientIdentifier,
} from "@/lib/security";

/**
 * GET /api/me/usage
 * Get current user's usage statistics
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

    const { searchParams } = new URL(request.url);
    const startDate = searchParams.get("start_date");
    const endDate = searchParams.get("end_date");
    const metric = searchParams.get("metric") || "tokens";

    // Get usage summary
    const result = await getUserUsageSummary(user.userId, {
      startDate,
      endDate,
      metric,
    });

    if (!result.success) {
      return NextResponse.json(
        { error: result.error },
        { status: 400 }
      );
    }

    return NextResponse.json({
      summary: result.summary,
      by_source: result.by_source,
      period: {
        start_date: startDate,
        end_date: endDate,
        metric,
      },
    });
  } catch (error) {
    if (error.message === "Authentication required") {
      return unauthorizedResponse();
    }

    console.error("GET /api/me/usage error:", error);
    return NextResponse.json(
      { error: "Failed to fetch usage data" },
      { status: 500 }
    );
  }
}
