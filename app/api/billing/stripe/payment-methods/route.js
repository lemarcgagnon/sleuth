// app/api/billing/stripe/payment-methods/route.js
import { NextResponse } from "next/server";
import { connectToDatabase } from "@/lib/db/mongoose";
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
  listPaymentMethods,
  detachPaymentMethod,
  attachPaymentMethod,
} from "@/lib/payment/stripe";

/**
 * GET /api/billing/stripe/payment-methods
 * List user's payment methods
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

    const paymentAccount = await PaymentAccount.findOne({
      userId: user.userId,
    });

    if (!paymentAccount || !paymentAccount.stripeCustomerId) {
      return NextResponse.json({
        paymentMethods: [],
        defaultPaymentMethodId: null,
      });
    }

    // Get payment methods from Stripe
    const result = await listPaymentMethods(paymentAccount.stripeCustomerId);

    if (!result.success) {
      return NextResponse.json({ error: result.error }, { status: 500 });
    }

    // Format payment methods (never expose sensitive data)
    const formattedMethods = result.paymentMethods.map((pm) => ({
      id: pm.id,
      type: pm.type,
      card: pm.card
        ? {
            brand: pm.card.brand,
            last4: pm.card.last4,
            expMonth: pm.card.exp_month,
            expYear: pm.card.exp_year,
          }
        : null,
      isDefault: pm.id === paymentAccount.stripeDefaultPaymentMethodId,
    }));

    return NextResponse.json({
      paymentMethods: formattedMethods,
      defaultPaymentMethodId: paymentAccount.stripeDefaultPaymentMethodId,
    });
  } catch (error) {
    if (error.message === "Authentication required") {
      return unauthorizedResponse();
    }

    console.error("GET /api/billing/stripe/payment-methods error:", error);
    return NextResponse.json(
      { error: "Failed to fetch payment methods" },
      { status: 500 }
    );
  }
}

/**
 * POST /api/billing/stripe/payment-methods
 * Attach a payment method to customer (after successful SetupIntent)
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

    const { paymentMethodId } = await request.json();

    if (!paymentMethodId) {
      return NextResponse.json(
        { error: "Payment method ID is required" },
        { status: 400 }
      );
    }

    await connectToDatabase();

    const paymentAccount = await PaymentAccount.findOne({
      userId: user.userId,
    });

    if (!paymentAccount || !paymentAccount.stripeCustomerId) {
      return NextResponse.json(
        { error: "Stripe customer not found" },
        { status: 404 }
      );
    }

    // Attach payment method
    const result = await attachPaymentMethod(
      paymentMethodId,
      paymentAccount.stripeCustomerId
    );

    if (!result.success) {
      return NextResponse.json({ error: result.error }, { status: 500 });
    }

    // Update payment account
    paymentAccount.stripeDefaultPaymentMethodId = paymentMethodId;
    paymentAccount.defaultPaymentProvider = "stripe";
    await paymentAccount.save();

    return NextResponse.json({
      message: "Payment method added successfully",
      paymentMethodId,
    });
  } catch (error) {
    if (error.message === "Authentication required") {
      return unauthorizedResponse();
    }

    console.error("POST /api/billing/stripe/payment-methods error:", error);
    return NextResponse.json(
      { error: "Failed to add payment method" },
      { status: 500 }
    );
  }
}

/**
 * DELETE /api/billing/stripe/payment-methods
 * Remove a payment method
 */
export async function DELETE(request) {
  try {
    const user = await requireAuth(request);

    // Rate limiting
    const clientId = getClientIdentifier(request);
    const rateLimitResult = apiRateLimiter.check(clientId);
    if (!rateLimitResult.allowed) {
      return NextResponse.json({ error: "Too many requests" }, { status: 429 });
    }

    const { searchParams } = new URL(request.url);
    const paymentMethodId = searchParams.get("id");

    if (!paymentMethodId) {
      return NextResponse.json(
        { error: "Payment method ID is required" },
        { status: 400 }
      );
    }

    await connectToDatabase();

    const paymentAccount = await PaymentAccount.findOne({
      userId: user.userId,
    });

    if (!paymentAccount) {
      return NextResponse.json(
        { error: "Payment account not found" },
        { status: 404 }
      );
    }

    // Detach payment method
    const result = await detachPaymentMethod(paymentMethodId);

    if (!result.success) {
      return NextResponse.json({ error: result.error }, { status: 500 });
    }

    // Clear default if this was the default payment method
    if (paymentAccount.stripeDefaultPaymentMethodId === paymentMethodId) {
      paymentAccount.stripeDefaultPaymentMethodId = null;
      await paymentAccount.save();
    }

    return NextResponse.json({
      message: "Payment method removed successfully",
    });
  } catch (error) {
    if (error.message === "Authentication required") {
      return unauthorizedResponse();
    }

    console.error("DELETE /api/billing/stripe/payment-methods error:", error);
    return NextResponse.json(
      { error: "Failed to remove payment method" },
      { status: 500 }
    );
  }
}
