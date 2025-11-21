/**
 * Dual Enforcement Test Suite
 *
 * Tests the dual enforcement system that checks BOTH company credits AND user budgets
 * This is the CRITICAL feature that ensures proper access control
 */

const { connectToDatabase, disconnectFromDatabase } = require("./helpers/db");
const {
  createTestCompany,
  createTestUser,
  createTestBudget,
  cleanupTestData,
} = require("./helpers/fixtures");
const {
  canConsumeTokens,
  recordUsageAndDeduct,
} = require("../lib/billing/usage-tracking");
const CompanyCreditAccount = require("../models/CompanyCreditAccount").default;
const UserBudget = require("../models/UserBudget").default;
const UsageRecord = require("../models/UsageRecord").default;

describe("Dual Enforcement System", () => {
  beforeAll(async () => {
    await connectToDatabase();
  });

  afterAll(async () => {
    await cleanupTestData();
    await disconnectFromDatabase();
  });

  describe("canConsumeTokens - Pre-Flight Check", () => {
    let company, user, budget;

    beforeEach(async () => {
      company = await createTestCompany({
        name: "Dual Enforcement Company",
        initialCredits: 10000,
      });

      user = await createTestUser({
        email: "dual-user@test.com",
        role: "user",
        company_id: company._id,
      });

      budget = await createTestBudget(user._id, company._id, {
        max_tokens_per_period: 5000,
        used_tokens_current_period: 0,
      });
    });

    test("PASS: Both company credits and user budget are sufficient", async () => {
      const result = await canConsumeTokens(user._id, 1000);

      expect(result.allowed).toBe(true);
      expect(result.checks.company_credits.passed).toBe(true);
      expect(result.checks.user_budget.passed).toBe(true);
    });

    test("FAIL: Company has insufficient credits (budget OK)", async () => {
      // Deplete company credits
      const account = await CompanyCreditAccount.findOne({
        company_id: company._id,
      });
      await account.deductCredits(9900); // Leave only 100 credits

      const result = await canConsumeTokens(user._id, 1000);

      expect(result.allowed).toBe(false);
      expect(result.reason).toBe("company_credits");
      expect(result.checks.company_credits.passed).toBe(false);
      expect(result.checks.user_budget.passed).toBe(true);
      expect(result.error).toMatch(/company.*insufficient/i);
    });

    test("FAIL: User budget exceeded (company credits OK)", async () => {
      // Consume most of budget
      await budget.consumeTokens(4500); // Used 4500/5000

      const result = await canConsumeTokens(user._id, 1000); // Would exceed by 500

      expect(result.allowed).toBe(false);
      expect(result.reason).toBe("user_budget");
      expect(result.checks.company_credits.passed).toBe(true);
      expect(result.checks.user_budget.passed).toBe(false);
      expect(result.error).toMatch(/budget/i);
    });

    test("FAIL: Both company credits AND user budget insufficient", async () => {
      // Deplete company credits
      const account = await CompanyCreditAccount.findOne({
        company_id: company._id,
      });
      await account.deductCredits(9900);

      // Consume most of budget
      await budget.consumeTokens(4500);

      const result = await canConsumeTokens(user._id, 1000);

      expect(result.allowed).toBe(false);
      // Should fail on company credits first (checked first)
      expect(result.reason).toBe("company_credits");
    });

    test("PASS: Unlimited budget ignores user limit", async () => {
      // Set budget to unlimited
      budget.is_unlimited = true;
      await budget.save();

      const result = await canConsumeTokens(user._id, 100000);

      // Should fail on company credits, not budget
      expect(result.allowed).toBe(false);
      expect(result.reason).toBe("company_credits");
      expect(result.checks.user_budget.passed).toBe(true);
      expect(result.checks.user_budget.unlimited).toBe(true);
    });

    test("PASS: No budget set means unlimited (only company credits checked)", async () => {
      // Delete budget
      await UserBudget.deleteOne({ _id: budget._id });

      const result = await canConsumeTokens(user._id, 1000);

      expect(result.allowed).toBe(true);
      expect(result.checks.company_credits.passed).toBe(true);
      expect(result.checks.user_budget.passed).toBe(true);
      expect(result.checks.user_budget.unlimited).toBe(true);
    });
  });

  describe("recordUsageAndDeduct - Post-Operation Deduction", () => {
    let company, user, budget;

    beforeEach(async () => {
      company = await createTestCompany({
        name: "Deduction Company",
        initialCredits: 10000,
      });

      user = await createTestUser({
        email: "deduction-user@test.com",
        role: "user",
        company_id: company._id,
      });

      budget = await createTestBudget(user._id, company._id, {
        max_tokens_per_period: 5000,
        used_tokens_current_period: 0,
      });
    });

    test("SUCCESS: Deducts from BOTH company credits AND user budget", async () => {
      const result = await recordUsageAndDeduct(
        user._id,
        1000,
        "chat",
        "Test message"
      );

      expect(result.success).toBe(true);

      // Verify company credits deducted
      expect(result.deductions.company_credits).toBeDefined();
      expect(result.deductions.company_credits.remaining).toBe(9000);

      // Verify user budget deducted
      expect(result.deductions.user_budget).toBeDefined();
      expect(result.deductions.user_budget.remaining).toBe(4000);

      // Verify usage record created
      expect(result.usage_record).toBeDefined();

      // Verify in database
      const account = await CompanyCreditAccount.findOne({
        company_id: company._id,
      });
      expect(account.remaining_credits).toBe(9000);

      const updatedBudget = await UserBudget.findById(budget._id);
      expect(updatedBudget.used_tokens_current_period).toBe(1000);

      const usageRecord = await UsageRecord.findById(result.usage_record._id);
      expect(usageRecord).toBeDefined();
      expect(usageRecord.amount).toBe(1000);
    });

    test("FAIL: Refuses when company credits insufficient", async () => {
      // Deplete company credits
      const account = await CompanyCreditAccount.findOne({
        company_id: company._id,
      });
      await account.deductCredits(9900);

      const result = await recordUsageAndDeduct(
        user._id,
        1000,
        "chat",
        "Test message"
      );

      expect(result.success).toBe(false);
      expect(result.reason).toBe("company_credits");
      expect(result.error).toMatch(/company.*insufficient/i);

      // Verify nothing was deducted
      const unchangedAccount = await CompanyCreditAccount.findOne({
        company_id: company._id,
      });
      expect(unchangedAccount.remaining_credits).toBe(100);

      const unchangedBudget = await UserBudget.findById(budget._id);
      expect(unchangedBudget.used_tokens_current_period).toBe(0);

      // Verify no usage record created
      const usageRecords = await UsageRecord.find({ userId: user._id });
      expect(usageRecords.length).toBe(0);
    });

    test("FAIL: Refuses when user budget exceeded", async () => {
      // Consume most of budget
      await budget.consumeTokens(4500);

      const result = await recordUsageAndDeduct(
        user._id,
        1000,
        "chat",
        "Test message"
      );

      expect(result.success).toBe(false);
      expect(result.reason).toBe("user_budget");
      expect(result.error).toMatch(/budget/i);

      // Verify nothing was deducted
      const unchangedAccount = await CompanyCreditAccount.findOne({
        company_id: company._id,
      });
      expect(unchangedAccount.remaining_credits).toBe(10000);

      const unchangedBudget = await UserBudget.findById(budget._id);
      expect(unchangedBudget.used_tokens_current_period).toBe(4500);

      // Verify no usage record created
      const usageRecords = await UsageRecord.find({
        userId: user._id,
        source: "chat",
      });
      expect(usageRecords.length).toBe(0);
    });

    test("SUCCESS: Works with unlimited budget", async () => {
      budget.is_unlimited = true;
      await budget.save();

      const result = await recordUsageAndDeduct(
        user._id,
        5000,
        "chat",
        "Test message"
      );

      expect(result.success).toBe(true);

      // Company credits deducted
      expect(result.deductions.company_credits.remaining).toBe(5000);

      // Budget still tracks lifetime usage
      const updatedBudget = await UserBudget.findById(budget._id);
      expect(updatedBudget.lifetime_tokens_used).toBe(5000);
    });

    test("SUCCESS: Works without user budget (unlimited)", async () => {
      await UserBudget.deleteOne({ _id: budget._id });

      const result = await recordUsageAndDeduct(
        user._id,
        1000,
        "chat",
        "Test message"
      );

      expect(result.success).toBe(true);

      // Company credits deducted
      expect(result.deductions.company_credits.remaining).toBe(9000);

      // No budget deduction (user has unlimited)
      expect(result.deductions.user_budget.unlimited).toBe(true);
    });
  });

  describe("Real-World Scenarios", () => {
    test("Scenario: User reaches budget limit before company runs out", async () => {
      const company = await createTestCompany({
        name: "Rich Company",
        initialCredits: 1000000, // Lots of credits
      });

      const user = await createTestUser({
        email: "limited-user@test.com",
        role: "user",
        company_id: company._id,
      });

      const budget = await createTestBudget(user._id, company._id, {
        max_tokens_per_period: 1000, // Small budget
        used_tokens_current_period: 0,
      });

      // First request succeeds
      const result1 = await recordUsageAndDeduct(
        user._id,
        500,
        "chat",
        "Message 1"
      );
      expect(result1.success).toBe(true);

      // Second request succeeds
      const result2 = await recordUsageAndDeduct(
        user._id,
        400,
        "chat",
        "Message 2"
      );
      expect(result2.success).toBe(true);

      // Third request fails due to user budget
      const result3 = await recordUsageAndDeduct(
        user._id,
        200,
        "chat",
        "Message 3"
      );
      expect(result3.success).toBe(false);
      expect(result3.reason).toBe("user_budget");

      // Company still has credits
      const account = await CompanyCreditAccount.findOne({
        company_id: company._id,
      });
      expect(account.remaining_credits).toBe(999100); // Only 900 used
    });

    test("Scenario: Company runs out of credits (all users blocked)", async () => {
      const company = await createTestCompany({
        name: "Poor Company",
        initialCredits: 1000, // Low credits
      });

      const user1 = await createTestUser({
        email: "user1@test.com",
        role: "user",
        company_id: company._id,
      });

      const user2 = await createTestUser({
        email: "user2@test.com",
        role: "user",
        company_id: company._id,
      });

      // User 1 consumes most of company credits
      const result1 = await recordUsageAndDeduct(
        user1._id,
        900,
        "chat",
        "Message 1"
      );
      expect(result1.success).toBe(true);

      // User 2 fails due to insufficient company credits
      const result2 = await recordUsageAndDeduct(
        user2._id,
        200,
        "chat",
        "Message 2"
      );
      expect(result2.success).toBe(false);
      expect(result2.reason).toBe("company_credits");
    });

    test("Scenario: Manager can view both credit and budget status", async () => {
      const company = await createTestCompany({
        name: "Status Company",
        initialCredits: 10000,
      });

      const user = await createTestUser({
        email: "status-user@test.com",
        role: "user",
        company_id: company._id,
      });

      await createTestBudget(user._id, company._id, {
        max_tokens_per_period: 5000,
        used_tokens_current_period: 2000,
      });

      // Check what's available
      const availableCheck = await canConsumeTokens(user._id, 1000);

      expect(availableCheck.allowed).toBe(true);
      expect(availableCheck.checks.company_credits.available).toBe(10000);
      expect(availableCheck.checks.company_credits.required).toBe(1000);
      expect(availableCheck.checks.user_budget.available).toBe(3000); // 5000 - 2000
      expect(availableCheck.checks.user_budget.required).toBe(1000);
    });

    test("Scenario: Admin grants credits, user can consume again", async () => {
      const company = await createTestCompany({
        name: "Refill Company",
        initialCredits: 500,
      });

      const user = await createTestUser({
        email: "refill-user@test.com",
        role: "user",
        company_id: company._id,
      });

      // User consumes all credits
      const result1 = await recordUsageAndDeduct(
        user._id,
        500,
        "chat",
        "Message 1"
      );
      expect(result1.success).toBe(true);

      // Next request fails
      const result2 = await recordUsageAndDeduct(
        user._id,
        100,
        "chat",
        "Message 2"
      );
      expect(result2.success).toBe(false);

      // Admin grants more credits
      const account = await CompanyCreditAccount.findOne({
        company_id: company._id,
      });
      await account.addCredits(5000);

      // Now user can consume again
      const result3 = await recordUsageAndDeduct(
        user._id,
        100,
        "chat",
        "Message 3"
      );
      expect(result3.success).toBe(true);
    });
  });

  describe("Edge Cases and Error Handling", () => {
    test("User without company (orphaned) - should fail gracefully", async () => {
      const orphanUser = await createTestUser({
        email: "orphan@test.com",
        role: "user",
        company_id: null,
      });

      const result = await canConsumeTokens(orphanUser._id, 1000);

      expect(result.allowed).toBe(false);
      expect(result.error).toMatch(/company/i);
    });

    test("Admin without company can still work (no consumption)", async () => {
      const admin = await createTestUser({
        email: "admin@test.com",
        role: "admin",
        company_id: null,
      });

      // Admin operations don't consume tokens, so this should be handled by business logic
      // This test verifies the function doesn't crash
      const result = await canConsumeTokens(admin._id, 0);

      expect(result.allowed).toBe(false);
    });

    test("Zero token consumption succeeds", async () => {
      const company = await createTestCompany({ name: "Zero Company" });
      const user = await createTestUser({
        email: "zero-user@test.com",
        role: "user",
        company_id: company._id,
      });

      const result = await recordUsageAndDeduct(user._id, 0, "test", "Zero");

      expect(result.success).toBe(true);
    });
  });
});
