// app/api/billing/stripe/setup-intent/route.js
import { NextResponse } from "next/server";
import { connectToDatabase } from "@/lib/db/mongoose";
import User from "@/models/User";
import PaymentAccount from "@/models/PaymentAccount";
import {
  requireAuth,
  unauthorizedResponse,
} from "@/lib/auth/middleware";
import {
  apiRateLimiter,
  getClientIdentifier,
} from "@/lib/security";
import {
  createStripeCustomer,
  createSetupIntent,
} from "@/lib/payment/stripe";

/**
 * POST /api/billing/stripe/setup-intent
 * Create a Stripe SetupIntent for adding payment methods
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

    await connectToDatabase();

    // Get or create payment account
    let paymentAccount = await PaymentAccount.findOne({ userId: user.userId });

    if (!paymentAccount) {
      paymentAccount = await PaymentAccount.create({
        userId: user.userId,
      });
    }

    // Get or create Stripe customer
    let stripeCustomerId = paymentAccount.stripeCustomerId;

    if (!stripeCustomerId) {
      const userDoc = await User.findById(user.userId);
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

    // Create SetupIntent
    const setupIntentResult = await createSetupIntent(stripeCustomerId);

    if (!setupIntentResult.success) {
      return NextResponse.json(
        { error: setupIntentResult.error },
        { status: 500 }
      );
    }

    return NextResponse.json({
      clientSecret: setupIntentResult.clientSecret,
      customerId: stripeCustomerId,
    });
  } catch (error) {
    if (error.message === "Authentication required") {
      return unauthorizedResponse();
    }

    console.error("POST /api/billing/stripe/setup-intent error:", error);
    return NextResponse.json(
      { error: "Failed to create setup intent" },
      { status: 500 }
    );
  }
}
