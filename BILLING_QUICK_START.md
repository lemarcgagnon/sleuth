# Billing System - Quick Start Guide

## 🚀 What's Been Built

A complete, production-ready billing system with:

✅ **Data Models** (7 models)
- Plan, PaymentAccount, UserSubscription, UsageRecord, Invoice, Payment, User (enhanced)

✅ **Payment Integrations**
- Stripe (cards, subscriptions, one-time payments)
- PayPal (subscriptions, one-time payments)

✅ **API Endpoints** (12+ endpoints)
- Billing profile management
- Payment method management
- Subscription lifecycle
- Invoice management
- Usage tracking
- Webhook handlers

✅ **Features**
- Subscription billing (monthly/yearly)
- Usage-based/metered billing
- Trial periods
- Multi-tier plans
- Payment method storage (PCI-compliant)
- Automatic invoice generation
- Webhook event processing
- Usage limits and tracking

---

## ⚡ Get Started in 5 Minutes

### 1. Add API Keys

Update `.env.local` with your keys:

```bash
# Stripe (from https://dashboard.stripe.com/test/apikeys)
STRIPE_SECRET_KEY="sk_test_your_key"
STRIPE_PUBLISHABLE_KEY="pk_test_your_key"
STRIPE_WEBHOOK_SECRET="whsec_your_secret"

# PayPal (from https://developer.paypal.com/dashboard)
PAYPAL_CLIENT_ID="your_client_id"
PAYPAL_CLIENT_SECRET="your_client_secret"
PAYPAL_WEBHOOK_ID="your_webhook_id"
PAYPAL_MODE="sandbox"
```

### 2. Seed Plans

```bash
node scripts/seed-plans.js
```

This creates 5 plans: Free, Starter ($19), Pro ($49), Enterprise ($199), Pay-As-You-Go

### 3. Configure Stripe

1. Go to https://dashboard.stripe.com/test/products
2. Create products matching your plans
3. Copy the price IDs
4. Update your plans in MongoDB:

```javascript
// Via MongoDB Compass or mongo shell
db.plans.updateOne(
  { slug: "pro" },
  { $set: {
    stripePriceIdMonthly: "price_1ABC123",
    stripePriceIdYearly: "price_1XYZ789",
    stripeProductId: "prod_ABC123"
  }}
)
```

### 4. Set Up Webhooks

**Stripe:**
- Go to: https://dashboard.stripe.com/test/webhooks
- Add endpoint: `https://your-domain.com/api/webhooks/stripe`
- Select events: `customer.subscription.*`, `invoice.*`, `payment_intent.*`
- Copy webhook secret to `.env.local`

**PayPal:**
- Go to: https://developer.paypal.com/dashboard/webhooks
- Add webhook: `https://your-domain.com/api/webhooks/paypal`
- Select: Billing and payment events
- Copy webhook ID to `.env.local`

---

## 📝 Usage Examples

### Record Usage in Your Code

```javascript
import { recordUsage } from "@/lib/billing/usage";

// In your LLM API handler
export async function POST(request) {
  const user = await requireAuth(request);

  // Process request...
  const tokensUsed = 1500;

  // Track usage
  await recordUsage(
    user.userId,
    "tokens",
    tokensUsed,
    "llm_api",
    {
      sourceId: conversationId,
      unitCost: 0.001,
      metadata: { model: "grok-2" }
    }
  );

  return NextResponse.json({ success: true });
}
```

### Check Limits Before Processing

```javascript
import { checkUsageLimits } from "@/lib/billing/usage";

// Before expensive operation
const limitCheck = await checkUsageLimits(userId, "tokens");

if (limitCheck.exceeded) {
  return NextResponse.json(
    {
      error: "Token limit exceeded",
      limit: limitCheck.limit,
      current: limitCheck.currentUsage
    },
    { status: 402 } // Payment Required
  );
}

// Proceed with operation...
```

---

## 🔥 Key API Endpoints

### For Frontend Integration

```javascript
// 1. Add payment method (Stripe)
const setupIntent = await fetch('/api/billing/stripe/setup-intent', {
  method: 'POST'
}).then(r => r.json());

// Use setupIntent.clientSecret with Stripe Elements
// After confirmation, attach:
await fetch('/api/billing/stripe/payment-methods', {
  method: 'POST',
  body: JSON.stringify({ paymentMethodId: 'pm_xxx' })
});

// 2. Subscribe to plan
const subscription = await fetch('/api/billing/subscribe', {
  method: 'POST',
  body: JSON.stringify({
    planId: 'plan_id',
    provider: 'stripe',
    billingCycle: 'monthly'
  })
}).then(r => r.json());

// 3. Get current subscription
const current = await fetch('/api/billing/subscription')
  .then(r => r.json());

// 4. Cancel subscription
await fetch('/api/billing/subscription/cancel', {
  method: 'POST',
  body: JSON.stringify({
    immediate: false,
    reason: 'Not using it enough'
  })
});

// 5. View invoices
const invoices = await fetch('/api/billing/invoices?limit=10')
  .then(r => r.json());

// 6. Check usage
const usage = await fetch('/api/billing/usage')
  .then(r => r.json());
```

---

## 🎯 Test Flow

### Complete Test Scenario

1. **User registers** → Status: `pending_verification`
2. **Add payment method** → Creates Stripe customer
3. **Subscribe to plan** → Creates subscription
4. **Webhook fires** → Updates subscription status to `active`
5. **User uses service** → `recordUsage()` tracks consumption
6. **End of month** → Stripe auto-charges, webhook updates invoice
7. **User cancels** → Sets `cancelAtPeriodEnd = true`
8. **Period ends** → Subscription becomes `canceled`

### Test Cards

```
✅ Success: 4242 4242 4242 4242
❌ Decline: 4000 0000 0000 0002
🔐 3D Secure: 4000 0025 0000 3155
```

---

## 🛡️ Security Features

✅ Webhook signature verification (Stripe & PayPal)
✅ No card data stored (only Stripe tokens)
✅ Input sanitization on all endpoints
✅ Rate limiting
✅ Authentication required
✅ PCI-compliant by design
✅ Audit logging for billing events

---

## 📊 Data Flow

```
User Action → API Endpoint → Provider API → Database
                                    ↓
                             Webhook Event
                                    ↓
                             Database Update
```

### Example: Creating Subscription

```
1. POST /api/billing/subscribe
2. Create Stripe subscription
3. Save to UserSubscription (status: incomplete)
4. Return clientSecret to frontend
5. User confirms payment
6. Stripe webhook: subscription.updated
7. Update UserSubscription (status: active)
8. User can now use service
```

---

## 🐛 Troubleshooting

### Webhook Not Working
```bash
# Test locally with Stripe CLI
stripe listen --forward-to localhost:3000/api/webhooks/stripe
stripe trigger invoice.paid
```

### Check Logs
```bash
# Server logs
npm run dev

# Webhook logs in Stripe dashboard
https://dashboard.stripe.com/test/webhooks/[webhook_id]
```

### Database Queries
```javascript
// Check subscriptions
db.usersubscriptions.find({ userId: ObjectId("...") })

// Check usage
db.usagerecords.find({ userId: ObjectId("...") }).sort({ createdAt: -1 })

// Check invoices
db.invoices.find({ userId: ObjectId("...") })
```

---

## 📚 Files Created

### Models (7 files)
- `models/Plan.js` - Subscription plans
- `models/PaymentAccount.js` - User payment accounts
- `models/UserSubscription.js` - Active subscriptions
- `models/UsageRecord.js` - Usage tracking
- `models/Invoice.js` - Invoices with line items
- `models/Payment.js` - Payment transactions
- `models/User.js` - Enhanced with billing fields

### Services (3 files)
- `lib/payment/stripe.js` - Stripe integration
- `lib/payment/paypal.js` - PayPal integration
- `lib/billing/usage.js` - Usage tracking utilities

### API Routes (12+ files)
- `app/api/billing/profile/route.js` - Billing profile
- `app/api/billing/stripe/setup-intent/route.js` - Payment setup
- `app/api/billing/stripe/payment-methods/route.js` - Payment methods
- `app/api/billing/subscribe/route.js` - Create subscription
- `app/api/billing/subscription/route.js` - View subscription
- `app/api/billing/subscription/cancel/route.js` - Cancel subscription
- `app/api/billing/invoices/route.js` - List invoices
- `app/api/billing/usage/route.js` - View usage
- `app/api/webhooks/stripe/route.js` - Stripe webhooks
- `app/api/webhooks/paypal/route.js` - PayPal webhooks
- `app/api/me/route.js` - User info with billing

### Scripts & Docs
- `scripts/seed-plans.js` - Seed default plans
- `BILLING_SYSTEM.md` - Full documentation
- `BILLING_QUICK_START.md` - This file
- `.env.example` - Environment template

---

## ✅ Production Checklist

Before going live:

- [ ] Replace test keys with live keys
- [ ] Set `PAYPAL_MODE="live"`
- [ ] Configure production webhooks
- [ ] Test webhook delivery
- [ ] Set up monitoring (Sentry, etc.)
- [ ] Add email notifications
- [ ] Review plan pricing
- [ ] Add terms of service
- [ ] GDPR compliance review
- [ ] Sales tax configuration
- [ ] Backup webhook endpoints

---

## 🎓 Next Steps

1. **Build Frontend UI**
   - Pricing page with plan cards
   - Payment method management page
   - Subscription dashboard
   - Usage charts
   - Invoice history

2. **Add Features**
   - Coupon/discount codes
   - Team/organization accounts
   - Invoice PDF generation
   - Email notifications
   - Admin dashboard

3. **Optimize**
   - Cache plan data
   - Add database indexes
   - Implement job queue for webhooks
   - Add retries for failed operations

---

## 💡 Tips

- **Always test webhooks** - Use Stripe CLI for local testing
- **Monitor failed payments** - Set up alerts
- **Graceful degradation** - Handle provider downtime
- **Idempotency** - Design for duplicate webhook events
- **Audit everything** - Log all billing operations
- **Customer support** - Have refund/credit procedures ready

---

**Need help?** Check `BILLING_SYSTEM.md` for detailed documentation.

**Happy billing! 💰**
