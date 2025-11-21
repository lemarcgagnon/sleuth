# Billing & Payment System Documentation

## Overview

A production-ready billing system with Stripe and PayPal integration, supporting:
- Subscription billing (monthly/yearly)
- Metered/usage-based billing
- Payment method management
- Invoice generation
- Webhook handling
- Usage tracking

## Table of Contents

1. [Setup](#setup)
2. [Data Models](#data-models)
3. [API Endpoints](#api-endpoints)
4. [Usage Tracking](#usage-tracking)
5. [Webhooks](#webhooks)
6. [Testing](#testing)
7. [Production Checklist](#production-checklist)

---

## Setup

### 1. Environment Variables

Add these to your `.env.local`:

```bash
# Stripe (Get from: https://dashboard.stripe.com/test/apikeys)
STRIPE_SECRET_KEY="sk_test_..."
STRIPE_PUBLISHABLE_KEY="pk_test_..."
STRIPE_WEBHOOK_SECRET="whsec_..."

# PayPal (Get from: https://developer.paypal.com/dashboard)
PAYPAL_CLIENT_ID="your_client_id"
PAYPAL_CLIENT_SECRET="your_client_secret"
PAYPAL_WEBHOOK_ID="your_webhook_id"
PAYPAL_MODE="sandbox"  # or "live"

# App
NEXT_PUBLIC_APP_URL="http://localhost:3000"
```

### 2. Install Dependencies

```bash
npm install stripe
```

### 3. Seed Plans

```bash
node scripts/seed-plans.js
```

### 4. Configure Stripe

1. Create products and prices in [Stripe Dashboard](https://dashboard.stripe.com/test/products)
2. Update plan documents with Stripe price IDs:

```javascript
// In MongoDB or via API
db.plans.updateOne(
  { slug: "pro" },
  {
    $set: {
      stripePriceIdMonthly: "price_xxx",
      stripePriceIdYearly: "price_yyy",
      stripeProductId: "prod_xxx"
    }
  }
)
```

3. Set up webhooks at: https://dashboard.stripe.com/test/webhooks
   - Endpoint: `https://yourdomain.com/api/webhooks/stripe`
   - Events to listen for:
     - `customer.subscription.created`
     - `customer.subscription.updated`
     - `customer.subscription.deleted`
     - `invoice.paid`
     - `invoice.payment_failed`
     - `payment_intent.succeeded`

### 5. Configure PayPal

1. Create billing plans in [PayPal Dashboard](https://www.paypal.com/businessmanage/billing-plans)
2. Update plan documents with PayPal plan IDs
3. Set up webhooks in PayPal dashboard
   - Endpoint: `https://yourdomain.com/api/webhooks/paypal`
   - Events: Billing subscription and payment events

---

## Data Models

### Plan
Subscription plans with pricing and limits.

```javascript
{
  name: "Pro",
  slug: "pro",
  priceMonthly: 49,
  priceYearly: 490,
  limits: {
    tokens: 100000,
    conversations: 1000,
    messages: 10000
  },
  stripePriceIdMonthly: "price_xxx"
}
```

### UserSubscription
Tracks user's subscription lifecycle.

```javascript
{
  userId: ObjectId,
  planId: ObjectId,
  provider: "stripe" | "paypal",
  status: "active" | "trialing" | "canceled",
  currentPeriodStart: Date,
  currentPeriodEnd: Date,
  cancelAtPeriodEnd: Boolean
}
```

### Invoice
Generated invoices with line items.

```javascript
{
  userId: ObjectId,
  providerInvoiceId: "in_xxx",
  status: "paid" | "open" | "void",
  totalAmount: 49.00,
  lineItems: [...]
}
```

### Payment
Payment transactions and refunds.

```javascript
{
  userId: ObjectId,
  provider: "stripe" | "paypal",
  providerPaymentId: "pi_xxx",
  status: "succeeded" | "failed" | "refunded",
  amount: 49.00
}
```

### UsageRecord
Tracks metered usage.

```javascript
{
  userId: ObjectId,
  metric: "tokens" | "api_calls",
  amount: 1500,
  source: "llm_api",
  totalCost: 0.015
}
```

---

## API Endpoints

### Billing Profile

**GET /api/billing/profile**
```javascript
// Get user's billing information
Response: {
  billing: { address, company, taxId },
  shipping: { address, phone },
  email, name, phone
}
```

**PUT /api/billing/profile**
```javascript
// Update billing information
Body: {
  billing: {
    company: "Acme Inc",
    address: { line1, city, state, postalCode, country },
    taxId: "12-3456789"
  },
  shipping: { ... }
}
```

### Payment Methods (Stripe)

**POST /api/billing/stripe/setup-intent**
```javascript
// Create SetupIntent for adding card
Response: {
  clientSecret: "seti_xxx_secret_xxx",
  customerId: "cus_xxx"
}

// Use clientSecret with Stripe.js Elements
```

**GET /api/billing/stripe/payment-methods**
```javascript
// List payment methods
Response: {
  paymentMethods: [
    {
      id: "pm_xxx",
      type: "card",
      card: { brand: "visa", last4: "4242" },
      isDefault: true
    }
  ]
}
```

**POST /api/billing/stripe/payment-methods**
```javascript
// Attach payment method (after SetupIntent succeeds)
Body: { paymentMethodId: "pm_xxx" }
```

**DELETE /api/billing/stripe/payment-methods?id=pm_xxx**
```javascript
// Remove payment method
```

### Subscriptions

**POST /api/billing/subscribe**
```javascript
// Create subscription
Body: {
  planId: "plan_id",
  provider: "stripe" | "paypal",
  billingCycle: "monthly" | "yearly",
  coupon: "PROMO20" // optional
}

Response: {
  subscription: { ... },
  clientSecret: "...", // for Stripe
  approvalUrl: "...", // for PayPal
  requiresAction: boolean
}
```

**GET /api/billing/subscription**
```javascript
// Get current subscription
Response: {
  subscription: {
    plan: { name, limits, features },
    status: "active",
    currentPeriodEnd: "2024-12-31",
    cancelAtPeriodEnd: false
  },
  isActive: true
}
```

**POST /api/billing/subscription/cancel**
```javascript
// Cancel subscription
Body: {
  immediate: false, // true = cancel now, false = at period end
  reason: "Too expensive" // optional
}
```

### Invoices

**GET /api/billing/invoices**
```javascript
// List invoices
Query: ?limit=10&page=1&status=paid

Response: {
  invoices: [...],
  pagination: { total, page, limit, pages }
}
```

### Usage

**GET /api/billing/usage**
```javascript
// Get current period usage
Query: ?metric=tokens (optional)
       ?startDate=2024-01-01&endDate=2024-01-31 (optional)

Response: {
  metrics: [
    {
      metric: "tokens",
      totalAmount: 75000,
      totalCost: 0.75,
      count: 42
    }
  ],
  totalCost: 0.75
}
```

### User Info

**GET /api/me**
```javascript
// Get current user with billing info
Response: {
  user: { id, email, name, role, ... },
  subscription: { plan, status, ... },
  billing: { hasPaymentMethod, defaultProvider },
  usage: { tokens: { balance, used, limit } },
  limits: { tokens: 100000, conversations: 1000, ... }
}
```

---

## Usage Tracking

### Recording Usage

```javascript
import { recordUsage } from "@/lib/billing/usage";

// In your LLM API handler
const tokensUsed = 1500;
await recordUsage(
  userId,
  "tokens",
  tokensUsed,
  "llm_api",
  {
    sourceId: conversationId,
    unitCost: 0.001, // $0.001 per token
    metadata: {
      model: "grok-2",
      endpoint: "/api/chat"
    }
  }
);
```

### Checking Limits

```javascript
import { checkUsageLimits } from "@/lib/billing/usage";

// Before processing request
const limitCheck = await checkUsageLimits(userId, "tokens");

if (limitCheck.exceeded) {
  return res.status(402).json({
    error: "Token limit exceeded",
    currentUsage: limitCheck.currentUsage,
    limit: limitCheck.limit
  });
}
```

### Getting Usage Summary

```javascript
import { getCurrentPeriodUsage } from "@/lib/billing/usage";

const usage = await getCurrentPeriodUsage(userId);
// Returns usage for current billing period
```

---

## Webhooks

### Security

**CRITICAL: Always verify webhook signatures!**

Both Stripe and PayPal webhook handlers automatically verify signatures.

### Stripe Webhook Events

Handled events:
- `customer.subscription.created/updated/deleted` - Sync subscription status
- `invoice.paid` - Mark invoice as paid, create payment record
- `invoice.payment_failed` - Update invoice status, handle failed payment
- `payment_intent.succeeded/failed` - Track payment status

### PayPal Webhook Events

Handled events:
- `BILLING.SUBSCRIPTION.ACTIVATED` - Subscription approved by user
- `BILLING.SUBSCRIPTION.CANCELLED` - Subscription canceled
- `PAYMENT.SALE.COMPLETED` - Payment received
- `PAYMENT.SALE.REFUNDED` - Payment refunded

### Local Testing

Use Stripe CLI for local testing:

```bash
# Install Stripe CLI
brew install stripe/stripe-cli/stripe

# Forward webhooks to local server
stripe listen --forward-to localhost:3000/api/webhooks/stripe

# Trigger test events
stripe trigger payment_intent.succeeded
```

---

## Testing

### Test Cards (Stripe)

```
Success: 4242 4242 4242 4242
Decline: 4000 0000 0000 0002
3D Secure: 4000 0025 0000 3155
```

### Test Workflow

1. **Setup Payment Method**
   ```javascript
   POST /api/billing/stripe/setup-intent
   // Use clientSecret with Stripe Elements
   // Submit card, get paymentMethodId
   POST /api/billing/stripe/payment-methods
   ```

2. **Subscribe to Plan**
   ```javascript
   POST /api/billing/subscribe
   {
     planId: "...",
     provider: "stripe",
     billingCycle: "monthly"
   }
   ```

3. **Verify Subscription**
   ```javascript
   GET /api/billing/subscription
   // Should show active subscription
   ```

4. **Record Usage**
   ```javascript
   await recordUsage(userId, "tokens", 1000, "test");
   ```

5. **Check Usage**
   ```javascript
   GET /api/billing/usage
   // Should show recorded usage
   ```

---

## Production Checklist

### Before Launch

- [ ] Replace test API keys with live keys
- [ ] Set `PAYPAL_MODE="live"`
- [ ] Update `NEXT_PUBLIC_APP_URL` to production domain
- [ ] Configure production webhooks in Stripe/PayPal dashboards
- [ ] Test all webhook events in production
- [ ] Set up monitoring for failed payments
- [ ] Configure email notifications for:
  - Subscription created
  - Payment succeeded/failed
  - Subscription canceled
  - Usage limit warnings
- [ ] Review and update plan pricing
- [ ] Add terms of service and privacy policy links
- [ ] Set up error tracking (Sentry, etc.)
- [ ] Configure backup webhook endpoints
- [ ] Test refund workflow
- [ ] Document customer support procedures

### Security

- [ ] Verify all webhook signatures
- [ ] Never log sensitive data (tokens, card numbers)
- [ ] Use HTTPS only
- [ ] Implement rate limiting
- [ ] Set up fraud detection alerts
- [ ] Regular security audits
- [ ] PCI compliance review (if handling cards)
- [ ] Data encryption at rest

### Monitoring

Monitor these metrics:
- Failed payment rate
- Subscription churn rate
- Average revenue per user (ARPU)
- Usage patterns by plan
- Webhook delivery failures
- API error rates

### Compliance

- [ ] GDPR compliance (data export/deletion)
- [ ] Sales tax/VAT collection
- [ ] SCA (Strong Customer Authentication) for EU
- [ ] Data retention policies
- [ ] Terms of service acceptance tracking

---

## Common Operations

### Manually Create Invoice

```javascript
import Invoice from "@/models/Invoice";

const invoice = await Invoice.create({
  userId,
  provider: "manual",
  providerInvoiceId: `manual-${Date.now()}`,
  status: "open",
  totalAmount: 100.00,
  currency: "USD",
  lineItems: [
    {
      description: "Custom Service",
      quantity: 1,
      unitPrice: 100.00,
      amount: 100.00
    }
  ],
  periodStart: new Date(),
  periodEnd: new Date(),
  issuedAt: new Date()
});
```

### Give User Free Credits

```javascript
import User from "@/models/User";

await User.findByIdAndUpdate(userId, {
  $inc: { "tokens.balance": 10000 }
});
```

### Cancel Subscription Immediately

```javascript
import { cancelSubscription } from "@/lib/payment/stripe";

await cancelSubscription(subscriptionId, false); // false = cancel now
```

---

## Support

### Common Issues

**Q: Webhook not receiving events**
- Verify endpoint URL is correct and publicly accessible
- Check webhook secret matches
- Review webhook logs in Stripe/PayPal dashboard

**Q: Payment method won't attach**
- Ensure SetupIntent was completed successfully
- Check customer ID matches
- Verify payment method hasn't been attached to another customer

**Q: Usage not tracking**
- Verify `recordUsage()` is being called
- Check database connection
- Review usage records in database

**Q: Subscription status not updating**
- Check webhook is configured and receiving events
- Verify webhook signature verification passes
- Review server logs for errors

---

## Architecture Decisions

### Why Two Payment Providers?

- **Stripe**: Best for North America, Europe. Superior developer experience.
- **PayPal**: Strong in Asia, required by some businesses.

### Why Separate Models?

- **Flexibility**: Easy to add new payment providers
- **Data Integrity**: Each concern has its own model
- **Scalability**: Can optimize queries per model

### Idempotency

All webhook handlers are idempotent - safe to process same event multiple times.

---

## Maintenance

### Monthly Tasks

- Review failed payments
- Check webhook delivery rates
- Analyze churn reasons
- Update plan pricing if needed
- Review usage patterns

### Quarterly Tasks

- Security audit
- Performance optimization
- Update dependencies
- Review compliance requirements

---

## Resources

- [Stripe Documentation](https://stripe.com/docs)
- [PayPal Developer Docs](https://developer.paypal.com/docs/)
- [PCI Compliance](https://www.pcisecuritystandards.org/)
- [GDPR Guidelines](https://gdpr.eu/)

---

**Built with ❤️ for production use**
