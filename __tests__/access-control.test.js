/**
 * Access Control & Roles Test Suite
 *
 * Tests the three-tier access control system:
 * - Administrator: Platform-wide access
 * - Manager: Company-scoped access
 * - User: Self-access only
 */

const { connectToDatabase, disconnectFromDatabase } = require("./helpers/db");
const {
  createTestCompany,
  createTestUser,
  cleanupTestData,
} = require("./helpers/fixtures");
const {
  canUserManageTarget,
  canManagerAccessCompany,
  canUserAccessCompany,
} = require("../lib/company/verification");
const User = require("../models/User").default;
const Company = require("../models/Company").default;

describe("Access Control & Roles", () => {
  beforeAll(async () => {
    await connectToDatabase();
  });

  afterAll(async () => {
    await cleanupTestData();
    await disconnectFromDatabase();
  });

  describe("Role Hierarchy", () => {
    let company1, company2;
    let admin, manager1, manager2, user1, user2;

    beforeAll(async () => {
      // Create test companies
      company1 = await createTestCompany({ name: "Company A" });
      company2 = await createTestCompany({ name: "Company B" });

      // Create test users
      admin = await createTestUser({
        email: "admin@test.com",
        role: "admin",
      });

      manager1 = await createTestUser({
        email: "manager1@test.com",
        role: "manager",
        company_id: company1._id,
      });

      manager2 = await createTestUser({
        email: "manager2@test.com",
        role: "manager",
        company_id: company2._id,
      });

      user1 = await createTestUser({
        email: "user1@test.com",
        role: "user",
        company_id: company1._id,
      });

      user2 = await createTestUser({
        email: "user2@test.com",
        role: "user",
        company_id: company2._id,
      });
    });

    test("Admin can manage users in any company", async () => {
      const result1 = await canUserManageTarget(admin._id, user1._id);
      expect(result1.allowed).toBe(true);
      expect(result1.isAdmin).toBe(true);

      const result2 = await canUserManageTarget(admin._id, user2._id);
      expect(result2.allowed).toBe(true);
      expect(result2.isAdmin).toBe(true);
    });

    test("Admin can manage managers", async () => {
      const result = await canUserManageTarget(admin._id, manager1._id);
      expect(result.allowed).toBe(true);
      expect(result.isAdmin).toBe(true);
    });

    test("Manager can manage users in own company", async () => {
      const result = await canUserManageTarget(manager1._id, user1._id);
      expect(result.allowed).toBe(true);
      expect(result.isAdmin).toBe(false);
    });

    test("Manager cannot manage users in other company", async () => {
      const result = await canUserManageTarget(manager1._id, user2._id);
      expect(result.allowed).toBe(false);
      expect(result.reason).toMatch(/same company/i);
    });

    test("Manager cannot manage other managers", async () => {
      const result = await canUserManageTarget(manager1._id, manager2._id);
      expect(result.allowed).toBe(false);
    });

    test("Manager cannot manage admin", async () => {
      const result = await canUserManageTarget(manager1._id, admin._id);
      expect(result.allowed).toBe(false);
    });

    test("User cannot manage anyone", async () => {
      const result = await canUserManageTarget(user1._id, user2._id);
      expect(result.allowed).toBe(false);
    });
  });

  describe("Company Scope Isolation", () => {
    let company1, company2;
    let manager1, manager2, user1, user2;

    beforeAll(async () => {
      company1 = await createTestCompany({ name: "Isolated Company A" });
      company2 = await createTestCompany({ name: "Isolated Company B" });

      manager1 = await createTestUser({
        email: "isolated-manager1@test.com",
        role: "manager",
        company_id: company1._id,
      });

      manager2 = await createTestUser({
        email: "isolated-manager2@test.com",
        role: "manager",
        company_id: company2._id,
      });

      user1 = await createTestUser({
        email: "isolated-user1@test.com",
        role: "user",
        company_id: company1._id,
      });

      user2 = await createTestUser({
        email: "isolated-user2@test.com",
        role: "user",
        company_id: company2._id,
      });
    });

    test("Manager can access own company", async () => {
      const result = await canManagerAccessCompany(manager1._id, company1._id);
      expect(result.allowed).toBe(true);
    });

    test("Manager cannot access other company", async () => {
      const result = await canManagerAccessCompany(manager1._id, company2._id);
      expect(result.allowed).toBe(false);
      expect(result.reason).toMatch(/not a manager/i);
    });

    test("User can access own company (read-only)", async () => {
      const result = await canUserAccessCompany(user1._id, company1._id);
      expect(result.allowed).toBe(true);
    });

    test("User cannot access other company", async () => {
      const result = await canUserAccessCompany(user1._id, company2._id);
      expect(result.allowed).toBe(false);
    });

    test("Users from different companies are isolated", () => {
      expect(user1.company_id.toString()).not.toBe(
        user2.company_id.toString()
      );
    });
  });

  describe("User Model Methods", () => {
    let company;
    let admin, manager, user;

    beforeAll(async () => {
      company = await createTestCompany({ name: "Model Test Company" });

      admin = await createTestUser({
        email: "model-admin@test.com",
        role: "admin",
      });

      manager = await createTestUser({
        email: "model-manager@test.com",
        role: "manager",
        company_id: company._id,
      });

      user = await createTestUser({
        email: "model-user@test.com",
        role: "user",
        company_id: company._id,
      });
    });

    test("belongsToCompany returns true for user in company", () => {
      expect(user.belongsToCompany(company._id)).toBe(true);
    });

    test("belongsToCompany returns false for user not in company", () => {
      const fakeCompanyId = "507f1f77bcf86cd799439011";
      expect(user.belongsToCompany(fakeCompanyId)).toBe(false);
    });

    test("canManageUser allows admin to manage anyone", () => {
      expect(admin.canManageUser(user)).toBe(true);
      expect(admin.canManageUser(manager)).toBe(true);
    });

    test("canManageUser allows manager to manage users in same company", () => {
      expect(manager.canManageUser(user)).toBe(true);
    });

    test("canManageUser prevents manager from managing other managers", async () => {
      const otherManager = await createTestUser({
        email: "other-manager@test.com",
        role: "manager",
        company_id: company._id,
      });

      expect(manager.canManageUser(otherManager)).toBe(false);
    });

    test("canManageUser prevents user from managing anyone", () => {
      expect(user.canManageUser(user)).toBe(false);
    });

    test("isInRole checks role correctly", () => {
      expect(admin.isInRole("admin")).toBe(true);
      expect(admin.isInRole("manager")).toBe(false);
      expect(manager.isInRole("manager")).toBe(true);
      expect(user.isInRole("user")).toBe(true);
    });
  });

  describe("Company Model Methods", () => {
    let company;

    beforeAll(async () => {
      company = await createTestCompany({
        name: "Company Methods Test",
        settings: {
          maxUsers: 5,
        },
      });
    });

    test("isActive returns true for active company", () => {
      expect(company.isActive()).toBe(true);
    });

    test("canAddUsers returns true when under limit", () => {
      expect(company.canAddUsers()).toBe(true);
    });

    test("canAddUsers returns false when at limit", async () => {
      // Set totalUsers to maxUsers
      company.stats.totalUsers = company.settings.maxUsers;
      expect(company.canAddUsers()).toBe(false);
    });

    test("isActive returns false for suspended company", async () => {
      company.status = "suspended";
      expect(company.isActive()).toBe(false);
      company.status = "active"; // Reset
    });
  });

  describe("Edge Cases", () => {
    test("User without company_id cannot access any company", async () => {
      const orphanUser = await createTestUser({
        email: "orphan@test.com",
        role: "user",
        company_id: null,
      });

      const company = await createTestCompany({ name: "Test Company" });

      const result = await canUserAccessCompany(orphanUser._id, company._id);
      expect(result.allowed).toBe(false);
    });

    test("Admin without company_id can still manage users", async () => {
      const admin = await createTestUser({
        email: "admin-no-company@test.com",
        role: "admin",
        company_id: null,
      });

      const company = await createTestCompany({ name: "Test Company" });
      const user = await createTestUser({
        email: "target@test.com",
        role: "user",
        company_id: company._id,
      });

      const result = await canUserManageTarget(admin._id, user._id);
      expect(result.allowed).toBe(true);
      expect(result.isAdmin).toBe(true);
    });

    test("Invalid user ID returns false", async () => {
      const fakeUserId = "507f1f77bcf86cd799439011";
      const company = await createTestCompany({ name: "Test Company" });

      const result = await canUserAccessCompany(fakeUserId, company._id);
      expect(result.allowed).toBe(false);
    });

    test("Invalid company ID returns false", async () => {
      const user = await createTestUser({
        email: "test-invalid-company@test.com",
        role: "user",
      });

      const fakeCompanyId = "507f1f77bcf86cd799439011";

      const result = await canUserAccessCompany(user._id, fakeCompanyId);
      expect(result.allowed).toBe(false);
    });
  });
});
