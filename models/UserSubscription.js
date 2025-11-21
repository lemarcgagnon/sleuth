// models/UserSubscription.js
import mongoose from "mongoose";

const UserSubscriptionSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    planId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Plan",
      required: true,
      index: true,
    },
    // Provider info
    provider: {
      type: String,
      enum: ["stripe", "paypal", "manual"],
      required: true,
      index: true,
    },
    providerSubscriptionId: {
      type: String,
      required: true,
      index: true,
    },
    providerCustomerId: {
      type: String,
      index: true,
    },
    // Status
    status: {
      type: String,
      enum: [
        "trialing",
        "active",
        "past_due",
        "canceled",
        "unpaid",
        "incomplete",
        "incomplete_expired",
        "paused",
      ],
      required: true,
      default: "active",
      index: true,
    },
    // Billing cycle
    billingCycle: {
      type: String,
      enum: ["monthly", "yearly"],
      default: "monthly",
    },
    // Period dates
    currentPeriodStart: {
      type: Date,
      required: true,
    },
    currentPeriodEnd: {
      type: Date,
      required: true,
      index: true,
    },
    // Trial
    trialStart: {
      type: Date,
    },
    trialEnd: {
      type: Date,
    },
    // Cancellation
    cancelAtPeriodEnd: {
      type: Boolean,
      default: false,
    },
    canceledAt: {
      type: Date,
    },
    cancelReason: {
      type: String,
    },
    // Seats/quantity
    seatCount: {
      type: Number,
      default: 1,
      min: 1,
    },
    // Pricing
    amount: {
      type: Number,
      required: true,
    },
    currency: {
      type: String,
      default: "USD",
      uppercase: true,
    },
    // Metadata
    metadata: {
      type: Map,
      of: String,
    },
  },
  {
    timestamps: true,
  }
);

// Compound indexes (single-field indexes are defined inline above)
UserSubscriptionSchema.index({ userId: 1, status: 1 });
UserSubscriptionSchema.index({ status: 1, currentPeriodEnd: 1 });

// Virtual for checking if in trial
UserSubscriptionSchema.virtual("isTrialing").get(function () {
  return (
    this.status === "trialing" &&
    this.trialEnd &&
    new Date() < new Date(this.trialEnd)
  );
});

// Virtual for checking if active (including trial)
UserSubscriptionSchema.virtual("isActive").get(function () {
  return ["trialing", "active"].includes(this.status);
});

// Instance methods
UserSubscriptionSchema.methods.isExpired = function () {
  return new Date() > new Date(this.currentPeriodEnd);
};

UserSubscriptionSchema.methods.daysUntilRenewal = function () {
  const now = new Date();
  const end = new Date(this.currentPeriodEnd);
  const diffTime = end - now;
  return Math.ceil(diffTime / (1000 * 60 * 60 * 24));
};

UserSubscriptionSchema.methods.cancel = function (reason = null) {
  this.cancelAtPeriodEnd = true;
  this.canceledAt = new Date();
  if (reason) {
    this.cancelReason = reason;
  }
  return this.save();
};

UserSubscriptionSchema.methods.reactivate = function () {
  this.cancelAtPeriodEnd = false;
  this.canceledAt = null;
  this.cancelReason = null;
  return this.save();
};

UserSubscriptionSchema.methods.toJSON = function () {
  const subscription = this.toObject({ virtuals: true });
  return subscription;
};

const UserSubscription = mongoose.models.UserSubscription ||
  mongoose.model("UserSubscription", UserSubscriptionSchema);

export default UserSubscription;
