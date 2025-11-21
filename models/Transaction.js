// models/Transaction.js - Billing transactions and invoices
import mongoose from "mongoose";

const TransactionSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    type: {
      type: String,
      enum: [
        "subscription",
        "token_purchase",
        "refund",
        "credit",
        "adjustment",
      ],
      required: true,
    },
    status: {
      type: String,
      enum: ["pending", "completed", "failed", "refunded", "cancelled"],
      default: "pending",
      index: true,
    },
    // Amount details
    amount: {
      type: Number,
      required: true,
    },
    currency: {
      type: String,
      default: "USD",
    },
    // Tokens (if applicable)
    tokens: {
      type: Number,
      default: 0,
    },
    // Payment provider info
    paymentProvider: {
      type: String,
      enum: ["stripe", "paypal", "manual", "credit"],
      default: "stripe",
    },
    paymentMethod: {
      type: String, // card, bank_transfer, etc
    },
    stripePaymentIntentId: {
      type: String,
      index: true,
    },
    stripeInvoiceId: {
      type: String,
      index: true,
    },
    // Subscription info (if applicable)
    subscriptionPlan: {
      type: String,
      enum: ["free", "starter", "pro", "enterprise"],
    },
    subscriptionPeriod: {
      start: Date,
      end: Date,
    },
    // Invoice details
    invoiceNumber: {
      type: String,
      unique: true,
      sparse: true,
      index: true,
    },
    invoiceUrl: {
      type: String,
    },
    // Tax and billing
    subtotal: {
      type: Number,
    },
    tax: {
      type: Number,
      default: 0,
    },
    taxRate: {
      type: Number,
      default: 0,
    },
    total: {
      type: Number,
    },
    // Description
    description: {
      type: String,
    },
    // Metadata
    metadata: {
      type: mongoose.Schema.Types.Mixed,
    },
    // Refund info
    refundedAt: {
      type: Date,
    },
    refundReason: {
      type: String,
    },
  },
  {
    timestamps: true,
  }
);

// Indexes
TransactionSchema.index({ userId: 1, createdAt: -1 });
TransactionSchema.index({ status: 1, createdAt: -1 });
TransactionSchema.index({ type: 1, status: 1 });
TransactionSchema.index({ invoiceNumber: 1 });

// Generate invoice number
TransactionSchema.pre("save", async function (next) {
  if (this.isNew && !this.invoiceNumber && this.type !== "credit") {
    const date = new Date();
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const count = await mongoose.model("Transaction").countDocuments({
      createdAt: {
        $gte: new Date(year, date.getMonth(), 1),
        $lt: new Date(year, date.getMonth() + 1, 1),
      },
    });
    this.invoiceNumber = `INV-${year}${month}-${String(count + 1).padStart(
      4,
      "0"
    )}`;
  }
  next();
});

export default mongoose.models.Transaction ||
  mongoose.model("Transaction", TransactionSchema);
