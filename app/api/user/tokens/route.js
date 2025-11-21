// app/api/user/tokens/route.js
import { NextResponse } from "next/server";
import { connectToDatabase } from "@/lib/db/mongoose";
import User from "@/models/User";
import UsageRecord from "@/models/UsageRecord";
import {
  requireAuth,
  unauthorizedResponse,
} from "@/lib/auth/middleware";
import {
  apiRateLimiter,
  getClientIdentifier,
} from "@/lib/security";

/**
 * GET /api/user/tokens
 * Get current user's token balance and information
 */
export async function GET(request) {
  try {
    const authUser = await requireAuth(request);

    // Rate limiting
    const clientId = getClientIdentifier(request);
    const rateLimitResult = apiRateLimiter.check(clientId);
    if (!rateLimitResult.allowed) {
      return NextResponse.json({ error: "Too many requests" }, { status: 429 });
    }

    await connectToDatabase();

    const user = await User.findById(authUser.userId)
      .select("tokens subscription totalTokensUsed totalSpent")
      .lean();

    if (!user) {
      return NextResponse.json({ error: "User not found" }, { status: 404 });
    }

    // Get recent usage history (last 30 days)
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

    const recentUsage = await UsageRecord.find({
      userId: authUser.userId,
      createdAt: { $gte: thirtyDaysAgo },
    })
      .sort({ createdAt: -1 })
      .limit(100)
      .lean();

    // Calculate usage by day for chart
    const usageByDay = {};
    recentUsage.forEach((record) => {
      const day = record.createdAt.toISOString().split("T")[0];
      if (!usageByDay[day]) {
        usageByDay[day] = 0;
      }
      usageByDay[day] += record.tokensUsed || 0;
    });

    const chartData = Object.entries(usageByDay).map(([date, tokens]) => ({
      date,
      tokens,
    }));

    // Calculate percentage used
    const limit = user.tokens?.limit || 1000;
    const used = user.tokens?.used || 0;
    const percentageUsed = limit > 0 ? (used / limit) * 100 : 0;

    return NextResponse.json({
      balance: user.tokens?.balance || 0,
      used: user.tokens?.used || 0,
      limit: user.tokens?.limit || 0,
      resetDate: user.tokens?.resetDate || null,
      percentageUsed: Math.round(percentageUsed * 100) / 100,
      totalTokensUsed: user.totalTokensUsed || 0,
      totalSpent: user.totalSpent || 0,
      subscription: {
        plan: user.subscription?.plan || "free",
        status: user.subscription?.status || "active",
      },
      recentUsage: recentUsage.slice(0, 10), // Last 10 records
      chartData: chartData.sort((a, b) => a.date.localeCompare(b.date)),
    });
  } catch (error) {
    if (error.message === "Authentication required") {
      return unauthorizedResponse();
    }

    console.error("GET /api/user/tokens error:", error);
    return NextResponse.json(
      { error: "Failed to fetch token information" },
      { status: 500 }
    );
  }
}
