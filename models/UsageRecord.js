// models/UsageRecord.js
import mongoose from "mongoose";

const UsageRecordSchema = new mongoose.Schema(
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
    // Metric tracking
    metric: {
      type: String,
      required: true,
      index: true,
      // e.g., "tokens", "requests", "storage_gb", "api_calls", "messages"
    },
    amount: {
      type: Number,
      required: true,
      min: 0,
    },
    unit: {
      type: String,
      default: "count",
      // e.g., "count", "bytes", "seconds", "tokens"
    },
    // Period
    periodStart: {
      type: Date,
      required: true,
      index: true,
    },
    periodEnd: {
      type: Date,
      required: true,
      index: true,
    },
    // Source of usage
    source: {
      type: String,
      required: true,
      index: true,
      // e.g., "llm_api", "file_upload", "chat_message", "api_call"
    },
    sourceId: {
      type: String,
      // Reference ID to the source (e.g., conversation ID, file ID)
    },
    // Cost tracking
    unitCost: {
      type: Number,
      min: 0,
    },
    totalCost: {
      type: Number,
      min: 0,
    },
    currency: {
      type: String,
      default: "USD",
      uppercase: true,
    },
    // Metadata
    metadata: {
      model: String, // e.g., "grok-2", "gpt-4"
      endpoint: String,
      ipAddress: String,
      userAgent: String,
    },
    // Billing
    billed: {
      type: Boolean,
      default: false,
      index: true,
    },
    invoiceId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Invoice",
      index: true,
    },
  },
  {
    timestamps: true,
  }
);

// Indexes for efficient querying
UsageRecordSchema.index({ userId: 1, createdAt: -1 });
UsageRecordSchema.index({ userId: 1, metric: 1, periodStart: 1 });
UsageRecordSchema.index({ periodStart: 1, periodEnd: 1 });
UsageRecordSchema.index({ billed: 1, userId: 1 });
UsageRecordSchema.index({ source: 1, createdAt: -1 });

// Statics for aggregation
UsageRecordSchema.statics.getUserUsageForPeriod = async function (
  userId,
  startDate,
  endDate,
  metric = null
) {
  const match = {
    userId,
    createdAt: {
      $gte: startDate,
      $lte: endDate,
    },
  };

  if (metric) {
    match.metric = metric;
  }

  return await this.aggregate([
    { $match: match },
    {
      $group: {
        _id: "$metric",
        totalAmount: { $sum: "$amount" },
        totalCost: { $sum: "$totalCost" },
        count: { $sum: 1 },
      },
    },
    {
      $project: {
        metric: "$_id",
        totalAmount: 1,
        totalCost: 1,
        count: 1,
        _id: 0,
      },
    },
  ]);
};

UsageRecordSchema.statics.getUnbilledUsage = async function (userId) {
  return await this.find({
    userId,
    billed: false,
  }).sort({ createdAt: 1 });
};

// Instance methods
UsageRecordSchema.methods.markAsBilled = function (invoiceId) {
  this.billed = true;
  this.invoiceId = invoiceId;
  return this.save();
};

UsageRecordSchema.methods.toJSON = function () {
  const record = this.toObject();
  return record;
};

const UsageRecord = mongoose.models.UsageRecord ||
  mongoose.model("UsageRecord", UsageRecordSchema);

export default UsageRecord;
