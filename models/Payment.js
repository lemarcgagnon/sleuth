// models/Payment.js
import mongoose from "mongoose";

const PaymentSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    invoiceId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Invoice",
      index: true,
    },
    subscriptionId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "UserSubscription",
      index: true,
    },
    // Provider info
    provider: {
      type: String,
      enum: ["stripe", "paypal", "manual"],
      required: true,
      index: true,
    },
    providerPaymentId: {
      type: String,
      required: true,
      unique: true,
      index: true,
      // Stripe: charge ID or payment intent ID
      // PayPal: transaction ID or order ID
    },
    providerCustomerId: {
      type: String,
      index: true,
    },
    // Payment method details (sanitized)
    paymentMethod: {
      type: {
        type: String, // "card", "bank_account", "paypal", etc.
      },
      last4: String,
      brand: String, // "visa", "mastercard", etc.
      expiryMonth: Number,
      expiryYear: Number,
      bankName: String,
      paypalEmail: String,
    },
    // Status
    status: {
      type: String,
      enum: [
        "pending",
        "processing",
        "succeeded",
        "failed",
        "canceled",
        "refunded",
        "partially_refunded",
      ],
      required: true,
      default: "pending",
      index: true,
    },
    // Amounts
    amount: {
      type: Number,
      required: true,
      min: 0,
    },
    amountRefunded: {
      type: Number,
      default: 0,
      min: 0,
    },
    currency: {
      type: String,
      required: true,
      default: "USD",
      uppercase: true,
    },
    // Fees
    feeAmount: {
      type: Number,
      min: 0,
    },
    netAmount: {
      type: Number,
      min: 0,
    },
    // Dates
    paidAt: {
      type: Date,
      index: true,
    },
    refundedAt: {
      type: Date,
    },
    canceledAt: {
      type: Date,
    },
    // Failure info
    failureCode: {
      type: String,
    },
    failureMessage: {
      type: String,
    },
    // Refund info
    refunds: [
      {
        refundId: String,
        amount: Number,
        reason: String,
        status: String,
        createdAt: {
          type: Date,
          default: Date.now,
        },
      },
    ],
    // Receipt
    receiptUrl: {
      type: String,
    },
    receiptNumber: {
      type: String,
    },
    // Billing details (snapshot)
    billingDetails: {
      name: String,
      email: String,
      phone: String,
      address: {
        line1: String,
        line2: String,
        city: String,
        state: String,
        postalCode: String,
        country: String,
      },
    },
    // Metadata
    description: {
      type: String,
    },
    metadata: {
      type: Map,
      of: String,
    },
  },
  {
    timestamps: true,
  }
);

// Indexes
PaymentSchema.index({ userId: 1, createdAt: -1 });
PaymentSchema.index({ status: 1, createdAt: -1 });
PaymentSchema.index({ providerPaymentId: 1 });
PaymentSchema.index({ invoiceId: 1 });

// Instance methods
PaymentSchema.methods.isSuccessful = function () {
  return this.status === "succeeded";
};

PaymentSchema.methods.isFailed = function () {
  return this.status === "failed";
};

PaymentSchema.methods.isRefunded = function () {
  return this.status === "refunded" || this.status === "partially_refunded";
};

PaymentSchema.methods.markAsSucceeded = function (paidAt = new Date()) {
  this.status = "succeeded";
  this.paidAt = paidAt;
  return this.save();
};

PaymentSchema.methods.markAsFailed = function (code, message) {
  this.status = "failed";
  this.failureCode = code;
  this.failureMessage = message;
  return this.save();
};

PaymentSchema.methods.addRefund = function (refundId, amount, reason = null) {
  this.refunds.push({
    refundId,
    amount,
    reason,
    status: "succeeded",
    createdAt: new Date(),
  });

  this.amountRefunded += amount;

  if (this.amountRefunded >= this.amount) {
    this.status = "refunded";
    this.refundedAt = new Date();
  } else {
    this.status = "partially_refunded";
  }

  return this.save();
};

PaymentSchema.methods.toJSON = function () {
  const payment = this.toObject();
  // Never expose sensitive payment method details beyond what's already sanitized
  return payment;
};

export default mongoose.models.Payment ||
  mongoose.model("Payment", PaymentSchema);
