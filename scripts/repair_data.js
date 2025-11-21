// scripts/repair_data.js
import mongoose from "mongoose";
import dotenv from "dotenv";
import path from "path";
import { fileURLToPath } from "url";
import User from "../models/User.js";
import Department from "../models/Department.js";
import Company from "../models/Company.js";

// Load environment variables
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
dotenv.config({ path: path.resolve(__dirname, "../.env.local") });

const MONGODB_URI = process.env.MONGODB_URI || "mongodb://localhost:27017/testcrud";

async function log(msg) {
    console.log(`[${new Date().toLocaleTimeString()}] ${msg}`);
}

async function repair() {
    await mongoose.connect(MONGODB_URI);
    log("Connected to MongoDB");

    try {
        // 1. Check Users
        const users = await User.find({});
        log(`Checking ${users.length} users...`);

        let defaultCompany = await Company.findOne({ name: "Default Company" });
        if (!defaultCompany) {
            defaultCompany = await Company.create({
                name: "Default Company",
                slug: "default-company",
                status: "active",
                createdBy: users[0]?._id || new mongoose.Types.ObjectId(),
            });
            log("Created Default Company");
        }

        for (const user of users) {
            if (user.company_id) {
                const company = await Company.findById(user.company_id);
                if (!company) {
                    log(`User ${user.email} has invalid company_id ${user.company_id}. Reassigning to Default Company.`);
                    user.company_id = defaultCompany._id;
                    await user.save();
                }
            } else if (user.role !== "admin") {
                // Non-admins should have a company
                log(`User ${user.email} has NO company_id. Assigning to Default Company.`);
                user.company_id = defaultCompany._id;
                await user.save();
            }
        }

        // 2. Check Departments
        const departments = await Department.find({});
        log(`Checking ${departments.length} departments...`);

        for (const dept of departments) {
            if (dept.companyId) {
                const company = await Company.findById(dept.companyId);
                if (!company) {
                    log(`Department ${dept.name} has invalid companyId ${dept.companyId}. Reassigning to Default Company.`);
                    dept.companyId = defaultCompany._id;
                    await dept.save();
                }
            } else {
                log(`Department ${dept.name} has NO companyId. Assigning to Default Company.`);
                dept.companyId = defaultCompany._id;
                await dept.save();
            }
        }

        log("✅ Repair complete");

    } catch (error) {
        console.error("❌ Repair FAILED:", error);
    } finally {
        await mongoose.disconnect();
    }
}

repair();
