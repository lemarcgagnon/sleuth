// scripts/distribute_users.js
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

async function distributeUsers() {
    await connectDB();

    try {
        console.log("Starting user distribution...");

        // 1. Setup Companies
        const companiesData = [
            { name: "Tech Corp", plan: "enterprise", slug: "tech-corp" },
            { name: "Sales Inc", plan: "pro", slug: "sales-inc" },
            { name: "Startup Hub", plan: "free", slug: "startup-hub" },
        ];

        const companies = [];
        for (const data of companiesData) {
            let company = await Company.findOne({ slug: data.slug });
            if (!company) {
                // Find an admin to be the creator
                const admin = await User.findOne({ role: "admin" });
                company = await Company.create({
                    ...data,
                    createdBy: admin?._id || new mongoose.Types.ObjectId(),
                    status: "active",
                });
                console.log(`Created company: ${company.name}`);
            }
            companies.push(company);
        }

        // 2. Setup Departments & Groups
        const departmentsMap = {}; // companyId -> [departments]
        const groupsMap = {}; // companyId -> [groups]

        const deptStructure = {
            "Tech Corp": ["Engineering", "Product", "Design"],
            "Sales Inc": ["Sales", "Marketing", "Support"],
            "Startup Hub": ["General"],
        };

        const groupStructure = {
            "Tech Corp": ["Alpha Squad", "Beta Team", "Innovation Lab"],
            "Sales Inc": ["Closers", "Outreach", "Customer Success"],
            "Startup Hub": ["Founders", "Early Adopters"],
        };

        for (const company of companies) {
            const admin = await User.findOne({ role: "admin" });

            // Create Departments
            departmentsMap[company._id] = [];
            const deptNames = deptStructure[company.name] || ["General"];
            for (const name of deptNames) {
                let dept = await Department.findOne({ name, companyId: company._id });
                if (!dept) {
                    dept = await Department.create({
                        name,
                        companyId: company._id,
                        createdBy: admin?._id,
                        status: "active",
                    });
                    console.log(`Created department: ${name} in ${company.name}`);
                }
                departmentsMap[company._id].push(dept);
            }

            // Create Groups
            groupsMap[company._id] = [];
            const groupNames = groupStructure[company.name] || ["General"];
            for (const name of groupNames) {
                let group = await Group.findOne({ name, companyId: company._id });
                if (!group) {
                    group = await Group.create({
                        name,
                        companyId: company._id,
                        createdBy: admin?._id,
                        status: "active",
                    });
                    console.log(`Created group: ${name} in ${company.name}`);
                }
                groupsMap[company._id].push(group);
            }
        }

        // 3. Distribute Users
        const allUsers = await User.find({ role: { $ne: "admin" } }); // Exclude admins
        console.log(`Found ${allUsers.length} non-admin users to distribute.`);

        // Shuffle users
        const shuffledUsers = allUsers.sort(() => 0.5 - Math.random());

        let updatedCount = 0;

        for (const user of shuffledUsers) {
            // Pick a random company
            const company = companies[Math.floor(Math.random() * companies.length)];
            const companyDepts = departmentsMap[company._id];
            const companyGroups = groupsMap[company._id];

            // Pick a random department
            const department = companyDepts[Math.floor(Math.random() * companyDepts.length)];

            // Pick 0-2 random groups
            const numGroups = Math.floor(Math.random() * 3);
            const userGroups = [];
            for (let i = 0; i < numGroups; i++) {
                const group = companyGroups[Math.floor(Math.random() * companyGroups.length)];
                if (!userGroups.includes(group._id)) {
                    userGroups.push(group._id);
                }
            }

            // Determine role (ensure at least one manager per department)
            // Simple logic: 10% chance to be a manager, or if department has no manager yet (simplified)
            const isManager = Math.random() < 0.1;
            const role = isManager ? "manager" : "user";

            // Update User
            user.company_id = company._id;
            user.departmentId = department._id;
            user.groups = userGroups;
            user.role = role;
            user.status = "active"; // Ensure active

            // Update subscription based on company plan (simplified)
            user.subscription.plan = "free"; // Individual plan usually free in B2B context

            await user.save();
            updatedCount++;

            // If manager, update department manager
            if (role === "manager") {
                // Check if department needs a manager
                const currentDept = await Department.findById(department._id);
                if (!currentDept.managerId) {
                    currentDept.managerId = user._id;
                    await currentDept.save();
                }
            }
        }

        console.log(`Successfully distributed ${updatedCount} users.`);
        console.log("Distribution complete!");

    } catch (error) {
        console.error("Error distributing users:", error);
    } finally {
        await mongoose.disconnect();
    }
}

distributeUsers();
