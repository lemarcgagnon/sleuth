/**
 * Test Fixtures
 *
 * Helper functions to create test data
 */

const bcrypt = require("bcryptjs");
const User = require("../../models/User").default;
const Company = require("../../models/Company").default;
const CompanyCreditAccount = require("../../models/CompanyCreditAccount").default;
const UserBudget = require("../../models/UserBudget").default;
const { clearDatabase } = require("./db");

// Keep track of created test data for cleanup
const testData = {
  users: [],
  companies: [],
  creditAccounts: [],
  budgets: [],
};

/**
 * Create a test company
 */
async function createTestCompany(overrides = {}) {
  const company = await Company.create({
    name: overrides.name || "Test Company",
    slug:
      overrides.slug || `test-company-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
    description: overrides.description || "Test company description",
    plan: overrides.plan || "pro",
    status: overrides.status || "active",
    settings: {
      allowUserSignup: true,
      requireApproval: false,
      maxUsers: 100,
      ...overrides.settings,
    },
    contact: {
      email: "test@example.com",
      ...overrides.contact,
    },
    ...overrides,
  });

  testData.companies.push(company._id);

  // Create credit account for company
  if (overrides.withCredits !== false) {
    const creditAccount = await CompanyCreditAccount.create({
      company_id: company._id,
      total_credits: overrides.initialCredits || 10000,
      remaining_credits: overrides.initialCredits || 10000,
      low_balance_threshold: 2000,
      critical_balance_threshold: 1000,
    });

    testData.creditAccounts.push(creditAccount._id);
  }

  return company;
}

/**
 * Create a test user
 */
async function createTestUser(overrides = {}) {
  const hashedPassword = await bcrypt.hash(
    overrides.password || "Test123!",
    10
  );

  const user = await User.create({
    email: overrides.email || `test-${Date.now()}@example.com`,
    password: hashedPassword,
    name: overrides.name || "Test User",
    firstName: overrides.firstName || "Test",
    lastName: overrides.lastName || "User",
    role: overrides.role || "user",
    status: overrides.status || "active",
    emailVerified: overrides.emailVerified !== false,
    company_id: overrides.company_id || null,
    ...overrides,
  });

  testData.users.push(user._id);

  return user;
}

/**
 * Create a test user budget
 */
async function createTestBudget(userId, companyId, overrides = {}) {
  const budget = await UserBudget.create({
    user_id: userId,
    company_id: companyId,
    max_tokens_per_period: overrides.max_tokens_per_period || 5000,
    period_type: overrides.period_type || "monthly",
    is_unlimited: overrides.is_unlimited || false,
    period_start_date: overrides.period_start_date || new Date(),
    period_end_date:
      overrides.period_end_date ||
      new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
    used_tokens_current_period: overrides.used_tokens_current_period || 0,
    ...overrides,
  });

  testData.budgets.push(budget._id);

  return budget;
}

/**
 * Create a complete test environment
 */
async function createTestEnvironment() {
  // Create companies
  const company1 = await createTestCompany({
    name: "Company A",
    slug: "company-a-test",
    initialCredits: 50000,
  });

  const company2 = await createTestCompany({
    name: "Company B",
    slug: "company-b-test",
    initialCredits: 30000,
  });

  // Create admin
  const admin = await createTestUser({
    email: "admin@test.com",
    role: "admin",
    name: "Test Admin",
  });

  // Create managers
  const manager1 = await createTestUser({
    email: "manager1@test.com",
    role: "manager",
    company_id: company1._id,
    name: "Manager One",
  });

  const manager2 = await createTestUser({
    email: "manager2@test.com",
    role: "manager",
    company_id: company2._id,
    name: "Manager Two",
  });

  // Create users
  const user1 = await createTestUser({
    email: "user1@test.com",
    role: "user",
    company_id: company1._id,
    name: "User One",
  });

  const user2 = await createTestUser({
    email: "user2@test.com",
    role: "user",
    company_id: company1._id,
    name: "User Two",
  });

  const user3 = await createTestUser({
    email: "user3@test.com",
    role: "user",
    company_id: company2._id,
    name: "User Three",
  });

  // Create budgets
  const budget1 = await createTestBudget(user1._id, company1._id, {
    max_tokens_per_period: 5000,
  });

  const budget2 = await createTestBudget(user2._id, company1._id, {
    max_tokens_per_period: 3000,
  });

  const budget3 = await createTestBudget(user3._id, company2._id, {
    is_unlimited: true,
  });

  return {
    companies: { company1, company2 },
    users: {
      admin,
      manager1,
      manager2,
      user1,
      user2,
      user3,
    },
    budgets: { budget1, budget2, budget3 },
  };
}

/**
 * Clean up all test data
 */
async function cleanupTestData() {
  try {
    // Delete in reverse order of creation to avoid foreign key issues
    if (testData.budgets.length > 0) {
      await UserBudget.deleteMany({ _id: { $in: testData.budgets } });
    }

    if (testData.creditAccounts.length > 0) {
      await CompanyCreditAccount.deleteMany({
        _id: { $in: testData.creditAccounts },
      });
    }

    if (testData.users.length > 0) {
      await User.deleteMany({ _id: { $in: testData.users } });
    }

    if (testData.companies.length > 0) {
      await Company.deleteMany({ _id: { $in: testData.companies } });
    }

    // Reset tracking arrays
    testData.users = [];
    testData.companies = [];
    testData.creditAccounts = [];
    testData.budgets = [];

    console.log("✓ Cleaned up test data");
  } catch (error) {
    console.error("✗ Failed to clean up test data:", error.message);
  }
}

/**
 * Clean up everything (use with caution)
 */
async function cleanupEverything() {
  await clearDatabase();
  testData.users = [];
  testData.companies = [];
  testData.creditAccounts = [];
  testData.budgets = [];
}

module.exports = {
  createTestCompany,
  createTestUser,
  createTestBudget,
  createTestEnvironment,
  cleanupTestData,
  cleanupEverything,
};
