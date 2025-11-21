#!/usr/bin/env node
/**
 * Complete Database Reset & Seed Script
 * 
 * This script COMPLETELY WIPES all collections in the testcruddb database
 * and repopulates it with clean, representative test data.
 * 
 * Collections cleaned (17 total):
 * - Users, Companies, Departments, Groups
 * - CompanyCreditAccounts, UserBudgets
 * - Conversations, Messages, UsageRecords
 * - Plans, Invoices, Payments, PaymentAccounts
 * - Transactions, Usage, UserSubscriptions, Settings
 * 
 * Creates:
 * - 3 Companies (Free, Pro, Enterprise)
 * - 8 Users (1 admin, 3 managers, 4 users)
 * - 7 Departments (including nested structure)
 * - 3 Groups
 * - Company credit accounts
 * 
 * All users have password: Test123!
 * 
 * Usage: node scripts/complete-reset-and-seed.js
 */

const mongoose = require("mongoose");
const path = require("path");
const bcrypt = require("bcryptjs");

// Load environment variables
require("dotenv").config({ path: path.join(__dirname, "../.env.local") });

// Import ALL models to ensure they're registered
const User = require("../models/User").default;
const Company = require("../models/Company").default;
const Department = require("../models/Department").default;
const Group = require("../models/Group").default;
const CompanyCreditAccount = require("../models/CompanyCreditAccount").default;
const UserBudget = require("../models/UserBudget").default;
const Conversation = require("../models/Conversation").default;
const Message = require("../models/Message").default;
const UsageRecord = require("../models/UsageRecord").default;
const Plan = require("../models/Plan").default;
const Invoice = require("../models/Invoice").default;
const Payment = require("../models/Payment").default;
const PaymentAccount = require("../models/PaymentAccount").default;
const Transaction = require("../models/Transaction").default;
const Usage = require("../models/Usage").default;
const UserSubscription = require("../models/UserSubscription").default;
const Settings = require("../models/Settings").default;

const MONGODB_URI = process.env.MONGODB_URI || "mongodb://localhost:27017/testcrud";
const TEST_PASSWORD = "Test123!";

// Logging helpers
const colors = {
    reset: "\x1b[0m",
    bright: "\x1b[1m",
    red: "\x1b[31m",
    green: "\x1b[32m",
    yellow: "\x1b[33m",
    blue: "\x1b[34m",
    magenta: "\x1b[35m",
    cyan: "\x1b[36m",
};

const log = {
    info: (msg) => console.log(`${colors.blue}ℹ️  ${msg}${colors.reset}`),
    success: (msg) => console.log(`${colors.green}✅ ${msg}${colors.reset}`),
    error: (msg) => console.log(`${colors.red}❌ ${msg}${colors.reset}`),
    warn: (msg) => console.log(`${colors.yellow}⚠️  ${msg}${colors.reset}`),
    section: (msg) => console.log(`\n${colors.bright}${"=".repeat(70)}\n  ${msg}\n${"=".repeat(70)}${colors.reset}`),
    subsection: (msg) => console.log(`\n${colors.cyan}${"─".repeat(60)}\n  ${msg}${colors.reset}`),
};

/**
 * Connect to MongoDB
 */
async function connectDB() {
    try {
        await mongoose.connect(MONGODB_URI);
        log.success(`Connected to MongoDB: ${MONGODB_URI.split('@').pop() || MONGODB_URI}`);
    } catch (error) {
        log.error(`MongoDB connection error: ${error.message}`);
        process.exit(1);
    }
}

/**
 * Clean ALL collections
 */
async function cleanDatabase() {
    log.section("STEP 1: Complete Database Cleanup");

    const collections = [
        { model: User, name: "Users" },
        { model: Company, name: "Companies" },
        { model: Department, name: "Departments" },
        { model: Group, name: "Groups" },
        { model: CompanyCreditAccount, name: "CompanyCreditAccounts" },
        { model: UserBudget, name: "UserBudgets" },
        { model: Conversation, name: "Conversations" },
        { model: Message, name: "Messages" },
        { model: UsageRecord, name: "UsageRecords" },
        { model: Plan, name: "Plans" },
        { model: Invoice, name: "Invoices" },
        { model: Payment, name: "Payments" },
        { model: PaymentAccount, name: "PaymentAccounts" },
        { model: Transaction, name: "Transactions" },
        { model: Usage, name: "Usage" },
        { model: UserSubscription, name: "UserSubscriptions" },
        { model: Settings, name: "Settings" },
    ];

    try {
        let totalDeleted = 0;

        for (const { model, name } of collections) {
            const result = await model.deleteMany({});
            const count = result.deletedCount || 0;
            totalDeleted += count;

            if (count > 0) {
                log.success(`Deleted ${count} documents from ${name}`);
            } else {
                log.info(`${name} was already empty`);
            }
        }

        log.subsection(`Total: Deleted ${totalDeleted} documents from ${collections.length} collections`);
        log.success("Database completely cleaned!");
    } catch (error) {
        log.error(`Cleanup error: ${error.message}`);
        throw error;
    }
}

/**
 * Create companies
 */
async function createCompanies(tempAdminId) {
    log.section("STEP 2: Creating Companies");

    const companiesData = [
        {
            name: "Acme Corporation",
            slug: "acme-corp",
            description: "Large enterprise with complex organizational structure",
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
            description: "Fast-growing startup with agile development team",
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
                phone: "+1-555-0200",
            },
        },
        {
            name: "FreeLancer Hub",
            slug: "freelancer-hub",
            description: "Small freelancer team on free plan",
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

    for (const data of companiesData) {
        const company = await Company.create({
            ...data,
            createdBy: tempAdminId,
        });
        companies.push(company);
        log.success(`Created: ${company.name} (${company.plan} plan)`);
    }

    return companies;
}

/**
 * Create departments
 */
async function createDepartments(companies, adminId) {
    log.section("STEP 3: Creating Departments");

    const [acme, techStartup, freelancerHub] = companies;
    const departments = {};

    // Acme Corporation departments
    log.info("Creating departments for Acme Corporation...");

    const acmeEngineering = await Department.create({
        name: "Engineering",
        description: "Engineering and software development",
        companyId: acme._id,
        createdBy: adminId,
        status: "active",
        budget: {
            allocated: 50000,
            spent: 12500,
            currency: "USD",
            period: "annual",
            startDate: new Date(),
        },
    });
    departments.acmeEngineering = acmeEngineering;
    log.success(`  └─ Engineering (Budget: $50,000)`);

    const acmeFrontend = await Department.create({
        name: "Frontend",
        description: "Frontend development team (nested under Engineering)",
        companyId: acme._id,
        parentId: acmeEngineering._id,
        createdBy: adminId,
        status: "active",
        budget: {
            allocated: 20000,
            spent: 5000,
            currency: "USD",
            period: "annual",
            startDate: new Date(),
        },
    });
    departments.acmeFrontend = acmeFrontend;
    log.success(`     └─ Frontend (nested, Budget: $20,000)`);

    const acmeSales = await Department.create({
        name: "Sales",
        description: "Sales and business development",
        companyId: acme._id,
        createdBy: adminId,
        status: "active",
        budget: {
            allocated: 30000,
            spent: 8000,
            currency: "USD",
            period: "annual",
            startDate: new Date(),
        },
    });
    departments.acmeSales = acmeSales;
    log.success(`  └─ Sales (Budget: $30,000)`);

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
    departments.acmeMarketing = acmeMarketing;
    log.warn(`  └─ Marketing (INACTIVE, Budget: $25,000)`);

    // Tech Startup departments
    log.info("\nCreating departments for Tech Startup Inc...");

    const techProduct = await Department.create({
        name: "Product",
        description: "Product development and management",
        companyId: techStartup._id,
        createdBy: adminId,
        status: "active",
        budget: {
            allocated: 40000,
            spent: 15000,
            currency: "USD",
            period: "annual",
            startDate: new Date(),
        },
    });
    departments.techProduct = techProduct;
    log.success(`  └─ Product (Budget: $40,000)`);

    const techDesign = await Department.create({
        name: "Design",
        description: "UX/UI Design team",
        companyId: techStartup._id,
        createdBy: adminId,
        status: "active",
        budget: {
            allocated: 15000,
            spent: 3000,
            currency: "USD",
            period: "annual",
            startDate: new Date(),
        },
    });
    departments.techDesign = techDesign;
    log.success(`  └─ Design (Budget: $15,000)`);

    // FreeLancer Hub department
    log.info("\nCreating departments for FreeLancer Hub...");

    const freelancerGeneral = await Department.create({
        name: "General",
        description: "General operations",
        companyId: freelancerHub._id,
        createdBy: adminId,
        status: "active",
        budget: {
            allocated: 5000,
            spent: 500,
            currency: "USD",
            period: "annual",
            startDate: new Date(),
        },
    });
    departments.freelancerGeneral = freelancerGeneral;
    log.success(`  └─ General (Budget: $5,000)`);

    return departments;
}

/**
 * Create users
 */
async function createUsers(companies, departments) {
    log.section("STEP 4: Creating Users");

    const [acme, techStartup, freelancerHub] = companies;
    const hashedPassword = await bcrypt.hash(TEST_PASSWORD, 10);
    const users = {};

    // 1. System Admin (no company)
    log.subsection("Global Administrator");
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
    users.admin = admin;
    log.success(`Created: admin@test.com`);

    // Acme Corporation users
    log.subsection("Acme Corporation Users");

    const alice = await User.create({
        email: "alice.manager@acme.com",
        password: hashedPassword,
        name: "Alice Johnson",
        firstName: "Alice",
        lastName: "Johnson",
        company_id: acme._id,
        departmentId: departments.acmeEngineering._id,
        role: "manager",
        status: "active",
        emailVerified: true,
        jobTitle: "Engineering Manager",
        subscription: {
            plan: "pro",
            status: "active",
        },
    });
    users.alice = alice;
    log.success(`Created: alice.manager@acme.com (Manager - Engineering)`);

    const bob = await User.create({
        email: "bob.user@acme.com",
        password: hashedPassword,
        name: "Bob Smith",
        firstName: "Bob",
        lastName: "Smith",
        company_id: acme._id,
        departmentId: departments.acmeEngineering._id,
        role: "user",
        status: "active",
        emailVerified: true,
        jobTitle: "Senior Software Engineer",
        subscription: {
            plan: "starter",
            status: "active",
        },
    });
    users.bob = bob;
    log.success(`Created: bob.user@acme.com (User - Engineering)`);

    const carol = await User.create({
        email: "carol.user@acme.com",
        password: hashedPassword,
        name: "Carol Williams",
        firstName: "Carol",
        lastName: "Williams",
        company_id: acme._id,
        departmentId: departments.acmeSales._id,
        role: "user",
        status: "active",
        emailVerified: true,
        jobTitle: "Sales Representative",
        subscription: {
            plan: "starter",
            status: "active",
        },
    });
    users.carol = carol;
    log.success(`Created: carol.user@acme.com (User - Sales)`);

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
        subscription: {
            plan: "free",
            status: "cancelled",
        },
    });
    users.suspended = suspended;
    log.warn(`Created: suspended.user@acme.com (SUSPENDED)`);

    // Tech Startup users
    log.subsection("Tech Startup Inc Users");

    const david = await User.create({
        email: "david.manager@techstartup.com",
        password: hashedPassword,
        name: "David Chen",
        firstName: "David",
        lastName: "Chen",
        company_id: techStartup._id,
        departmentId: departments.techProduct._id,
        role: "manager",
        status: "active",
        emailVerified: true,
        jobTitle: "Product Manager",
        subscription: {
            plan: "pro",
            status: "active",
        },
    });
    users.david = david;
    log.success(`Created: david.manager@techstartup.com (Manager - Product)`);

    const emma = await User.create({
        email: "emma.user@techstartup.com",
        password: hashedPassword,
        name: "Emma Davis",
        firstName: "Emma",
        lastName: "Davis",
        company_id: techStartup._id,
        departmentId: departments.techProduct._id,
        role: "user",
        status: "active",
        emailVerified: true,
        jobTitle: "Product Designer",
        subscription: {
            plan: "starter",
            status: "active",
        },
    });
    users.emma = emma;
    log.success(`Created: emma.user@techstartup.com (User - Product)`);

    // FreeLancer Hub users
    log.subsection("FreeLancer Hub Users");

    const frank = await User.create({
        email: "frank.manager@freelancer.com",
        password: hashedPassword,
        name: "Frank Martinez",
        firstName: "Frank",
        lastName: "Martinez",
        company_id: freelancerHub._id,
        departmentId: departments.freelancerGeneral._id,
        role: "manager",
        status: "active",
        emailVerified: true,
        jobTitle: "Operations Manager",
        subscription: {
            plan: "free",
            status: "active",
        },
    });
    users.frank = frank;
    log.success(`Created: frank.manager@freelancer.com (Manager - General)`);

    return users;
}

/**
 * Assign department managers
 */
async function assignDepartmentManagers(departments, users) {
    log.section("STEP 5: Assigning Department Managers");

    // Alice manages Engineering at Acme
    departments.acmeEngineering.managerId = users.alice._id;
    await departments.acmeEngineering.save();
    log.success(`Alice manages Engineering (Acme Corp)`);

    // David manages Product at Tech Startup
    departments.techProduct.managerId = users.david._id;
    await departments.techProduct.save();
    log.success(`David manages Product (Tech Startup Inc)`);

    // Frank manages General at FreeLancer Hub
    departments.freelancerGeneral.managerId = users.frank._id;
    await departments.freelancerGeneral.save();
    log.success(`Frank manages General (FreeLancer Hub)`);
}

/**
 * Create groups
 */
async function createGroups(companies, users) {
    log.section("STEP 6: Creating Groups & Assigning Members");

    const [acme, techStartup] = companies;

    // Acme groups
    log.info("Creating groups for Acme Corporation...");

    const alphaTeam = await Group.create({
        name: "Alpha Team",
        description: "Core engineering team working on flagship products",
        companyId: acme._id,
        createdBy: users.alice._id,
        status: "active",
    });
    log.success(`  └─ Alpha Team`);

    const innovationLab = await Group.create({
        name: "Innovation Lab",
        description: "R&D and experimental projects team",
        companyId: acme._id,
        createdBy: users.alice._id,
        status: "active",
    });
    log.success(`  └─ Innovation Lab`);

    // Tech Startup group
    log.info("\nCreating groups for Tech Startup Inc...");

    const coreTeam = await Group.create({
        name: "Core Team",
        description: "Core product development team",
        companyId: techStartup._id,
        createdBy: users.david._id,
        status: "active",
    });
    log.success(`  └─ Core Team`);

    // Assign users to groups
    log.subsection("Assigning Users to Groups");

    users.alice.groups = [alphaTeam._id];
    await users.alice.save();
    log.success(`Alice → Alpha Team`);

    users.bob.groups = [alphaTeam._id, innovationLab._id];
    await users.bob.save();
    log.success(`Bob → Alpha Team, Innovation Lab`);

    users.david.groups = [coreTeam._id];
    await users.david.save();
    log.success(`David → Core Team`);

    users.emma.groups = [coreTeam._id];
    await users.emma.save();
    log.success(`Emma → Core Team`);
}

/**
 * Create company credit accounts
 */
async function createCreditAccounts(companies) {
    log.section("STEP 7: Creating Company Credit Accounts");

    const creditData = [
        { company: companies[0], credits: 100000, name: "Acme Corporation" },
        { company: companies[1], credits: 20000, name: "Tech Startup Inc" },
        { company: companies[2], credits: 1000, name: "FreeLancer Hub" },
    ];

    for (const { company, credits, name } of creditData) {
        await CompanyCreditAccount.create({
            company_id: company._id,
            total_credits: credits,
            remaining_credits: credits,
            lifetime_granted: credits,
            last_granted_date: new Date(),
            alerts: {
                low_balance_threshold: Math.floor(credits * 0.2),
                critical_balance_threshold: Math.floor(credits * 0.1),
            },
            auto_recharge: {
                enabled: false,
                threshold: Math.floor(credits * 0.1),
                amount: credits,
            },
        });
        log.success(`${name}: ${credits.toLocaleString()} credits`);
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

        log.success(`${company.name}: ${totalUsers} users (${activeUsers} active)`);
    }
}

/**
 * Print comprehensive summary
 */
async function printSummary(companies) {
    log.section("DATABASE RESET & SEED COMPLETED SUCCESSFULLY!");

    console.log(`\n${colors.bright}📊 STATISTICS${colors.reset}`);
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

    console.log(`\n${colors.bright}🏢 COMPANIES${colors.reset}`);
    for (const company of companies) {
        const userCount = await User.countDocuments({ company_id: company._id });
        const deptCount = await Department.countDocuments({ companyId: company._id });
        const credit = await CompanyCreditAccount.findOne({ company_id: company._id });
        console.log(`  ${company.name} (${company.plan})`);
        console.log(`    ├─ Users: ${userCount}`);
        console.log(`    ├─ Departments: ${deptCount}`);
        console.log(`    └─ Credits: ${credit?.remaining_credits?.toLocaleString() || 0}`);
    }

    console.log(`\n${colors.bright}👤 TEST CREDENTIALS${colors.reset} ${colors.cyan}(All passwords: Test123!)${colors.reset}\n`);
    console.log(`${colors.bright}  Global Admin:${colors.reset}`);
    console.log(`    └─ admin@test.com (full system access)\n`);

    for (const company of companies) {
        console.log(`${colors.bright}  ${company.name}:${colors.reset}`);
        const companyUsers = await User.find({ company_id: company._id })
            .select("email role status jobTitle")
            .sort({ role: -1, email: 1 });

        for (const user of companyUsers) {
            const statusTag = user.status !== "active" ? ` ${colors.yellow}[${user.status.toUpperCase()}]${colors.reset}` : "";
            const title = user.jobTitle ? ` - ${user.jobTitle}` : "";
            console.log(`    ├─ ${user.email} (${user.role})${title}${statusTag}`);
        }
        console.log();
    }

    console.log(`${colors.green}✅ Database is ready for testing!${colors.reset}\n`);
    console.log(`${colors.bright}Next steps:${colors.reset}`);
    console.log(`  1. Start the app: ${colors.cyan}npm run dev${colors.reset}`);
    console.log(`  2. Navigate to: ${colors.cyan}http://localhost:3003${colors.reset}`);
    console.log(`  3. Login with any test credential above`);
    console.log(`  4. Test multi-tenancy, RBAC, and department management\n`);
}

/**
 * Main execution
 */
async function main() {
    try {
        console.log(`${colors.magenta}${colors.bright}`);
        console.log(`╔═══════════════════════════════════════════════════════════════════╗`);
        console.log(`║         COMPLETE DATABASE RESET & SEED SCRIPT                    ║`);
        console.log(`╚═══════════════════════════════════════════════════════════════════╝`);
        console.log(colors.reset);

        await connectDB();

        // Create temp admin first (needed for createdBy fields)
        const tempAdmin = await User.create({
            email: "temp@temp.com",
            password: await bcrypt.hash("temp", 10),
            name: "Temp Admin",
            role: "admin",
            status: "active",
        });

        await cleanDatabase();

        const companies = await createCompanies(tempAdmin._id);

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
        log.error(`FATAL ERROR: ${error.message}`);
        console.error(error);
        process.exit(1);
    } finally {
        await mongoose.disconnect();
        log.info("Disconnected from MongoDB\n");
    }
}

// Run the script
main();
