// models/Usage.js - Track detailed usage per conversation/message
import mongoose from "mongoose";

const UsageSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    conversationId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Conversation",
      index: true,
    },
    type: {
      type: String,
      enum: ["message", "conversation", "api_call", "token_purchase"],
      required: true,
    },
    // Token consumption
    tokensUsed: {
      type: Number,
      default: 0,
    },
    tokensInput: {
      type: Number,
      default: 0,
    },
    tokensOutput: {
      type: Number,
      default: 0,
    },
    // Cost calculation
    cost: {
      type: Number,
      default: 0,
    },
    currency: {
      type: String,
      default: "USD",
    },
    // Model info
    model: {
      type: String,
      default: "grok-beta",
    },
    provider: {
      type: String,
      default: "grok",
    },
    // Request details
    requestDuration: {
      type: Number, // in milliseconds
    },
    success: {
      type: Boolean,
      default: true,
    },
    error: {
      type: String,
    },
    // Metadata
    metadata: {
      type: mongoose.Schema.Types.Mixed,
    },
  },
  {
    timestamps: true,
  }
);

// Indexes for efficient querying
UsageSchema.index({ userId: 1, createdAt: -1 });
UsageSchema.index({ conversationId: 1, createdAt: -1 });
UsageSchema.index({ createdAt: -1 });
UsageSchema.index({ userId: 1, type: 1, createdAt: -1 });

export default mongoose.models.Usage || mongoose.model("Usage", UsageSchema);
