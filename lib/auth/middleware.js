// lib/auth/middleware.js
import { NextResponse } from "next/server";
import { getUserFromRequest } from "./session.js";
import { logSecurityEvent } from "../security/logger.js";
import {
  hasPermission,
  isEqualOrHigherRole,
} from "./roles.js";

/**
 * Require authentication for API routes
 * Usage: const user = await requireAuth(request);
 */
export async function requireAuth(request) {
  const user = getUserFromRequest(request);

  if (!user) {
    logSecurityEvent("UNAUTHORIZED_ACCESS", {
      endpoint: request.url,
      method: request.method,
    });

    throw new Error("Authentication required");
  }

  return user;
}

/**
 * Require admin role
 */
export async function requireAdmin(request) {
  const user = await requireAuth(request);

  if (user.role !== "admin") {
    logSecurityEvent("FORBIDDEN_ACCESS", {
      userId: user.userId,
      userRole: user.role,
      endpoint: request.url,
      method: request.method,
      requiredRole: "admin",
    });

    throw new Error("Admin access required");
  }

  return user;
}

/**
 * Require manager role (manager or admin)
 */
export async function requireManager(request) {
  const user = await requireAuth(request);

  if (!["manager", "admin"].includes(user.role)) {
    logSecurityEvent("FORBIDDEN_ACCESS", {
      userId: user.userId,
      userRole: user.role,
      endpoint: request.url,
      method: request.method,
      requiredRole: "manager",
    });

    throw new Error("Manager access required");
  }

  return user;
}

/**
 * Require specific role or higher
 */
export async function requireRole(request, requiredRole) {
  const user = await requireAuth(request);

  if (!isEqualOrHigherRole(user.role, requiredRole)) {
    logSecurityEvent("FORBIDDEN_ACCESS", {
      userId: user.userId,
      userRole: user.role,
      endpoint: request.url,
      method: request.method,
      requiredRole,
    });

    throw new Error(`${requiredRole} access required`);
  }

  return user;
}

/**
 * Require specific permission
 * Usage: await requirePermission(request, 'users', 'view_all')
 */
export async function requirePermission(request, resource, action) {
  const user = await requireAuth(request);

  if (!hasPermission(user.role, resource, action)) {
    logSecurityEvent("PERMISSION_DENIED", {
      userId: user.userId,
      userRole: user.role,
      endpoint: request.url,
      method: request.method,
      resource,
      action,
    });

    throw new Error(
      `Permission denied: Cannot ${action} on ${resource}`
    );
  }

  return user;
}

/**
 * Check permission without throwing error
 * Returns { allowed: boolean, user: object | null }
 */
export async function checkPermission(request, resource, action) {
  const user = await requireAuth(request);
  const allowed = hasPermission(user.role, resource, action);

  return { allowed, user };
}

/**
 * Optional auth (returns user if authenticated, null otherwise)
 */
export function optionalAuth(request) {
  return getUserFromRequest(request);
}

/**
 * Create unauthorized response
 */
export function unauthorizedResponse(message = "Authentication required") {
  return NextResponse.json({ error: message }, { status: 401 });
}

/**
 * Create forbidden response
 */
export function forbiddenResponse(message = "Access forbidden") {
  return NextResponse.json({ error: message }, { status: 403 });
}

/**
 * Require user to belong to a specific company
 * Usage: await requireCompanyAccess(request, companyId)
 */
export async function requireCompanyAccess(request, targetCompanyId) {
  const user = await requireAuth(request);

  // Admins can access all companies
  if (user.role === "admin") {
    return user;
  }

  // Check if user belongs to the target company
  if (!user.companyId) {
    logSecurityEvent("COMPANY_ACCESS_DENIED_NO_COMPANY", {
      userId: user.userId,
      userRole: user.role,
      targetCompanyId,
      endpoint: request.url,
    });
    throw new Error("User does not belong to any company");
  }

  if (user.companyId !== targetCompanyId) {
    logSecurityEvent("COMPANY_ACCESS_DENIED_DIFFERENT_COMPANY", {
      userId: user.userId,
      userRole: user.role,
      userCompanyId: user.companyId,
      targetCompanyId,
      endpoint: request.url,
    });
    throw new Error("Access to other company's resources is forbidden");
  }

  return user;
}

/**
 * Require manager role within specific company
 * Usage: await requireManagerOfCompany(request, companyId)
 */
export async function requireManagerOfCompany(request, targetCompanyId) {
  const user = await requireManager(request);

  // Admins can manage all companies
  if (user.role === "admin") {
    return user;
  }

  // Check if manager belongs to the target company
  if (!user.companyId) {
    logSecurityEvent("MANAGER_ACCESS_DENIED_NO_COMPANY", {
      userId: user.userId,
      userRole: user.role,
      targetCompanyId,
      endpoint: request.url,
    });
    throw new Error("Manager does not belong to any company");
  }

  if (user.companyId !== targetCompanyId) {
    logSecurityEvent("MANAGER_ACCESS_DENIED_DIFFERENT_COMPANY", {
      userId: user.userId,
      userRole: user.role,
      userCompanyId: user.companyId,
      targetCompanyId,
      endpoint: request.url,
    });
    throw new Error("Cannot manage resources in other companies");
  }

  return user;
}

/**
 * Require admin OR manager of specific company
 * Usage: await requireAdminOrManagerOfCompany(request, companyId)
 */
export async function requireAdminOrManagerOfCompany(request, targetCompanyId) {
  const user = await requireAuth(request);

  // Admin can access everything
  if (user.role === "admin") {
    return user;
  }

  // Must be manager
  if (user.role !== "manager") {
    logSecurityEvent("ADMIN_OR_MANAGER_REQUIRED", {
      userId: user.userId,
      userRole: user.role,
      targetCompanyId,
      endpoint: request.url,
    });
    throw new Error("Manager or admin access required");
  }

  // Manager must belong to target company
  if (!user.companyId || user.companyId !== targetCompanyId) {
    logSecurityEvent("MANAGER_COMPANY_MISMATCH", {
      userId: user.userId,
      userRole: user.role,
      userCompanyId: user.companyId,
      targetCompanyId,
      endpoint: request.url,
    });
    throw new Error("Cannot access resources in other companies");
  }

  return user;
}

/**
 * Require user to be self, manager of same company, or admin
 * Usage: await requireSelfOrManagerOrAdmin(request, targetUserId)
 */
export async function requireSelfOrManagerOrAdmin(request, targetUserId) {
  const user = await requireAuth(request);

  // Admin can access anyone
  if (user.role === "admin") {
    return user;
  }

  // Check if accessing own data
  if (user.userId === targetUserId) {
    return user;
  }

  // If not self, must be manager in same company
  if (user.role === "manager") {
    // Need to verify target user is in same company
    // This will be checked by the caller using additional logic
    return user;
  }

  logSecurityEvent("SELF_OR_MANAGER_OR_ADMIN_REQUIRED", {
    userId: user.userId,
    userRole: user.role,
    targetUserId,
    endpoint: request.url,
  });

  throw new Error("Cannot access other users' data");
}

/**
 * Get company scope for current user
 * Returns companyId for non-admins, null for admins (full access)
 */
export async function getCompanyScope(request) {
  const user = await requireAuth(request);

  // Admins have no company scope restrictions
  if (user.role === "admin") {
    return null;
  }

  // Return user's company ID as scope
  return user.companyId || null;
}
