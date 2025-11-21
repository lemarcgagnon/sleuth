// app/api/webhooks/stripe/route.js
/**
 * Stripe Webhook Handler
 * CRITICAL: This endpoint handles real payment events
 * - Always verify webhook signatures
 * - Handle events idempotently (events may be delivered multiple times)
 * - Return 200 quickly to acknowledge receipt
 */

import { NextResponse } from "next/server";
import { headers } from "next/headers";
import { connectToDatabase } from "@/lib/db/mongoose";
import User from "@/models/User";
import UserSubscription from "@/models/UserSubscription";
import Invoice from "@/models/Invoice";
import Payment from "@/models/Payment";
import PaymentAccount from "@/models/PaymentAccount";
import { verifyWebhookSignature } from "@/lib/payment/stripe";

export async function POST(request) {
  try {
    // Get raw body for signature verification
    const body = await request.text();
    const headersList = await headers();
    const signature = headersList.get("stripe-signature");

    if (!signature) {
      console.error("Stripe webhook: Missing signature");
      return NextResponse.json(
        { error: "Missing signature" },
        { status: 400 }
      );
    }

    // Verify webhook signature
    const verificationResult = verifyWebhookSignature(body, signature);

    if (!verificationResult.success) {
      console.error("Stripe webhook: Signature verification failed");
      return NextResponse.json(
        { error: "Invalid signature" },
        { status: 401 }
      );
    }

    const event = verificationResult.event;

    console.log(`Stripe webhook received: ${event.type}`);

    await connectToDatabase();

    // Handle event based on type
    switch (event.type) {
      case "customer.subscription.created":
      case "customer.subscription.updated":
        await handleSubscriptionUpdate(event.data.object);
        break;

      case "customer.subscription.deleted":
        await handleSubscriptionDeleted(event.data.object);
        break;

      case "invoice.paid":
        await handleInvoicePaid(event.data.object);
        break;

      case "invoice.payment_failed":
        await handleInvoicePaymentFailed(event.data.object);
        break;

      case "invoice.created":
        await handleInvoiceCreated(event.data.object);
        break;

      case "payment_intent.succeeded":
        await handlePaymentSucceeded(event.data.object);
        break;

      case "payment_intent.payment_failed":
        await handlePaymentFailed(event.data.object);
        break;

      default:
        console.log(`Unhandled Stripe event type: ${event.type}`);
    }

    // Always return 200 to acknowledge receipt
    return NextResponse.json({ received: true });
  } catch (error) {
    console.error("Stripe webhook error:", error);
    // Still return 200 to prevent retries if it's our processing error
    return NextResponse.json({ received: true, error: error.message });
  }
}

/**
 * Handle subscription creation/update
 */
async function handleSubscriptionUpdate(subscription) {
  try {
    const userId = subscription.metadata?.userId;

    if (!userId) {
      console.error("Stripe webhook: No userId in subscription metadata");
      return;
    }

    // Map Stripe status to our status
    const statusMap = {
      incomplete: "incomplete",
      incomplete_expired: "incomplete_expired",
      trialing: "trialing",
      active: "active",
      past_due: "past_due",
      canceled: "canceled",
      unpaid: "unpaid",
    };

    const status = statusMap[subscription.status] || "active";

    // Update or create subscription
    await UserSubscription.findOneAndUpdate(
      {
        providerSubscriptionId: subscription.id,
      },
      {
        $set: {
          status,
          currentPeriodStart: new Date(subscription.current_period_start * 1000),
          currentPeriodEnd: new Date(subscription.current_period_end * 1000),
          trialStart: subscription.trial_start
            ? new Date(subscription.trial_start * 1000)
            : null,
          trialEnd: subscription.trial_end
            ? new Date(subscription.trial_end * 1000)
            : null,
          cancelAtPeriodEnd: subscription.cancel_at_period_end,
          canceledAt: subscription.canceled_at
            ? new Date(subscription.canceled_at * 1000)
            : null,
        },
      },
      { upsert: false }
    );

    // Update user's subscription status
    if (status === "active" || status === "trialing") {
      await User.findByIdAndUpdate(userId, {
        "subscription.status": "active",
      });
    }

    console.log(`Stripe: Updated subscription ${subscription.id}`);
  } catch (error) {
    console.error("Stripe: Failed to handle subscription update:", error);
  }
}

/**
 * Handle subscription deletion
 */
async function handleSubscriptionDeleted(subscription) {
  try {
    await UserSubscription.findOneAndUpdate(
      { providerSubscriptionId: subscription.id },
      {
        $set: {
          status: "canceled",
          canceledAt: new Date(),
        },
      }
    );

    console.log(`Stripe: Deleted subscription ${subscription.id}`);
  } catch (error) {
    console.error("Stripe: Failed to handle subscription deletion:", error);
  }
}

/**
 * Handle invoice paid
 */
async function handleInvoicePaid(stripeInvoice) {
  try {
    const userId = stripeInvoice.metadata?.userId || stripeInvoice.customer_metadata?.userId;

    // Create or update invoice
    const invoiceData = {
      userId,
      provider: "stripe",
      providerInvoiceId: stripeInvoice.id,
      status: "paid",
      subtotalAmount: stripeInvoice.subtotal / 100,
      taxAmount: (stripeInvoice.tax || 0) / 100,
      totalAmount: stripeInvoice.total / 100,
      amountPaid: stripeInvoice.amount_paid / 100,
      amountRemaining: stripeInvoice.amount_remaining / 100,
      currency: stripeInvoice.currency.toUpperCase(),
      periodStart: new Date(stripeInvoice.period_start * 1000),
      periodEnd: new Date(stripeInvoice.period_end * 1000),
      issuedAt: new Date(stripeInvoice.created * 1000),
      paidAt: new Date(),
      lineItems: stripeInvoice.lines.data.map((line) => ({
        description: line.description || "Subscription",
        quantity: line.quantity || 1,
        unitPrice: line.price?.unit_amount ? line.price.unit_amount / 100 : 0,
        amount: line.amount / 100,
      })),
    };

    if (stripeInvoice.subscription) {
      const subscription = await UserSubscription.findOne({
        providerSubscriptionId: stripeInvoice.subscription,
      });
      if (subscription) {
        invoiceData.subscriptionId = subscription._id;
      }
    }

    await Invoice.findOneAndUpdate(
      { providerInvoiceId: stripeInvoice.id },
      invoiceData,
      { upsert: true, new: true }
    );

    // Create payment record
    if (stripeInvoice.charge) {
      await Payment.findOneAndUpdate(
        { providerPaymentId: stripeInvoice.charge },
        {
          userId,
          provider: "stripe",
          providerPaymentId: stripeInvoice.charge,
          status: "succeeded",
          amount: stripeInvoice.amount_paid / 100,
          currency: stripeInvoice.currency.toUpperCase(),
          paidAt: new Date(),
        },
        { upsert: true }
      );
    }

    // Update payment account
    if (userId) {
      await PaymentAccount.findOneAndUpdate(
        { userId },
        {
          $set: {
            lastPaymentAt: new Date(),
            lastPaymentProvider: "stripe",
            lastPaymentAmount: stripeInvoice.amount_paid / 100,
            lastPaymentCurrency: stripeInvoice.currency.toUpperCase(),
          },
        }
      );
    }

    console.log(`Stripe: Invoice ${stripeInvoice.id} marked as paid`);
  } catch (error) {
    console.error("Stripe: Failed to handle invoice paid:", error);
  }
}

/**
 * Handle invoice payment failed
 */
async function handleInvoicePaymentFailed(stripeInvoice) {
  try {
    await Invoice.findOneAndUpdate(
      { providerInvoiceId: stripeInvoice.id },
      {
        $set: {
          status: "open",
          amountRemaining: stripeInvoice.amount_remaining / 100,
        },
      }
    );

    // Update subscription status if related
    if (stripeInvoice.subscription) {
      await UserSubscription.findOneAndUpdate(
        { providerSubscriptionId: stripeInvoice.subscription },
        {
          $set: {
            status: "past_due",
          },
        }
      );
    }

    console.log(`Stripe: Invoice ${stripeInvoice.id} payment failed`);
  } catch (error) {
    console.error("Stripe: Failed to handle invoice payment failed:", error);
  }
}

/**
 * Handle invoice created
 */
async function handleInvoiceCreated(stripeInvoice) {
  try {
    const userId = stripeInvoice.metadata?.userId;

    const invoiceData = {
      userId,
      provider: "stripe",
      providerInvoiceId: stripeInvoice.id,
      status: "open",
      subtotalAmount: stripeInvoice.subtotal / 100,
      taxAmount: (stripeInvoice.tax || 0) / 100,
      totalAmount: stripeInvoice.total / 100,
      amountPaid: 0,
      amountRemaining: stripeInvoice.amount_remaining / 100,
      currency: stripeInvoice.currency.toUpperCase(),
      periodStart: new Date(stripeInvoice.period_start * 1000),
      periodEnd: new Date(stripeInvoice.period_end * 1000),
      issuedAt: new Date(stripeInvoice.created * 1000),
      dueAt: stripeInvoice.due_date
        ? new Date(stripeInvoice.due_date * 1000)
        : null,
      lineItems: stripeInvoice.lines.data.map((line) => ({
        description: line.description || "Subscription",
        quantity: line.quantity || 1,
        unitPrice: line.price?.unit_amount ? line.price.unit_amount / 100 : 0,
        amount: line.amount / 100,
      })),
    };

    if (stripeInvoice.subscription) {
      const subscription = await UserSubscription.findOne({
        providerSubscriptionId: stripeInvoice.subscription,
      });
      if (subscription) {
        invoiceData.subscriptionId = subscription._id;
      }
    }

    await Invoice.findOneAndUpdate(
      { providerInvoiceId: stripeInvoice.id },
      invoiceData,
      { upsert: true, new: true }
    );

    console.log(`Stripe: Invoice ${stripeInvoice.id} created`);
  } catch (error) {
    console.error("Stripe: Failed to handle invoice created:", error);
  }
}

/**
 * Handle payment succeeded
 */
async function handlePaymentSucceeded(paymentIntent) {
  try {
    const userId = paymentIntent.metadata?.userId;

    await Payment.findOneAndUpdate(
      { providerPaymentId: paymentIntent.id },
      {
        userId,
        provider: "stripe",
        providerPaymentId: paymentIntent.id,
        status: "succeeded",
        amount: paymentIntent.amount / 100,
        currency: paymentIntent.currency.toUpperCase(),
        paidAt: new Date(),
      },
      { upsert: true }
    );

    console.log(`Stripe: Payment ${paymentIntent.id} succeeded`);
  } catch (error) {
    console.error("Stripe: Failed to handle payment succeeded:", error);
  }
}

/**
 * Handle payment failed
 */
async function handlePaymentFailed(paymentIntent) {
  try {
    await Payment.findOneAndUpdate(
      { providerPaymentId: paymentIntent.id },
      {
        $set: {
          status: "failed",
          failureCode: paymentIntent.last_payment_error?.code,
          failureMessage: paymentIntent.last_payment_error?.message,
        },
      }
    );

    console.log(`Stripe: Payment ${paymentIntent.id} failed`);
  } catch (error) {
    console.error("Stripe: Failed to handle payment failed:", error);
  }
}
