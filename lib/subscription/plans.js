// lib/subscription/plans.js - Subscription plan configurations

export const PLANS = {
  free: {
    id: "free",
    name: "Free",
    description: "Perfect for trying out the platform",
    price: 0,
    currency: "USD",
    interval: "month",
    features: [
      "1,000 tokens per month",
      "10 conversations",
      "100 messages",
      "Basic models (Grok Beta)",
      "Email support",
      "Community access",
    ],
    limits: {
      tokens: 1000,
      conversations: 10,
      messages: 100,
      models: ["grok-beta"],
      support: "email",
      responseTime: "48h",
    },
    popular: false,
  },
  starter: {
    id: "starter",
    name: "Starter",
    description: "Great for individuals and small projects",
    price: 9.99,
    currency: "USD",
    interval: "month",
    stripePriceId: process.env.STRIPE_STARTER_PRICE_ID,
    features: [
      "10,000 tokens per month",
      "100 conversations",
      "1,000 messages",
      "Standard models (Grok 2)",
      "Priority email support",
      "API access",
      "Usage analytics",
    ],
    limits: {
      tokens: 10000,
      conversations: 100,
      messages: 1000,
      models: ["grok-beta", "grok-2-latest"],
      support: "priority_email",
      responseTime: "24h",
    },
    popular: false,
  },
  pro: {
    id: "pro",
    name: "Pro",
    description: "Best for professionals and growing teams",
    price: 29.99,
    currency: "USD",
    interval: "month",
    stripePriceId: process.env.STRIPE_PRO_PRICE_ID,
    features: [
      "100,000 tokens per month",
      "1,000 conversations",
      "10,000 messages",
      "Advanced models (Grok 2 + Latest)",
      "Priority support",
      "Full API access",
      "Advanced analytics",
      "Custom integrations",
      "Webhook support",
    ],
    limits: {
      tokens: 100000,
      conversations: 1000,
      messages: 10000,
      models: ["grok-beta", "grok-2-latest", "grok-2-1212"],
      support: "priority",
      responseTime: "4h",
    },
    popular: true,
  },
  enterprise: {
    id: "enterprise",
    name: "Enterprise",
    description: "For large organizations with custom needs",
    price: 99.99,
    currency: "USD",
    interval: "month",
    stripePriceId: process.env.STRIPE_ENTERPRISE_PRICE_ID,
    features: [
      "1,000,000 tokens per month",
      "Unlimited conversations",
      "Unlimited messages",
      "All models available",
      "Dedicated support",
      "Custom API limits",
      "Advanced security",
      "Custom integrations",
      "SLA guarantee",
      "Dedicated account manager",
      "Custom contracts",
    ],
    limits: {
      tokens: 1000000,
      conversations: -1, // unlimited
      messages: -1,
      models: ["all"],
      support: "dedicated",
      responseTime: "1h",
    },
    popular: false,
  },
};

// Token pricing for one-time purchases
export const TOKEN_PACKAGES = {
  small: {
    id: "small",
    name: "Small Package",
    tokens: 5000,
    price: 4.99,
    currency: "USD",
    stripePriceId: process.env.STRIPE_TOKENS_SMALL_PRICE_ID,
  },
  medium: {
    id: "medium",
    name: "Medium Package",
    tokens: 15000,
    price: 12.99,
    currency: "USD",
    stripePriceId: process.env.STRIPE_TOKENS_MEDIUM_PRICE_ID,
    savings: "15%",
  },
  large: {
    id: "large",
    name: "Large Package",
    tokens: 50000,
    price: 39.99,
    currency: "USD",
    stripePriceId: process.env.STRIPE_TOKENS_LARGE_PRICE_ID,
    savings: "25%",
  },
  mega: {
    id: "mega",
    name: "Mega Package",
    tokens: 150000,
    price: 99.99,
    currency: "USD",
    stripePriceId: process.env.STRIPE_TOKENS_MEGA_PRICE_ID,
    savings: "35%",
  },
};

// Get plan by ID
export function getPlan(planId) {
  return PLANS[planId] || PLANS.free;
}

// Get token package by ID
export function getTokenPackage(packageId) {
  return TOKEN_PACKAGES[packageId];
}

// Calculate token cost (for usage-based billing)
export function calculateTokenCost(tokens, plan = "free") {
  const baseCosts = {
    free: 0.001, // $0.001 per token
    starter: 0.0008, // $0.0008 per token
    pro: 0.0005, // $0.0005 per token
    enterprise: 0.0003, // $0.0003 per token
  };
  return tokens * (baseCosts[plan] || baseCosts.free);
}

// Estimate tokens for text (rough estimate: ~4 chars per token)
export function estimateTokens(text) {
  return Math.ceil(text.length / 4);
}

// Check if user can access model
export function canAccessModel(plan, model) {
  const planConfig = getPlan(plan);
  if (!planConfig) return false;

  const limits = planConfig.limits;
  if (limits.models.includes("all")) return true;
  if (limits.models.includes(model)) return true;

  return false;
}

// Get upgrade suggestions
export function getUpgradeSuggestions(currentPlan, reason = "tokens") {
  const planOrder = ["free", "starter", "pro", "enterprise"];
  const currentIndex = planOrder.indexOf(currentPlan);

  const suggestions = [];
  for (let i = currentIndex + 1; i < planOrder.length; i++) {
    suggestions.push(PLANS[planOrder[i]]);
  }

  return suggestions;
}
