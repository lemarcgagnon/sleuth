// lib/auth/roles.js - Role-based access control (RBAC) system

/**
 * Role Hierarchy (from lowest to highest)
 * user < manager < admin
 */
export const ROLES = {
  USER: "user",
  MANAGER: "manager",
  ADMIN: "admin",
};

/**
 * Role Hierarchy Levels
 * Higher number = more privileges
 */
export const ROLE_LEVELS = {
  user: 1,
  manager: 2,
  admin: 3,
};

/**
 * Permissions Definition
 * Define what actions each role can perform
 */
export const PERMISSIONS = {
  // User Management
  users: {
    view_own: ["user", "manager", "admin"],
    view_all: ["manager", "admin"],
    create: ["admin"],
    edit_own: ["user", "manager", "admin"],
    edit_any: ["manager", "admin"],
    delete: ["admin"],
    change_role: ["admin"],
    change_status: ["admin"],
    view_usage: ["manager", "admin"],
    grant_tokens: ["admin"],
  },

  // Conversation Management
  conversations: {
    view_own: ["user", "manager", "admin"],
    view_all: ["manager", "admin"],
    create: ["user", "manager", "admin"],
    edit_own: ["user", "manager", "admin"],
    edit_any: ["manager", "admin"],
    delete_own: ["user", "manager", "admin"],
    delete_any: ["manager", "admin"],
    export: ["manager", "admin"],
  },

  // Message Management
  messages: {
    send: ["user", "manager", "admin"],
    view_own: ["user", "manager", "admin"],
    view_all: ["manager", "admin"],
    delete_own: ["user", "manager", "admin"],
    delete_any: ["manager", "admin"],
  },

  // Dashboard & Analytics
  dashboard: {
    access: ["manager", "admin"],
    view_stats: ["manager", "admin"],
    view_financial: ["admin"],
    view_usage_all: ["manager", "admin"],
    view_usage_team: ["manager"],
  },

  // Settings Management
  settings: {
    view: ["manager", "admin"],
    edit_own: ["user", "manager", "admin"],
    edit_llm: ["admin"],
    edit_system: ["admin"],
    view_api_keys: ["admin"],
  },

  // Subscription & Billing
  billing: {
    view_own: ["user", "manager", "admin"],
    view_all: ["admin"],
    manage_own: ["user", "manager", "admin"],
    manage_any: ["admin"],
    view_invoices: ["manager", "admin"],
    issue_refunds: ["admin"],
  },

  // Token Management
  tokens: {
    view_own: ["user", "manager", "admin"],
    view_all: ["manager", "admin"],
    purchase: ["user", "manager", "admin"],
    grant: ["admin"],
    adjust: ["admin"],
  },

  // API Access
  api: {
    use: ["user", "manager", "admin"],
    view_keys: ["manager", "admin"],
    create_keys: ["manager", "admin"],
    revoke_keys: ["admin"],
  },

  // Reports
  reports: {
    view_own: ["user", "manager", "admin"],
    view_team: ["manager", "admin"],
    view_all: ["admin"],
    export: ["manager", "admin"],
    schedule: ["admin"],
  },

  // Audit Logs
  logs: {
    view: ["manager", "admin"],
    export: ["admin"],
    delete: ["admin"],
  },

  // System Administration
  system: {
    view_logs: ["admin"],
    manage_users: ["admin"],
    manage_roles: ["admin"],
    manage_permissions: ["admin"],
    system_settings: ["admin"],
    database_access: ["admin"],
  },
};

/**
 * Check if a role has a specific permission
 */
export function hasPermission(userRole, resource, action) {
  if (!userRole || !resource || !action) {
    return false;
  }

  // Check if resource exists
  if (!PERMISSIONS[resource]) {
    console.warn(`Resource "${resource}" not found in permissions`);
    return false;
  }

  // Check if action exists for this resource
  if (!PERMISSIONS[resource][action]) {
    console.warn(
      `Action "${action}" not found for resource "${resource}"`
    );
    return false;
  }

  // Check if user's role has this permission
  return PERMISSIONS[resource][action].includes(userRole);
}

/**
 * Get all permissions for a role
 */
export function getRolePermissions(role) {
  const permissions = {};

  Object.keys(PERMISSIONS).forEach((resource) => {
    permissions[resource] = {};
    Object.keys(PERMISSIONS[resource]).forEach((action) => {
      permissions[resource][action] = PERMISSIONS[resource][action].includes(
        role
      );
    });
  });

  return permissions;
}

/**
 * Check if role A has higher privileges than role B
 */
export function isHigherRole(roleA, roleB) {
  return ROLE_LEVELS[roleA] > ROLE_LEVELS[roleB];
}

/**
 * Check if role A has equal or higher privileges than role B
 */
export function isEqualOrHigherRole(roleA, roleB) {
  return ROLE_LEVELS[roleA] >= ROLE_LEVELS[roleB];
}

/**
 * Get role capabilities (human-readable description)
 */
export function getRoleCapabilities(role) {
  const capabilities = {
    user: {
      name: "User",
      description: "Standard user with access to their own resources",
      capabilities: [
        "Create and manage own conversations",
        "Send messages within token limits",
        "View own usage statistics",
        "Manage own profile and preferences",
        "Purchase tokens and upgrade subscription",
        "Access API with personal keys",
      ],
      dashboard: false,
      manageOthers: false,
    },
    manager: {
      name: "Manager",
      description: "Team manager with oversight capabilities",
      capabilities: [
        "All user capabilities",
        "Access admin dashboard",
        "View team statistics and analytics",
        "View all conversations and messages",
        "Edit and delete any conversation",
        "View and edit team members",
        "Generate reports for the team",
        "View audit logs",
        "Manage API keys",
      ],
      dashboard: true,
      manageOthers: true,
    },
    admin: {
      name: "Administrator",
      description: "Full system administrator with all privileges",
      capabilities: [
        "All manager capabilities",
        "Full user management (create, edit, delete)",
        "Change user roles and status",
        "Grant and adjust tokens",
        "Access financial data and reports",
        "Manage system settings and LLM providers",
        "Issue refunds and credits",
        "View and manage all billing",
        "System configuration",
        "Database access",
        "Manage permissions",
      ],
      dashboard: true,
      manageOthers: true,
    },
  };

  return capabilities[role] || capabilities.user;
}

/**
 * Check if user can access a route
 */
export function canAccessRoute(userRole, routePath) {
  // Public routes
  const publicRoutes = ["/", "/login", "/register", "/forgot-password"];
  if (publicRoutes.includes(routePath)) {
    return true;
  }

  // User routes
  const userRoutes = ["/chat", "/settings", "/profile", "/billing"];
  if (userRoutes.some((route) => routePath.startsWith(route))) {
    return ["user", "manager", "admin"].includes(userRole);
  }

  // Dashboard routes (manager and admin)
  if (routePath.startsWith("/dashboard")) {
    return ["manager", "admin"].includes(userRole);
  }

  // Admin-only routes
  const adminRoutes = ["/admin", "/system"];
  if (adminRoutes.some((route) => routePath.startsWith(route))) {
    return userRole === "admin";
  }

  // Default: deny access
  return false;
}

/**
 * Get restricted actions for a resource based on role
 */
export function getRestrictedActions(userRole, resource) {
  if (!PERMISSIONS[resource]) {
    return [];
  }

  const restricted = [];
  Object.keys(PERMISSIONS[resource]).forEach((action) => {
    if (!hasPermission(userRole, resource, action)) {
      restricted.push(action);
    }
  });

  return restricted;
}

/**
 * Middleware helper: Check permission and throw error if not allowed
 */
export function requirePermission(userRole, resource, action) {
  if (!hasPermission(userRole, resource, action)) {
    const error = new Error(
      `Permission denied: ${userRole} cannot ${action} on ${resource}`
    );
    error.code = "PERMISSION_DENIED";
    error.statusCode = 403;
    throw error;
  }
  return true;
}

/**
 * Get minimum required role for an action
 */
export function getMinimumRole(resource, action) {
  if (!PERMISSIONS[resource] || !PERMISSIONS[resource][action]) {
    return null;
  }

  const allowedRoles = PERMISSIONS[resource][action];
  if (allowedRoles.length === 0) return null;

  // Find the role with lowest level
  let minRole = allowedRoles[0];
  let minLevel = ROLE_LEVELS[minRole];

  allowedRoles.forEach((role) => {
    if (ROLE_LEVELS[role] < minLevel) {
      minRole = role;
      minLevel = ROLE_LEVELS[role];
    }
  });

  return minRole;
}

/**
 * Check if user can perform action on target user
 * (e.g., can manager edit another manager?)
 */
export function canManageUser(actorRole, targetRole) {
  // Admins can manage anyone
  if (actorRole === "admin") return true;

  // Managers can manage users but not other managers or admins
  if (actorRole === "manager" && targetRole === "user") return true;

  // Users can only manage themselves
  return false;
}

/**
 * Export for easy middleware integration
 */
export default {
  ROLES,
  ROLE_LEVELS,
  PERMISSIONS,
  hasPermission,
  getRolePermissions,
  isHigherRole,
  isEqualOrHigherRole,
  getRoleCapabilities,
  canAccessRoute,
  getRestrictedActions,
  requirePermission,
  getMinimumRole,
  canManageUser,
};
