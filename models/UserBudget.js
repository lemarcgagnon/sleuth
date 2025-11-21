// models/UserBudget.js
import mongoose from "mongoose";

const UserBudgetSchema = new mongoose.Schema(
  {
    user_id: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: [true, "User ID is required"],
      index: true,
    },
    company_id: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Company",
      required: [true, "Company ID is required"],
      index: true,
    },
    // Budget limits
    max_tokens_per_period: {
      type: Number,
      required: [true, "Max tokens per period is required"],
      min: [0, "Max tokens cannot be negative"],
      default: 10000, // Default 10k tokens per month
    },
    used_tokens_current_period: {
      type: Number,
      default: 0,
      min: [0, "Used tokens cannot be negative"],
    },
    // Period configuration
    period_type: {
      type: String,
      enum: ["daily", "weekly", "monthly", "yearly", "custom"],
      default: "monthly",
    },
    period_start: {
      type: Date,
      required: [true, "Period start is required"],
      default: () => {
        const now = new Date();
        return new Date(now.getFullYear(), now.getMonth(), 1); // Start of current month
      },
    },
    period_end: {
      type: Date,
      required: [true, "Period end is required"],
      default: () => {
        const now = new Date();
        return new Date(now.getFullYear(), now.getMonth() + 1, 0, 23, 59, 59); // End of current month
      },
    },
    // Status
    is_active: {
      type: Boolean,
      default: true,
      index: true,
    },
    is_unlimited: {
      type: Boolean,
      default: false, // If true, max_tokens_per_period is ignored
    },
    // Allocation tracking
    allocated_by: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User", // Manager or admin who set this budget
      required: true,
    },
    allocated_at: {
      type: Date,
      default: Date.now,
    },
    last_modified_by: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
    },
    last_modified_at: {
      type: Date,
    },
    // Usage tracking
    lifetime_tokens_used: {
      type: Number,
      default: 0,
      min: [0, "Lifetime tokens cannot be negative"],
    },
    last_usage_date: {
      type: Date,
    },
    // Alert settings
    alerts: {
      enabled: {
        type: Boolean,
        default: true,
      },
      threshold_percentage: {
        type: Number,
        default: 80, // Alert at 80% usage
        min: [0, "Threshold cannot be negative"],
        max: [100, "Threshold cannot exceed 100%"],
      },
      last_alert_sent: {
        type: Date,
      },
    },
    // Notes
    notes: {
      type: String,
      maxlength: [500, "Notes cannot exceed 500 characters"],
    },
    // Metadata
    metadata: {
      type: Map,
      of: mongoose.Schema.Types.Mixed,
      default: {},
    },
  },
  {
    timestamps: true, // createdAt, updatedAt
  }
);

// Compound indexes for performance
UserBudgetSchema.index({ user_id: 1, company_id: 1 }, { unique: true });
UserBudgetSchema.index({ company_id: 1, is_active: 1 });
UserBudgetSchema.index({ period_end: 1 });
UserBudgetSchema.index({ used_tokens_current_period: 1 });

// Virtual for usage percentage
UserBudgetSchema.virtual("usage_percentage").get(function () {
  if (this.is_unlimited || this.max_tokens_per_period === 0) return 0;
  return Math.round((this.used_tokens_current_period / this.max_tokens_per_period) * 100);
});

// Virtual for remaining tokens
UserBudgetSchema.virtual("remaining_tokens").get(function () {
  if (this.is_unlimited) return Infinity;
  return Math.max(0, this.max_tokens_per_period - this.used_tokens_current_period);
});

// Virtual for is budget exceeded
UserBudgetSchema.virtual("is_exceeded").get(function () {
  if (this.is_unlimited) return false;
  return this.used_tokens_current_period >= this.max_tokens_per_period;
});

// Instance methods

/**
 * Consume tokens from budget
 */
UserBudgetSchema.methods.consumeTokens = async function (amount) {
  if (amount <= 0) {
    throw new Error("Amount must be positive");
  }

  // Check if unlimited
  if (this.is_unlimited) {
    this.lifetime_tokens_used += amount;
    this.last_usage_date = new Date();
    await this.save();
    return this;
  }

  // Check if budget exceeded
  if (this.used_tokens_current_period + amount > this.max_tokens_per_period) {
    throw new Error(
      `Budget exceeded. Required: ${amount}, Available: ${this.remaining_tokens}`
    );
  }

  this.used_tokens_current_period += amount;
  this.lifetime_tokens_used += amount;
  this.last_usage_date = new Date();

  await this.save();
  return this;
};

/**
 * Check if enough tokens available
 */
UserBudgetSchema.methods.hasTokensAvailable = function (amount) {
  if (this.is_unlimited) return true;
  return this.remaining_tokens >= amount;
};

/**
 * Reset period (called when period ends)
 */
UserBudgetSchema.methods.resetPeriod = async function () {
  this.used_tokens_current_period = 0;

  // Calculate new period based on period_type
  const now = new Date();
  switch (this.period_type) {
    case "daily":
      this.period_start = new Date(now.setHours(0, 0, 0, 0));
      this.period_end = new Date(now.setHours(23, 59, 59, 999));
      break;
    case "weekly":
      const dayOfWeek = now.getDay();
      this.period_start = new Date(now.setDate(now.getDate() - dayOfWeek));
      this.period_start.setHours(0, 0, 0, 0);
      this.period_end = new Date(this.period_start);
      this.period_end.setDate(this.period_end.getDate() + 6);
      this.period_end.setHours(23, 59, 59, 999);
      break;
    case "monthly":
      this.period_start = new Date(now.getFullYear(), now.getMonth(), 1);
      this.period_end = new Date(now.getFullYear(), now.getMonth() + 1, 0, 23, 59, 59, 999);
      break;
    case "yearly":
      this.period_start = new Date(now.getFullYear(), 0, 1);
      this.period_end = new Date(now.getFullYear(), 11, 31, 23, 59, 59, 999);
      break;
    default:
      // Custom - don't auto-calculate, must be set manually
      break;
  }

  await this.save();
  return this;
};

/**
 * Check if period has ended
 */
UserBudgetSchema.methods.isPeriodEnded = function () {
  return new Date() > this.period_end;
};

/**
 * Get budget status
 */
UserBudgetSchema.methods.getStatus = function () {
  if (!this.is_active) {
    return {
      status: "inactive",
      message: "Budget is inactive",
      color: "gray",
    };
  }

  if (this.is_unlimited) {
    return {
      status: "unlimited",
      message: "Unlimited budget",
      color: "blue",
    };
  }

  const percentage = this.usage_percentage;

  if (percentage >= 100) {
    return {
      status: "exceeded",
      message: "Budget exceeded",
      color: "red",
    };
  } else if (percentage >= this.alerts.threshold_percentage) {
    return {
      status: "warning",
      message: `Budget ${percentage}% used`,
      color: "orange",
    };
  } else if (percentage >= 50) {
    return {
      status: "moderate",
      message: `Budget ${percentage}% used`,
      color: "yellow",
    };
  } else {
    return {
      status: "healthy",
      message: `Budget ${percentage}% used`,
      color: "green",
    };
  }
};

/**
 * Check if alert should be sent
 */
UserBudgetSchema.methods.shouldSendAlert = function () {
  if (!this.alerts.enabled || this.is_unlimited) return false;

  const percentage = this.usage_percentage;
  if (percentage < this.alerts.threshold_percentage) return false;

  // Don't send alert more than once per day
  if (this.alerts.last_alert_sent) {
    const oneDayAgo = new Date(Date.now() - 24 * 60 * 60 * 1000);
    if (this.alerts.last_alert_sent > oneDayAgo) return false;
  }

  return true;
};

/**
 * Mark alert as sent
 */
UserBudgetSchema.methods.markAlertSent = async function () {
  this.alerts.last_alert_sent = new Date();
  await this.save();
  return this;
};

/**
 * Update budget limit
 */
UserBudgetSchema.methods.updateLimit = async function (newLimit, modifiedBy) {
  if (newLimit < 0) {
    throw new Error("Budget limit cannot be negative");
  }

  this.max_tokens_per_period = newLimit;
  this.last_modified_by = modifiedBy;
  this.last_modified_at = new Date();

  await this.save();
  return this;
};

/**
 * Set unlimited budget
 */
UserBudgetSchema.methods.setUnlimited = async function (modifiedBy) {
  this.is_unlimited = true;
  this.last_modified_by = modifiedBy;
  this.last_modified_at = new Date();

  await this.save();
  return this;
};

/**
 * Deactivate budget
 */
UserBudgetSchema.methods.deactivate = async function () {
  this.is_active = false;
  await this.save();
  return this;
};

/**
 * Activate budget
 */
UserBudgetSchema.methods.activate = async function () {
  this.is_active = true;
  await this.save();
  return this;
};

/**
 * Get budget report
 */
UserBudgetSchema.methods.getReport = function () {
  return {
    user_id: this.user_id,
    company_id: this.company_id,
    period: {
      type: this.period_type,
      start: this.period_start,
      end: this.period_end,
      is_ended: this.isPeriodEnded(),
    },
    current_period: {
      limit: this.is_unlimited ? "unlimited" : this.max_tokens_per_period,
      used: this.used_tokens_current_period,
      remaining: this.is_unlimited ? "unlimited" : this.remaining_tokens,
      percentage: this.usage_percentage,
    },
    lifetime: {
      total_used: this.lifetime_tokens_used,
    },
    status: this.getStatus(),
    is_active: this.is_active,
    last_usage: this.last_usage_date,
  };
};

/**
 * JSON representation
 */
UserBudgetSchema.methods.toJSON = function () {
  const budget = this.toObject({ virtuals: true });
  return budget;
};

// Static methods

/**
 * Create budget for user
 */
UserBudgetSchema.statics.createForUser = async function (
  userId,
  companyId,
  maxTokens,
  allocatedBy,
  options = {}
) {
  const existingBudget = await this.findOne({ user_id: userId, company_id: companyId });
  if (existingBudget) {
    throw new Error("Budget already exists for this user in this company");
  }

  const budgetData = {
    user_id: userId,
    company_id: companyId,
    max_tokens_per_period: maxTokens,
    allocated_by: allocatedBy,
    ...options,
  };

  return await this.create(budgetData);
};

/**
 * Get budget for user
 */
UserBudgetSchema.statics.getForUser = async function (userId, companyId) {
  const budget = await this.findOne({ user_id: userId, company_id: companyId, is_active: true });
  return budget;
};

/**
 * Get all budgets for company
 */
UserBudgetSchema.statics.getForCompany = async function (companyId) {
  return await this.find({ company_id: companyId })
    .populate("user_id", "name email role")
    .populate("allocated_by", "name email")
    .sort({ used_tokens_current_period: -1 });
};

/**
 * Find budgets that need period reset
 */
UserBudgetSchema.statics.findExpiredPeriods = async function () {
  const now = new Date();
  return await this.find({
    period_end: { $lt: now },
    is_active: true,
  });
};

/**
 * Find budgets exceeding threshold
 */
UserBudgetSchema.statics.findExceedingThreshold = async function (companyId = null) {
  const query = { is_active: true, is_unlimited: false };
  if (companyId) {
    query.company_id = companyId;
  }

  const budgets = await this.find(query)
    .populate("user_id", "name email")
    .populate("company_id", "name");

  return budgets.filter((budget) => {
    const percentage = budget.usage_percentage;
    return percentage >= budget.alerts.threshold_percentage;
  });
};

/**
 * Get statistics for company
 */
UserBudgetSchema.statics.getCompanyStatistics = async function (companyId) {
  const stats = await this.aggregate([
    { $match: { company_id: new mongoose.Types.ObjectId(companyId), is_active: true } },
    {
      $group: {
        _id: null,
        total_budgets: { $sum: 1 },
        total_allocated: { $sum: "$max_tokens_per_period" },
        total_used: { $sum: "$used_tokens_current_period" },
        avg_usage_percentage: {
          $avg: {
            $cond: [
              { $eq: ["$is_unlimited", true] },
              0,
              {
                $multiply: [
                  { $divide: ["$used_tokens_current_period", "$max_tokens_per_period"] },
                  100,
                ],
              },
            ],
          },
        },
      },
    },
  ]);

  const exceededCount = await this.countDocuments({
    company_id: companyId,
    is_active: true,
    is_unlimited: false,
    $expr: { $gte: ["$used_tokens_current_period", "$max_tokens_per_period"] },
  });

  return {
    ...(stats[0] || {}),
    budgets_exceeded: exceededCount,
  };
};

export default mongoose.models.UserBudget || mongoose.model("UserBudget", UserBudgetSchema);
