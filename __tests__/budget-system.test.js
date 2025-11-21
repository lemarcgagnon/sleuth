/**
 * Budget System Test Suite
 *
 * Tests user budgets and budget operations
 */

const { connectToDatabase, disconnectFromDatabase } = require("./helpers/db");
const {
  createTestCompany,
  createTestUser,
  createTestBudget,
  cleanupTestData,
} = require("./helpers/fixtures");
const {
  getUserBudget,
  createUserBudget,
  updateUserBudget,
  deleteUserBudget,
  consumeBudget,
  checkBudgetAvailable,
  getUserBudgetReport,
} = require("../lib/billing/user-budgets");
const UserBudget = require("../models/UserBudget").default;

describe("Budget System", () => {
  beforeAll(async () => {
    await connectToDatabase();
  });

  afterAll(async () => {
    await cleanupTestData();
    await disconnectFromDatabase();
  });

  describe("Budget CRUD Operations", () => {
    let company, user;

    beforeEach(async () => {
      company = await createTestCompany({ name: "Budget Test Company" });
      user = await createTestUser({
        email: "budget-user@test.com",
        role: "user",
        company_id: company._id,
      });
    });

    test("createUserBudget creates a new budget", async () => {
      const result = await createUserBudget(user._id, company._id, {
        max_tokens_per_period: 5000,
        period_type: "monthly",
      });

      expect(result.success).toBe(true);
      expect(result.budget).toBeDefined();
      expect(result.budget.max_tokens_per_period).toBe(5000);
      expect(result.budget.period_type).toBe("monthly");

      // Verify in database
      const budget = await UserBudget.findOne({
        user_id: user._id,
        company_id: company._id,
      });
      expect(budget).toBeDefined();
    });

    test("getUserBudget returns existing budget", async () => {
      await createTestBudget(user._id, company._id, {
        max_tokens_per_period: 3000,
      });

      const result = await getUserBudget(user._id, company._id);

      expect(result.success).toBe(true);
      expect(result.budget).toBeDefined();
      expect(result.budget.max_tokens_per_period).toBe(3000);
    });

    test("getUserBudget returns null when no budget exists", async () => {
      const result = await getUserBudget(user._id, company._id);

      expect(result.success).toBe(true);
      expect(result.budget).toBeNull();
    });

    test("updateUserBudget modifies existing budget", async () => {
      await createTestBudget(user._id, company._id, {
        max_tokens_per_period: 3000,
      });

      const result = await updateUserBudget(user._id, company._id, {
        max_tokens_per_period: 7000,
      });

      expect(result.success).toBe(true);
      expect(result.budget.max_tokens_per_period).toBe(7000);

      // Verify in database
      const budget = await UserBudget.findOne({
        user_id: user._id,
        company_id: company._id,
      });
      expect(budget.max_tokens_per_period).toBe(7000);
    });

    test("deleteUserBudget removes budget", async () => {
      await createTestBudget(user._id, company._id);

      const result = await deleteUserBudget(user._id, company._id);

      expect(result.success).toBe(true);

      // Verify removed from database
      const budget = await UserBudget.findOne({
        user_id: user._id,
        company_id: company._id,
      });
      expect(budget).toBeNull();
    });
  });

  describe("Budget Consumption", () => {
    let company, user, budget;

    beforeEach(async () => {
      company = await createTestCompany({ name: "Consumption Test Company" });
      user = await createTestUser({
        email: "consumption-user@test.com",
        role: "user",
        company_id: company._id,
      });
      budget = await createTestBudget(user._id, company._id, {
        max_tokens_per_period: 5000,
        used_tokens_current_period: 0,
      });
    });

    test("consumeBudget deducts tokens", async () => {
      const result = await consumeBudget(user._id, 1000, company._id);

      expect(result.success).toBe(true);
      expect(result.remaining).toBe(4000);

      // Verify in database
      const updatedBudget = await UserBudget.findById(budget._id);
      expect(updatedBudget.used_tokens_current_period).toBe(1000);
      expect(updatedBudget.lifetime_tokens_used).toBe(1000);
    });

    test("consumeBudget fails when exceeding limit", async () => {
      const result = await consumeBudget(user._id, 6000, company._id);

      expect(result.success).toBe(false);
      expect(result.error).toMatch(/budget/i);

      // Verify budget unchanged
      const unchangedBudget = await UserBudget.findById(budget._id);
      expect(unchangedBudget.used_tokens_current_period).toBe(0);
    });

    test("checkBudgetAvailable returns true when sufficient", async () => {
      const result = await checkBudgetAvailable(user._id, 2000, company._id);

      expect(result.available).toBe(true);
      expect(result.remaining).toBe(5000);
    });

    test("checkBudgetAvailable returns false when insufficient", async () => {
      const result = await checkBudgetAvailable(user._id, 6000, company._id);

      expect(result.available).toBe(false);
      expect(result.deficit).toBe(1000);
    });

    test("Unlimited budget allows any consumption", async () => {
      const unlimitedBudget = await createTestBudget(user._id, company._id, {
        is_unlimited: true,
        max_tokens_per_period: 0, // Ignored when unlimited
      });

      const result = await consumeBudget(user._id, 100000, company._id);

      expect(result.success).toBe(true);

      // Verify lifetime tracking still works
      const updatedBudget = await UserBudget.findById(unlimitedBudget._id);
      expect(updatedBudget.lifetime_tokens_used).toBe(100000);
    });

    test("No budget means unlimited consumption", async () => {
      // Delete the budget
      await UserBudget.deleteOne({ _id: budget._id });

      const result = await checkBudgetAvailable(user._id, 999999, company._id);

      expect(result.available).toBe(true);
      expect(result.unlimited).toBe(true);
    });
  });

  describe("Budget Periods", () => {
    let company, user;

    beforeEach(async () => {
      company = await createTestCompany({ name: "Period Test Company" });
      user = await createTestUser({
        email: "period-user@test.com",
        role: "user",
        company_id: company._id,
      });
    });

    test("Budget period resets when expired", async () => {
      // Create budget with expired period
      const expiredDate = new Date(Date.now() - 24 * 60 * 60 * 1000); // Yesterday
      const budget = await createTestBudget(user._id, company._id, {
        max_tokens_per_period: 5000,
        used_tokens_current_period: 3000,
        period_start_date: expiredDate,
        period_end_date: expiredDate,
        period_type: "monthly",
      });

      // Check if period needs reset
      expect(budget.isPeriodEnded()).toBe(true);

      // Reset period
      await budget.resetPeriod();

      expect(budget.used_tokens_current_period).toBe(0);
      expect(budget.period_start_date.getTime()).toBeGreaterThan(
        expiredDate.getTime()
      );
    });

    test("getUserBudgetReport includes period info", async () => {
      await createTestBudget(user._id, company._id, {
        max_tokens_per_period: 5000,
        used_tokens_current_period: 2000,
        period_type: "monthly",
      });

      const result = await getUserBudgetReport(user._id, company._id);

      expect(result.success).toBe(true);
      expect(result.has_budget).toBe(true);
      expect(result.report.limit).toBe(5000);
      expect(result.report.used).toBe(2000);
      expect(result.report.remaining).toBe(3000);
      expect(result.report.period_type).toBe("monthly");
    });
  });

  describe("Budget Model Methods", () => {
    let company, user, budget;

    beforeEach(async () => {
      company = await createTestCompany({ name: "Model Test Company" });
      user = await createTestUser({
        email: "model-user@test.com",
        role: "user",
        company_id: company._id,
      });
      budget = await createTestBudget(user._id, company._id, {
        max_tokens_per_period: 5000,
        used_tokens_current_period: 2000,
      });
    });

    test("hasTokensAvailable returns true when sufficient", () => {
      expect(budget.hasTokensAvailable(1000)).toBe(true);
      expect(budget.hasTokensAvailable(3000)).toBe(true);
    });

    test("hasTokensAvailable returns false when insufficient", () => {
      expect(budget.hasTokensAvailable(4000)).toBe(false);
    });

    test("remaining_tokens virtual returns correct value", () => {
      expect(budget.remaining_tokens).toBe(3000);
    });

    test("usage_percentage virtual returns correct value", () => {
      expect(budget.usage_percentage).toBe(40); // 2000/5000 = 40%
    });

    test("consumeTokens updates usage", async () => {
      await budget.consumeTokens(1000);

      expect(budget.used_tokens_current_period).toBe(3000);
      expect(budget.lifetime_tokens_used).toBe(1000);
      expect(budget.last_usage_date).toBeDefined();
    });

    test("consumeTokens fails when exceeding limit", async () => {
      await expect(budget.consumeTokens(5000)).rejects.toThrow(/budget/i);
    });

    test("Unlimited budget always has tokens available", async () => {
      budget.is_unlimited = true;

      expect(budget.hasTokensAvailable(999999)).toBe(true);
    });

    test("isPeriodEnded checks period correctly", () => {
      // Not ended
      budget.period_end_date = new Date(Date.now() + 24 * 60 * 60 * 1000);
      expect(budget.isPeriodEnded()).toBe(false);

      // Ended
      budget.period_end_date = new Date(Date.now() - 24 * 60 * 60 * 1000);
      expect(budget.isPeriodEnded()).toBe(true);
    });
  });

  describe("Edge Cases", () => {
    let company, user;

    beforeEach(async () => {
      company = await createTestCompany({ name: "Edge Case Company" });
      user = await createTestUser({
        email: "edge-user@test.com",
        role: "user",
        company_id: company._id,
      });
    });

    test("consumeBudget with zero amount succeeds", async () => {
      await createTestBudget(user._id, company._id);

      const result = await consumeBudget(user._id, 0, company._id);

      expect(result.success).toBe(true);
    });

    test("User without company has unlimited budget", async () => {
      const orphanUser = await createTestUser({
        email: "orphan@test.com",
        role: "user",
        company_id: null,
      });

      const result = await checkBudgetAvailable(orphanUser._id, 999999, null);

      expect(result.available).toBe(true);
      expect(result.unlimited).toBe(true);
    });

    test("Creating duplicate budget fails", async () => {
      await createTestBudget(user._id, company._id);

      const result = await createUserBudget(user._id, company._id, {
        max_tokens_per_period: 5000,
      });

      expect(result.success).toBe(false);
      expect(result.error).toMatch(/already exists/i);
    });
  });
});
