// models/PaymentAccount.js
import mongoose from "mongoose";

const PaymentAccountSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      unique: true,
      index: true,
    },
    // Default provider
    defaultPaymentProvider: {
      type: String,
      enum: ["stripe", "paypal", null],
      default: null,
    },
    // Stripe
    stripeCustomerId: {
      type: String,
      index: true,
      sparse: true,
    },
    stripeDefaultPaymentMethodId: {
      type: String,
    },
    stripeSubscriptionId: {
      type: String,
      index: true,
      sparse: true,
    },
    // PayPal
    paypalPayerId: {
      type: String,
      index: true,
      sparse: true,
    },
    paypalSubscriptionId: {
      type: String,
      index: true,
      sparse: true,
    },
    paypalBillingAgreementId: {
      type: String,
      index: true,
      sparse: true,
    },
    // Metadata
    lastPaymentAt: {
      type: Date,
    },
    lastPaymentProvider: {
      type: String,
      enum: ["stripe", "paypal"],
    },
    lastPaymentAmount: {
      type: Number,
    },
    lastPaymentCurrency: {
      type: String,
    },
  },
  {
    timestamps: true,
  }
);

// Indexes
PaymentAccountSchema.index({ userId: 1 });
PaymentAccountSchema.index({ stripeCustomerId: 1 }, { sparse: true });
PaymentAccountSchema.index({ paypalPayerId: 1 }, { sparse: true });

// Instance methods
PaymentAccountSchema.methods.hasStripe = function () {
  return !!this.stripeCustomerId;
};

PaymentAccountSchema.methods.hasPayPal = function () {
  return !!this.paypalPayerId;
};

PaymentAccountSchema.methods.hasPaymentMethod = function () {
  return this.hasStripe() || this.hasPayPal();
};

PaymentAccountSchema.methods.toJSON = function () {
  const account = this.toObject();
  return account;
};

export default mongoose.models.PaymentAccount ||
  mongoose.model("PaymentAccount", PaymentAccountSchema);
