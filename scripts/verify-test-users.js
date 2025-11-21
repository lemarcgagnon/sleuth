// scripts/verify-test-users.js
/**
 * Verify test users were created correctly
 * Run with: node scripts/verify-test-users.js
 */

import mongoose from "mongoose";
import dotenv from "dotenv";
import { fileURLToPath } from "url";
import { dirname, join } from "path";

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

// Load environment variables
dotenv.config({ path: join(__dirname, "../.env.local") });

// Import models
import User from "../models/User.js";
import Company from "../models/Company.js";

async function verifyTestUsers() {
  try {
    // Connect to MongoDB
    console.log("Connecting to MongoDB...");
    const dbName = process.env.MONGODB_DB || "testcruddb";
    await mongoose.connect(process.env.MONGODB_URI, { dbName });
    console.log(`✓ Connected to MongoDB (Database: ${dbName})\n`);

    // Count users by role
    const adminCount = await User.countDocuments({ role: "admin" });
    const managerCount = await User.countDocuments({ role: "manager" });
    const userCount = await User.countDocuments({ role: "user" });
    const totalUsers = await User.countDocuments();

    // Count users with companies
    const usersWithCompany = await User.countDocuments({
      company_id: { $exists: true, $ne: null },
    });
    const usersWithoutCompany = await User.countDocuments({
      $or: [{ company_id: { $exists: false } }, { company_id: null }],
    });

    // Count companies
    const totalCompanies = await Company.countDocuments();

    // Get sample users
    const sampleAdmin = await User.findOne({ role: "admin" }).select(
      "email name role status emailVerified company_id"
    );
    const sampleManager = await User.findOne({ role: "manager" })
      .select("email name role status emailVerified company_id")
      .populate("company_id", "name");
    const sampleUser = await User.findOne({ role: "user", company_id: { $exists: true } })
      .select("email name role status emailVerified company_id")
      .populate("company_id", "name");
    const sampleSolo = await User.findOne({
      role: "user",
      company_id: null,
    }).select("email name role status emailVerified company_id");

    // Verify manager-user relationships
    const companies = await Company.find().select("name _id");
    let managerUserMismatch = [];

    for (const company of companies) {
      const managers = await User.countDocuments({
        company_id: company._id,
        role: "manager",
      });
      const users = await User.countDocuments({
        company_id: company._id,
        role: "user",
      });

      if (managers !== 1 || users !== 3) {
        managerUserMismatch.push({
          company: company.name,
          managers,
          users,
          expected: "1 manager, 3 users",
        });
      }
    }

    // Display results
    console.log("═══════════════════════════════════════════");
    console.log("        VERIFICATION RESULTS");
    console.log("═══════════════════════════════════════════");
    console.log("\nUSER COUNTS BY ROLE:");
    console.log(`  Admin:       ${adminCount}`);
    console.log(`  Managers:    ${managerCount}`);
    console.log(`  Users:       ${userCount}`);
    console.log(`  Total:       ${totalUsers}`);

    console.log("\nCOMPANY ASSOCIATION:");
    console.log(`  With Company:    ${usersWithCompany}`);
    console.log(`  Without Company: ${usersWithoutCompany}`);
    console.log(`  Total Companies: ${totalCompanies}`);

    console.log("\nEXPECTED VALUES:");
    console.log(`  Admin:           1`);
    console.log(`  Managers:        32`);
    console.log(`  Users:           100 (96 with company + 4 solo)`);
    console.log(`  With Company:    128 (32 managers + 96 users)`);
    console.log(`  Without Company: 5 (1 admin + 4 solo users)`);
    console.log(`  Companies:       32`);

    console.log("\nSAMPLE USERS:");
    console.log("─────────────────────────────────────────");
    if (sampleAdmin) {
      console.log(`Admin: ${sampleAdmin.email}`);
      console.log(`  Name: ${sampleAdmin.name}`);
      console.log(`  Status: ${sampleAdmin.status}`);
      console.log(`  Email Verified: ${sampleAdmin.emailVerified}`);
    }
    console.log("");
    if (sampleManager) {
      console.log(`Manager: ${sampleManager.email}`);
      console.log(`  Name: ${sampleManager.name}`);
      console.log(`  Company: ${sampleManager.company_id?.name}`);
      console.log(`  Status: ${sampleManager.status}`);
      console.log(`  Email Verified: ${sampleManager.emailVerified}`);
    }
    console.log("");
    if (sampleUser) {
      console.log(`User: ${sampleUser.email}`);
      console.log(`  Name: ${sampleUser.name}`);
      console.log(`  Company: ${sampleUser.company_id?.name}`);
      console.log(`  Status: ${sampleUser.status}`);
      console.log(`  Email Verified: ${sampleUser.emailVerified}`);
    }
    console.log("");
    if (sampleSolo) {
      console.log(`Solo User: ${sampleSolo.email}`);
      console.log(`  Name: ${sampleSolo.name}`);
      console.log(`  Company: None`);
      console.log(`  Status: ${sampleSolo.status}`);
      console.log(`  Email Verified: ${sampleSolo.emailVerified}`);
    }

    if (managerUserMismatch.length > 0) {
      console.log("\n⚠️  COMPANY STRUCTURE ISSUES:");
      console.log("─────────────────────────────────────────");
      managerUserMismatch.forEach((issue) => {
        console.log(
          `  ${issue.company}: ${issue.managers} managers, ${issue.users} users (expected: ${issue.expected})`
        );
      });
    } else {
      console.log("\n✓ All companies have correct structure (1 manager, 3 users)");
    }

    // Validation
    const isValid =
      adminCount === 1 &&
      managerCount === 32 &&
      userCount === 100 &&
      totalCompanies === 32 &&
      usersWithCompany === 128 &&
      usersWithoutCompany === 5 &&
      managerUserMismatch.length === 0;

    console.log("\n═══════════════════════════════════════════");
    if (isValid) {
      console.log("✅ VERIFICATION PASSED - All users created correctly!");
    } else {
      console.log("❌ VERIFICATION FAILED - Some issues found");
    }
    console.log("═══════════════════════════════════════════\n");

    console.log("LOGIN CREDENTIALS:");
    console.log("─────────────────────────────────────────");
    console.log("Any user can login with password: Test123!");
    console.log("\nSample logins:");
    console.log("  Admin:    admin@test.com");
    console.log("  Managers: manager1@test.com to manager32@test.com");
    console.log("  Users:    user1@test.com to user96@test.com");
    console.log("  Solo:     solo1@test.com to solo4@test.com");
    console.log("─────────────────────────────────────────\n");

    await mongoose.connection.close();
    console.log("Database connection closed");
    process.exit(0);
  } catch (error) {
    console.error("Error verifying test users:", error);
    process.exit(1);
  }
}

// Run the verification
verifyTestUsers();
