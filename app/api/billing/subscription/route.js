// app/api/billing/subscription/route.js
import { NextResponse } from "next/server";
import { connectToDatabase } from "@/lib/db/mongoose";
import UserSubscription from "@/models/UserSubscription";
import Plan from "@/models/Plan";
import {
  requireAuth,
  unauthorizedResponse,
} from "@/lib/auth/middleware";
import {
  apiRateLimiter,
  getClientIdentifier,
} from "@/lib/security";

/**
 * GET /api/billing/subscription
 * Get user's current subscription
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

    const subscription = await UserSubscription.findOne({
      userId: user.userId,
    })
      .sort({ createdAt: -1 })
      .populate("planId")
      .lean();

    if (!subscription) {
      return NextResponse.json({
        subscription: null,
        hasSubscription: false,
      });
    }

    return NextResponse.json({
      subscription,
      hasSubscription: true,
      isActive: ["active", "trialing"].includes(subscription.status),
    });
  } catch (error) {
    if (error.message === "Authentication required") {
      return unauthorizedResponse();
    }

    console.error("GET /api/billing/subscription error:", error);
    return NextResponse.json(
      { error: "Failed to fetch subscription" },
      { status: 500 }
    );
  }
}
