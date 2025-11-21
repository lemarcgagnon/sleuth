#!/usr/bin/env node
/**
 * Migration Script: Migrate Usage Data
 *
 * This script migrates existing usage data to the new company-based usage tracking system.
 *
 * What it does:
 * 1. Adds company_id to existing usage records
 * 2. Backfills missing usage data from conversations
 * 3. Updates company stats from usage records
 * 4. Validates usage data integrity
 *
 * Usage:
 *   node scripts/migrate-usage-data.js [options]
 *
 * Options:
 *   --dry-run          Show what would be changed without making changes
 *   --backfill         Backfill usage data from conversations
 */

const mongoose = require("mongoose");
const path = require("path");

// Load environment variables
require("dotenv").config({ path: path.join(__dirname, "../.env.local") });

// Parse command line arguments
const args = process.argv.slice(2);
const options = {
  dryRun: args.includes("--dry-run"),
  backfill: args.includes("--backfill"),
};

console.log("Migration Options:", options);

// Import models
const User = require("../models/User").default;
const Company = require("../models/Company").default;
const UsageRecord = require("../models/UsageRecord").default;
const Conversation = require("../models/Conversation").default;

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
 * Add company_id to usage records
 */
async function addCompanyToUsageRecords() {
  console.log("\n[1/4] Adding company_id to usage records...");

  // Find usage records without company_id
  const recordsWithoutCompany = await UsageRecord.find({
    $or: [{ company_id: null }, { company_id: { $exists: false } }],
  }).lean();

  console.log(
    `  → Found ${recordsWithoutCompany.length} usage records without company_id`
  );

  if (recordsWithoutCompany.length === 0) {
    console.log("  → All usage records already have company_id");
    return 0;
  }

  let updated = 0;

  for (const record of recordsWithoutCompany) {
    // Get user's company
    const user = await User.findById(record.userId).select("company_id");
    if (!user || !user.company_id) {
      console.log(
        `  ⚠ User ${record.userId} has no company_id, skipping record ${record._id}`
      );
      continue;
    }

    if (options.dryRun) {
      console.log(
        `  → [DRY RUN] Would update record ${record._id} with company_id: ${user.company_id}`
      );
      updated++;
      continue;
    }

    await UsageRecord.findByIdAndUpdate(record._id, {
      $set: { company_id: user.company_id },
    });

    updated++;
  }

  console.log(`  ✓ Updated ${updated} usage records with company_id`);
  return updated;
}

/**
 * Backfill usage data from conversations
 */
async function backfillUsageData() {
  if (!options.backfill) {
    console.log("\n[2/4] Skipping backfill (use --backfill to enable)");
    return 0;
  }

  console.log("\n[2/4] Backfilling usage data from conversations...");

  // This is a placeholder - in a real system you would:
  // 1. Find conversations with messages but no usage records
  // 2. Estimate token usage from message lengths
  // 3. Create usage records

  console.log("  → Backfill feature not yet implemented");
  return 0;
}

/**
 * Update company stats from usage records
 */
async function updateCompanyStats() {
  console.log("\n[3/4] Updating company statistics...");

  const companies = await Company.find().lean();
  console.log(`  → Found ${companies.length} companies`);

  let updated = 0;

  for (const company of companies) {
    // Count total users
    const totalUsers = await User.countDocuments({ company_id: company._id });

    // Count active users (users with activity in last 30 days)
    const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
    const activeUsers = await User.countDocuments({
      company_id: company._id,
      lastLoginAt: { $gte: thirtyDaysAgo },
    });

    // Count total messages from usage records
    const usageStats = await UsageRecord.aggregate([
      { $match: { company_id: company._id, source: "chat" } },
      {
        $group: {
          _id: null,
          totalMessages: { $sum: 1 },
          totalTokens: { $sum: "$amount" },
        },
      },
    ]);

    const stats = usageStats[0] || { totalMessages: 0, totalTokens: 0 };

    if (options.dryRun) {
      console.log(`  → [DRY RUN] Would update "${company.name}":`);
      console.log(`    - Total users: ${totalUsers}`);
      console.log(`    - Active users: ${activeUsers}`);
      console.log(`    - Total messages: ${stats.totalMessages}`);
      console.log(`    - Total tokens: ${stats.totalTokens}`);
      updated++;
      continue;
    }

    await Company.findByIdAndUpdate(company._id, {
      $set: {
        "stats.totalUsers": totalUsers,
        "stats.activeUsers": activeUsers,
        "stats.totalMessages": stats.totalMessages,
        "stats.totalTokensUsed": stats.totalTokens,
      },
    });

    console.log(`  ✓ Updated stats for "${company.name}"`);
    updated++;
  }

  console.log(`  ✓ Updated ${updated} company stats`);
  return updated;
}

/**
 * Validate usage data
 */
async function validateUsageData() {
  console.log("\n[4/4] Validating usage data...");

  const validationResults = {
    totalUsageRecords: 0,
    recordsWithCompany: 0,
    recordsWithoutCompany: 0,
    orphanedRecords: 0, // Records where user doesn't exist
  };

  // Check usage records
  validationResults.totalUsageRecords = await UsageRecord.countDocuments();
  validationResults.recordsWithCompany = await UsageRecord.countDocuments({
    company_id: { $exists: true, $ne: null },
  });
  validationResults.recordsWithoutCompany = await UsageRecord.countDocuments({
    $or: [{ company_id: null }, { company_id: { $exists: false } }],
  });

  // Check for orphaned records
  const allRecords = await UsageRecord.find().select("userId").lean();
  for (const record of allRecords) {
    const userExists = await User.exists({ _id: record.userId });
    if (!userExists) {
      validationResults.orphanedRecords++;
    }
  }

  console.log("\n  Validation Results:");
  console.log(`  - Total usage records: ${validationResults.totalUsageRecords}`);
  console.log(`    → With company: ${validationResults.recordsWithCompany}`);
  console.log(
    `    → Without company: ${validationResults.recordsWithoutCompany}`
  );
  console.log(`    → Orphaned: ${validationResults.orphanedRecords}`);

  // Check for issues
  const issues = [];
  if (validationResults.recordsWithoutCompany > 0) {
    issues.push(
      `${validationResults.recordsWithoutCompany} usage records without company_id`
    );
  }
  if (validationResults.orphanedRecords > 0) {
    issues.push(
      `${validationResults.orphanedRecords} orphaned records (user doesn't exist)`
    );
  }

  if (issues.length > 0) {
    console.log("\n  ⚠ Issues found:");
    issues.forEach((issue) => console.log(`    - ${issue}`));
    return false;
  }

  console.log("\n  ✓ Validation passed");
  return true;
}

/**
 * Main migration function
 */
async function migrate() {
  console.log("=".repeat(60));
  console.log("  MIGRATION: Usage Data");
  console.log("=".repeat(60));

  try {
    await connectDB();

    const usageRecordsUpdated = await addCompanyToUsageRecords();
    const backfillCount = await backfillUsageData();
    const statsUpdated = await updateCompanyStats();
    const isValid = await validateUsageData();

    console.log("\n" + "=".repeat(60));
    console.log("  MIGRATION SUMMARY");
    console.log("=".repeat(60));
    console.log(`  Usage records updated: ${usageRecordsUpdated}`);
    console.log(`  Backfilled records: ${backfillCount}`);
    console.log(`  Company stats updated: ${statsUpdated}`);
    console.log(`  Validation: ${isValid ? "✓ PASSED" : "✗ FAILED"}`);

    if (options.dryRun) {
      console.log("\n  ⚠ DRY RUN - No changes were made");
      console.log("  Run without --dry-run to apply changes");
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
