#!/usr/bin/env node
/**
 * Seed Representative Test Data
 * 
 * Creates a small, representative dataset for testing:
 * - 3 Companies (Free, Pro, Enterprise plans)
 * - 8 Users (1 admin, 3 managers, 4 users)
 * - 7 Departments (with nested structure)
 * - 3 Groups (cross-department organization)
 * 
 * All users have password: Test123!
 * 
 * Usage: node scripts/seed-representative-data.js
 */

const mongoose = require("mongoose");
const path = require("path");
const bcrypt = require("bcryptjs");

// Load environment variables
require("dotenv").config({ path: path.join(__dirname, "../.env.local") });

// Import models
const User = require("../models/User").default;
const Company = require("../models/Company").default;
const Department = require("../models/Department").default;
const Group = require("../models/Group").default;
const CompanyCreditAccount = require("../models/CompanyCreditAccount").default;

const MONGODB_URI = process.env.MONGODB_URI || "mongodb://localhost:27017/testcrud";
const TEST_PASSWORD = "Test123!";

// Logging helpers
const log = {
    info: (msg) => console.log(`ℹ️  ${msg}`),
    success: (msg) => console.log(`✅ ${msg}`),
    error: (msg) => console.log(`❌ ${msg}`),
    warn: (msg) => console.log(`⚠️  ${msg}`),
    section: (msg) => console.log(`\n${"=".repeat(60)}\n  ${msg}\n${"=".repeat(60)}`),
};

/**
 * Connect to MongoDB
 */
async function connectDB() {
    try {
        await mongoose.connect(MONGODB_URI);
        log.success("Connected to MongoDB");
    } catch (error) {
        log.error(`MongoDB connection error: ${error.message}`);
        process.exit(1);
    }
}

/**
 * Clean all collections
 */
async function cleanDatabase() {
    log.section("STEP 1: Cleaning Database");

    try {
        await User.deleteMany({});
        log.success("Deleted all Users");

        await Company.deleteMany({});
        log.success("Deleted all Companies");

        await Department.deleteMany({});
        log.success("Deleted all Departments");

        await Group.deleteMany({});
        log.success("Deleted all Groups");

        await CompanyCreditAccount.deleteMany({});
        log.success("Deleted all CompanyCreditAccounts");

        log.success("Database cleaned successfully");
    } catch (error) {
        log.error(`Cleanup error: ${error.message}`);
        throw error;
    }
}

/**
 * Create companies
 */
async function createCompanies() {
    log.section("STEP 2: Creating Companies");

    const companiesData = [
        {
            name: "Acme Corporation",
            slug: "acme-corp",
            description: "Large enterprise with complex structure",
            plan: "enterprise",
            status: "active",
            settings: {
                allowUserSignup: false,
                requireApproval: true,
                maxUsers: 100,
                enableApiAccess: true,
                enableAdvancedAnalytics: true,
            },
            contact: {
                primaryEmail: "admin@acme.com",
                phone: "+1-555-0100",
                website: "https://acme.com",
            },
        },
        {
            name: "Tech Startup Inc",
            slug: "tech-startup",
            description: "Growing startup with agile team",
            plan: "pro",
            status: "active",
            settings: {
                allowUserSignup: true,
                requireApproval: true,
                maxUsers: 50,
                enableApiAccess: true,
                enableAdvancedAnalytics: true,
            },
            contact: {
                primaryEmail: "hello@techstartup.com",
            },
        },
        {
            name: "FreeLancer Hub",
            slug: "freelancer-hub",
            description: "Small team on free plan",
            plan: "free",
            status: "active",
            settings: {
                allowUserSignup: true,
                requireApproval: false,
                maxUsers: 3,
                enableApiAccess: false,
                enableAdvancedAnalytics: false,
            },
            contact: {
                primaryEmail: "contact@freelancer.com",
            },
        },
    ];

    const companies = [];

    // We need a temporary admin ID for createdBy field
    // We'll create a placeholder admin first, then recreate it properly
    const tempAdmin = await User.create({
        email: "temp@temp.com",
        password: await bcrypt.hash("temp", 10),
        name: "Temp Admin",
        role: "admin",
        status: "active",
    });

    for (const data of companiesData) {
        const company = await Company.create({
            ...data,
            createdBy: tempAdmin._id,
        });
        companies.push(company);
        log.success(`Created: ${company.name} (${company.plan})`);
    }

    return { companies, tempAdmin };
}

/**
 * Create departments
 */
async function createDepartments(companies, adminId) {
    log.section("STEP 3: Creating Departments");

    const [acme, techStartup, freelancerHub] = companies;
    const departments = [];

    // Acme Corporation departments
    const acmeEngineering = await Department.create({
        name: "Engineering",
        description: "Engineering and development team",
        companyId: acme._id,
        createdBy: adminId,
        status: "active",
        budget: {
            allocated: 50000,
            spent: 0,
            currency: "USD",
            period: "annual",
            startDate: new Date(),
        },
    });
    departments.push(acmeEngineering);
    log.success(`Created: Engineering (Acme Corp)`);

    const acmeFrontend = await Department.create({
        name: "Frontend",
        description: "Frontend development sub-team",
        companyId: acme._id,
        parentId: acmeEngineering._id,
        createdBy: adminId,
        status: "active",
        budget: {
            allocated: 20000,
            spent: 0,
            currency: "USD",
            period: "annual",
            startDate: new Date(),
        },
    });
    departments.push(acmeFrontend);
    log.success(`Created: Engineering/Frontend (Acme Corp - nested)`);

    const acmeSales = await Department.create({
        name: "Sales",
        description: "Sales and business development",
        companyId: acme._id,
        createdBy: adminId,
        status: "active",
        budget: {
            allocated: 30000,
            spent: 0,
            currency: "USD",
            period: "annual",
            startDate: new Date(),
        },
    });
    departments.push(acmeSales);
    log.success(`Created: Sales (Acme Corp)`);

    const acmeMarketing = await Department.create({
        name: "Marketing",
        description: "Marketing and communications",
        companyId: acme._id,
        createdBy: adminId,
        status: "inactive",
        budget: {
            allocated: 25000,
            spent: 0,
            currency: "USD",
            period: "annual",
            startDate: new Date(),
        },
    });
    departments.push(acmeMarketing);
    log.success(`Created: Marketing (Acme Corp - inactive)`);

    // Tech Startup departments
    const techProduct = await Department.create({
        name: "Product",
        description: "Product development and design",
        companyId: techStartup._id,
        createdBy: adminId,
        status: "active",
        budget: {
            allocated: 40000,
            spent: 0,
            currency: "USD",
            period: "annual",
            startDate: new Date(),
        },
    });
    departments.push(techProduct);
    log.success(`Created: Product (Tech Startup)`);

    const techDesign = await Department.create({
        name: "Design",
        description: "UX/UI Design team",
        companyId: techStartup._id,
        createdBy: adminId,
        status: "active",
        budget: {
            allocated: 15000,
            spent: 0,
            currency: "USD",
            period: "annual",
            startDate: new Date(),
        },
    });
    departments.push(techDesign);
    log.success(`Created: Design (Tech Startup)`);

    // FreeLancer Hub department
    const freelancerGeneral = await Department.create({
        name: "General",
        description: "General operations",
        companyId: freelancerHub._id,
        createdBy: adminId,
        status: "active",
        budget: {
            allocated: 5000,
            spent: 0,
            currency: "USD",
            period: "annual",
            startDate: new Date(),
        },
    });
    departments.push(freelancerGeneral);
    log.success(`Created: General (FreeLancer Hub)`);

    return {
        acmeEngineering,
        acmeFrontend,
        acmeSales,
        acmeMarketing,
        techProduct,
        techDesign,
        freelancerGeneral,
    };
}

/**
 * Create users
 */
async function createUsers(companies, departments) {
    log.section("STEP 4: Creating Users");

    const [acme, techStartup, freelancerHub] = companies;
    const {
        acmeEngineering,
        acmeSales,
        techProduct,
        freelancerGeneral,
    } = departments;

    const hashedPassword = await bcrypt.hash(TEST_PASSWORD, 10);
    const users = [];

    // 1. System Admin (no company)
    const admin = await User.create({
        email: "admin@test.com",
        password: hashedPassword,
        name: "System Admin",
        firstName: "System",
        lastName: "Admin",
        role: "admin",
        status: "active",
        emailVerified: true,
        subscription: {
            plan: "enterprise",
            status: "active",
        },
        tokens: {
            balance: 1000000,
            limit: 1000000,
        },
    });
    users.push(admin);
    log.success(`Created: ${admin.email} (admin)`);

    // 2. Alice Manager (Acme)
    const alice = await User.create({
        email: "alice.manager@acme.com",
        password: hashedPassword,
        name: "Alice Johnson",
        firstName: "Alice",
        lastName: "Johnson",
        company_id: acme._id,
        departmentId: acmeEngineering._id,
        role: "manager",
        status: "active",
        emailVerified: true,
        jobTitle: "Engineering Manager",
    });
    users.push(alice);
    log.success(`Created: ${alice.email} (manager - Acme)`);

    // 3. Bob User (Acme)
    const bob = await User.create({
        email: "bob.user@acme.com",
        password: hashedPassword,
        name: "Bob Smith",
        firstName: "Bob",
        lastName: "Smith",
        company_id: acme._id,
        departmentId: acmeEngineering._id,
        role: "user",
        status: "active",
        emailVerified: true,
        jobTitle: "Software Engineer",
    });
    users.push(bob);
    log.success(`Created: ${bob.email} (user - Acme)`);

    // 4. Carol User (Acme)
    const carol = await User.create({
        email: "carol.user@acme.com",
        password: hashedPassword,
        name: "Carol Williams",
        firstName: "Carol",
        lastName: "Williams",
        company_id: acme._id,
        departmentId: acmeSales._id,
        role: "user",
        status: "active",
        emailVerified: true,
        jobTitle: "Sales Representative",
    });
    users.push(carol);
    log.success(`Created: ${carol.email} (user - Acme)`);

    // 5. David Manager (Tech Startup)
    const david = await User.create({
        email: "david.manager@techstartup.com",
        password: hashedPassword,
        name: "David Chen",
        firstName: "David",
        lastName: "Chen",
        company_id: techStartup._id,
        departmentId: techProduct._id,
        role: "manager",
        status: "active",
        emailVerified: true,
        jobTitle: "Product Manager",
    });
    users.push(david);
    log.success(`Created: ${david.email} (manager - Tech Startup)`);

    // 6. Emma User (Tech Startup)
    const emma = await User.create({
        email: "emma.user@techstartup.com",
        password: hashedPassword,
        name: "Emma Davis",
        firstName: "Emma",
        lastName: "Davis",
        company_id: techStartup._id,
        departmentId: techProduct._id,
        role: "user",
        status: "active",
        emailVerified: true,
        jobTitle: "Product Designer",
    });
    users.push(emma);
    log.success(`Created: ${emma.email} (user - Tech Startup)`);

    // 7. Frank Manager (FreeLancer Hub)
    const frank = await User.create({
        email: "frank.manager@freelancer.com",
        password: hashedPassword,
        name: "Frank Martinez",
        firstName: "Frank",
        lastName: "Martinez",
        company_id: freelancerHub._id,
        departmentId: freelancerGeneral._id,
        role: "manager",
        status: "active",
        emailVerified: true,
        jobTitle: "Operations Manager",
    });
    users.push(frank);
    log.success(`Created: ${frank.email} (manager - FreeLancer Hub)`);

    // 8. Suspended User (Acme)
    const suspended = await User.create({
        email: "suspended.user@acme.com",
        password: hashedPassword,
        name: "Suspended User",
        firstName: "Suspended",
        lastName: "User",
        company_id: acme._id,
        role: "user",
        status: "suspended",
        emailVerified: true,
    });
    users.push(suspended);
    log.success(`Created: ${suspended.email} (user - SUSPENDED)`);

    return { admin, alice, bob, carol, david, emma, frank, suspended };
}

/**
 * Assign department managers
 */
async function assignDepartmentManagers(departments, users) {
    log.section("STEP 5: Assigning Department Managers");

    const { acmeEngineering, techProduct, freelancerGeneral } = departments;
    const { alice, david, frank } = users;

    // Alice manages Engineering at Acme
    acmeEngineering.managerId = alice._id;
    await acmeEngineering.save();
    log.success(`Assigned Alice as manager of Engineering (Acme)`);

    // David manages Product at Tech Startup
    techProduct.managerId = david._id;
    await techProduct.save();
    log.success(`Assigned David as manager of Product (Tech Startup)`);

    // Frank manages General at FreeLancer Hub
    freelancerGeneral.managerId = frank._id;
    await freelancerGeneral.save();
    log.success(`Assigned Frank as manager of General (FreeLancer Hub)`);
}

/**
 * Create groups
 */
async function createGroups(companies, users) {
    log.section("STEP 6: Creating Groups");

    const [acme, techStartup] = companies;
    const { alice, bob, david, emma } = users;

    // Acme groups
    const alphaTeam = await Group.create({
        name: "Alpha Team",
        description: "Core engineering team",
        companyId: acme._id,
        createdBy: alice._id,
        status: "active",
    });
    log.success(`Created: Alpha Team (Acme)`);

    const innovationLab = await Group.create({
        name: "Innovation Lab",
        description: "R&D and innovation projects",
        companyId: acme._id,
        createdBy: alice._id,
        status: "active",
    });
    log.success(`Created: Innovation Lab (Acme)`);

    // Tech Startup group
    const coreTeam = await Group.create({
        name: "Core Team",
        description: "Core product team",
        companyId: techStartup._id,
        createdBy: david._id,
        status: "active",
    });
    log.success(`Created: Core Team (Tech Startup)`);

    // Assign users to groups
    alice.groups = [alphaTeam._id];
    await alice.save();
    log.success(`Added Alice to Alpha Team`);

    bob.groups = [alphaTeam._id, innovationLab._id];
    await bob.save();
    log.success(`Added Bob to Alpha Team and Innovation Lab`);

    david.groups = [coreTeam._id];
    await david.save();
    log.success(`Added David to Core Team`);

    emma.groups = [coreTeam._id];
    await emma.save();
    log.success(`Added Emma to Core Team`);
}

/**
 * Create company credit accounts
 */
async function createCreditAccounts(companies) {
    log.section("STEP 7: Creating Company Credit Accounts");

    const creditData = [
        { company: companies[0], credits: 100000 }, // Acme
        { company: companies[1], credits: 20000 },  // Tech Startup
        { company: companies[2], credits: 1000 },   // FreeLancer Hub
    ];

    for (const { company, credits } of creditData) {
        await CompanyCreditAccount.create({
            company_id: company._id,
            total_credits: credits,
            remaining_credits: credits,
            low_balance_threshold: Math.floor(credits * 0.2),
            critical_balance_threshold: Math.floor(credits * 0.1),
            auto_recharge: {
                enabled: false,
                threshold: Math.floor(credits * 0.1),
                amount: credits,
            },
        });
        log.success(`Created credit account for ${company.name}: ${credits.toLocaleString()} credits`);
    }
}

/**
 * Update company statistics
 */
async function updateCompanyStats(companies) {
    log.section("STEP 8: Updating Company Statistics");

    for (const company of companies) {
        const totalUsers = await User.countDocuments({ company_id: company._id });
        const activeUsers = await User.countDocuments({
            company_id: company._id,
            status: "active",
        });

        company.stats.totalUsers = totalUsers;
        company.stats.activeUsers = activeUsers;
        company.stats.lastActivityAt = new Date();
        await company.save();

        log.success(`Updated stats for ${company.name}: ${totalUsers} users (${activeUsers} active)`);
    }
}

/**
 * Print summary
 */
async function printSummary(companies) {
    log.section("SEED COMPLETED SUCCESSFULLY");

    console.log("\n📊 STATISTICS");
    console.log(`  Companies:   ${companies.length}`);

    const totalUsers = await User.countDocuments({});
    const adminCount = await User.countDocuments({ role: "admin" });
    const managerCount = await User.countDocuments({ role: "manager" });
    const userCount = await User.countDocuments({ role: "user" });

    console.log(`  Users:       ${totalUsers} (${adminCount} admin, ${managerCount} managers, ${userCount} users)`);

    const totalDepts = await Department.countDocuments({});
    console.log(`  Departments: ${totalDepts}`);

    const totalGroups = await Group.countDocuments({});
    console.log(`  Groups:      ${totalGroups}`);

    console.log("\n🏢 COMPANIES");
    for (const company of companies) {
        const userCount = await User.countDocuments({ company_id: company._id });
        const deptCount = await Department.countDocuments({ companyId: company._id });
        console.log(`  ${company.name} (${company.plan}) - ${userCount} users, ${deptCount} departments`);
    }

    console.log("\n👤 TEST CREDENTIALS (Password: Test123!)\n");
    console.log("  Global Admin:");
    console.log("    └─ admin@test.com (admin)\n");

    for (const company of companies) {
        console.log(`  ${company.name}:`);
        const companyUsers = await User.find({ company_id: company._id })
            .select("email role status")
            .sort({ role: -1, email: 1 });

        for (const user of companyUsers) {
            const statusTag = user.status !== "active" ? ` - ${user.status.toUpperCase()}` : "";
            console.log(`    ├─ ${user.email} (${user.role})${statusTag}`);
        }
        console.log();
    }

    console.log("✅ Ready to test! Start with: npm run dev");
    console.log("\nTest scenarios:");
    console.log("  • Login as admin and view all companies");
    console.log("  • Login as manager and manage their company");
    console.log("  • Create/edit/delete departments");
    console.log("  • Test nested department structure");
    console.log("  • Verify multi-tenancy isolation");
}

/**
 * Main execution
 */
async function main() {
    try {
        await connectDB();

        await cleanDatabase();

        const { companies, tempAdmin } = await createCompanies();

        const departments = await createDepartments(companies, tempAdmin._id);

        const users = await createUsers(companies, departments);

        await assignDepartmentManagers(departments, users);

        await createGroups(companies, users);

        await createCreditAccounts(companies);

        await updateCompanyStats(companies);

        // Delete temp admin
        await User.deleteOne({ _id: tempAdmin._id });

        await printSummary(companies);

    } catch (error) {
        log.error(`Seeding failed: ${error.message}`);
        console.error(error);
        process.exit(1);
    } finally {
        await mongoose.disconnect();
        log.info("Disconnected from MongoDB");
    }
}

// Run the script
main();
