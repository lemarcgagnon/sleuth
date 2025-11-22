// models/User.js
import mongoose from "mongoose";

const UserSchema = new mongoose.Schema(
  {
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
      index: true,
    },
    password: {
      type: String,
      required: true,
    },
    name: {
      type: String,
      required: true,
      trim: true,
    },
    // Enhanced profile fields
    firstName: {
      type: String,
      trim: true,
    },
    lastName: {
      type: String,
      trim: true,
    },
    phone: {
      type: String,
      trim: true,
    },
    dateOfBirth: {
      type: Date,
    },
    company: {
      type: String,
      trim: true,
      // DEPRECATED: Use company_id instead. Kept for migration compatibility.
    },
    company_id: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Company",
      index: true,
      // Will be required after migration is complete
    },
    departmentId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Department",
      index: true,
    },
    // Group memberships
    groups: [{
      type: mongoose.Schema.Types.ObjectId,
      ref: "Group",
    }],
    jobTitle: {
      type: String,
      trim: true,
    },
    role: {
      type: String,
      enum: ["user", "manager", "admin"],
      default: "user",
    },
    status: {
      type: String,
      enum: [
        "active",
        "suspended",
        "deleted",
        "pending_verification",
        "pending_approval",
      ],
      default: "pending_verification",
    },
    // Approval workflow
    approvedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
    },
    approvedAt: {
      type: Date,
    },
    rejectedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
    },
    rejectedAt: {
      type: Date,
    },
    rejectionReason: {
      type: String,
    },
    lastLoginAt: {
      type: Date,
    },
    // Email verification
    emailVerified: {
      type: Boolean,
      default: false,
    },
    emailVerificationToken: {
      type: String,
      index: true,
    },
    emailVerificationExpires: {
      type: Date,
    },
    // Password reset
    passwordResetToken: {
      type: String,
      index: true,
    },
    passwordResetExpires: {
      type: Date,
    },
    // Subscription & Billing
    subscription: {
      plan: {
        type: String,
        enum: ["free", "starter", "pro", "enterprise"],
        default: "free",
      },
      status: {
        type: String,
        enum: ["active", "cancelled", "expired", "past_due"],
        default: "active",
      },
      startDate: {
        type: Date,
        default: Date.now,
      },
      endDate: {
        type: Date,
      },
      stripeCustomerId: {
        type: String,
        index: true,
      },
      stripeSubscriptionId: {
        type: String,
        index: true,
      },
      cancelAtPeriodEnd: {
        type: Boolean,
        default: false,
      },
    },
    // Token/Credit System
    tokens: {
      balance: {
        type: Number,
        default: 1000, // Free tier starts with 1000 tokens
        min: 0,
      },
      used: {
        type: Number,
        default: 0,
        min: 0,
      },
      limit: {
        type: Number,
        default: 1000, // Monthly limit based on plan
      },
      resetDate: {
        type: Date,
        default: () => {
          const date = new Date();
          date.setMonth(date.getMonth() + 1);
          return date;
        },
      },
    },
    // Usage tracking
    totalConversations: {
      type: Number,
      default: 0,
      // DEPRECATED: Use appData.chat.totalConversations instead
      // Kept for backward compatibility during migration
    },
    totalMessages: {
      type: Number,
      default: 0,
      // DEPRECATED: Use appData.chat.totalMessages instead
      // Kept for backward compatibility during migration
    },
    totalTokensUsed: {
      type: Number,
      default: 0,
    },
    totalSpent: {
      type: Number,
      default: 0,
    },
    // Multi-App Data Storage
    // Generic storage for app-specific data (chat, teaching, video, etc.)
    appData: {
      type: Map,
      of: mongoose.Schema.Types.Mixed,
      default: () => new Map(),
      // Structure:
      // {
      //   chat: {
      //     totalConversations: 50,
      //     totalMessages: 200,
      //     preferences: { defaultLLMProvider: 'grok' }
      //   },
      //   teaching: {
      //     totalLessons: 10,
      //     totalStudents: 5,
      //     preferences: { ... }
      //   }
      // }
    },
    // Billing information
    billing: {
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
      vatNumber: String,
    },
    // Shipping address
    shipping: {
      address: {
        line1: String,
        line2: String,
        city: String,
        state: String,
        postalCode: String,
        country: String,
      },
      phone: String,
      instructions: String,
    },
    // Payment methods
    paymentMethods: [
      {
        type: {
          type: String,
          enum: ["card", "bank", "paypal", "other"],
        },
        last4: String,
        brand: String,
        expiryMonth: Number,
        expiryYear: Number,
        isDefault: Boolean,
        stripePaymentMethodId: String,
        createdAt: {
          type: Date,
          default: Date.now,
        },
      },
    ],
    // Preferences
    preferences: {
      defaultLLMProvider: {
        type: String,
        default: null,
      },
      theme: {
        type: String,
        enum: ["light", "dark"],
        default: "light",
      },
      emailNotifications: {
        type: Boolean,
        default: true,
      },
      usageAlerts: {
        type: Boolean,
        default: true,
      },
    },
    // Terms acceptance
    termsAcceptedAt: {
      type: Date,
    },
    termsAcceptedVersion: {
      type: String,
    },
  },
  {
    timestamps: true, // createdAt, updatedAt
  }
);

// Indexes
UserSchema.index({ email: 1 });
UserSchema.index({ role: 1, status: 1 });
UserSchema.index({ company_id: 1 });
UserSchema.index({ company_id: 1, role: 1 });
UserSchema.index({ company_id: 1, status: 1 });
UserSchema.index({ createdAt: -1 });
UserSchema.index({ "subscription.plan": 1, "subscription.status": 1 });
UserSchema.index({ "subscription.stripeCustomerId": 1 });
UserSchema.index({ "tokens.resetDate": 1 });

// Instance methods
UserSchema.methods.toJSON = function () {
  const user = this.toObject();
  delete user.password;
  delete user.emailVerificationToken;
  delete user.passwordResetToken;
  return user;
};

// Check if user has enough tokens
UserSchema.methods.hasTokens = function (amount) {
  return this.tokens.balance >= amount;
};

// Consume tokens
UserSchema.methods.consumeTokens = async function (amount, cost = 0) {
  if (!this.hasTokens(amount)) {
    throw new Error("Insufficient tokens");
  }
  this.tokens.balance -= amount;
  this.tokens.used += amount;
  this.totalTokensUsed += amount;
  this.totalSpent += cost;
  await this.save();
  return this.tokens.balance;
};

// Add tokens
UserSchema.methods.addTokens = async function (amount) {
  this.tokens.balance += amount;
  await this.save();
  return this.tokens.balance;
};

// Check if token limit needs reset
UserSchema.methods.checkTokenReset = async function () {
  const now = new Date();
  if (now >= this.tokens.resetDate) {
    // Reset monthly tokens
    const plan = this.subscription.plan;
    const limits = {
      free: 1000,
      starter: 10000,
      pro: 100000,
      enterprise: 1000000,
    };
    this.tokens.balance = limits[plan] || 1000;
    this.tokens.used = 0;
    this.tokens.limit = limits[plan] || 1000;
    const nextReset = new Date();
    nextReset.setMonth(nextReset.getMonth() + 1);
    this.tokens.resetDate = nextReset;
    await this.save();
  }
  return this.tokens;
};

// Check if subscription is active
UserSchema.methods.hasActiveSubscription = function () {
  return (
    this.subscription.status === "active" &&
    (!this.subscription.endDate || this.subscription.endDate > new Date())
  );
};

// Get plan limits
UserSchema.methods.getPlanLimits = function () {
  const limits = {
    free: {
      tokens: 1000,
      conversations: 10,
      messages: 100,
      models: ["grok-beta"],
    },
    starter: {
      tokens: 10000,
      conversations: 100,
      messages: 1000,
      models: ["grok-beta", "grok-2-latest"],
    },
    pro: {
      tokens: 100000,
      conversations: 1000,
      messages: 10000,
      models: ["grok-beta", "grok-2-latest", "grok-2-1212"],
    },
    enterprise: {
      tokens: 1000000,
      conversations: -1, // unlimited
      messages: -1,
      models: ["all"],
    },
  };
  return limits[this.subscription.plan] || limits.free;
};

// Approve user
UserSchema.methods.approve = async function (adminId) {
  this.status = "active";
  this.approvedBy = adminId;
  this.approvedAt = new Date();
  await this.save();
  return this;
};

// Reject user
UserSchema.methods.reject = async function (adminId, reason) {
  this.status = "suspended";
  this.rejectedBy = adminId;
  this.rejectedAt = new Date();
  this.rejectionReason = reason;
  await this.save();
  return this;
};

// Check if user needs approval
UserSchema.methods.needsApproval = function () {
  return this.status === "pending_approval";
};

// Company-related methods

/**
 * Check if user belongs to a company
 */
UserSchema.methods.belongsToCompany = function (companyId) {
  if (!this.company_id) return false;
  return this.company_id.toString() === companyId.toString();
};

/**
 * Check if user can manage another user (within same company)
 */
UserSchema.methods.canManageUser = function (targetUser) {
  // Admins can manage anyone
  if (this.role === "admin") return true;

  // Users cannot manage anyone
  if (this.role === "user") return false;

  // Managers can manage users in their company (but not admins or other managers)
  if (this.role === "manager") {
    if (!this.company_id || !targetUser.company_id) return false;
    if (this.company_id.toString() !== targetUser.company_id.toString()) return false;
    return targetUser.role === "user";
  }

  return false;
};

/**
 * Check if user is in same company as target
 */
UserSchema.methods.isSameCompany = function (targetUser) {
  if (!this.company_id || !targetUser.company_id) return false;
  return this.company_id.toString() === targetUser.company_id.toString();
};

export default mongoose.models.User || mongoose.model("User", UserSchema);
