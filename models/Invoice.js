// models/Invoice.js
import mongoose from "mongoose";

const InvoiceLineItemSchema = new mongoose.Schema({
  description: {
    type: String,
    required: true,
  },
  quantity: {
    type: Number,
    required: true,
    default: 1,
    min: 0,
  },
  unitPrice: {
    type: Number,
    required: true,
    min: 0,
  },
  amount: {
    type: Number,
    required: true,
    min: 0,
  },
  meteredMetric: {
    type: String,
    // e.g., "tokens", "api_calls" - for metered billing items
  },
  meteredUsageRecordIds: [
    {
      type: mongoose.Schema.Types.ObjectId,
      ref: "UsageRecord",
    },
  ],
  metadata: {
    type: Map,
    of: String,
  },
});

const InvoiceSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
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
    providerInvoiceId: {
      type: String,
      required: true,
      unique: true,
      index: true,
    },
    // Invoice number (auto-generated)
    invoiceNumber: {
      type: String,
      unique: true,
      index: true,
    },
    // Status
    status: {
      type: String,
      enum: ["draft", "open", "paid", "void", "uncollectible"],
      required: true,
      default: "draft",
      index: true,
    },
    // Amounts
    subtotalAmount: {
      type: Number,
      required: true,
      min: 0,
    },
    taxAmount: {
      type: Number,
      default: 0,
      min: 0,
    },
    discountAmount: {
      type: Number,
      default: 0,
      min: 0,
    },
    totalAmount: {
      type: Number,
      required: true,
      min: 0,
    },
    amountPaid: {
      type: Number,
      default: 0,
      min: 0,
    },
    amountRemaining: {
      type: Number,
      min: 0,
    },
    currency: {
      type: String,
      required: true,
      default: "USD",
      uppercase: true,
    },
    // Line items
    lineItems: [InvoiceLineItemSchema],
    // Dates
    periodStart: {
      type: Date,
      required: true,
    },
    periodEnd: {
      type: Date,
      required: true,
    },
    issuedAt: {
      type: Date,
      default: Date.now,
    },
    dueAt: {
      type: Date,
    },
    paidAt: {
      type: Date,
      index: true,
    },
    voidedAt: {
      type: Date,
    },
    // Billing details (snapshot at invoice time)
    billingDetails: {
      name: String,
      email: String,
      company: String,
      address: {
        line1: String,
        line2: String,
        city: String,
        state: String,
        postalCode: String,
        country: String,
      },
      taxId: String,
      taxIdType: String,
    },
    // Payment info
    paymentId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Payment",
    },
    // Metadata
    description: {
      type: String,
    },
    notes: {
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
InvoiceSchema.index({ userId: 1, createdAt: -1 });
InvoiceSchema.index({ status: 1, dueAt: 1 });
InvoiceSchema.index({ providerInvoiceId: 1 });
InvoiceSchema.index({ invoiceNumber: 1 });

// Pre-save hook to generate invoice number
InvoiceSchema.pre("save", async function (next) {
  if (!this.invoiceNumber && this.isNew) {
    const date = new Date();
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, "0");

    // Count invoices this month
    const count = await mongoose.models.Invoice.countDocuments({
      createdAt: {
        $gte: new Date(year, date.getMonth(), 1),
        $lt: new Date(year, date.getMonth() + 1, 1),
      },
    });

    this.invoiceNumber = `INV-${year}${month}-${String(count + 1).padStart(4, "0")}`;
  }

  // Calculate amount remaining
  if (this.totalAmount !== undefined && this.amountPaid !== undefined) {
    this.amountRemaining = this.totalAmount - this.amountPaid;
  }

  next();
});

// Instance methods
InvoiceSchema.methods.isPaid = function () {
  return this.status === "paid" && this.amountPaid >= this.totalAmount;
};

InvoiceSchema.methods.isOverdue = function () {
  return (
    this.status === "open" &&
    this.dueAt &&
    new Date() > new Date(this.dueAt)
  );
};

InvoiceSchema.methods.markAsPaid = function (paymentId, paidAt = new Date()) {
  this.status = "paid";
  this.paidAt = paidAt;
  this.amountPaid = this.totalAmount;
  this.amountRemaining = 0;
  if (paymentId) {
    this.paymentId = paymentId;
  }
  return this.save();
};

InvoiceSchema.methods.void = function () {
  this.status = "void";
  this.voidedAt = new Date();
  return this.save();
};

InvoiceSchema.methods.addLineItem = function (item) {
  this.lineItems.push(item);
  this.recalculateTotals();
};

InvoiceSchema.methods.recalculateTotals = function () {
  this.subtotalAmount = this.lineItems.reduce(
    (sum, item) => sum + item.amount,
    0
  );
  this.totalAmount =
    this.subtotalAmount + this.taxAmount - this.discountAmount;
  this.amountRemaining = this.totalAmount - this.amountPaid;
};

InvoiceSchema.methods.toJSON = function () {
  const invoice = this.toObject();
  return invoice;
};

export default mongoose.models.Invoice ||
  mongoose.model("Invoice", InvoiceSchema);
