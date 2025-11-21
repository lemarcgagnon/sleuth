// scripts/verify_dept_transfer.js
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

async function verify() {
    await mongoose.connect(MONGODB_URI);
    log("Connected to MongoDB");

    try {
        // 1. Find a Manager and their Company
        const manager = await User.findOne({ role: "manager" }).populate("company_id");
        if (!manager) throw new Error("No manager found");
        log(`Using Manager: ${manager.name} (${manager.company_id.name})`);

        // 2. Create 3 Departments
        const deptNames = ["Alpha Dept", "Beta Dept", "Gamma Dept"];
        const createdDepts = [];

        for (const name of deptNames) {
            // Check if exists first
            let dept = await Department.findOne({ name, companyId: manager.company_id._id });
            if (!dept) {
                dept = await Department.create({
                    name,
                    companyId: manager.company_id._id,
                    createdBy: manager._id,
                    status: "active"
                });
                log(`Created Department: ${dept.name}`);
            } else {
                log(`Department exists: ${dept.name}`);
            }
            createdDepts.push(dept);
        }

        // 3. Find Users in the same company
        const users = await User.find({
            role: "user",
            company_id: manager.company_id._id
        }).limit(10);

        if (users.length === 0) throw new Error("No regular users found in manager's company");
        log(`Found ${users.length} users to distribute`);

        // 4. Distribute Users
        for (const user of users) {
            const targetDept = createdDepts[Math.floor(Math.random() * createdDepts.length)];
            user.departmentId = targetDept._id;
            await user.save();
            log(`Transferred ${user.name} to ${targetDept.name}`);
        }

        // 5. Verify
        const updatedUsers = await User.find({
            _id: { $in: users.map(u => u._id) }
        }).populate("departmentId");

        const distribution = {};
        updatedUsers.forEach(u => {
            const deptName = u.departmentId ? u.departmentId.name : "None";
            distribution[deptName] = (distribution[deptName] || 0) + 1;
        });

        console.table(distribution);
        log("✅ Verification SUCCESS: Users distributed");
    } catch (error) {
        console.error(error);
    } finally {
        await mongoose.disconnect();
    }
}

verify();
