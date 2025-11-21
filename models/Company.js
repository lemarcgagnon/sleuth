// models/Company.js
import mongoose from "mongoose";

const CompanySchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, "Company name is required"],
      trim: true,
      minlength: [2, "Company name must be at least 2 characters"],
      maxlength: [200, "Company name cannot exceed 200 characters"],
      index: true,
    },
    slug: {
      type: String,
      unique: true,
      lowercase: true,
      trim: true,
      index: true,
    },
    description: {
      type: String,
      trim: true,
      maxlength: [1000, "Description cannot exceed 1000 characters"],
    },
    status: {
      type: String,
      enum: ["active", "suspended", "deleted", "trial"],
      default: "active",
      index: true,
    },
    plan: {
      type: String,
      enum: ["free", "starter", "pro", "enterprise"],
      default: "free",
      index: true,
    },
    // Settings
    settings: {
      // User management
      allowUserSignup: {
        type: Boolean,
        default: false, // By default, only managers/admins can invite
      },
      requireApproval: {
        type: Boolean,
        default: true, // New users need manager/admin approval
      },
      allowUserPurchaseCredits: {
        type: Boolean,
        default: false, // By default, only company buys credits
      },
      // Limits
      maxUsers: {
        type: Number,
        default: 10, // Based on plan
      },
      // Features
      enableApiAccess: {
        type: Boolean,
        default: true,
      },
      enableAdvancedAnalytics: {
        type: Boolean,
        default: false, // Pro/Enterprise feature
      },
    },
    // Billing information
    billing: {
      stripeCustomerId: {
        type: String,
        index: true,
      },
      stripeSubscriptionId: {
        type: String,
        index: true,
      },
      subscriptionStatus: {
        type: String,
        enum: ["active", "cancelled", "expired", "past_due", "trialing"],
        default: "active",
      },
      subscriptionStartDate: {
        type: Date,
      },
      subscriptionEndDate: {
        type: Date,
      },
      billingEmail: {
        type: String,
        lowercase: true,
        trim: true,
      },
      // Billing address
      billingAddress: {
        company: String,
        line1: String,
        line2: String,
        city: String,
        state: String,
        postalCode: String,
        country: String,
      },
      taxId: String,
      vatNumber: String,
    },
    // Contact information
    contact: {
      primaryEmail: {
        type: String,
        lowercase: true,
        trim: true,
      },
      phone: String,
      website: String,
    },
    // Usage statistics
    stats: {
      totalUsers: {
        type: Number,
        default: 0,
      },
      activeUsers: {
        type: Number,
        default: 0,
      },
      totalConversations: {
        type: Number,
        default: 0,
      },
      totalMessages: {
        type: Number,
        default: 0,
      },
      totalTokensUsed: {
        type: Number,
        default: 0,
      },
      totalSpent: {
        type: Number,
        default: 0,
      },
      lastActivityAt: {
        type: Date,
      },
    },
    // Admin tracking
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    suspendedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
    },
    suspendedAt: {
      type: Date,
    },
    suspensionReason: {
      type: String,
    },
    deletedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
    },
    deletedAt: {
      type: Date,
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

// Indexes for performance
CompanySchema.index({ name: 1, status: 1 });
CompanySchema.index({ slug: 1 }, { unique: true, sparse: true });
CompanySchema.index({ status: 1, plan: 1 });
CompanySchema.index({ createdAt: -1 });
CompanySchema.index({ "billing.stripeCustomerId": 1 });
CompanySchema.index({ "stats.lastActivityAt": -1 });

// Pre-save middleware to generate slug
CompanySchema.pre("save", async function (next) {
  if (this.isNew || this.isModified("name")) {
    // Generate slug from name
    let baseSlug = this.name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "");

    // Ensure unique slug
    let slug = baseSlug;
    let counter = 1;
    while (true) {
      const existing = await this.constructor.findOne({ slug, _id: { $ne: this._id } });
      if (!existing) break;
      slug = `${baseSlug}-${counter}`;
      counter++;
    }
    this.slug = slug;
  }
  next();
});

// Instance methods

/**
 * Check if company is active
 */
CompanySchema.methods.isActive = function () {
  return this.status === "active" || this.status === "trial";
};

/**
 * Check if company has active subscription
 */
CompanySchema.methods.hasActiveSubscription = function () {
  return (
    this.billing.subscriptionStatus === "active" ||
    this.billing.subscriptionStatus === "trialing"
  );
};

/**
 * Suspend company
 */
CompanySchema.methods.suspend = async function (adminId, reason) {
  this.status = "suspended";
  this.suspendedBy = adminId;
  this.suspendedAt = new Date();
  this.suspensionReason = reason;
  await this.save();
  return this;
};

/**
 * Activate company
 */
CompanySchema.methods.activate = async function () {
  this.status = "active";
  this.suspendedBy = null;
  this.suspendedAt = null;
  this.suspensionReason = null;
  await this.save();
  return this;
};

/**
 * Soft delete company
 */
CompanySchema.methods.softDelete = async function (adminId) {
  this.status = "deleted";
  this.deletedBy = adminId;
  this.deletedAt = new Date();
  await this.save();
  return this;
};

/**
 * Update usage statistics
 */
CompanySchema.methods.updateStats = async function (updates) {
  Object.keys(updates).forEach((key) => {
    if (this.stats[key] !== undefined) {
      this.stats[key] = updates[key];
    }
  });
  this.stats.lastActivityAt = new Date();
  await this.save();
  return this;
};

/**
 * Increment usage statistics
 */
CompanySchema.methods.incrementStats = async function (field, amount = 1) {
  if (this.stats[field] !== undefined) {
    this.stats[field] += amount;
  }
  this.stats.lastActivityAt = new Date();
  await this.save();
  return this;
};

/**
 * Check if company can add more users
 */
CompanySchema.methods.canAddUsers = function () {
  return (
    this.isActive() &&
    this.stats.totalUsers < this.settings.maxUsers
  );
};

/**
 * Get plan limits
 */
CompanySchema.methods.getPlanLimits = function () {
  const limits = {
    free: {
      maxUsers: 3,
      tokens: 5000,
      conversations: 50,
      messages: 500,
      apiAccess: false,
      advancedAnalytics: false,
      support: "community",
    },
    starter: {
      maxUsers: 10,
      tokens: 50000,
      conversations: 500,
      messages: 5000,
      apiAccess: true,
      advancedAnalytics: false,
      support: "email",
    },
    pro: {
      maxUsers: 50,
      tokens: 500000,
      conversations: 5000,
      messages: 50000,
      apiAccess: true,
      advancedAnalytics: true,
      support: "priority",
    },
    enterprise: {
      maxUsers: -1, // unlimited
      tokens: -1, // unlimited
      conversations: -1,
      messages: -1,
      apiAccess: true,
      advancedAnalytics: true,
      support: "dedicated",
    },
  };
  return limits[this.plan] || limits.free;
};

/**
 * Check if feature is enabled for this plan
 */
CompanySchema.methods.hasFeature = function (feature) {
  const limits = this.getPlanLimits();
  return limits[feature] === true || limits[feature] === -1;
};

/**
 * JSON representation (exclude sensitive data)
 */
CompanySchema.methods.toJSON = function () {
  const company = this.toObject();
  // Remove sensitive billing details in API responses
  if (company.billing) {
    delete company.billing.stripeCustomerId;
    delete company.billing.stripeSubscriptionId;
  }
  return company;
};

/**
 * Get public company info (for user display)
 */
CompanySchema.methods.toPublic = function () {
  return {
    id: this._id,
    name: this.name,
    slug: this.slug,
    plan: this.plan,
    status: this.status,
    createdAt: this.createdAt,
  };
};

// Static methods

/**
 * Find active companies
 */
CompanySchema.statics.findActive = function () {
  return this.find({ status: { $in: ["active", "trial"] } });
};

/**
 * Find by slug
 */
CompanySchema.statics.findBySlug = function (slug) {
  return this.findOne({ slug, status: { $ne: "deleted" } });
};

/**
 * Get company statistics (for admin dashboard)
 */
CompanySchema.statics.getStatistics = async function () {
  const stats = await this.aggregate([
    {
      $group: {
        _id: "$status",
        count: { $sum: 1 },
        totalUsers: { $sum: "$stats.totalUsers" },
        totalRevenue: { $sum: "$stats.totalSpent" },
      },
    },
  ]);

  const planStats = await this.aggregate([
    {
      $match: { status: { $in: ["active", "trial"] } },
    },
    {
      $group: {
        _id: "$plan",
        count: { $sum: 1 },
      },
    },
  ]);

  return {
    byStatus: stats,
    byPlan: planStats,
  };
};

export default mongoose.models.Company || mongoose.model("Company", CompanySchema);
