// scripts/seed-test-users.js
/**
 * Seed test users for dashboard testing
 * Creates:
 * - 32 managers with their own companies
 * - 3 users for each manager (96 total users)
 * - 4 solo users (not associated with any company)
 *
 * Run with: node scripts/seed-test-users.js
 */

import mongoose from "mongoose";
import dotenv from "dotenv";
import { fileURLToPath } from "url";
import { dirname, join } from "path";

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

// Load environment variables
dotenv.config({ path: join(__dirname, "../.env.local") });

// Import models and utilities
import User from "../models/User.js";
import Company from "../models/Company.js";
import { hashPassword } from "../lib/auth/password.js";

// Helper function to generate email
function generateEmail(prefix, index, domain = "test.com") {
  return `${prefix}${index}@${domain}`;
}

// Helper function to generate name
function generateName(role, index) {
  return `${role.charAt(0).toUpperCase() + role.slice(1)} ${index}`;
}

async function seedTestUsers() {
  try {
    // Connect to MongoDB
    console.log("Connecting to MongoDB...");
    const dbName = process.env.MONGODB_DB || "testcruddb";
    await mongoose.connect(process.env.MONGODB_URI, { dbName });
    console.log(`✓ Connected to MongoDB (Database: ${dbName})\n`);

    // Check if admin user exists for company creation
    let adminUser = await User.findOne({ role: "admin", status: "active" });
    if (!adminUser) {
      console.log("Creating admin user for company creation...");
      const hashedPassword = await hashPassword("Admin123!");
      adminUser = await User.create({
        email: "admin@test.com",
        password: hashedPassword,
        name: "System Admin",
        role: "admin",
        status: "active",
        emailVerified: true,
        termsAcceptedAt: new Date(),
        termsAcceptedVersion: "1.0",
      });
      console.log(`✓ Created admin user: admin@test.com\n`);
    }

    // Common password for all test users
    const testPassword = "Test123!";
    const hashedPassword = await hashPassword(testPassword);

    console.log("Starting user creation...");
    console.log(`Password for all test users: ${testPassword}\n`);

    let managersCreated = 0;
    let usersCreated = 0;
    let companiesCreated = 0;

    // Create 32 companies with 1 manager and 3 users each
    for (let i = 1; i <= 32; i++) {
      const companyName = `Test Company ${i}`;

      // Check if company already exists
      let company = await Company.findOne({ name: companyName });

      if (!company) {
        // Create company
        company = await Company.create({
          name: companyName,
          description: `Test company ${i} for dashboard testing`,
          status: "active",
          plan: i % 4 === 0 ? "pro" : i % 3 === 0 ? "starter" : "free",
          createdBy: adminUser._id,
          settings: {
            allowUserSignup: false,
            requireApproval: true,
            maxUsers: 10,
          },
        });
        companiesCreated++;
      }

      // Create manager for this company
      const managerEmail = generateEmail("manager", i);
      let manager = await User.findOne({ email: managerEmail });

      if (!manager) {
        manager = await User.create({
          email: managerEmail,
          password: hashedPassword,
          name: generateName("Manager", i),
          firstName: "Manager",
          lastName: `${i}`,
          phone: `+1-555-${String(i).padStart(4, "0")}`,
          company_id: company._id,
          role: "manager",
          status: "active",
          emailVerified: true,
          termsAcceptedAt: new Date(),
          termsAcceptedVersion: "1.0",
        });
        managersCreated++;
      }

      // Create 3 users for this company/manager
      for (let j = 1; j <= 3; j++) {
        const userIndex = (i - 1) * 3 + j;
        const userEmail = generateEmail("user", userIndex);

        const existingUser = await User.findOne({ email: userEmail });
        if (!existingUser) {
          await User.create({
            email: userEmail,
            password: hashedPassword,
            name: generateName("User", userIndex),
            firstName: "User",
            lastName: `${userIndex}`,
            phone: `+1-555-${String(1000 + userIndex).padStart(4, "0")}`,
            company_id: company._id,
            role: "user",
            status: "active",
            emailVerified: true,
            termsAcceptedAt: new Date(),
            termsAcceptedVersion: "1.0",
          });
          usersCreated++;
        }
      }

      if (i % 5 === 0) {
        console.log(`Progress: ${i}/32 companies processed...`);
      }
    }

    console.log(`\n✓ Created ${companiesCreated} companies`);
    console.log(`✓ Created ${managersCreated} managers`);
    console.log(`✓ Created ${usersCreated} company users`);

    // Create 4 solo users (not associated with any company)
    console.log("\nCreating solo users...");
    let soloUsersCreated = 0;

    for (let i = 1; i <= 4; i++) {
      const soloEmail = generateEmail("solo", i);
      const existingUser = await User.findOne({ email: soloEmail });

      if (!existingUser) {
        await User.create({
          email: soloEmail,
          password: hashedPassword,
          name: generateName("Solo User", i),
          firstName: "Solo",
          lastName: `User ${i}`,
          phone: `+1-555-${String(9000 + i).padStart(4, "0")}`,
          role: "user",
          status: "active",
          emailVerified: true,
          termsAcceptedAt: new Date(),
          termsAcceptedVersion: "1.0",
        });
        soloUsersCreated++;
      }
    }

    console.log(`✓ Created ${soloUsersCreated} solo users\n`);

    // Display summary
    console.log("═══════════════════════════════════════════");
    console.log("           SEEDING COMPLETED");
    console.log("═══════════════════════════════════════════");
    console.log(`Companies:      ${companiesCreated}`);
    console.log(`Managers:       ${managersCreated}`);
    console.log(`Company Users:  ${usersCreated}`);
    console.log(`Solo Users:     ${soloUsersCreated}`);
    console.log(`Total Users:    ${managersCreated + usersCreated + soloUsersCreated}`);
    console.log("═══════════════════════════════════════════");
    console.log(`\nTest Password: ${testPassword}`);
    console.log("\nSample Login Credentials:");
    console.log("─────────────────────────────────────────");
    console.log("Admin:    admin@test.com");
    console.log("Manager:  manager1@test.com");
    console.log("Manager:  manager2@test.com");
    console.log("User:     user1@test.com");
    console.log("User:     user2@test.com");
    console.log("Solo:     solo1@test.com");
    console.log("─────────────────────────────────────────");
    console.log(`Password: ${testPassword}\n`);

    await mongoose.connection.close();
    console.log("Database connection closed");
    process.exit(0);
  } catch (error) {
    console.error("Error seeding test users:", error);
    process.exit(1);
  }
}

// Run the seeder
seedTestUsers();
