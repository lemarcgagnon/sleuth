// app/api/billing/subscription/cancel/route.js
import { NextResponse } from "next/server";
import { connectToDatabase } from "@/lib/db/mongoose";
import UserSubscription from "@/models/UserSubscription";
import {
  requireAuth,
  unauthorizedResponse,
} from "@/lib/auth/middleware";
import {
  apiRateLimiter,
  getClientIdentifier,
  logSecurityEvent,
} from "@/lib/security";
import { cancelSubscription as cancelStripeSubscription } from "@/lib/payment/stripe";
import { cancelPayPalSubscription } from "@/lib/payment/paypal";

/**
 * POST /api/billing/subscription/cancel
 * Cancel user's subscription
 */
export async function POST(request) {
  try {
    const user = await requireAuth(request);

    // Rate limiting
    const clientId = getClientIdentifier(request);
    const rateLimitResult = apiRateLimiter.check(clientId);
    if (!rateLimitResult.allowed) {
      return NextResponse.json({ error: "Too many requests" }, { status: 429 });
    }

    const body = await request.json();
    const { immediate, reason } = body;

    await connectToDatabase();

    // Get active subscription
    const subscription = await UserSubscription.findOne({
      userId: user.userId,
      status: { $in: ["active", "trialing"] },
    });

    if (!subscription) {
      return NextResponse.json(
        { error: "No active subscription found" },
        { status: 404 }
      );
    }

    let cancelResult;

    if (subscription.provider === "stripe") {
      // Cancel Stripe subscription
      cancelResult = await cancelStripeSubscription(
        subscription.providerSubscriptionId,
        !immediate // atPeriodEnd
      );

      if (!cancelResult.success) {
        return NextResponse.json(
          { error: cancelResult.error },
          { status: 500 }
        );
      }

      // Update local subscription
      if (immediate) {
        subscription.status = "canceled";
        subscription.canceledAt = new Date();
      } else {
        subscription.cancelAtPeriodEnd = true;
        subscription.canceledAt = new Date();
      }
    } else if (subscription.provider === "paypal") {
      // Cancel PayPal subscription
      cancelResult = await cancelPayPalSubscription(
        subscription.providerSubscriptionId,
        reason || "User requested cancellation"
      );

      if (!cancelResult.success) {
        return NextResponse.json(
          { error: cancelResult.error },
          { status: 500 }
        );
      }

      // PayPal cancels immediately
      subscription.status = "canceled";
      subscription.canceledAt = new Date();
    }

    if (reason) {
      subscription.cancelReason = reason;
    }

    await subscription.save();

    logSecurityEvent("SUBSCRIPTION_CANCELED", {
      userId: user.userId,
      subscriptionId: subscription._id,
      provider: subscription.provider,
      immediate,
      reason,
    });

    return NextResponse.json({
      message: immediate
        ? "Subscription canceled immediately"
        : "Subscription will cancel at period end",
      subscription,
      canceledAt: subscription.canceledAt,
      endsAt: immediate ? new Date() : subscription.currentPeriodEnd,
    });
  } catch (error) {
    if (error.message === "Authentication required") {
      return unauthorizedResponse();
    }

    console.error("POST /api/billing/subscription/cancel error:", error);
    return NextResponse.json(
      { error: "Failed to cancel subscription" },
      { status: 500 }
    );
  }
}
