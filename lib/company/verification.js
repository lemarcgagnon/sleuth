// lib/company/verification.js
import { connectToDatabase } from "@/lib/db/mongoose";
import User from "@/models/User";
import Company from "@/models/Company";
import { logSecurityEvent } from "@/lib/security/logger";

/**
 * Verify if a user belongs to a company
 */
export async function verifyUserInCompany(userId, companyId) {
  await connectToDatabase();

  const user = await User.findById(userId).select("company_id role");
  if (!user) {
    return { valid: false, reason: "User not found" };
  }

  // Admins don't need company verification
  if (user.role === "admin") {
    return { valid: true, user, isAdmin: true };
  }

  if (!user.company_id) {
    return { valid: false, reason: "User does not belong to any company" };
  }

  if (user.company_id.toString() !== companyId.toString()) {
    logSecurityEvent("COMPANY_MEMBERSHIP_VIOLATION", {
      userId,
      userCompanyId: user.company_id,
      attemptedCompanyId: companyId,
    });
    return { valid: false, reason: "User belongs to different company" };
  }

  return { valid: true, user };
}

/**
 * Verify if a user has manager access to a company
 */
export async function verifyManagerAccess(userId, companyId) {
  await connectToDatabase();

  const user = await User.findById(userId).select("company_id role");
  if (!user) {
    return { valid: false, reason: "User not found" };
  }

  // Only admins and managers
  if (!["admin", "manager"].includes(user.role)) {
    return { valid: false, reason: "User is not a manager or admin" };
  }

  // Admins can manage any company
  if (user.role === "admin") {
    return { valid: true, user, isAdmin: true };
  }

  // Managers must belong to the company
  if (!user.company_id) {
    return { valid: false, reason: "Manager does not belong to any company" };
  }

  if (user.company_id.toString() !== companyId.toString()) {
    logSecurityEvent("MANAGER_COMPANY_ACCESS_VIOLATION", {
      userId,
      userCompanyId: user.company_id,
      attemptedCompanyId: companyId,
    });
    return { valid: false, reason: "Manager cannot access other companies" };
  }

  return { valid: true, user };
}

/**
 * Get the company for a user
 */
export async function getCompanyForUser(userId) {
  await connectToDatabase();

  const user = await User.findById(userId)
    .select("company_id role")
    .populate("company_id");

  if (!user) {
    return { success: false, error: "User not found" };
  }

  // Admins don't belong to a specific company
  if (user.role === "admin") {
    return { success: true, company: null, isAdmin: true };
  }

  if (!user.company_id) {
    return { success: false, error: "User does not belong to any company" };
  }

  return { success: true, company: user.company_id };
}

/**
 * Check if a user can access a company's resources
 * Returns true if user is admin or belongs to the company
 */
export async function canUserAccessCompany(userId, companyId, requiredRole = null) {
  await connectToDatabase();

  const user = await User.findById(userId).select("company_id role status");
  if (!user) {
    return { allowed: false, reason: "User not found" };
  }

  // Check if user is active
  if (user.status !== "active") {
    return { allowed: false, reason: "User is not active" };
  }

  // Admins can access everything
  if (user.role === "admin") {
    return { allowed: true, user, isAdmin: true };
  }

  // Check role requirement
  if (requiredRole) {
    if (requiredRole === "manager" && user.role !== "manager") {
      return { allowed: false, reason: "User is not a manager" };
    }
    if (requiredRole === "admin" && user.role !== "admin") {
      return { allowed: false, reason: "User is not an admin" };
    }
  }

  // Check company membership
  if (!user.company_id) {
    return { allowed: false, reason: "User does not belong to any company" };
  }

  if (user.company_id.toString() !== companyId.toString()) {
    return { allowed: false, reason: "User belongs to different company" };
  }

  // Check if company is active
  const company = await Company.findById(companyId).select("status");
  if (!company) {
    return { allowed: false, reason: "Company not found" };
  }

  if (!company.isActive()) {
    return { allowed: false, reason: "Company is not active" };
  }

  return { allowed: true, user, company };
}

/**
 * Check if two users are in the same company
 */
export async function areUsersInSameCompany(userId1, userId2) {
  await connectToDatabase();

  const [user1, user2] = await Promise.all([
    User.findById(userId1).select("company_id role"),
    User.findById(userId2).select("company_id role"),
  ]);

  if (!user1 || !user2) {
    return { same: false, reason: "One or both users not found" };
  }

  // If either is admin, they can access across companies
  if (user1.role === "admin" || user2.role === "admin") {
    return { same: true, hasAdmin: true };
  }

  if (!user1.company_id || !user2.company_id) {
    return { same: false, reason: "One or both users not in a company" };
  }

  const sameCompany = user1.company_id.toString() === user2.company_id.toString();

  return {
    same: sameCompany,
    companyId: sameCompany ? user1.company_id : null,
  };
}

/**
 * Get all users in a company
 */
export async function getUsersInCompany(companyId, options = {}) {
  await connectToDatabase();

  const {
    role = null,
    status = "active",
    limit = 100,
    skip = 0,
    sort = { createdAt: -1 },
  } = options;

  const query = { company_id: companyId };
  if (role) query.role = role;
  if (status) query.status = status;

  const users = await User.find(query)
    .select("-password -emailVerificationToken -passwordResetToken")
    .limit(limit)
    .skip(skip)
    .sort(sort)
    .lean();

  const total = await User.countDocuments(query);

  return {
    users,
    total,
    page: Math.floor(skip / limit) + 1,
    pages: Math.ceil(total / limit),
  };
}

/**
 * Check if a company exists and is active
 */
export async function isCompanyActive(companyId) {
  await connectToDatabase();

  const company = await Company.findById(companyId).select("status");
  if (!company) {
    return { exists: false, active: false };
  }

  return {
    exists: true,
    active: company.isActive(),
    status: company.status,
  };
}

/**
 * Verify user can manage target user (same company check)
 */
export async function canUserManageTarget(managerId, targetUserId) {
  await connectToDatabase();

  const [manager, target] = await Promise.all([
    User.findById(managerId).select("company_id role"),
    User.findById(targetUserId).select("company_id role"),
  ]);

  if (!manager || !target) {
    return { allowed: false, reason: "One or both users not found" };
  }

  // Admins can manage anyone
  if (manager.role === "admin") {
    return { allowed: true, manager, target, isAdmin: true };
  }

  // Regular users cannot manage anyone
  if (manager.role === "user") {
    return { allowed: false, reason: "Regular users cannot manage others" };
  }

  // Managers can only manage users (not other managers or admins) in their company
  if (manager.role === "manager") {
    if (target.role !== "user") {
      return { allowed: false, reason: "Managers can only manage regular users" };
    }

    if (!manager.company_id || !target.company_id) {
      return { allowed: false, reason: "One or both users not in a company" };
    }

    if (manager.company_id.toString() !== target.company_id.toString()) {
      return { allowed: false, reason: "Manager and target in different companies" };
    }

    return { allowed: true, manager, target };
  }

  return { allowed: false, reason: "Unknown role" };
}

/**
 * Get company statistics
 */
export async function getCompanyStatistics(companyId) {
  await connectToDatabase();

  const company = await Company.findById(companyId);
  if (!company) {
    return { success: false, error: "Company not found" };
  }

  // Count users by role
  const [totalUsers, activeUsers, usersByRole] = await Promise.all([
    User.countDocuments({ company_id: companyId }),
    User.countDocuments({ company_id: companyId, status: "active" }),
    User.aggregate([
      { $match: { company_id: company._id } },
      { $group: { _id: "$role", count: { $sum: 1 } } },
    ]),
  ]);

  const roleBreakdown = {};
  usersByRole.forEach((item) => {
    roleBreakdown[item._id] = item.count;
  });

  return {
    success: true,
    statistics: {
      company: {
        id: company._id,
        name: company.name,
        status: company.status,
        plan: company.plan,
      },
      users: {
        total: totalUsers,
        active: activeUsers,
        byRole: roleBreakdown,
      },
      limits: company.getPlanLimits(),
      stats: company.stats,
    },
  };
}

export default {
  verifyUserInCompany,
  verifyManagerAccess,
  getCompanyForUser,
  canUserAccessCompany,
  areUsersInSameCompany,
  getUsersInCompany,
  isCompanyActive,
  canUserManageTarget,
  getCompanyStatistics,
};
