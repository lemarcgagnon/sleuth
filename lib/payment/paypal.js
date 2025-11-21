// lib/payment/paypal.js
/**
 * PayPal integration utilities
 * Handles subscription billing and webhooks
 *
 * IMPORTANT: Never log or expose:
 * - API credentials
 * - Customer payment details
 * - Access tokens
 */

/**
 * Get PayPal API base URL based on environment
 */
function getPayPalBaseUrl() {
  return process.env.PAYPAL_MODE === "live"
    ? "https://api-m.paypal.com"
    : "https://api-m.sandbox.paypal.com";
}

/**
 * Get PayPal access token
 * Tokens expire after ~9 hours, consider caching in production
 */
async function getAccessToken() {
  try {
    const auth = Buffer.from(
      `${process.env.PAYPAL_CLIENT_ID}:${process.env.PAYPAL_CLIENT_SECRET}`
    ).toString("base64");

    const response = await fetch(`${getPayPalBaseUrl()}/v1/oauth2/token`, {
      method: "POST",
      headers: {
        Authorization: `Basic ${auth}`,
        "Content-Type": "application/x-www-form-urlencoded",
      },
      body: "grant_type=client_credentials",
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.error_description || "Failed to get PayPal token");
    }

    return {
      success: true,
      accessToken: data.access_token,
      expiresIn: data.expires_in,
    };
  } catch (error) {
    console.error("PayPal: Failed to get access token:", error.message);
    return {
      success: false,
      error: error.message,
    };
  }
}

/**
 * Make authenticated PayPal API request
 */
async function paypalRequest(endpoint, method = "GET", body = null) {
  try {
    const tokenResult = await getAccessToken();
    if (!tokenResult.success) {
      return tokenResult;
    }

    const options = {
      method,
      headers: {
        Authorization: `Bearer ${tokenResult.accessToken}`,
        "Content-Type": "application/json",
      },
    };

    if (body && method !== "GET") {
      options.body = JSON.stringify(body);
    }

    const response = await fetch(`${getPayPalBaseUrl()}${endpoint}`, options);
    const data = await response.json();

    if (!response.ok) {
      throw new Error(
        data.message || data.error_description || "PayPal request failed"
      );
    }

    return {
      success: true,
      data,
    };
  } catch (error) {
    console.error("PayPal: API request failed:", error.message);
    return {
      success: false,
      error: error.message,
    };
  }
}

/**
 * Create a PayPal subscription
 */
export async function createPayPalSubscription(planId, options = {}) {
  try {
    const subscriptionData = {
      plan_id: planId,
      subscriber: {
        email_address: options.email,
      },
      application_context: {
        brand_name: options.brandName || "Your App",
        locale: options.locale || "en-US",
        shipping_preference: "NO_SHIPPING",
        user_action: "SUBSCRIBE_NOW",
        return_url: options.returnUrl || `${process.env.NEXT_PUBLIC_APP_URL}/billing/success`,
        cancel_url: options.cancelUrl || `${process.env.NEXT_PUBLIC_APP_URL}/billing/cancel`,
      },
    };

    if (options.name) {
      subscriptionData.subscriber.name = {
        given_name: options.firstName || options.name,
        surname: options.lastName || "",
      };
    }

    if (options.customId) {
      subscriptionData.custom_id = options.customId;
    }

    const result = await paypalRequest(
      "/v1/billing/subscriptions",
      "POST",
      subscriptionData
    );

    if (!result.success) {
      return result;
    }

    // Get approval link for user to authorize subscription
    const approvalLink = result.data.links.find(
      (link) => link.rel === "approve"
    );

    return {
      success: true,
      subscription: result.data,
      subscriptionId: result.data.id,
      approvalUrl: approvalLink?.href,
    };
  } catch (error) {
    console.error("PayPal: Failed to create subscription:", error.message);
    return {
      success: false,
      error: error.message,
    };
  }
}

/**
 * Get PayPal subscription details
 */
export async function getPayPalSubscription(subscriptionId) {
  try {
    const result = await paypalRequest(
      `/v1/billing/subscriptions/${subscriptionId}`,
      "GET"
    );

    return result;
  } catch (error) {
    console.error("PayPal: Failed to get subscription:", error.message);
    return {
      success: false,
      error: error.message,
    };
  }
}

/**
 * Cancel a PayPal subscription
 */
export async function cancelPayPalSubscription(subscriptionId, reason = "") {
  try {
    const result = await paypalRequest(
      `/v1/billing/subscriptions/${subscriptionId}/cancel`,
      "POST",
      {
        reason: reason || "User requested cancellation",
      }
    );

    return {
      success: true,
      subscriptionId,
    };
  } catch (error) {
    console.error("PayPal: Failed to cancel subscription:", error.message);
    return {
      success: false,
      error: error.message,
    };
  }
}

/**
 * Suspend a PayPal subscription
 */
export async function suspendPayPalSubscription(subscriptionId, reason = "") {
  try {
    const result = await paypalRequest(
      `/v1/billing/subscriptions/${subscriptionId}/suspend`,
      "POST",
      {
        reason: reason || "User requested suspension",
      }
    );

    return {
      success: true,
      subscriptionId,
    };
  } catch (error) {
    console.error("PayPal: Failed to suspend subscription:", error.message);
    return {
      success: false,
      error: error.message,
    };
  }
}

/**
 * Activate a suspended PayPal subscription
 */
export async function activatePayPalSubscription(subscriptionId, reason = "") {
  try {
    const result = await paypalRequest(
      `/v1/billing/subscriptions/${subscriptionId}/activate`,
      "POST",
      {
        reason: reason || "User requested reactivation",
      }
    );

    return {
      success: true,
      subscriptionId,
    };
  } catch (error) {
    console.error("PayPal: Failed to activate subscription:", error.message);
    return {
      success: false,
      error: error.message,
    };
  }
}

/**
 * Get subscription transactions
 */
export async function getPayPalSubscriptionTransactions(
  subscriptionId,
  startDate,
  endDate
) {
  try {
    const start = startDate.toISOString();
    const end = endDate.toISOString();

    const result = await paypalRequest(
      `/v1/billing/subscriptions/${subscriptionId}/transactions?start_time=${start}&end_time=${end}`,
      "GET"
    );

    return result;
  } catch (error) {
    console.error(
      "PayPal: Failed to get subscription transactions:",
      error.message
    );
    return {
      success: false,
      error: error.message,
    };
  }
}

/**
 * Create a PayPal order (one-time payment)
 */
export async function createPayPalOrder(amount, currency, options = {}) {
  try {
    const orderData = {
      intent: "CAPTURE",
      purchase_units: [
        {
          amount: {
            currency_code: currency.toUpperCase(),
            value: amount.toFixed(2),
          },
          description: options.description || "Purchase",
        },
      ],
      application_context: {
        brand_name: options.brandName || "Your App",
        locale: options.locale || "en-US",
        return_url: options.returnUrl || `${process.env.NEXT_PUBLIC_APP_URL}/billing/success`,
        cancel_url: options.cancelUrl || `${process.env.NEXT_PUBLIC_APP_URL}/billing/cancel`,
      },
    };

    if (options.customId) {
      orderData.purchase_units[0].custom_id = options.customId;
    }

    const result = await paypalRequest("/v2/checkout/orders", "POST", orderData);

    if (!result.success) {
      return result;
    }

    // Get approval link
    const approvalLink = result.data.links.find((link) => link.rel === "approve");

    return {
      success: true,
      order: result.data,
      orderId: result.data.id,
      approvalUrl: approvalLink?.href,
    };
  } catch (error) {
    console.error("PayPal: Failed to create order:", error.message);
    return {
      success: false,
      error: error.message,
    };
  }
}

/**
 * Capture a PayPal order
 */
export async function capturePayPalOrder(orderId) {
  try {
    const result = await paypalRequest(
      `/v2/checkout/orders/${orderId}/capture`,
      "POST"
    );

    return result;
  } catch (error) {
    console.error("PayPal: Failed to capture order:", error.message);
    return {
      success: false,
      error: error.message,
    };
  }
}

/**
 * Get order details
 */
export async function getPayPalOrder(orderId) {
  try {
    const result = await paypalRequest(`/v2/checkout/orders/${orderId}`, "GET");
    return result;
  } catch (error) {
    console.error("PayPal: Failed to get order:", error.message);
    return {
      success: false,
      error: error.message,
    };
  }
}

/**
 * Refund a captured payment
 */
export async function refundPayPalPayment(captureId, amount = null, currency = "USD") {
  try {
    const refundData = {};

    if (amount) {
      refundData.amount = {
        value: amount.toFixed(2),
        currency_code: currency.toUpperCase(),
      };
    }

    const result = await paypalRequest(
      `/v2/payments/captures/${captureId}/refund`,
      "POST",
      refundData
    );

    return result;
  } catch (error) {
    console.error("PayPal: Failed to refund payment:", error.message);
    return {
      success: false,
      error: error.message,
    };
  }
}

/**
 * Verify PayPal webhook signature
 * CRITICAL: Always verify webhooks to prevent tampering
 */
export async function verifyPayPalWebhook(headers, body) {
  try {
    const webhookId = process.env.PAYPAL_WEBHOOK_ID;

    const verificationData = {
      auth_algo: headers["paypal-auth-algo"],
      cert_url: headers["paypal-cert-url"],
      transmission_id: headers["paypal-transmission-id"],
      transmission_sig: headers["paypal-transmission-sig"],
      transmission_time: headers["paypal-transmission-time"],
      webhook_id: webhookId,
      webhook_event: body,
    };

    const result = await paypalRequest(
      "/v1/notifications/verify-webhook-signature",
      "POST",
      verificationData
    );

    if (!result.success) {
      return {
        success: false,
        error: "Webhook verification failed",
      };
    }

    // Check verification status
    if (result.data.verification_status === "SUCCESS") {
      return {
        success: true,
        event: body,
      };
    } else {
      return {
        success: false,
        error: "Webhook verification failed",
      };
    }
  } catch (error) {
    console.error("PayPal: Webhook verification failed:", error.message);
    return {
      success: false,
      error: error.message,
    };
  }
}

/**
 * Map PayPal subscription status to our status
 */
export function mapPayPalStatus(paypalStatus) {
  const statusMap = {
    APPROVAL_PENDING: "incomplete",
    APPROVED: "trialing",
    ACTIVE: "active",
    SUSPENDED: "paused",
    CANCELLED: "canceled",
    EXPIRED: "canceled",
  };

  return statusMap[paypalStatus] || "active";
}

export default {
  createSubscription: createPayPalSubscription,
  getSubscription: getPayPalSubscription,
  cancelSubscription: cancelPayPalSubscription,
  suspendSubscription: suspendPayPalSubscription,
  activateSubscription: activatePayPalSubscription,
  getTransactions: getPayPalSubscriptionTransactions,
  createOrder: createPayPalOrder,
  captureOrder: capturePayPalOrder,
  getOrder: getPayPalOrder,
  refundPayment: refundPayPalPayment,
  verifyWebhook: verifyPayPalWebhook,
  mapStatus: mapPayPalStatus,
};
