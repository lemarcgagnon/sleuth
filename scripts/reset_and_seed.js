// scripts/reset_and_seed.js
import mongoose from "mongoose";
import dotenv from "dotenv";
import path from "path";
import { fileURLToPath } from "url";
import bcrypt from "bcryptjs";
import User from "../models/User.js";
import Company from "../models/Company.js";
import Department from "../models/Department.js";
import Group from "../models/Group.js";

// Load environment variables
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
dotenv.config({ path: path.resolve(__dirname, "../.env.local") });

const MONGODB_URI = process.env.MONGODB_URI || "mongodb://localhost:27017/testcrud";

// Helper for timestamped logs
function log(message, type = "info") {
    const timestamp = new Date().toLocaleTimeString();
    const icons = {
        info: "ℹ️ ",
        success: "✅",
        warning: "⚠️ ",
        error: "❌",
        start: "🚀",
        clean: "🗑️ ",
        user: "👤",
        dist: "🔀",
        company: "🏢"
    };
    console.log(`[${timestamp}] ${icons[type] || ""} ${message}`);
}

async function connectDB() {
    try {
        await mongoose.connect(MONGODB_URI);
        log("Connected to MongoDB", "success");
    } catch (error) {
        log(`MongoDB connection error: ${error.message}`, "error");
        process.exit(1);
    }
}

async function hashPassword(password) {
    const salt = await bcrypt.genSalt(10);
    return await bcrypt.hash(password, salt);
}

async function resetAndSeed() {
    log("Starting Database Reset & Seed Process...", "start");
    await connectDB();

    try {
        // 1. Clean Database
        log("Cleaning database collections...", "clean");
        await User.deleteMany({});
        await Company.deleteMany({});
        await Department.deleteMany({});
        await Group.deleteMany({});
        log("Database cleaned (Users, Companies, Departments, Groups)", "success");

        // 2. Create Base Users
        log("Preparing to seed base users...", "info");

        const baseUsers = [
            {
                name: "System Admin",
                email: "admin@test.com",
                password: "Admin123!",
                role: "admin",
                status: "active",
                subscription: { plan: "enterprise", status: "active" },
                tokens: { balance: 1000000, limit: 1000000 },
            },
            {
                name: "Manager Tech",
                email: "manager.tech@test.com",
                password: "Manager123!",
                role: "manager",
                status: "active",
                subscription: { plan: "pro", status: "active" },
            },
            {
                name: "Manager Sales",
                email: "manager.sales@test.com",
                password: "Manager123!",
                role: "manager",
                status: "active",
                subscription: { plan: "pro", status: "active" },
            },
        ];

        // Add 50 regular users
        for (let i = 1; i <= 50; i++) {
            baseUsers.push({
                name: `User ${i}`,
                email: `user${i}@test.com`,
                password: "User123!",
                role: "user",
                status: "active",
                subscription: { plan: "free", status: "active" },
            });
        }

        const createdUsers = [];
        for (const userData of baseUsers) {
            const hashedPassword = await hashPassword(userData.password);
            const user = await User.create({
                ...userData,
                password: hashedPassword,
                emailVerified: true,
                termsAcceptedAt: new Date(),
                termsAcceptedVersion: "1.0",
            });
            createdUsers.push(user);
            // Log every 10th user to avoid spamming, or specific important ones
            if (user.role !== 'user' || createdUsers.length % 10 === 0) {
                log(`Created User: ${user.name} (${user.role})`, "user");
            }
        }
        log(`Total ${createdUsers.length} users created`, "success");

        // 3. Setup Companies
        log("Setting up Companies, Departments, and Groups...", "company");

        const companiesData = [
            { name: "Tech Corp", plan: "enterprise", slug: "tech-corp" },
            { name: "Sales Inc", plan: "pro", slug: "sales-inc" },
            { name: "Startup Hub", plan: "free", slug: "startup-hub" },
        ];

        const adminUser = createdUsers.find(u => u.role === "admin");
        const companies = [];

        for (const data of companiesData) {
            const company = await Company.create({
                ...data,
                createdBy: adminUser._id,
                status: "active",
            });
            companies.push(company);
            log(`Created Company: ${company.name}`, "success");
        }

        // 4. Setup Departments & Groups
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
            // Create Departments
            departmentsMap[company._id] = [];
            const deptNames = deptStructure[company.name] || ["General"];
            for (const name of deptNames) {
                const dept = await Department.create({
                    name,
                    companyId: company._id,
                    createdBy: adminUser._id,
                    status: "active",
                });
                departmentsMap[company._id].push(dept);
            }

            // Create Groups
            groupsMap[company._id] = [];
            const groupNames = groupStructure[company.name] || ["General"];
            for (const name of groupNames) {
                const group = await Group.create({
                    name,
                    companyId: company._id,
                    createdBy: adminUser._id,
                    status: "active",
                });
                groupsMap[company._id].push(group);
            }
        }
        log("Structure created successfully", "success");

        // 5. Distribute Users
        log("Distributing users into structure...", "dist");

        const usersToDistribute = createdUsers.filter(u => u.role !== "admin");
        usersToDistribute.sort(() => 0.5 - Math.random());

        const distributionStats = [];

        for (const user of usersToDistribute) {
            // Pick random company
            const company = companies[Math.floor(Math.random() * companies.length)];
            const companyDepts = departmentsMap[company._id];
            const companyGroups = groupsMap[company._id];

            // Pick random department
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

            // Determine role
            let role = user.role;
            if (role === "user" && Math.random() < 0.15) {
                role = "manager";
            }

            // Update User
            user.company_id = company._id;
            user.departmentId = department._id;
            user.groups = userGroups;
            user.role = role;

            await user.save();

            // If manager, assign to department if needed
            if (role === "manager") {
                const currentDept = await Department.findById(department._id);
                if (!currentDept.managerId) {
                    currentDept.managerId = user._id;
                    await currentDept.save();
                }
            }

            // Collect stats for summary
            distributionStats.push({
                Name: user.name,
                Role: role,
                Company: company.name,
                Department: department.name,
                Groups: userGroups.length
            });
        }

        log(`Distributed ${usersToDistribute.length} users`, "success");

        console.log("\n📊 Distribution Summary (First 10 Users):");
        console.table(distributionStats.slice(0, 10));

        console.log("\n📊 Company Distribution:");
        const companyCounts = {};
        distributionStats.forEach(s => {
            companyCounts[s.Company] = (companyCounts[s.Company] || 0) + 1;
        });
        console.table(companyCounts);

        log("Reset and Seed Complete!", "success");

    } catch (error) {
        log(`Error: ${error.message}`, "error");
        console.error(error);
    } finally {
        await mongoose.disconnect();
        log("Disconnected from MongoDB", "info");
    }
}

resetAndSeed();
