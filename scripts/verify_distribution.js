// scripts/verify_distribution.js
import mongoose from "mongoose";
import dotenv from "dotenv";
import path from "path";
import { fileURLToPath } from "url";
import User from "../models/User.js";
import Company from "../models/Company.js";
import Department from "../models/Department.js";
import Group from "../models/Group.js";

// Load environment variables
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
dotenv.config({ path: path.resolve(__dirname, "../.env.local") });

const MONGODB_URI = process.env.MONGODB_URI || "mongodb://localhost:27017/testcrud";

async function connectDB() {
    try {
        await mongoose.connect(MONGODB_URI);
        console.log("Connected to MongoDB");
    } catch (error) {
        console.error("MongoDB connection error:", error);
        process.exit(1);
    }
}

async function verify() {
    await connectDB();

    try {
        console.log("Verifying distribution...");

        const totalUsers = await User.countDocuments({ role: { $ne: "admin" } });
        const usersWithCompany = await User.countDocuments({ role: { $ne: "admin" }, company_id: { $exists: true, $ne: null } });
        const usersWithDept = await User.countDocuments({ role: { $ne: "admin" }, departmentId: { $exists: true, $ne: null } });
        const usersWithGroups = await User.countDocuments({ role: { $ne: "admin" }, "groups.0": { $exists: true } });

        console.log(`Total non-admin users: ${totalUsers}`);
        console.log(`Users with Company: ${usersWithCompany}`);
        console.log(`Users with Department: ${usersWithDept}`);
        console.log(`Users with at least 1 Group: ${usersWithGroups}`);

        if (usersWithCompany !== totalUsers) {
            console.warn("WARNING: Some users do not have a company!");
        }
        if (usersWithDept !== totalUsers) {
            console.warn("WARNING: Some users do not have a department!");
        }

        // Sample check
        const sampleUser = await User.findOne({ role: { $ne: "admin" }, "groups.0": { $exists: true } })
            .populate("company_id")
            .populate("departmentId")
            .populate("groups");

        if (sampleUser) {
            console.log("\nSample User:");
            console.log(`Name: ${sampleUser.name}`);
            console.log(`Company: ${sampleUser.company_id?.name}`);
            console.log(`Department: ${sampleUser.departmentId?.name}`);
            console.log(`Groups: ${sampleUser.groups.map(g => g.name).join(", ")}`);
        }

    } catch (error) {
        console.error("Verification error:", error);
    } finally {
        await mongoose.disconnect();
    }
}

verify();
