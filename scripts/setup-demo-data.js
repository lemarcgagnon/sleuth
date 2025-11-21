#!/usr/bin/env node
/**
 * Setup Script: Demo Data
 *
 * This script creates sample data for testing the access control system.
 *
 * What it creates:
 * 1. Three companies (Acme Corp, Tech Startup, Enterprise Co)
 * 2. Users with different roles across companies
 * 3. Credit accounts for each company
 * 4. User budgets for testing
 * 5. Sample conversations and usage data
 *
 * Usage:
 *   node scripts/setup-demo-data.js [options]
 *
 * Options:
 *   --clean          Delete existing demo data first
 *   --with-usage     Create sample usage records
 */

const mongoose = require("mongoose");
const path = require("path");
const bcrypt = require("bcryptjs");

// Load environment variables
require("dotenv").config({ path: path.join(__dirname, "../.env.local") });

// Parse command line arguments
const args = process.argv.slice(2);
const options = {
  clean: args.includes("--clean"),
  withUsage: args.includes("--with-usage"),
};

console.log("Setup Options:", options);

// Import models
const User = require("../models/User").default;
const Company = require("../models/Company").default;
const CompanyCreditAccount = require("../models/CompanyCreditAccount").default;
const UserBudget = require("../models/UserBudget").default;
const Conversation = require("../models/Conversation").default;
const UsageRecord = require("../models/UsageRecord").default;

/**
 * Connect to MongoDB
 */
async function connectDB() {
  const MONGODB_URI =
    process.env.MONGODB_URI || "mongodb://localhost:27017/testcrud";

  try {
    await mongoose.connect(MONGODB_URI);
    console.log("✓ Connected to MongoDB");
  } catch (error) {
    console.error("✗ Failed to connect to MongoDB:", error.message);
    process.exit(1);
  }
}

/**
 * Clean existing demo data
 */
async function cleanDemoData() {
  if (!options.clean) {
    return;
  }

  console.log("\n[Cleanup] Removing existing demo data...");

  // Delete demo companies and associated data
  const demoCompanies = await Company.find({
    slug: { $in: ["acme-corp", "tech-startup", "enterprise-co"] },
  }).select("_id");

  const companyIds = demoCompanies.map((c) => c._id);

  if (companyIds.length > 0) {
    await User.deleteMany({ company_id: { $in: companyIds } });
    await CompanyCreditAccount.deleteMany({ company_id: { $in: companyIds } });
    await UserBudget.deleteMany({ company_id: { $in: companyIds } });
    await UsageRecord.deleteMany({ company_id: { $in: companyIds } });
    await Company.deleteMany({ _id: { $in: companyIds } });

    console.log(`  ✓ Cleaned up ${companyIds.length} demo companies`);
  }

  // Delete demo admin
  await User.deleteOne({ email: "admin@demo.com" });

  console.log("  ✓ Cleanup complete");
}

/**
 * Create demo companies
 */
async function createCompanies() {
  console.log("\n[1/6] Creating demo companies...");

  const companies = [
    {
      name: "Acme Corporation",
      slug: "acme-corp",
      description: "Leading provider of innovative solutions",
      plan: "enterprise",
      status: "active",
      settings: {
        allowUserSignup: true,
        requireApproval: false,
        maxUsers: 100,
      },
      contact: {
        email: "admin@acme.com",
        phone: "+1-555-0100",
      },
      initialCredits: 100000,
    },
    {
      name: "Tech Startup Inc",
      slug: "tech-startup",
      description: "Fast-growing tech startup",
      plan: "pro",
      status: "active",
      settings: {
        allowUserSignup: true,
        requireApproval: true,
        maxUsers: 50,
      },
      contact: {
        email: "hello@techstartup.com",
      },
      initialCredits: 20000,
    },
    {
      name: "Enterprise Solutions Co",
      slug: "enterprise-co",
      description: "Enterprise software solutions",
      plan: "starter",
      status: "active",
      settings: {
        allowUserSignup: false,
        requireApproval: true,
        maxUsers: 25,
      },
      contact: {
        email: "contact@enterprise.com",
      },
      initialCredits: 5000,
    },
  ];

  const createdCompanies = [];

  for (const companyData of companies) {
    const { initialCredits, ...companyFields } = companyData;

    const company = await Company.create(companyFields);

    // Create credit account
    await CompanyCreditAccount.create({
      company_id: company._id,
      total_credits: initialCredits,
      remaining_credits: initialCredits,
      low_balance_threshold: Math.floor(initialCredits * 0.2),
      critical_balance_threshold: Math.floor(initialCredits * 0.1),
      auto_recharge: {
        enabled: false,
        threshold: Math.floor(initialCredits * 0.1),
        amount: initialCredits,
      },
    });

    console.log(`  ✓ Created "${company.name}" with ${initialCredits} credits`);
    createdCompanies.push(company);
  }

  return createdCompanies;
}

/**
 * Create demo users
 */
async function createUsers(companies) {
  console.log("\n[2/6] Creating demo users...");

  const hashedPassword = await bcrypt.hash("Demo123!", 10);

  // Platform admin (no company)
  const admin = await User.create({
    email: "admin@demo.com",
    password: hashedPassword,
    name: "Platform Admin",
    firstName: "Platform",
    lastName: "Admin",
    role: "admin",
    status: "active",
    emailVerified: true,
  });
  console.log("  ✓ Created platform admin: admin@demo.com");

  const users = [];

  // Acme Corporation users
  const acme = companies[0];
  const acmeManager = await User.create({
    email: "manager@acme.com",
    password: hashedPassword,
    name: "Alice Manager",
    firstName: "Alice",
    lastName: "Manager",
    company_id: acme._id,
    role: "manager",
    status: "active",
    emailVerified: true,
  });
  users.push(acmeManager);

  const acmeUser1 = await User.create({
    email: "john@acme.com",
    password: hashedPassword,
    name: "John Doe",
    firstName: "John",
    lastName: "Doe",
    company_id: acme._id,
    role: "user",
    status: "active",
    emailVerified: true,
  });
  users.push(acmeUser1);

  const acmeUser2 = await User.create({
    email: "jane@acme.com",
    password: hashedPassword,
    name: "Jane Smith",
    firstName: "Jane",
    lastName: "Smith",
    company_id: acme._id,
    role: "user",
    status: "active",
    emailVerified: true,
  });
  users.push(acmeUser2);

  console.log("  ✓ Created 3 users for Acme Corp (1 manager, 2 users)");

  // Tech Startup users
  const techStartup = companies[1];
  const techManager = await User.create({
    email: "manager@techstartup.com",
    password: hashedPassword,
    name: "Bob Manager",
    firstName: "Bob",
    lastName: "Manager",
    company_id: techStartup._id,
    role: "manager",
    status: "active",
    emailVerified: true,
  });
  users.push(techManager);

  const techUser = await User.create({
    email: "charlie@techstartup.com",
    password: hashedPassword,
    name: "Charlie Brown",
    firstName: "Charlie",
    lastName: "Brown",
    company_id: techStartup._id,
    role: "user",
    status: "active",
    emailVerified: true,
  });
  users.push(techUser);

  console.log("  ✓ Created 2 users for Tech Startup (1 manager, 1 user)");

  // Enterprise Co users
  const enterprise = companies[2];
  const enterpriseManager = await User.create({
    email: "manager@enterprise.com",
    password: hashedPassword,
    name: "Eve Manager",
    firstName: "Eve",
    lastName: "Manager",
    company_id: enterprise._id,
    role: "manager",
    status: "active",
    emailVerified: true,
  });
  users.push(enterpriseManager);

  console.log("  ✓ Created 1 user for Enterprise Co (1 manager)");

  return { admin, users };
}

/**
 * Create user budgets
 */
async function createBudgets(users) {
  console.log("\n[3/6] Creating user budgets...");

  let created = 0;

  for (const user of users) {
    if (user.role !== "user") continue; // Only create budgets for regular users

    // Different budget amounts for testing
    const budgetAmount = Math.floor(Math.random() * 5000) + 2000; // 2000-7000 tokens

    await UserBudget.create({
      user_id: user._id,
      company_id: user.company_id,
      max_tokens_per_period: budgetAmount,
      period_type: "monthly",
      is_unlimited: false,
      period_start_date: new Date(),
      period_end_date: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
      used_tokens_current_period: Math.floor(Math.random() * budgetAmount * 0.3), // 0-30% used
    });

    created++;
  }

  console.log(`  ✓ Created ${created} user budgets`);
  return created;
}

/**
 * Create sample conversations
 */
async function createConversations(users) {
  console.log("\n[4/6] Creating sample conversations...");

  const conversationTemplates = [
    { name: "Technical Discussion", messageCount: 5 },
    { name: "Product Planning", messageCount: 3 },
    { name: "Customer Support", messageCount: 8 },
    { name: "Research Notes", messageCount: 2 },
  ];

  let created = 0;

  for (const user of users.slice(0, 3)) {
    // Create 1-2 conversations per user
    const numConversations = Math.floor(Math.random() * 2) + 1;

    for (let i = 0; i < numConversations; i++) {
      const template =
        conversationTemplates[
          Math.floor(Math.random() * conversationTemplates.length)
        ];

      const messages = [];
      for (let j = 0; j < template.messageCount; j++) {
        messages.push(
          {
            role: "user",
            content: `Sample user message ${j + 1}`,
            timestamp: new Date(Date.now() - (template.messageCount - j) * 60000),
          },
          {
            role: "assistant",
            content: `Sample assistant response ${j + 1}`,
            timestamp: new Date(
              Date.now() - (template.messageCount - j) * 60000 + 5000
            ),
          }
        );
      }

      await Conversation.create({
        name: `${template.name} ${i + 1}`,
        messages,
        lastMessageAt: new Date(),
      });

      created++;
    }
  }

  console.log(`  ✓ Created ${created} sample conversations`);
  return created;
}

/**
 * Create sample usage records
 */
async function createUsageRecords(users) {
  if (!options.withUsage) {
    console.log("\n[5/6] Skipping usage records (use --with-usage)");
    return 0;
  }

  console.log("\n[5/6] Creating sample usage records...");

  let created = 0;

  for (const user of users) {
    if (user.role !== "user") continue;

    // Create 5-10 usage records per user
    const numRecords = Math.floor(Math.random() * 6) + 5;

    for (let i = 0; i < numRecords; i++) {
      const tokensUsed = Math.floor(Math.random() * 1000) + 100; // 100-1100 tokens

      await UsageRecord.create({
        userId: user._id,
        company_id: user.company_id,
        metric: "tokens",
        amount: tokensUsed,
        source: "chat",
        timestamp: new Date(Date.now() - Math.random() * 7 * 24 * 60 * 60 * 1000), // Within last 7 days
      });

      created++;
    }
  }

  console.log(`  ✓ Created ${created} usage records`);
  return created;
}

/**
 * Update company statistics
 */
async function updateCompanyStats(companies) {
  console.log("\n[6/6] Updating company statistics...");

  for (const company of companies) {
    const totalUsers = await User.countDocuments({ company_id: company._id });
    const activeUsers = totalUsers; // All demo users are active

    const usageStats = await UsageRecord.aggregate([
      { $match: { company_id: company._id } },
      {
        $group: {
          _id: null,
          totalMessages: { $sum: 1 },
          totalTokens: { $sum: "$amount" },
        },
      },
    ]);

    const stats = usageStats[0] || { totalMessages: 0, totalTokens: 0 };

    await Company.findByIdAndUpdate(company._id, {
      $set: {
        "stats.totalUsers": totalUsers,
        "stats.activeUsers": activeUsers,
        "stats.totalMessages": stats.totalMessages,
        "stats.totalTokensUsed": stats.totalTokens,
      },
    });

    console.log(`  ✓ Updated stats for "${company.name}"`);
  }
}

/**
 * Print demo credentials
 */
function printCredentials(admin, users, companies) {
  console.log("\n" + "=".repeat(60));
  console.log("  DEMO CREDENTIALS");
  console.log("=".repeat(60));
  console.log("\n📧 All passwords: Demo123!\n");

  console.log("Platform Admin:");
  console.log(`  - Email: ${admin.email}`);
  console.log(`  - Role: admin`);
  console.log(`  - Access: All companies\n`);

  for (const company of companies) {
    console.log(`${company.name} (${company.plan}):`);

    const companyUsers = users.filter(
      (u) => u.company_id && u.company_id.toString() === company._id.toString()
    );

    for (const user of companyUsers) {
      console.log(`  - ${user.email} (${user.role})`);
    }
    console.log();
  }

  console.log("=".repeat(60));
}

/**
 * Main setup function
 */
async function setup() {
  console.log("=".repeat(60));
  console.log("  SETUP: Demo Data");
  console.log("=".repeat(60));

  try {
    await connectDB();

    await cleanDemoData();
    const companies = await createCompanies();
    const { admin, users } = await createUsers(companies);
    await createBudgets(users);
    await createConversations(users);
    await createUsageRecords(users);
    await updateCompanyStats(companies);

    printCredentials(admin, users, companies);

    console.log("\n✓ Demo data setup complete!");
    console.log("\nYou can now:");
    console.log("  1. Start the application: npm run dev");
    console.log("  2. Login with any of the demo accounts");
    console.log("  3. Test the access control system");
    console.log("\nTo verify the setup:");
    console.log("  node scripts/verify-access-control.js");
  } catch (error) {
    console.error("\n✗ Setup failed:", error);
    process.exit(1);
  } finally {
    await mongoose.disconnect();
    console.log("\n✓ Disconnected from MongoDB");
  }
}

// Run setup
setup();
