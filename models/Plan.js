// models/Plan.js
import mongoose from "mongoose";

const PlanSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
      index: true,
    },
    slug: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },
    description: {
      type: String,
      trim: true,
    },
    // Pricing
    priceMonthly: {
      type: Number,
      min: 0,
    },
    priceYearly: {
      type: Number,
      min: 0,
    },
    currency: {
      type: String,
      default: "USD",
      uppercase: true,
    },
    // Metered billing
    isMetered: {
      type: Boolean,
      default: false,
    },
    meteredUnit: {
      type: String, // e.g., "tokens", "requests", "GB"
    },
    meteredPrice: {
      type: Number, // Price per unit
      min: 0,
    },
    // Provider IDs
    stripePriceIdMonthly: String,
    stripePriceIdYearly: String,
    stripeProductId: String,
    paypalPlanIdMonthly: String,
    paypalPlanIdYearly: String,
    // Limits and features
    limits: {
      tokens: {
        type: Number,
        default: 1000,
      },
      conversations: {
        type: Number,
        default: 10,
      },
      messages: {
        type: Number,
        default: 100,
      },
      storage: {
        type: Number, // in MB
        default: 100,
      },
      teamMembers: {
        type: Number,
        default: 1,
      },
    },
    features: [
      {
        name: String,
        enabled: {
          type: Boolean,
          default: true,
        },
      },
    ],
    // Metadata
    active: {
      type: Boolean,
      default: true,
      index: true,
    },
    displayOrder: {
      type: Number,
      default: 0,
    },
    isPopular: {
      type: Boolean,
      default: false,
    },
    trialDays: {
      type: Number,
      default: 0,
    },
  },
  {
    timestamps: true,
  }
);

// Indexes
PlanSchema.index({ active: 1, displayOrder: 1 });
PlanSchema.index({ slug: 1 });

// Instance methods
PlanSchema.methods.toJSON = function () {
  const plan = this.toObject();
  return plan;
};

PlanSchema.methods.getMonthlyPrice = function () {
  return this.priceMonthly || 0;
};

PlanSchema.methods.getYearlyPrice = function () {
  return this.priceYearly || 0;
};

PlanSchema.methods.hasFeature = function (featureName) {
  const feature = this.features.find((f) => f.name === featureName);
  return feature ? feature.enabled : false;
};

export default mongoose.models.Plan || mongoose.model("Plan", PlanSchema);
