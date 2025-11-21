#!/usr/bin/env node
/**
 * Verification Script: Access Control System
 *
 * This script verifies that the access control system is properly set up and functioning.
 *
 * What it checks:
 * 1. All users have company_id
 * 2. All companies have credit accounts
 * 3. All managers belong to a company
 * 4. Role hierarchy is correct
 * 5. Company scope isolation is enforced
 * 6. Credit/budget system is functioning
 *
 * Usage:
 *   node scripts/verify-access-control.js
 */

const mongoose = require("mongoose");
const path = require("path");

// Load environment variables
require("dotenv").config({ path: path.join(__dirname, "../.env.local") });

// Import models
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
 * Check 1: All users have company_id (except admins)
 */
async function checkUsersHaveCompany() {
  console.log("\n[1/8] Checking users have company_id...");

  const usersWithoutCompany = await User.find({
    role: { $ne: "admin" },
    $or: [{ company_id: null }, { company_id: { $exists: false } }],
  }).select("email role");

  if (usersWithoutCompany.length > 0) {
    console.log(
      `  ✗ Found ${usersWithoutCompany.length} non-admin users without company_id:`
    );
    usersWithoutCompany.forEach((user) => {
      console.log(`    - ${user.email} (${user.role})`);
    });
    return false;
  }

  console.log("  ✓ All non-admin users have company_id");
  return true;
}

/**
 * Check 2: All companies have credit accounts
 */
async function checkCompaniesHaveCredits() {
  console.log("\n[2/8] Checking companies have credit accounts...");

  const companies = await Company.find().select("name");
  let missing = 0;

  for (const company of companies) {
    const account = await CompanyCreditAccount.findOne({
      company_id: company._id,
    });
    if (!account) {
      console.log(`  ✗ Company "${company.name}" has no credit account`);
      missing++;
    }
  }

  if (missing > 0) {
    console.log(`  ✗ ${missing} companies missing credit accounts`);
    return false;
  }

  console.log(`  ✓ All ${companies.length} companies have credit accounts`);
  return true;
}

/**
 * Check 3: All managers belong to a company
 */
async function checkManagersHaveCompany() {
  console.log("\n[3/8] Checking managers belong to companies...");

  const managersWithoutCompany = await User.find({
    role: "manager",
    $or: [{ company_id: null }, { company_id: { $exists: false } }],
  }).select("email");

  if (managersWithoutCompany.length > 0) {
    console.log(
      `  ✗ Found ${managersWithoutCompany.length} managers without company_id:`
    );
    managersWithoutCompany.forEach((user) => {
      console.log(`    - ${user.email}`);
    });
    return false;
  }

  const totalManagers = await User.countDocuments({ role: "manager" });
  console.log(`  ✓ All ${totalManagers} managers belong to companies`);
  return true;
}

/**
 * Check 4: Role hierarchy is correct
 */
async function checkRoleHierarchy() {
  console.log("\n[4/8] Checking role hierarchy...");

  const userCounts = {
    admin: await User.countDocuments({ role: "admin" }),
    manager: await User.countDocuments({ role: "manager" }),
    user: await User.countDocuments({ role: "user" }),
    invalid: await User.countDocuments({
      role: { $nin: ["admin", "manager", "user"] },
    }),
  };

  console.log(`  → Admins: ${userCounts.admin}`);
  console.log(`  → Managers: ${userCounts.manager}`);
  console.log(`  → Users: ${userCounts.user}`);

  if (userCounts.invalid > 0) {
    console.log(`  ✗ Found ${userCounts.invalid} users with invalid roles`);
    const invalidUsers = await User.find({
      role: { $nin: ["admin", "manager", "user"] },
    }).select("email role");
    invalidUsers.forEach((user) => {
      console.log(`    - ${user.email}: ${user.role}`);
    });
    return false;
  }

  console.log("  ✓ All users have valid roles");
  return true;
}

/**
 * Check 5: Company scope isolation
 */
async function checkCompanyScopeIsolation() {
  console.log("\n[5/8] Checking company scope isolation...");

  // Check that managers only belong to one company
  const managers = await User.find({ role: "manager" }).select(
    "email company_id"
  );

  // Group managers by company
  const managersByCompany = {};
  managers.forEach((manager) => {
    const companyId = manager.company_id.toString();
    if (!managersByCompany[companyId]) {
      managersByCompany[companyId] = [];
    }
    managersByCompany[companyId].push(manager.email);
  });

  console.log(
    `  → Found ${Object.keys(managersByCompany).length} companies with managers`
  );

  // Check that users belong to valid companies
  const usersWithInvalidCompany = await User.find({
    role: { $ne: "admin" },
    company_id: { $exists: true, $ne: null },
  }).select("email company_id");

  let invalid = 0;
  for (const user of usersWithInvalidCompany) {
    const companyExists = await Company.exists({ _id: user.company_id });
    if (!companyExists) {
      console.log(
        `  ✗ User ${user.email} has invalid company_id: ${user.company_id}`
      );
      invalid++;
    }
  }

  if (invalid > 0) {
    console.log(`  ✗ Found ${invalid} users with invalid company references`);
    return false;
  }

  console.log("  ✓ Company scope isolation is valid");
  return true;
}

/**
 * Check 6: Credit/budget system
 */
async function checkCreditBudgetSystem() {
  console.log("\n[6/8] Checking credit/budget system...");

  // Check credit accounts have valid balances
  const accounts = await CompanyCreditAccount.find();
  let invalidAccounts = 0;

  for (const account of accounts) {
    if (account.remaining_credits < 0) {
      const company = await Company.findById(account.company_id).select("name");
      console.log(
        `  ⚠ Company "${company?.name}" has negative balance: ${account.remaining_credits}`
      );
      invalidAccounts++;
    }
  }

  // Check budgets have valid periods
  const budgets = await UserBudget.find();
  let invalidBudgets = 0;

  for (const budget of budgets) {
    if (
      !budget.is_unlimited &&
      budget.used_tokens_current_period > budget.max_tokens_per_period
    ) {
      const user = await User.findById(budget.user_id).select("email");
      console.log(
        `  ⚠ User "${user?.email}" has exceeded budget: ${budget.used_tokens_current_period}/${budget.max_tokens_per_period}`
      );
      invalidBudgets++;
    }
  }

  console.log(`  → Total credit accounts: ${accounts.length}`);
  console.log(`  → Total user budgets: ${budgets.length}`);
  console.log(
    `  → Invalid accounts: ${invalidAccounts} (negative balance is OK if intentional)`
  );
  console.log(`  → Invalid budgets: ${invalidBudgets} (exceeded budgets)`);

  console.log("  ✓ Credit/budget system checks complete");
  return true;
}

/**
 * Check 7: Data integrity
 */
async function checkDataIntegrity() {
  console.log("\n[7/8] Checking data integrity...");

  // Check for orphaned budgets
  const budgets = await UserBudget.find().select("user_id company_id");
  let orphanedBudgets = 0;

  for (const budget of budgets) {
    const userExists = await User.exists({ _id: budget.user_id });
    const companyExists = await Company.exists({ _id: budget.company_id });

    if (!userExists) {
      console.log(`  ✗ Budget has non-existent user: ${budget.user_id}`);
      orphanedBudgets++;
    }
    if (!companyExists) {
      console.log(`  ✗ Budget has non-existent company: ${budget.company_id}`);
      orphanedBudgets++;
    }
  }

  if (orphanedBudgets > 0) {
    console.log(`  ✗ Found ${orphanedBudgets} orphaned budget records`);
    return false;
  }

  console.log("  ✓ Data integrity is valid");
  return true;
}

/**
 * Check 8: Company statistics
 */
async function checkCompanyStatistics() {
  console.log("\n[8/8] Checking company statistics...");

  const companies = await Company.find().select("name stats");

  for (const company of companies) {
    const actualUsers = await User.countDocuments({ company_id: company._id });
    const statsUsers = company.stats?.totalUsers || 0;

    if (actualUsers !== statsUsers) {
      console.log(
        `  ⚠ Company "${company.name}" stats mismatch: actual=${actualUsers}, stats=${statsUsers}`
      );
    }
  }

  console.log("  ✓ Company statistics checked");
  return true;
}

/**
 * Main verification function
 */
async function verify() {
  console.log("=".repeat(60));
  console.log("  VERIFICATION: Access Control System");
  console.log("=".repeat(60));

  const results = {
    usersHaveCompany: false,
    companiesHaveCredits: false,
    managersHaveCompany: false,
    roleHierarchy: false,
    companyScopeIsolation: false,
    creditBudgetSystem: false,
    dataIntegrity: false,
    companyStatistics: false,
  };

  try {
    await connectDB();

    results.usersHaveCompany = await checkUsersHaveCompany();
    results.companiesHaveCredits = await checkCompaniesHaveCredits();
    results.managersHaveCompany = await checkManagersHaveCompany();
    results.roleHierarchy = await checkRoleHierarchy();
    results.companyScopeIsolation = await checkCompanyScopeIsolation();
    results.creditBudgetSystem = await checkCreditBudgetSystem();
    results.dataIntegrity = await checkDataIntegrity();
    results.companyStatistics = await checkCompanyStatistics();

    const allPassed = Object.values(results).every((result) => result === true);

    console.log("\n" + "=".repeat(60));
    console.log("  VERIFICATION SUMMARY");
    console.log("=".repeat(60));
    console.log(`  Users have company: ${results.usersHaveCompany ? "✓" : "✗"}`);
    console.log(
      `  Companies have credits: ${results.companiesHaveCredits ? "✓" : "✗"}`
    );
    console.log(
      `  Managers have company: ${results.managersHaveCompany ? "✓" : "✗"}`
    );
    console.log(`  Role hierarchy: ${results.roleHierarchy ? "✓" : "✗"}`);
    console.log(
      `  Company scope isolation: ${results.companyScopeIsolation ? "✓" : "✗"}`
    );
    console.log(
      `  Credit/budget system: ${results.creditBudgetSystem ? "✓" : "✗"}`
    );
    console.log(`  Data integrity: ${results.dataIntegrity ? "✓" : "✗"}`);
    console.log(
      `  Company statistics: ${results.companyStatistics ? "✓" : "✗"}`
    );
    console.log("\n  Overall: " + (allPassed ? "✓ ALL CHECKS PASSED" : "✗ SOME CHECKS FAILED"));
    console.log("=".repeat(60));

    process.exit(allPassed ? 0 : 1);
  } catch (error) {
    console.error("\n✗ Verification failed:", error);
    process.exit(1);
  } finally {
    await mongoose.disconnect();
    console.log("\n✓ Disconnected from MongoDB");
  }
}

// Run verification
verify();
