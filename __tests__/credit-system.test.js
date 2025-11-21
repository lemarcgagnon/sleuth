/**
 * Credit System Test Suite
 *
 * Tests company credit accounts and credit operations
 */

const { connectToDatabase, disconnectFromDatabase } = require("./helpers/db");
const {
  createTestCompany,
  createTestUser,
  cleanupTestData,
} = require("./helpers/fixtures");
const {
  getCompanyCredits,
  addCompanyCredits,
  deductCompanyCredits,
  transferCredits,
  getCompanyCreditBalance,
} = require("../lib/billing/company-credits");
const CompanyCreditAccount = require("../models/CompanyCreditAccount").default;

describe("Credit System", () => {
  beforeAll(async () => {
    await connectToDatabase();
  });

  afterAll(async () => {
    await cleanupTestData();
    await disconnectFromDatabase();
  });

  describe("Credit Account Operations", () => {
    let company;

    beforeEach(async () => {
      company = await createTestCompany({
        name: "Credit Test Company",
        initialCredits: 10000,
      });
    });

    test("getCompanyCredits returns credit account", async () => {
      const result = await getCompanyCredits(company._id);

      expect(result.success).toBe(true);
      expect(result.account).toBeDefined();
      expect(result.account.company_id.toString()).toBe(company._id.toString());
      expect(result.account.remaining_credits).toBe(10000);
    });

    test("addCompanyCredits increases balance", async () => {
      const result = await addCompanyCredits(
        company._id,
        5000,
        "Test credit grant"
      );

      expect(result.success).toBe(true);
      expect(result.new_balance).toBe(15000);

      // Verify in database
      const account = await CompanyCreditAccount.findOne({
        company_id: company._id,
      });
      expect(account.remaining_credits).toBe(15000);
      expect(account.total_credits).toBe(15000);
    });

    test("deductCompanyCredits decreases balance", async () => {
      const result = await deductCompanyCredits(
        company._id,
        2000,
        "Test deduction"
      );

      expect(result.success).toBe(true);
      expect(result.remaining).toBe(8000);

      // Verify in database
      const account = await CompanyCreditAccount.findOne({
        company_id: company._id,
      });
      expect(account.remaining_credits).toBe(8000);
      expect(account.lifetime_used).toBe(2000);
    });

    test("deductCompanyCredits fails when insufficient credits", async () => {
      const result = await deductCompanyCredits(
        company._id,
        15000,
        "Excessive deduction"
      );

      expect(result.success).toBe(false);
      expect(result.error).toMatch(/insufficient/i);
      expect(result.available).toBe(10000);

      // Verify balance unchanged
      const account = await CompanyCreditAccount.findOne({
        company_id: company._id,
      });
      expect(account.remaining_credits).toBe(10000);
    });

    test("getCompanyCreditBalance returns balance status", async () => {
      const result = await getCompanyCreditBalance(company._id);

      expect(result.success).toBe(true);
      expect(result.balance.remaining).toBe(10000);
      expect(result.balance.status).toBe("ok");
      expect(result.balance.percentage).toBe(100);
    });

    test("Credit balance status changes with low credits", async () => {
      // Deduct to low threshold
      await deductCompanyCredits(company._id, 8500, "Test deduction");

      const result = await getCompanyCreditBalance(company._id);

      expect(result.balance.remaining).toBe(1500);
      expect(result.balance.status).toBe("low");
      expect(result.balance.percentage).toBe(15);
    });

    test("Credit balance status shows critical when very low", async () => {
      // Deduct to critical threshold
      await deductCompanyCredits(company._id, 9500, "Test deduction");

      const result = await getCompanyCreditBalance(company._id);

      expect(result.balance.remaining).toBe(500);
      expect(result.balance.status).toBe("critical");
      expect(result.balance.percentage).toBe(5);
    });
  });

  describe("Credit Transfers", () => {
    let company1, company2;

    beforeEach(async () => {
      company1 = await createTestCompany({
        name: "Source Company",
        initialCredits: 20000,
      });

      company2 = await createTestCompany({
        name: "Target Company",
        initialCredits: 5000,
      });
    });

    test("transferCredits moves credits between companies", async () => {
      const result = await transferCredits(
        company1._id,
        company2._id,
        3000,
        "Test transfer"
      );

      expect(result.success).toBe(true);
      expect(result.source_remaining).toBe(17000);
      expect(result.target_new_balance).toBe(8000);

      // Verify in database
      const account1 = await CompanyCreditAccount.findOne({
        company_id: company1._id,
      });
      const account2 = await CompanyCreditAccount.findOne({
        company_id: company2._id,
      });

      expect(account1.remaining_credits).toBe(17000);
      expect(account2.remaining_credits).toBe(8000);
    });

    test("transferCredits fails when source has insufficient credits", async () => {
      const result = await transferCredits(
        company1._id,
        company2._id,
        25000,
        "Excessive transfer"
      );

      expect(result.success).toBe(false);
      expect(result.error).toMatch(/insufficient/i);

      // Verify balances unchanged
      const account1 = await CompanyCreditAccount.findOne({
        company_id: company1._id,
      });
      const account2 = await CompanyCreditAccount.findOne({
        company_id: company2._id,
      });

      expect(account1.remaining_credits).toBe(20000);
      expect(account2.remaining_credits).toBe(5000);
    });
  });

  describe("Credit Account Model Methods", () => {
    let company, account;

    beforeEach(async () => {
      company = await createTestCompany({
        name: "Model Test Company",
        initialCredits: 10000,
      });

      account = await CompanyCreditAccount.findOne({
        company_id: company._id,
      });
    });

    test("hasCredits returns true when sufficient", () => {
      expect(account.hasCredits(5000)).toBe(true);
      expect(account.hasCredits(10000)).toBe(true);
    });

    test("hasCredits returns false when insufficient", () => {
      expect(account.hasCredits(15000)).toBe(false);
    });

    test("getBalanceStatus returns correct status", () => {
      // OK status
      expect(account.getBalanceStatus()).toBe("ok");

      // Low status
      account.remaining_credits = 1500;
      expect(account.getBalanceStatus()).toBe("low");

      // Critical status
      account.remaining_credits = 500;
      expect(account.getBalanceStatus()).toBe("critical");

      // Depleted status
      account.remaining_credits = 0;
      expect(account.getBalanceStatus()).toBe("depleted");
    });

    test("deductCredits updates balance and stats", async () => {
      const originalRemaining = account.remaining_credits;

      await account.deductCredits(2000);

      expect(account.remaining_credits).toBe(originalRemaining - 2000);
      expect(account.lifetime_used).toBe(2000);
      expect(account.last_used_date).toBeDefined();
    });

    test("deductCredits prevents negative balance by default", async () => {
      await expect(account.deductCredits(15000)).rejects.toThrow(/insufficient/i);
    });

    test("deductCredits allows negative balance when specified", async () => {
      await account.deductCredits(15000, false);

      expect(account.remaining_credits).toBe(-5000);
      expect(account.lifetime_used).toBe(15000);
    });

    test("addCredits increases balance", async () => {
      const originalRemaining = account.remaining_credits;
      const originalTotal = account.total_credits;

      await account.addCredits(5000);

      expect(account.remaining_credits).toBe(originalRemaining + 5000);
      expect(account.total_credits).toBe(originalTotal + 5000);
    });
  });

  describe("Edge Cases", () => {
    test("getCompanyCredits creates account if missing", async () => {
      const company = await createTestCompany({
        name: "No Credit Company",
        withCredits: false, // Don't create credit account
      });

      const result = await getCompanyCredits(company._id);

      expect(result.success).toBe(true);
      expect(result.account).toBeDefined();
      expect(result.account.remaining_credits).toBe(0); // Default when created
    });

    test("deductCompanyCredits with zero amount succeeds", async () => {
      const company = await createTestCompany({
        name: "Zero Deduct Company",
        initialCredits: 10000,
      });

      const result = await deductCompanyCredits(company._id, 0, "Zero deduction");

      expect(result.success).toBe(true);
      expect(result.remaining).toBe(10000);
    });

    test("addCompanyCredits with zero amount succeeds", async () => {
      const company = await createTestCompany({
        name: "Zero Add Company",
        initialCredits: 10000,
      });

      const result = await addCompanyCredits(company._id, 0, "Zero addition");

      expect(result.success).toBe(true);
      expect(result.new_balance).toBe(10000);
    });

    test("Operations on non-existent company fail gracefully", async () => {
      const fakeCompanyId = "507f1f77bcf86cd799439011";

      const result = await deductCompanyCredits(
        fakeCompanyId,
        1000,
        "Invalid company"
      );

      expect(result.success).toBe(false);
      expect(result.error).toBeDefined();
    });
  });
});
