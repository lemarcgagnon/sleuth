// scripts/seed-test-users.mjs
// Script to create test users for testing user management
import dotenv from "dotenv";
import { fileURLToPath } from "url";
import { dirname, join } from "path";
import mongoose from "mongoose";
import bcrypt from "bcryptjs";

// Load environment variables from .env.local
const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);
dotenv.config({ path: join(__dirname, "../.env.local") });

// Hash password function (inline for script)
async function hashPassword(password) {
  const salt = await bcrypt.genSalt(10);
  return await bcrypt.hash(password, salt);
}

// MongoDB connection
const MONGODB_URI =
  process.env.MONGODB_URI || "mongodb://localhost:27017/testcrud";

// User Schema (inline for script)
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
    role: {
      type: String,
      enum: ["user", "manager", "admin"],
      default: "user",
    },
    status: {
      type: String,
      enum: ["active", "suspended", "deleted", "pending_verification"],
      default: "active",
    },
    lastLoginAt: {
      type: Date,
    },
    emailVerified: {
      type: Boolean,
      default: true, // Set to true for test users
    },
    emailVerificationToken: {
      type: String,
      index: true,
    },
    emailVerificationExpires: {
      type: Date,
    },
    passwordResetToken: {
      type: String,
      index: true,
    },
    passwordResetExpires: {
      type: Date,
    },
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
    tokens: {
      balance: {
        type: Number,
        default: 1000,
        min: 0,
      },
      used: {
        type: Number,
        default: 0,
        min: 0,
      },
      limit: {
        type: Number,
        default: 1000,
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
    },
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
    termsAcceptedAt: {
      type: Date,
    },
    termsAcceptedVersion: {
      type: String,
    },
  },
  {
    timestamps: true,
  }
);

UserSchema.methods.toJSON = function () {
  const user = this.toObject();
  delete user.password;
  delete user.emailVerificationToken;
  delete user.passwordResetToken;
  return user;
};

const User = mongoose.models.User || mongoose.model("User", UserSchema);

// Test users to create
const testUsers = [
  {
    name: "Admin User",
    email: "admin@test.com",
    password: "Admin123!",
    role: "admin",
    status: "active",
    subscription: {
      plan: "enterprise",
      status: "active",
    },
    tokens: {
      balance: 500000,
      used: 500000,
      limit: 1000000,
    },
    totalConversations: 45,
    totalMessages: 523,
    totalTokensUsed: 500000,
    totalSpent: 150.0,
  },
  {
    name: "Manager Smith",
    email: "manager@test.com",
    password: "Manager123!",
    role: "manager",
    status: "active",
    subscription: {
      plan: "pro",
      status: "active",
    },
    tokens: {
      balance: 75000,
      used: 25000,
      limit: 100000,
    },
    totalConversations: 28,
    totalMessages: 342,
    totalTokensUsed: 25000,
    totalSpent: 7.5,
  },
  {
    name: "John Doe",
    email: "john.doe@test.com",
    password: "User123!",
    role: "user",
    status: "active",
    subscription: {
      plan: "starter",
      status: "active",
    },
    tokens: {
      balance: 7500,
      used: 2500,
      limit: 10000,
    },
    totalConversations: 12,
    totalMessages: 145,
    totalTokensUsed: 2500,
    totalSpent: 2.0,
  },
  {
    name: "Jane Smith",
    email: "jane.smith@test.com",
    password: "User123!",
    role: "user",
    status: "active",
    subscription: {
      plan: "free",
      status: "active",
    },
    tokens: {
      balance: 350,
      used: 650,
      limit: 1000,
    },
    totalConversations: 5,
    totalMessages: 67,
    totalTokensUsed: 650,
    totalSpent: 0.65,
  },
  {
    name: "Bob Johnson",
    email: "bob.johnson@test.com",
    password: "User123!",
    role: "user",
    status: "suspended",
    subscription: {
      plan: "starter",
      status: "cancelled",
    },
    tokens: {
      balance: 0,
      used: 10000,
      limit: 10000,
    },
    totalConversations: 18,
    totalMessages: 234,
    totalTokensUsed: 10000,
    totalSpent: 8.0,
  },
  {
    name: "Alice Williams",
    email: "alice.williams@test.com",
    password: "User123!",
    role: "user",
    status: "pending_verification",
    subscription: {
      plan: "free",
      status: "active",
    },
    tokens: {
      balance: 1000,
      used: 0,
      limit: 1000,
    },
    totalConversations: 0,
    totalMessages: 0,
    totalTokensUsed: 0,
    totalSpent: 0,
  },
];

async function seedTestUsers() {
  try {
    console.log("🔌 Connecting to MongoDB...");
    await mongoose.connect(MONGODB_URI);
    console.log("✅ Connected to MongoDB\n");

    console.log("🗑️  Cleaning up existing test users...");
    const testEmails = testUsers.map((u) => u.email);
    const deleteResult = await User.deleteMany({ email: { $in: testEmails } });
    console.log(`✅ Deleted ${deleteResult.deletedCount} existing test users\n`);

    console.log("👥 Creating test users...\n");

    for (const userData of testUsers) {
      // Hash password
      const hashedPassword = await hashPassword(userData.password);

      // Create user
      const user = await User.create({
        ...userData,
        password: hashedPassword,
        emailVerified: userData.status !== "pending_verification",
        termsAcceptedAt: new Date(),
        termsAcceptedVersion: "1.0",
        lastLoginAt: userData.status === "active" ? new Date() : null,
      });

      console.log(`✅ Created ${user.role.toUpperCase()}: ${user.name}`);
      console.log(`   📧 Email: ${user.email}`);
      console.log(`   🔑 Password: ${userData.password}`);
      console.log(`   📦 Plan: ${user.subscription.plan}`);
      console.log(`   🎯 Status: ${user.status}`);
      console.log(`   💰 Tokens: ${user.tokens.balance.toLocaleString()}`);
      console.log("");
    }

    console.log("✨ All test users created successfully!\n");

    console.log("📊 Summary:");
    console.log("━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━");
    console.log("Total Users: 6");
    console.log("  - 1 Admin (Enterprise plan)");
    console.log("  - 1 Manager (Pro plan)");
    console.log("  - 4 Users (2 Starter, 2 Free)");
    console.log("\nUser Statuses:");
    console.log("  - 4 Active");
    console.log("  - 1 Suspended (Bob Johnson)");
    console.log("  - 1 Pending Verification (Alice Williams)");
    console.log("━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n");

    console.log("🎯 Test Scenarios:");
    console.log("1. Login as admin: admin@test.com / Admin123!");
    console.log("2. Login as manager: manager@test.com / Manager123!");
    console.log("3. Login as user: john.doe@test.com / User123!");
    console.log("4. Edit users in /dashboard/users");
    console.log("5. Test role changes and token grants");
    console.log("6. Test suspending/activating accounts");
    console.log("7. Test filtering by role and status\n");

    console.log("🚀 Access the admin dashboard:");
    console.log("   http://localhost:3000/dashboard\n");

    await mongoose.disconnect();
    console.log("👋 Disconnected from MongoDB");
  } catch (error) {
    console.error("❌ Error seeding test users:", error);
    process.exit(1);
  }
}

// Run the script
seedTestUsers();
