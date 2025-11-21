// app/api/webhooks/paypal/route.js
/**
 * PayPal Webhook Handler
 * CRITICAL: This endpoint handles real payment events
 * - Always verify webhook signatures
 * - Handle events idempotently
 * - Return 200 quickly
 */

import { NextResponse } from "next/server";
import { headers } from "next/headers";
import { connectToDatabase } from "@/lib/db/mongoose";
import UserSubscription from "@/models/UserSubscription";
import Invoice from "@/models/Invoice";
import Payment from "@/models/Payment";
import PaymentAccount from "@/models/PaymentAccount";
import { verifyPayPalWebhook, mapPayPalStatus } from "@/lib/payment/paypal";

export async function POST(request) {
  try {
    const body = await request.json();
    const headersList = await headers();

    // Verify webhook signature
    const webhookHeaders = {
      "paypal-auth-algo": headersList.get("paypal-auth-algo"),
      "paypal-cert-url": headersList.get("paypal-cert-url"),
      "paypal-transmission-id": headersList.get("paypal-transmission-id"),
      "paypal-transmission-sig": headersList.get("paypal-transmission-sig"),
      "paypal-transmission-time": headersList.get("paypal-transmission-time"),
    };

    const verificationResult = await verifyPayPalWebhook(webhookHeaders, body);

    if (!verificationResult.success) {
      console.error("PayPal webhook: Signature verification failed");
      return NextResponse.json(
        { error: "Invalid signature" },
        { status: 401 }
      );
    }

    const event = body;
    const eventType = event.event_type;

    console.log(`PayPal webhook received: ${eventType}`);

    await connectToDatabase();

    // Handle event based on type
    switch (eventType) {
      case "BILLING.SUBSCRIPTION.ACTIVATED":
        await handleSubscriptionActivated(event.resource);
        break;

      case "BILLING.SUBSCRIPTION.UPDATED":
        await handleSubscriptionUpdated(event.resource);
        break;

      case "BILLING.SUBSCRIPTION.CANCELLED":
        await handleSubscriptionCancelled(event.resource);
        break;

      case "BILLING.SUBSCRIPTION.SUSPENDED":
        await handleSubscriptionSuspended(event.resource);
        break;

      case "BILLING.SUBSCRIPTION.EXPIRED":
        await handleSubscriptionExpired(event.resource);
        break;

      case "PAYMENT.SALE.COMPLETED":
        await handlePaymentCompleted(event.resource);
        break;

      case "PAYMENT.SALE.REFUNDED":
        await handlePaymentRefunded(event.resource);
        break;

      default:
        console.log(`Unhandled PayPal event type: ${eventType}`);
    }

    return NextResponse.json({ received: true });
  } catch (error) {
    console.error("PayPal webhook error:", error);
    return NextResponse.json({ received: true, error: error.message });
  }
}

/**
 * Handle subscription activated
 */
async function handleSubscriptionActivated(subscription) {
  try {
    const userId = subscription.custom_id;

    await UserSubscription.findOneAndUpdate(
      { providerSubscriptionId: subscription.id },
      {
        $set: {
          status: "active",
          currentPeriodStart: new Date(subscription.billing_info?.next_billing_time),
          currentPeriodEnd: new Date(
            new Date(subscription.billing_info?.next_billing_time).getTime() +
              30 * 24 * 60 * 60 * 1000
          ),
          providerCustomerId: subscription.subscriber?.payer_id,
        },
      }
    );

    // Update payment account
    if (userId) {
      await PaymentAccount.findOneAndUpdate(
        { userId },
        {
          $set: {
            paypalPayerId: subscription.subscriber?.payer_id,
            defaultPaymentProvider: "paypal",
          },
        }
      );
    }

    console.log(`PayPal: Activated subscription ${subscription.id}`);
  } catch (error) {
    console.error("PayPal: Failed to handle subscription activated:", error);
  }
}

/**
 * Handle subscription updated
 */
async function handleSubscriptionUpdated(subscription) {
  try {
    const status = mapPayPalStatus(subscription.status);

    await UserSubscription.findOneAndUpdate(
      { providerSubscriptionId: subscription.id },
      {
        $set: {
          status,
          currentPeriodStart: subscription.billing_info?.last_payment?.time
            ? new Date(subscription.billing_info.last_payment.time)
            : undefined,
          currentPeriodEnd: subscription.billing_info?.next_billing_time
            ? new Date(subscription.billing_info.next_billing_time)
            : undefined,
        },
      }
    );

    console.log(`PayPal: Updated subscription ${subscription.id}`);
  } catch (error) {
    console.error("PayPal: Failed to handle subscription updated:", error);
  }
}

/**
 * Handle subscription cancelled
 */
async function handleSubscriptionCancelled(subscription) {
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

    console.log(`PayPal: Cancelled subscription ${subscription.id}`);
  } catch (error) {
    console.error("PayPal: Failed to handle subscription cancelled:", error);
  }
}

/**
 * Handle subscription suspended
 */
async function handleSubscriptionSuspended(subscription) {
  try {
    await UserSubscription.findOneAndUpdate(
      { providerSubscriptionId: subscription.id },
      {
        $set: {
          status: "paused",
        },
      }
    );

    console.log(`PayPal: Suspended subscription ${subscription.id}`);
  } catch (error) {
    console.error("PayPal: Failed to handle subscription suspended:", error);
  }
}

/**
 * Handle subscription expired
 */
async function handleSubscriptionExpired(subscription) {
  try {
    await UserSubscription.findOneAndUpdate(
      { providerSubscriptionId: subscription.id },
      {
        $set: {
          status: "canceled",
        },
      }
    );

    console.log(`PayPal: Expired subscription ${subscription.id}`);
  } catch (error) {
    console.error("PayPal: Failed to handle subscription expired:", error);
  }
}

/**
 * Handle payment completed
 */
async function handlePaymentCompleted(payment) {
  try {
    const userId = payment.custom || payment.invoice_id;

    // Create payment record
    await Payment.findOneAndUpdate(
      { providerPaymentId: payment.id },
      {
        userId,
        provider: "paypal",
        providerPaymentId: payment.id,
        status: "succeeded",
        amount: parseFloat(payment.amount.total),
        currency: payment.amount.currency,
        paidAt: new Date(payment.create_time),
      },
      { upsert: true }
    );

    // Update payment account
    if (userId) {
      await PaymentAccount.findOneAndUpdate(
        { userId },
        {
          $set: {
            lastPaymentAt: new Date(payment.create_time),
            lastPaymentProvider: "paypal",
            lastPaymentAmount: parseFloat(payment.amount.total),
            lastPaymentCurrency: payment.amount.currency,
          },
        }
      );
    }

    console.log(`PayPal: Payment ${payment.id} completed`);
  } catch (error) {
    console.error("PayPal: Failed to handle payment completed:", error);
  }
}

/**
 * Handle payment refunded
 */
async function handlePaymentRefunded(refund) {
  try {
    const paymentId = refund.sale_id;

    await Payment.findOneAndUpdate(
      { providerPaymentId: paymentId },
      {
        $set: {
          status: "refunded",
          refundedAt: new Date(refund.create_time),
          amountRefunded: parseFloat(refund.amount.total),
        },
        $push: {
          refunds: {
            refundId: refund.id,
            amount: parseFloat(refund.amount.total),
            status: refund.state,
            createdAt: new Date(refund.create_time),
          },
        },
      }
    );

    console.log(`PayPal: Payment ${paymentId} refunded`);
  } catch (error) {
    console.error("PayPal: Failed to handle payment refunded:", error);
  }
}
