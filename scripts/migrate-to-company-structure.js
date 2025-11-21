#!/usr/bin/env node
/**
 * Migration Script: Migrate to Company Structure
 *
 * This script migrates existing users to the new company-based access control system.
 *
 * What it does:
 * 1. Creates a default company for existing users without company_id
 * 2. Associates all orphaned users with the default company
 * 3. Creates credit accounts for all companies
 * 4. Optionally creates default budgets for users
 * 5. Validates data integrity
 *
 * Usage:
 *   node scripts/migrate-to-company-structure.js [options]
 *
 * Options:
 *   --dry-run          Show what would be changed without making changes
 *   --create-budgets   Create default budgets for all users
 *   --default-credits  Initial credits for default company (default: 10000)
 *   --rollback         Rollback migration (removes company associations)
 */

const mongoose = require("mongoose");
const path = require("path");

// Load environment variables
require("dotenv").config({ path: path.join(__dirname, "../.env.local") });

// Parse command line arguments
const args = process.argv.slice(2);
const options = {
  dryRun: args.includes("--dry-run"),
  createBudgets: args.includes("--create-budgets"),
  rollback: args.includes("--rollback"),
  defaultCredits: parseInt(
    args.find((arg) => arg.startsWith("--default-credits="))?.split("=")[1] ||
      "10000"
  ),
};

console.log("Migration Options:", options);

// Import models (after environment is loaded)
const User = require("../models/User").default;
const Company = require("../models/Company").default;
const CompanyCreditAccount = require("../models/CompanyCreditAccount").default;
const UserBudget = require("../models/UserBudget").default;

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
 * Create default company for orphaned users
 */
async function createDefaultCompany() {
  console.log("\n[1/5] Creating default company...");

  const existingCompany = await Company.findOne({ slug: "default-company" });
  if (existingCompany) {
    console.log("  → Default company already exists:", existingCompany.name);
    return existingCompany;
  }

  if (options.dryRun) {
    console.log("  → [DRY RUN] Would create default company");
    return null;
  }

  const company = await Company.create({
    name: "Default Company",
    slug: "default-company",
    description: "Default company for migrated users",
    plan: "pro",
    status: "active",
    settings: {
      allowUserSignup: false,
      requireApproval: false,
      maxUsers: 1000,
    },
    contact: {
      email: process.env.ADMIN_EMAIL || "admin@example.com",
    },
  });

  console.log("  ✓ Created default company:", company._id);
  return company;
}

/**
 * Migrate users to default company
 */
async function migrateUsers(defaultCompany) {
  console.log("\n[2/5] Migrating users to default company...");

  // Find users without company_id
  const orphanedUsers = await User.find({
    $or: [{ company_id: null }, { company_id: { $exists: false } }],
  }).select("_id email name role");

  console.log(`  → Found ${orphanedUsers.length} users without company_id`);

  if (orphanedUsers.length === 0) {
    console.log("  → No users to migrate");
    return { migrated: 0, admins: 0, managers: 0, users: 0 };
  }

  if (options.dryRun) {
    console.log("  → [DRY RUN] Would migrate these users:");
    orphanedUsers.forEach((user) => {
      console.log(`    - ${user.email} (${user.role})`);
    });
    return { migrated: orphanedUsers.length, admins: 0, managers: 0, users: 0 };
  }

  // Update users in bulk
  const result = await User.updateMany(
    {
      $or: [{ company_id: null }, { company_id: { $exists: false } }],
    },
    {
      $set: {
        company_id: defaultCompany._id,
      },
    }
  );

  // Count by role
  const roleCount = {
    admin: orphanedUsers.filter((u) => u.role === "admin").length,
    manager: orphanedUsers.filter((u) => u.role === "manager").length,
    user: orphanedUsers.filter((u) => u.role === "user").length,
  };

  console.log(`  ✓ Migrated ${result.modifiedCount} users:`);
  console.log(`    - Admins: ${roleCount.admin}`);
  console.log(`    - Managers: ${roleCount.manager}`);
  console.log(`    - Users: ${roleCount.user}`);

  return {
    migrated: result.modifiedCount,
    admins: roleCount.admin,
    managers: roleCount.manager,
    users: roleCount.user,
  };
}

/**
 * Create credit accounts for all companies
 */
async function createCreditAccounts() {
  console.log("\n[3/5] Creating credit accounts for companies...");

  // Find companies without credit accounts
  const companies = await Company.find().lean();
  console.log(`  → Found ${companies.length} companies`);

  let created = 0;

  for (const company of companies) {
    const existingAccount = await CompanyCreditAccount.findOne({
      company_id: company._id,
    });

    if (existingAccount) {
      console.log(`  → Company "${company.name}" already has credit account`);
      continue;
    }

    if (options.dryRun) {
      console.log(
        `  → [DRY RUN] Would create credit account for "${company.name}"`
      );
      created++;
      continue;
    }

    // Determine initial credits based on plan
    let initialCredits = options.defaultCredits;
    if (company.plan === "free") {
      initialCredits = 1000;
    } else if (company.plan === "starter") {
      initialCredits = 5000;
    } else if (company.plan === "pro") {
      initialCredits = 20000;
    } else if (company.plan === "enterprise") {
      initialCredits = 100000;
    }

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

    console.log(
      `  ✓ Created credit account for "${company.name}": ${initialCredits} credits`
    );
    created++;
  }

  if (created === 0 && !options.dryRun) {
    console.log("  → All companies already have credit accounts");
  } else {
    console.log(`  ✓ Created ${created} credit accounts`);
  }

  return created;
}

/**
 * Create default budgets for users
 */
async function createUserBudgets() {
  if (!options.createBudgets) {
    console.log("\n[4/5] Skipping user budget creation (use --create-budgets)");
    return 0;
  }

  console.log("\n[4/5] Creating default budgets for users...");

  // Find users with company_id but no budget
  const users = await User.find({
    company_id: { $exists: true, $ne: null },
    role: "user", // Only create budgets for regular users
  }).select("_id company_id name");

  console.log(`  → Found ${users.length} users`);

  let created = 0;

  for (const user of users) {
    const existingBudget = await UserBudget.findOne({
      user_id: user._id,
      company_id: user.company_id,
    });

    if (existingBudget) {
      continue;
    }

    if (options.dryRun) {
      console.log(`  → [DRY RUN] Would create budget for user: ${user.name}`);
      created++;
      continue;
    }

    // Create monthly budget of 5000 tokens
    await UserBudget.create({
      user_id: user._id,
      company_id: user.company_id,
      max_tokens_per_period: 5000,
      period_type: "monthly",
      is_unlimited: false,
      period_start_date: new Date(),
      period_end_date: new Date(
        Date.now() + 30 * 24 * 60 * 60 * 1000
      ), // 30 days
      used_tokens_current_period: 0,
    });

    created++;
  }

  console.log(`  ✓ Created ${created} user budgets`);
  return created;
}

/**
 * Validate migration
 */
async function validateMigration() {
  console.log("\n[5/5] Validating migration...");

  const validationResults = {
    totalUsers: 0,
    usersWithCompany: 0,
    usersWithoutCompany: 0,
    totalCompanies: 0,
    companiesWithCredits: 0,
    companiesWithoutCredits: 0,
    usersWithBudgets: 0,
  };

  // Check users
  validationResults.totalUsers = await User.countDocuments();
  validationResults.usersWithCompany = await User.countDocuments({
    company_id: { $exists: true, $ne: null },
  });
  validationResults.usersWithoutCompany = await User.countDocuments({
    $or: [{ company_id: null }, { company_id: { $exists: false } }],
  });

  // Check companies
  validationResults.totalCompanies = await Company.countDocuments();

  // Check credit accounts
  const companies = await Company.find().lean();
  for (const company of companies) {
    const account = await CompanyCreditAccount.findOne({
      company_id: company._id,
    });
    if (account) {
      validationResults.companiesWithCredits++;
    } else {
      validationResults.companiesWithoutCredits++;
    }
  }

  // Check budgets
  validationResults.usersWithBudgets = await UserBudget.countDocuments();

  console.log("\n  Validation Results:");
  console.log(`  - Total users: ${validationResults.totalUsers}`);
  console.log(`    → With company: ${validationResults.usersWithCompany}`);
  console.log(`    → Without company: ${validationResults.usersWithoutCompany}`);
  console.log(`  - Total companies: ${validationResults.totalCompanies}`);
  console.log(
    `    → With credit accounts: ${validationResults.companiesWithCredits}`
  );
  console.log(
    `    → Without credit accounts: ${validationResults.companiesWithoutCredits}`
  );
  console.log(`  - Users with budgets: ${validationResults.usersWithBudgets}`);

  // Check for issues
  const issues = [];
  if (validationResults.usersWithoutCompany > 0) {
    issues.push(
      `${validationResults.usersWithoutCompany} users still without company`
    );
  }
  if (validationResults.companiesWithoutCredits > 0) {
    issues.push(
      `${validationResults.companiesWithoutCredits} companies without credit accounts`
    );
  }

  if (issues.length > 0) {
    console.log("\n  ⚠ Issues found:");
    issues.forEach((issue) => console.log(`    - ${issue}`));
    return false;
  }

  console.log("\n  ✓ Migration validation passed");
  return true;
}

/**
 * Rollback migration
 */
async function rollbackMigration() {
  console.log("\n[ROLLBACK] Rolling back migration...");

  if (options.dryRun) {
    console.log("  → [DRY RUN] Would perform rollback");
    return;
  }

  // Remove company_id from users
  const result = await User.updateMany(
    {},
    {
      $unset: { company_id: "" },
    }
  );

  console.log(`  ✓ Removed company_id from ${result.modifiedCount} users`);

  // Delete default company
  const deletedCompany = await Company.findOneAndDelete({
    slug: "default-company",
  });
  if (deletedCompany) {
    console.log("  ✓ Deleted default company");

    // Delete associated credit account
    await CompanyCreditAccount.deleteOne({ company_id: deletedCompany._id });
    console.log("  ✓ Deleted default company credit account");
  }

  // Delete all user budgets
  const deletedBudgets = await UserBudget.deleteMany({});
  console.log(`  ✓ Deleted ${deletedBudgets.deletedCount} user budgets`);

  console.log("\n  ✓ Rollback complete");
}

/**
 * Main migration function
 */
async function migrate() {
  console.log("=".repeat(60));
  console.log("  MIGRATION: Company Structure");
  console.log("=".repeat(60));

  try {
    await connectDB();

    if (options.rollback) {
      await rollbackMigration();
    } else {
      const defaultCompany = await createDefaultCompany();
      const migrationResult = await migrateUsers(defaultCompany);
      const creditAccountsCreated = await createCreditAccounts();
      const budgetsCreated = await createUserBudgets();
      const isValid = await validateMigration();

      console.log("\n" + "=".repeat(60));
      console.log("  MIGRATION SUMMARY");
      console.log("=".repeat(60));
      console.log(`  Users migrated: ${migrationResult.migrated}`);
      console.log(`  Credit accounts created: ${creditAccountsCreated}`);
      console.log(`  User budgets created: ${budgetsCreated}`);
      console.log(`  Validation: ${isValid ? "✓ PASSED" : "✗ FAILED"}`);

      if (options.dryRun) {
        console.log("\n  ⚠ DRY RUN - No changes were made");
        console.log("  Run without --dry-run to apply changes");
      }
    }

    console.log("=".repeat(60));
  } catch (error) {
    console.error("\n✗ Migration failed:", error);
    process.exit(1);
  } finally {
    await mongoose.disconnect();
    console.log("\n✓ Disconnected from MongoDB");
  }
}

// Run migration
migrate();
