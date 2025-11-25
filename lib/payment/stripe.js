// lib/payment/stripe.js
/**
 * Stripe integration utilities
 * Handles customer creation, payment methods, subscriptions, and webhooks
 *
 * IMPORTANT: Never log or expose:
 * - API keys
 * - Customer payment method details
 * - Full card numbers or CVVs
 */

import Stripe from "stripe";

// Lazy-load Stripe to handle missing API key during build
let stripeInstance = null;

function getStripe() {
  if (!stripeInstance && process.env.STRIPE_SECRET_KEY) {
    stripeInstance = new Stripe(process.env.STRIPE_SECRET_KEY, {
      apiVersion: "2024-11-20.acacia",
      typescript: false,
    });
  }
  return stripeInstance;
}

// Backward compatibility
const stripe = new Proxy({}, {
  get(target, prop) {
    const instance = getStripe();
    if (!instance) {
      throw new Error('Stripe not configured: STRIPE_SECRET_KEY environment variable is missing');
    }
    return instance[prop];
  }
});


/**
 * Create or retrieve a Stripe customer
 */
export async function createStripeCustomer(user, billingDetails = {}) {
  try {
    const customerData = {
      email: user.email,
      name: billingDetails.name || user.name,
      metadata: {
        userId: user._id.toString(),
      },
    };

    if (billingDetails.phone) {
      customerData.phone = billingDetails.phone;
    }

    if (billingDetails.address) {
      customerData.address = {
        line1: billingDetails.address.line1,
        line2: billingDetails.address.line2,
        city: billingDetails.address.city,
        state: billingDetails.address.state,
        postal_code: billingDetails.address.postalCode,
        country: billingDetails.address.country,
      };
    }

    const customer = await stripe.customers.create(customerData);

    return {
      success: true,
      customerId: customer.id,
      customer,
    };
  } catch (error) {
    console.error("Stripe: Failed to create customer:", error.message);
    return {
      success: false,
      error: error.message,
    };
  }
}

/**
 * Retrieve a Stripe customer
 */
export async function getStripeCustomer(customerId) {
  try {
    const customer = await stripe.customers.retrieve(customerId);
    return {
      success: true,
      customer,
    };
  } catch (error) {
    console.error("Stripe: Failed to retrieve customer:", error.message);
    return {
      success: false,
      error: error.message,
    };
  }
}

/**
 * Update a Stripe customer
 */
export async function updateStripeCustomer(customerId, updateData) {
  try {
    const customer = await stripe.customers.update(customerId, updateData);
    return {
      success: true,
      customer,
    };
  } catch (error) {
    console.error("Stripe: Failed to update customer:", error.message);
    return {
      success: false,
      error: error.message,
    };
  }
}

/**
 * Create a SetupIntent for adding payment methods
 */
export async function createSetupIntent(customerId) {
  try {
    const setupIntent = await stripe.setupIntents.create({
      customer: customerId,
      payment_method_types: ["card"],
      usage: "off_session",
    });

    return {
      success: true,
      clientSecret: setupIntent.client_secret,
      setupIntent,
    };
  } catch (error) {
    console.error("Stripe: Failed to create setup intent:", error.message);
    return {
      success: false,
      error: error.message,
    };
  }
}

/**
 * Attach a payment method to a customer
 */
export async function attachPaymentMethod(paymentMethodId, customerId) {
  try {
    await stripe.paymentMethods.attach(paymentMethodId, {
      customer: customerId,
    });

    // Set as default payment method
    await stripe.customers.update(customerId, {
      invoice_settings: {
        default_payment_method: paymentMethodId,
      },
    });

    return {
      success: true,
      paymentMethodId,
    };
  } catch (error) {
    console.error("Stripe: Failed to attach payment method:", error.message);
    return {
      success: false,
      error: error.message,
    };
  }
}

/**
 * List customer payment methods
 */
export async function listPaymentMethods(customerId) {
  try {
    const paymentMethods = await stripe.paymentMethods.list({
      customer: customerId,
      type: "card",
    });

    return {
      success: true,
      paymentMethods: paymentMethods.data,
    };
  } catch (error) {
    console.error("Stripe: Failed to list payment methods:", error.message);
    return {
      success: false,
      error: error.message,
    };
  }
}

/**
 * Detach a payment method from a customer
 */
export async function detachPaymentMethod(paymentMethodId) {
  try {
    await stripe.paymentMethods.detach(paymentMethodId);
    return {
      success: true,
    };
  } catch (error) {
    console.error("Stripe: Failed to detach payment method:", error.message);
    return {
      success: false,
      error: error.message,
    };
  }
}

/**
 * Create a subscription
 */
export async function createSubscription(customerId, priceId, options = {}) {
  try {
    const subscriptionData = {
      customer: customerId,
      items: [{ price: priceId }],
      payment_behavior: "default_incomplete",
      payment_settings: { save_default_payment_method: "on_subscription" },
      expand: ["latest_invoice.payment_intent"],
    };

    if (options.trialDays) {
      subscriptionData.trial_period_days = options.trialDays;
    }

    if (options.quantity) {
      subscriptionData.items[0].quantity = options.quantity;
    }

    if (options.coupon) {
      subscriptionData.coupon = options.coupon;
    }

    if (options.metadata) {
      subscriptionData.metadata = options.metadata;
    }

    const subscription = await stripe.subscriptions.create(subscriptionData);

    return {
      success: true,
      subscription,
      clientSecret:
        subscription.latest_invoice?.payment_intent?.client_secret,
    };
  } catch (error) {
    console.error("Stripe: Failed to create subscription:", error.message);
    return {
      success: false,
      error: error.message,
    };
  }
}

/**
 * Update a subscription
 */
export async function updateSubscription(subscriptionId, updateData) {
  try {
    const subscription = await stripe.subscriptions.update(
      subscriptionId,
      updateData
    );

    return {
      success: true,
      subscription,
    };
  } catch (error) {
    console.error("Stripe: Failed to update subscription:", error.message);
    return {
      success: false,
      error: error.message,
    };
  }
}

/**
 * Cancel a subscription
 */
export async function cancelSubscription(subscriptionId, atPeriodEnd = true) {
  try {
    let subscription;

    if (atPeriodEnd) {
      // Cancel at end of billing period
      subscription = await stripe.subscriptions.update(subscriptionId, {
        cancel_at_period_end: true,
      });
    } else {
      // Cancel immediately
      subscription = await stripe.subscriptions.cancel(subscriptionId);
    }

    return {
      success: true,
      subscription,
    };
  } catch (error) {
    console.error("Stripe: Failed to cancel subscription:", error.message);
    return {
      success: false,
      error: error.message,
    };
  }
}

/**
 * Reactivate a canceled subscription
 */
export async function reactivateSubscription(subscriptionId) {
  try {
    const subscription = await stripe.subscriptions.update(subscriptionId, {
      cancel_at_period_end: false,
    });

    return {
      success: true,
      subscription,
    };
  } catch (error) {
    console.error("Stripe: Failed to reactivate subscription:", error.message);
    return {
      success: false,
      error: error.message,
    };
  }
}

/**
 * Retrieve a subscription
 */
export async function getSubscription(subscriptionId) {
  try {
    const subscription = await stripe.subscriptions.retrieve(subscriptionId);
    return {
      success: true,
      subscription,
    };
  } catch (error) {
    console.error("Stripe: Failed to retrieve subscription:", error.message);
    return {
      success: false,
      error: error.message,
    };
  }
}

/**
 * List invoices for a customer
 */
export async function listInvoices(customerId, limit = 10) {
  try {
    const invoices = await stripe.invoices.list({
      customer: customerId,
      limit,
    });

    return {
      success: true,
      invoices: invoices.data,
    };
  } catch (error) {
    console.error("Stripe: Failed to list invoices:", error.message);
    return {
      success: false,
      error: error.message,
    };
  }
}

/**
 * Retrieve an invoice
 */
export async function getInvoice(invoiceId) {
  try {
    const invoice = await stripe.invoices.retrieve(invoiceId);
    return {
      success: true,
      invoice,
    };
  } catch (error) {
    console.error("Stripe: Failed to retrieve invoice:", error.message);
    return {
      success: false,
      error: error.message,
    };
  }
}

/**
 * Create a payment intent (for one-time payments)
 */
export async function createPaymentIntent(amount, currency, customerId, options = {}) {
  try {
    const paymentIntentData = {
      amount: Math.round(amount * 100), // Convert to cents
      currency: currency.toLowerCase(),
      customer: customerId,
      automatic_payment_methods: {
        enabled: true,
      },
    };

    if (options.description) {
      paymentIntentData.description = options.description;
    }

    if (options.metadata) {
      paymentIntentData.metadata = options.metadata;
    }

    const paymentIntent = await stripe.paymentIntents.create(paymentIntentData);

    return {
      success: true,
      paymentIntent,
      clientSecret: paymentIntent.client_secret,
    };
  } catch (error) {
    console.error("Stripe: Failed to create payment intent:", error.message);
    return {
      success: false,
      error: error.message,
    };
  }
}

/**
 * Refund a payment
 */
export async function refundPayment(paymentIntentId, amount = null, reason = null) {
  try {
    const refundData = {
      payment_intent: paymentIntentId,
    };

    if (amount) {
      refundData.amount = Math.round(amount * 100); // Convert to cents
    }

    if (reason) {
      refundData.reason = reason;
    }

    const refund = await stripe.refunds.create(refundData);

    return {
      success: true,
      refund,
    };
  } catch (error) {
    console.error("Stripe: Failed to refund payment:", error.message);
    return {
      success: false,
      error: error.message,
    };
  }
}

/**
 * Verify webhook signature
 * CRITICAL: Always verify webhooks to prevent tampering
 */
export function verifyWebhookSignature(payload, signature) {
  try {
    const event = stripe.webhooks.constructEvent(
      payload,
      signature,
      process.env.STRIPE_WEBHOOK_SECRET
    );
    return {
      success: true,
      event,
    };
  } catch (error) {
    console.error("Stripe: Webhook signature verification failed:", error.message);
    return {
      success: false,
      error: error.message,
    };
  }
}

/**
 * Export Stripe instance for advanced usage
 */
export { stripe };

export default stripe;
