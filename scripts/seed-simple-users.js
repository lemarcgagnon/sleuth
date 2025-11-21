// scripts/seed-simple-users.js
/**
 * Seed 12 test users for dashboard testing:
 * - 4 admins
 * - 4 managers
 * - 4 regular users
 *
 * Run with: node scripts/seed-simple-users.js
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
import { hashPassword } from "../lib/auth/password.js";

async function seedSimpleUsers() {
  try {
    // Connect to MongoDB
    console.log("Connecting to MongoDB...");
    const dbName = process.env.MONGODB_DB || "testcruddb";
    await mongoose.connect(process.env.MONGODB_URI, { dbName });
    console.log(`✓ Connected to MongoDB (Database: ${dbName})\n`);

    // Common password for all test users
    const testPassword = "Test123!";
    const hashedPassword = await hashPassword(testPassword);

    console.log("Starting user creation...");
    console.log(`Password for all test users: ${testPassword}\n`);

    let adminsCreated = 0;
    let managersCreated = 0;
    let usersCreated = 0;

    // Create 4 admin users
    console.log("Creating admin users...");
    for (let i = 1; i <= 4; i++) {
      const email = `admin${i}@test.com`;
      const existingUser = await User.findOne({ email });

      if (!existingUser) {
        await User.create({
          email,
          password: hashedPassword,
          name: `Admin User ${i}`,
          firstName: "Admin",
          lastName: `User ${i}`,
          phone: `+1-555-100${i}`,
          role: "admin",
          status: "active",
          emailVerified: true,
          termsAcceptedAt: new Date(),
          termsAcceptedVersion: "1.0",
          tokens: {
            balance: 10000,
            limit: 10000,
          },
        });
        adminsCreated++;
        console.log(`  ✓ Created: ${email}`);
      } else {
        console.log(`  - Skipped: ${email} (already exists)`);
      }
    }

    // Create 4 manager users
    console.log("\nCreating manager users...");
    for (let i = 1; i <= 4; i++) {
      const email = `manager${i}@test.com`;
      const existingUser = await User.findOne({ email });

      if (!existingUser) {
        await User.create({
          email,
          password: hashedPassword,
          name: `Manager User ${i}`,
          firstName: "Manager",
          lastName: `User ${i}`,
          phone: `+1-555-200${i}`,
          role: "manager",
          status: "active",
          emailVerified: true,
          termsAcceptedAt: new Date(),
          termsAcceptedVersion: "1.0",
          tokens: {
            balance: 5000,
            limit: 5000,
          },
        });
        managersCreated++;
        console.log(`  ✓ Created: ${email}`);
      } else {
        console.log(`  - Skipped: ${email} (already exists)`);
      }
    }

    // Create 4 regular users
    console.log("\nCreating regular users...");
    for (let i = 1; i <= 4; i++) {
      const email = `user${i}@test.com`;
      const existingUser = await User.findOne({ email });

      if (!existingUser) {
        await User.create({
          email,
          password: hashedPassword,
          name: `Regular User ${i}`,
          firstName: "Regular",
          lastName: `User ${i}`,
          phone: `+1-555-300${i}`,
          role: "user",
          status: "active",
          emailVerified: true,
          termsAcceptedAt: new Date(),
          termsAcceptedVersion: "1.0",
          tokens: {
            balance: 1000,
            limit: 1000,
          },
        });
        usersCreated++;
        console.log(`  ✓ Created: ${email}`);
      } else {
        console.log(`  - Skipped: ${email} (already exists)`);
      }
    }

    // Display summary
    console.log("\n═══════════════════════════════════════════");
    console.log("           SEEDING COMPLETED");
    console.log("═══════════════════════════════════════════");
    console.log(`Admins Created:    ${adminsCreated}/4`);
    console.log(`Managers Created:  ${managersCreated}/4`);
    console.log(`Users Created:     ${usersCreated}/4`);
    console.log(`Total Created:     ${adminsCreated + managersCreated + usersCreated}/12`);
    console.log("═══════════════════════════════════════════");
    console.log(`\nTest Password: ${testPassword}`);
    console.log("\nSample Login Credentials:");
    console.log("─────────────────────────────────────────");
    console.log("Admins:");
    console.log("  admin1@test.com");
    console.log("  admin2@test.com");
    console.log("  admin3@test.com");
    console.log("  admin4@test.com");
    console.log("\nManagers:");
    console.log("  manager1@test.com");
    console.log("  manager2@test.com");
    console.log("  manager3@test.com");
    console.log("  manager4@test.com");
    console.log("\nUsers:");
    console.log("  user1@test.com");
    console.log("  user2@test.com");
    console.log("  user3@test.com");
    console.log("  user4@test.com");
    console.log("─────────────────────────────────────────");
    console.log(`Password: ${testPassword}\n`);

    await mongoose.connection.close();
    console.log("Database connection closed");
    process.exit(0);
  } catch (error) {
    console.error("Error seeding simple users:", error);
    process.exit(1);
  }
}

// Run the seeder
seedSimpleUsers();
