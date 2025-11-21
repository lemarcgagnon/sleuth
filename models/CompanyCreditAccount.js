// models/CompanyCreditAccount.js
import mongoose from "mongoose";

const CompanyCreditAccountSchema = new mongoose.Schema(
  {
    company_id: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Company",
      required: [true, "Company ID is required"],
      unique: true,
      index: true,
    },
    // Credit balances
    total_credits: {
      type: Number,
      default: 0,
      min: [0, "Total credits cannot be negative"],
    },
    remaining_credits: {
      type: Number,
      default: 0,
      min: [0, "Remaining credits cannot be negative"],
    },
    // Lifetime statistics
    lifetime_purchased: {
      type: Number,
      default: 0,
      min: [0, "Lifetime purchased cannot be negative"],
    },
    lifetime_used: {
      type: Number,
      default: 0,
      min: [0, "Lifetime used cannot be negative"],
    },
    lifetime_granted: {
      type: Number,
      default: 0, // Free credits granted by admin
      min: [0, "Lifetime granted cannot be negative"],
    },
    // Currency
    currency: {
      type: String,
      default: "USD",
      enum: ["USD", "EUR", "GBP"],
      uppercase: true,
    },
    // Dates
    last_purchase_date: {
      type: Date,
    },
    last_used_date: {
      type: Date,
    },
    last_granted_date: {
      type: Date,
    },
    // Auto-recharge settings (optional feature)
    auto_recharge: {
      enabled: {
        type: Boolean,
        default: false,
      },
      threshold: {
        type: Number,
        default: 1000, // Recharge when balance drops below this
      },
      amount: {
        type: Number,
        default: 10000, // Amount to recharge
      },
      payment_method_id: {
        type: String,
      },
    },
    // Low balance alert settings
    alerts: {
      low_balance_threshold: {
        type: Number,
        default: 5000,
      },
      critical_balance_threshold: {
        type: Number,
        default: 1000,
      },
      last_low_balance_alert_sent: {
        type: Date,
      },
      last_critical_alert_sent: {
        type: Date,
      },
    },
    // Metadata
    notes: {
      type: String,
      maxlength: [1000, "Notes cannot exceed 1000 characters"],
    },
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

// Indexes for performance
CompanyCreditAccountSchema.index({ company_id: 1 }, { unique: true });
CompanyCreditAccountSchema.index({ remaining_credits: 1 });
CompanyCreditAccountSchema.index({ last_used_date: -1 });
CompanyCreditAccountSchema.index({ updatedAt: -1 });

// Virtual for usage percentage
CompanyCreditAccountSchema.virtual("usage_percentage").get(function () {
  if (this.total_credits === 0) return 0;
  return Math.round(((this.total_credits - this.remaining_credits) / this.total_credits) * 100);
});

// Instance methods

/**
 * Add credits (purchase or grant)
 */
CompanyCreditAccountSchema.methods.addCredits = async function (amount, source = "purchase") {
  if (amount <= 0) {
    throw new Error("Amount must be positive");
  }

  this.remaining_credits += amount;
  this.total_credits += amount;

  if (source === "purchase") {
    this.lifetime_purchased += amount;
    this.last_purchase_date = new Date();
  } else if (source === "grant") {
    this.lifetime_granted += amount;
    this.last_granted_date = new Date();
  }

  await this.save();
  return this;
};

/**
 * Deduct credits (consume)
 */
CompanyCreditAccountSchema.methods.deductCredits = async function (amount, preventNegative = true) {
  if (amount <= 0) {
    throw new Error("Amount must be positive");
  }

  if (preventNegative && this.remaining_credits < amount) {
    throw new Error(`Insufficient credits. Required: ${amount}, Available: ${this.remaining_credits}`);
  }

  this.remaining_credits -= amount;
  this.lifetime_used += amount;
  this.last_used_date = new Date();

  await this.save();
  return this;
};

/**
 * Check if enough credits available
 */
CompanyCreditAccountSchema.methods.hasCredits = function (amount) {
  return this.remaining_credits >= amount;
};

/**
 * Get balance status
 */
CompanyCreditAccountSchema.methods.getBalanceStatus = function () {
  const { remaining_credits, alerts } = this;

  if (remaining_credits <= alerts.critical_balance_threshold) {
    return {
      status: "critical",
      message: "Critical: Very low credit balance",
      color: "red",
    };
  } else if (remaining_credits <= alerts.low_balance_threshold) {
    return {
      status: "low",
      message: "Warning: Low credit balance",
      color: "yellow",
    };
  } else {
    return {
      status: "healthy",
      message: "Credit balance is healthy",
      color: "green",
    };
  }
};

/**
 * Check if low balance alert should be sent
 */
CompanyCreditAccountSchema.methods.shouldSendLowBalanceAlert = function () {
  const now = new Date();
  const oneDayAgo = new Date(now.getTime() - 24 * 60 * 60 * 1000);

  if (this.remaining_credits <= this.alerts.low_balance_threshold) {
    if (!this.alerts.last_low_balance_alert_sent || this.alerts.last_low_balance_alert_sent < oneDayAgo) {
      return true;
    }
  }
  return false;
};

/**
 * Check if critical balance alert should be sent
 */
CompanyCreditAccountSchema.methods.shouldSendCriticalAlert = function () {
  const now = new Date();
  const oneHourAgo = new Date(now.getTime() - 60 * 60 * 1000);

  if (this.remaining_credits <= this.alerts.critical_balance_threshold) {
    if (!this.alerts.last_critical_alert_sent || this.alerts.last_critical_alert_sent < oneHourAgo) {
      return true;
    }
  }
  return false;
};

/**
 * Mark alert as sent
 */
CompanyCreditAccountSchema.methods.markAlertSent = async function (alertType = "low") {
  if (alertType === "low") {
    this.alerts.last_low_balance_alert_sent = new Date();
  } else if (alertType === "critical") {
    this.alerts.last_critical_alert_sent = new Date();
  }
  await this.save();
  return this;
};

/**
 * Transfer credits to another company (admin only)
 */
CompanyCreditAccountSchema.methods.transferTo = async function (targetAccount, amount) {
  if (amount <= 0) {
    throw new Error("Amount must be positive");
  }

  if (this.remaining_credits < amount) {
    throw new Error("Insufficient credits for transfer");
  }

  // Deduct from source
  this.remaining_credits -= amount;
  await this.save();

  // Add to target
  await targetAccount.addCredits(amount, "transfer");

  return {
    from: this.company_id,
    to: targetAccount.company_id,
    amount,
  };
};

/**
 * Get credit usage report
 */
CompanyCreditAccountSchema.methods.getUsageReport = function () {
  return {
    company_id: this.company_id,
    current_balance: this.remaining_credits,
    total_credits: this.total_credits,
    usage_percentage: this.usage_percentage,
    lifetime: {
      purchased: this.lifetime_purchased,
      granted: this.lifetime_granted,
      used: this.lifetime_used,
      total_acquired: this.lifetime_purchased + this.lifetime_granted,
    },
    dates: {
      last_purchase: this.last_purchase_date,
      last_used: this.last_used_date,
      last_granted: this.last_granted_date,
    },
    balance_status: this.getBalanceStatus(),
    auto_recharge: this.auto_recharge.enabled
      ? {
          enabled: true,
          threshold: this.auto_recharge.threshold,
          amount: this.auto_recharge.amount,
        }
      : { enabled: false },
  };
};

/**
 * Reset credits (admin only - for testing or special cases)
 */
CompanyCreditAccountSchema.methods.resetCredits = async function (newBalance = 0) {
  this.remaining_credits = newBalance;
  this.total_credits = newBalance;
  await this.save();
  return this;
};

/**
 * Configure auto-recharge
 */
CompanyCreditAccountSchema.methods.configureAutoRecharge = async function (settings) {
  this.auto_recharge = {
    ...this.auto_recharge,
    ...settings,
  };
  await this.save();
  return this;
};

/**
 * Check if auto-recharge should trigger
 */
CompanyCreditAccountSchema.methods.shouldAutoRecharge = function () {
  return (
    this.auto_recharge.enabled &&
    this.remaining_credits <= this.auto_recharge.threshold &&
    this.auto_recharge.payment_method_id
  );
};

/**
 * JSON representation
 */
CompanyCreditAccountSchema.methods.toJSON = function () {
  const account = this.toObject({ virtuals: true });
  // Remove sensitive payment info in API responses
  if (account.auto_recharge) {
    delete account.auto_recharge.payment_method_id;
  }
  return account;
};

// Static methods

/**
 * Create account for a company
 */
CompanyCreditAccountSchema.statics.createForCompany = async function (companyId, initialCredits = 0) {
  const existingAccount = await this.findOne({ company_id: companyId });
  if (existingAccount) {
    throw new Error("Credit account already exists for this company");
  }

  return await this.create({
    company_id: companyId,
    total_credits: initialCredits,
    remaining_credits: initialCredits,
    lifetime_granted: initialCredits > 0 ? initialCredits : 0,
    last_granted_date: initialCredits > 0 ? new Date() : undefined,
  });
};

/**
 * Get account by company ID
 */
CompanyCreditAccountSchema.statics.getByCompanyId = async function (companyId) {
  let account = await this.findOne({ company_id: companyId });

  // Create if doesn't exist
  if (!account) {
    account = await this.createForCompany(companyId, 0);
  }

  return account;
};

/**
 * Find accounts with low balance
 */
CompanyCreditAccountSchema.statics.findLowBalance = async function (threshold = null) {
  const query = {};
  if (threshold !== null) {
    query.remaining_credits = { $lte: threshold };
  }

  return await this.find(query)
    .populate("company_id", "name status plan")
    .sort({ remaining_credits: 1 });
};

/**
 * Get statistics for admin dashboard
 */
CompanyCreditAccountSchema.statics.getStatistics = async function () {
  const stats = await this.aggregate([
    {
      $group: {
        _id: null,
        total_accounts: { $sum: 1 },
        total_remaining_credits: { $sum: "$remaining_credits" },
        total_lifetime_purchased: { $sum: "$lifetime_purchased" },
        total_lifetime_granted: { $sum: "$lifetime_granted" },
        total_lifetime_used: { $sum: "$lifetime_used" },
        avg_balance: { $avg: "$remaining_credits" },
      },
    },
  ]);

  const lowBalanceCount = await this.countDocuments({
    remaining_credits: { $lte: 5000 },
  });

  const criticalBalanceCount = await this.countDocuments({
    remaining_credits: { $lte: 1000 },
  });

  return {
    ...(stats[0] || {}),
    low_balance_accounts: lowBalanceCount,
    critical_balance_accounts: criticalBalanceCount,
  };
};

export default mongoose.models.CompanyCreditAccount ||
  mongoose.model("CompanyCreditAccount", CompanyCreditAccountSchema);
