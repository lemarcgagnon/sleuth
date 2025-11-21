// scripts/seed-plans.js
/**
 * Seed default subscription plans
 * Run with: node scripts/seed-plans.js
 *
 * IMPORTANT: Update Stripe/PayPal IDs with your actual plan IDs from provider dashboards
 */

import mongoose from "mongoose";
import dotenv from "dotenv";
import { fileURLToPath } from "url";
import { dirname, join } from "path";

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

// Load environment variables
dotenv.config({ path: join(__dirname, "../.env.local") });

// Import Plan model
import Plan from "../models/Plan.js";

const plans = [
  {
    name: "Free",
    slug: "free",
    description: "Perfect for trying out our service",
    priceMonthly: 0,
    priceYearly: 0,
    currency: "USD",
    isMetered: false,
    limits: {
      tokens: 1000,
      conversations: 10,
      messages: 100,
      storage: 100,
      teamMembers: 1,
    },
    features: [
      { name: "Basic AI Models", enabled: true },
      { name: "Email Support", enabled: true },
      { name: "1,000 tokens/month", enabled: true },
      { name: "Basic Analytics", enabled: false },
      { name: "Priority Support", enabled: false },
      { name: "Custom Models", enabled: false },
    ],
    active: true,
    displayOrder: 1,
    isPopular: false,
    trialDays: 0,
    // TODO: Add your Stripe/PayPal plan IDs here
    // stripePriceIdMonthly: "price_xxx",
    // stripePriceIdYearly: "price_yyy",
    // stripeProductId: "prod_xxx",
    // paypalPlanIdMonthly: "P-xxx",
    // paypalPlanIdYearly: "P-yyy",
  },
  {
    name: "Starter",
    slug: "starter",
    description: "Great for individuals and small projects",
    priceMonthly: 19,
    priceYearly: 190, // ~$15.83/month (17% savings)
    currency: "USD",
    isMetered: false,
    limits: {
      tokens: 10000,
      conversations: 100,
      messages: 1000,
      storage: 1000,
      teamMembers: 3,
    },
    features: [
      { name: "All Basic Features", enabled: true },
      { name: "Advanced AI Models", enabled: true },
      { name: "10,000 tokens/month", enabled: true },
      { name: "Basic Analytics", enabled: true },
      { name: "Email Support", enabled: true },
      { name: "Priority Support", enabled: false },
      { name: "Custom Models", enabled: false },
    ],
    active: true,
    displayOrder: 2,
    isPopular: false,
    trialDays: 14,
    // TODO: Add your Stripe/PayPal plan IDs
    // stripePriceIdMonthly: "price_starter_monthly",
    // stripePriceIdYearly: "price_starter_yearly",
    // stripeProductId: "prod_starter",
    // paypalPlanIdMonthly: "P-starter-monthly",
    // paypalPlanIdYearly: "P-starter-yearly",
  },
  {
    name: "Pro",
    slug: "pro",
    description: "Perfect for growing teams and businesses",
    priceMonthly: 49,
    priceYearly: 490, // ~$40.83/month (17% savings)
    currency: "USD",
    isMetered: false,
    limits: {
      tokens: 100000,
      conversations: 1000,
      messages: 10000,
      storage: 10000,
      teamMembers: 10,
    },
    features: [
      { name: "All Starter Features", enabled: true },
      { name: "Premium AI Models", enabled: true },
      { name: "100,000 tokens/month", enabled: true },
      { name: "Advanced Analytics", enabled: true },
      { name: "Priority Support", enabled: true },
      { name: "API Access", enabled: true },
      { name: "Custom Integrations", enabled: true },
      { name: "Custom Models", enabled: false },
    ],
    active: true,
    displayOrder: 3,
    isPopular: true, // Most popular plan
    trialDays: 14,
    // TODO: Add your Stripe/PayPal plan IDs
    // stripePriceIdMonthly: "price_pro_monthly",
    // stripePriceIdYearly: "price_pro_yearly",
    // stripeProductId: "prod_pro",
    // paypalPlanIdMonthly: "P-pro-monthly",
    // paypalPlanIdYearly: "P-pro-yearly",
  },
  {
    name: "Enterprise",
    slug: "enterprise",
    description: "For large organizations with custom needs",
    priceMonthly: 199,
    priceYearly: 1990, // ~$165.83/month (17% savings)
    currency: "USD",
    isMetered: false,
    limits: {
      tokens: 1000000,
      conversations: -1, // unlimited
      messages: -1, // unlimited
      storage: 100000,
      teamMembers: -1, // unlimited
    },
    features: [
      { name: "All Pro Features", enabled: true },
      { name: "Unlimited Everything", enabled: true },
      { name: "1,000,000+ tokens/month", enabled: true },
      { name: "Enterprise Analytics", enabled: true },
      { name: "24/7 Phone Support", enabled: true },
      { name: "Dedicated Account Manager", enabled: true },
      { name: "Custom Models", enabled: true },
      { name: "On-premise Deployment", enabled: true },
      { name: "SLA Guarantee", enabled: true },
    ],
    active: true,
    displayOrder: 4,
    isPopular: false,
    trialDays: 30,
    // TODO: Add your Stripe/PayPal plan IDs
    // stripePriceIdMonthly: "price_enterprise_monthly",
    // stripePriceIdYearly: "price_enterprise_yearly",
    // stripeProductId: "prod_enterprise",
    // paypalPlanIdMonthly: "P-enterprise-monthly",
    // paypalPlanIdYearly: "P-enterprise-yearly",
  },
  {
    name: "Pay As You Go",
    slug: "payg",
    description: "Only pay for what you use",
    priceMonthly: 0,
    priceYearly: 0,
    currency: "USD",
    isMetered: true,
    meteredUnit: "tokens",
    meteredPrice: 0.01, // $0.01 per 1000 tokens
    limits: {
      tokens: -1, // unlimited, pay per use
      conversations: -1,
      messages: -1,
      storage: 5000,
      teamMembers: 5,
    },
    features: [
      { name: "Pay only for usage", enabled: true },
      { name: "No monthly commitment", enabled: true },
      { name: "$0.01 per 1,000 tokens", enabled: true },
      { name: "All AI Models", enabled: true },
      { name: "Email Support", enabled: true },
      { name: "Basic Analytics", enabled: true },
    ],
    active: true,
    displayOrder: 5,
    isPopular: false,
    trialDays: 0,
    // TODO: Add your Stripe/PayPal plan IDs for metered billing
    // stripePriceIdMonthly: "price_payg",
    // stripeProductId: "prod_payg",
  },
];

async function seedPlans() {
  try {
    // Connect to MongoDB
    console.log("Connecting to MongoDB...");
    await mongoose.connect(process.env.MONGODB_URI);

    console.log("Connected to MongoDB");
    console.log(`Seeding ${plans.length} plans...`);

    // Clear existing plans (optional - comment out if you want to keep existing)
    // await Plan.deleteMany({});
    // console.log("Cleared existing plans");

    // Insert plans
    for (const planData of plans) {
      const existingPlan = await Plan.findOne({ slug: planData.slug });

      if (existingPlan) {
        console.log(`Plan "${planData.name}" already exists, skipping...`);
      } else {
        await Plan.create(planData);
        console.log(`✓ Created plan: ${planData.name} ($${planData.priceMonthly}/month)`);
      }
    }

    console.log("\n✅ Plan seeding completed!");
    console.log("\n📝 NEXT STEPS:");
    console.log("1. Create products and prices in Stripe dashboard");
    console.log("2. Create billing plans in PayPal dashboard");
    console.log("3. Update plan documents with Stripe/PayPal IDs");
    console.log("\nExample update command:");
    console.log(`db.plans.updateOne(
  { slug: "pro" },
  {
    $set: {
      stripePriceIdMonthly: "price_xxx",
      stripePriceIdYearly: "price_yyy",
      stripeProductId: "prod_xxx"
    }
  }
)`);

    await mongoose.connection.close();
    console.log("\nDatabase connection closed");
  } catch (error) {
    console.error("Error seeding plans:", error);
    process.exit(1);
  }
}

// Run the seeder
seedPlans();
