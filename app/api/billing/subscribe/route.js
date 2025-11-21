// app/api/billing/subscribe/route.js
import { NextResponse } from "next/server";
import { connectToDatabase } from "@/lib/db/mongoose";
import User from "@/models/User";
import Plan from "@/models/Plan";
import PaymentAccount from "@/models/PaymentAccount";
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
import {
  createStripeCustomer,
  createSubscription as createStripeSubscription,
} from "@/lib/payment/stripe";
import {
  createPayPalSubscription,
} from "@/lib/payment/paypal";

/**
 * POST /api/billing/subscribe
 * Create a new subscription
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
    const { planId, provider, billingCycle, coupon } = body;

    // Validate input
    if (!planId) {
      return NextResponse.json(
        { error: "Plan ID is required" },
        { status: 400 }
      );
    }

    if (!provider || !["stripe", "paypal"].includes(provider)) {
      return NextResponse.json(
        { error: "Valid provider (stripe or paypal) is required" },
        { status: 400 }
      );
    }

    if (!billingCycle || !["monthly", "yearly"].includes(billingCycle)) {
      return NextResponse.json(
        { error: "Valid billing cycle (monthly or yearly) is required" },
        { status: 400 }
      );
    }

    await connectToDatabase();

    // Get plan
    const plan = await Plan.findById(planId);
    if (!plan || !plan.active) {
      return NextResponse.json(
        { error: "Plan not found or inactive" },
        { status: 404 }
      );
    }

    // Get user
    const userDoc = await User.findById(user.userId);
    if (!userDoc) {
      return NextResponse.json({ error: "User not found" }, { status: 404 });
    }

    // Check if user already has an active subscription
    const existingSubscription = await UserSubscription.findOne({
      userId: user.userId,
      status: { $in: ["active", "trialing"] },
    });

    if (existingSubscription) {
      return NextResponse.json(
        { error: "You already have an active subscription" },
        { status: 400 }
      );
    }

    // Get or create payment account
    let paymentAccount = await PaymentAccount.findOne({ userId: user.userId });
    if (!paymentAccount) {
      paymentAccount = await PaymentAccount.create({ userId: user.userId });
    }

    let subscriptionResult;

    if (provider === "stripe") {
      // Stripe subscription
      let stripeCustomerId = paymentAccount.stripeCustomerId;

      // Create Stripe customer if needed
      if (!stripeCustomerId) {
        const customerResult = await createStripeCustomer(userDoc, {
          name: userDoc.name,
          address: userDoc.billing?.address,
          phone: userDoc.phone,
        });

        if (!customerResult.success) {
          return NextResponse.json(
            { error: customerResult.error },
            { status: 500 }
          );
        }

        stripeCustomerId = customerResult.customerId;
        paymentAccount.stripeCustomerId = stripeCustomerId;
        await paymentAccount.save();
      }

      // Get Stripe price ID
      const stripePriceId =
        billingCycle === "monthly"
          ? plan.stripePriceIdMonthly
          : plan.stripePriceIdYearly;

      if (!stripePriceId) {
        return NextResponse.json(
          { error: "Plan not configured for Stripe" },
          { status: 400 }
        );
      }

      // Create Stripe subscription
      subscriptionResult = await createStripeSubscription(
        stripeCustomerId,
        stripePriceId,
        {
          trialDays: plan.trialDays,
          coupon,
          metadata: {
            userId: user.userId,
            planId: plan._id.toString(),
          },
        }
      );

      if (!subscriptionResult.success) {
        return NextResponse.json(
          { error: subscriptionResult.error },
          { status: 500 }
        );
      }

      // Save subscription to database
      const subscription = subscriptionResult.subscription;
      const amount =
        billingCycle === "monthly" ? plan.priceMonthly : plan.priceYearly;

      const userSubscription = await UserSubscription.create({
        userId: user.userId,
        planId: plan._id,
        provider: "stripe",
        providerSubscriptionId: subscription.id,
        providerCustomerId: stripeCustomerId,
        status: subscription.status,
        billingCycle,
        currentPeriodStart: new Date(subscription.current_period_start * 1000),
        currentPeriodEnd: new Date(subscription.current_period_end * 1000),
        trialStart: subscription.trial_start
          ? new Date(subscription.trial_start * 1000)
          : null,
        trialEnd: subscription.trial_end
          ? new Date(subscription.trial_end * 1000)
          : null,
        amount,
        currency: plan.currency,
      });

      // Update payment account
      paymentAccount.stripeSubscriptionId = subscription.id;
      await paymentAccount.save();

      logSecurityEvent("SUBSCRIPTION_CREATED", {
        userId: user.userId,
        planId: plan._id,
        provider: "stripe",
        subscriptionId: subscription.id,
      });

      return NextResponse.json({
        message: "Subscription created successfully",
        subscription: userSubscription,
        clientSecret: subscriptionResult.clientSecret,
        requiresAction: subscription.status === "incomplete",
      });
    } else if (provider === "paypal") {
      // PayPal subscription
      const paypalPlanId =
        billingCycle === "monthly"
          ? plan.paypalPlanIdMonthly
          : plan.paypalPlanIdYearly;

      if (!paypalPlanId) {
        return NextResponse.json(
          { error: "Plan not configured for PayPal" },
          { status: 400 }
        );
      }

      // Create PayPal subscription
      subscriptionResult = await createPayPalSubscription(paypalPlanId, {
        email: userDoc.email,
        name: userDoc.name,
        customId: user.userId,
        returnUrl: `${process.env.NEXT_PUBLIC_APP_URL}/billing/paypal/success`,
        cancelUrl: `${process.env.NEXT_PUBLIC_APP_URL}/billing/paypal/cancel`,
      });

      if (!subscriptionResult.success) {
        return NextResponse.json(
          { error: subscriptionResult.error },
          { status: 500 }
        );
      }

      // Save subscription to database (status will be updated via webhook)
      const amount =
        billingCycle === "monthly" ? plan.priceMonthly : plan.priceYearly;

      const userSubscription = await UserSubscription.create({
        userId: user.userId,
        planId: plan._id,
        provider: "paypal",
        providerSubscriptionId: subscriptionResult.subscriptionId,
        status: "incomplete", // Will be updated when user approves
        billingCycle,
        currentPeriodStart: new Date(),
        currentPeriodEnd: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000), // Temp
        amount,
        currency: plan.currency,
      });

      // Update payment account
      paymentAccount.paypalSubscriptionId = subscriptionResult.subscriptionId;
      await paymentAccount.save();

      logSecurityEvent("SUBSCRIPTION_CREATED", {
        userId: user.userId,
        planId: plan._id,
        provider: "paypal",
        subscriptionId: subscriptionResult.subscriptionId,
      });

      return NextResponse.json({
        message: "Subscription created, approval required",
        subscription: userSubscription,
        approvalUrl: subscriptionResult.approvalUrl,
        requiresAction: true,
      });
    }
  } catch (error) {
    if (error.message === "Authentication required") {
      return unauthorizedResponse();
    }

    console.error("POST /api/billing/subscribe error:", error);
    return NextResponse.json(
      { error: "Failed to create subscription" },
      { status: 500 }
    );
  }
}
