// app/api/billing/usage/route.js
import { NextResponse } from "next/server";
import { connectToDatabase } from "@/lib/db/mongoose";
import {
  requireAuth,
  unauthorizedResponse,
} from "@/lib/auth/middleware";
import {
  apiRateLimiter,
  getClientIdentifier,
} from "@/lib/security";
import {
  getCurrentPeriodUsage,
  getUserUsageSummary,
} from "@/lib/billing/usage";

/**
 * GET /api/billing/usage
 * Get user's usage for current billing period or specified period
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

    const { searchParams } = new URL(request.url);
    const startDate = searchParams.get("startDate");
    const endDate = searchParams.get("endDate");
    const metric = searchParams.get("metric");

    await connectToDatabase();

    let usageResult;

    if (startDate && endDate) {
      // Get usage for specific period
      usageResult = await getUserUsageSummary(
        user.userId,
        new Date(startDate),
        new Date(endDate),
        metric
      );
    } else {
      // Get current period usage
      usageResult = await getCurrentPeriodUsage(user.userId);
    }

    if (!usageResult.success) {
      return NextResponse.json(
        { error: usageResult.error },
        { status: usageResult.error === "No active subscription found" ? 404 : 500 }
      );
    }

    return NextResponse.json(usageResult.summary);
  } catch (error) {
    if (error.message === "Authentication required") {
      return unauthorizedResponse();
    }

    console.error("GET /api/billing/usage error:", error);
    return NextResponse.json(
      { error: "Failed to fetch usage" },
      { status: 500 }
    );
  }
}
