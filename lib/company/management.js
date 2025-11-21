// lib/company/management.js
import { connectToDatabase } from "@/lib/db/mongoose";
import Company from "@/models/Company";
import User from "@/models/User";
import CompanyCreditAccount from "@/models/CompanyCreditAccount";
import UserBudget from "@/models/UserBudget";
import { logSecurityEvent } from "@/lib/security/logger";

/**
 * Create a new company (admin only)
 */
export async function createCompany(data, createdBy) {
  await connectToDatabase();

  try {
    const {
      name,
      description,
      plan = "free",
      settings = {},
      billing = {},
      contact = {},
    } = data;

    // Validate required fields
    if (!name || name.trim().length === 0) {
      return { success: false, error: "Company name is required" };
    }

    // Check if company with same name exists
    const existing = await Company.findOne({
      name: { $regex: new RegExp(`^${name}$`, "i") },
      status: { $ne: "deleted" },
    });

    if (existing) {
      return { success: false, error: "Company with this name already exists" };
    }

    // Set default settings based on plan
    const planDefaults = {
      free: { maxUsers: 3 },
      starter: { maxUsers: 10 },
      pro: { maxUsers: 50 },
      enterprise: { maxUsers: -1 },
    };

    const mergedSettings = {
      ...planDefaults[plan],
      ...settings,
    };

    // Create company
    const company = await Company.create({
      name: name.trim(),
      description: description?.trim(),
      plan,
      settings: mergedSettings,
      billing,
      contact,
      createdBy,
      status: "active",
    });

    // Create credit account with initial credits
    const initialCredits = plan === "free" ? 1000 : plan === "starter" ? 5000 : 0;
    await CompanyCreditAccount.create({
      company_id: company._id,
      total_credits: initialCredits,
      remaining_credits: initialCredits,
      lifetime_granted: initialCredits,
      last_granted_date: initialCredits > 0 ? new Date() : undefined,
    });

    logSecurityEvent("COMPANY_CREATED", {
      companyId: company._id,
      name: company.name,
      plan,
      createdBy,
    });

    return {
      success: true,
      company,
    };
  } catch (error) {
    console.error("Error creating company:", error);
    return { success: false, error: error.message };
  }
}

/**
 * Update company
 */
export async function updateCompany(companyId, updates, updatedBy) {
  await connectToDatabase();

  try {
    const company = await Company.findById(companyId);
    if (!company) {
      return { success: false, error: "Company not found" };
    }

    // Fields that can be updated
    const allowedUpdates = [
      "name",
      "description",
      "plan",
      "settings",
      "billing",
      "contact",
    ];

    // Apply updates
    Object.keys(updates).forEach((key) => {
      if (allowedUpdates.includes(key)) {
        if (key === "settings" || key === "billing" || key === "contact") {
          company[key] = {
            ...company[key],
            ...updates[key],
          };
        } else {
          company[key] = updates[key];
        }
      }
    });

    await company.save();

    logSecurityEvent("COMPANY_UPDATED", {
      companyId,
      updates: Object.keys(updates),
      updatedBy,
    });

    return {
      success: true,
      company,
    };
  } catch (error) {
    console.error("Error updating company:", error);
    return { success: false, error: error.message };
  }
}

/**
 * Suspend company
 */
export async function suspendCompany(companyId, suspendedBy, reason) {
  await connectToDatabase();

  try {
    const company = await Company.findById(companyId);
    if (!company) {
      return { success: false, error: "Company not found" };
    }

    await company.suspend(suspendedBy, reason);

    // Suspend all users in the company
    await User.updateMany(
      { company_id: companyId, status: "active" },
      { status: "suspended" }
    );

    logSecurityEvent("COMPANY_SUSPENDED", {
      companyId,
      reason,
      suspendedBy,
    });

    return {
      success: true,
      company,
    };
  } catch (error) {
    console.error("Error suspending company:", error);
    return { success: false, error: error.message };
  }
}

/**
 * Activate company
 */
export async function activateCompany(companyId) {
  await connectToDatabase();

  try {
    const company = await Company.findById(companyId);
    if (!company) {
      return { success: false, error: "Company not found" };
    }

    await company.activate();

    // Reactivate users who were suspended with the company
    await User.updateMany(
      { company_id: companyId, status: "suspended" },
      { status: "active" }
    );

    logSecurityEvent("COMPANY_ACTIVATED", {
      companyId,
    });

    return {
      success: true,
      company,
    };
  } catch (error) {
    console.error("Error activating company:", error);
    return { success: false, error: error.message };
  }
}

/**
 * Soft delete company
 */
export async function deleteCompany(companyId, deletedBy) {
  await connectToDatabase();

  try {
    const company = await Company.findById(companyId);
    if (!company) {
      return { success: false, error: "Company not found" };
    }

    await company.softDelete(deletedBy);

    // Soft delete all users in the company
    await User.updateMany(
      { company_id: companyId },
      { status: "deleted" }
    );

    logSecurityEvent("COMPANY_DELETED", {
      companyId,
      deletedBy,
    });

    return {
      success: true,
      company,
    };
  } catch (error) {
    console.error("Error deleting company:", error);
    return { success: false, error: error.message };
  }
}

/**
 * Add user to company
 */
export async function addUserToCompany(userId, companyId, role = "user") {
  await connectToDatabase();

  try {
    const [user, company] = await Promise.all([
      User.findById(userId),
      Company.findById(companyId),
    ]);

    if (!user) {
      return { success: false, error: "User not found" };
    }

    if (!company) {
      return { success: false, error: "Company not found" };
    }

    // Check if company can add more users
    if (!company.canAddUsers()) {
      return {
        success: false,
        error: "Company has reached maximum user limit",
        limit: company.settings.maxUsers,
        current: company.stats.totalUsers,
      };
    }

    // Check if user already belongs to a company
    if (user.company_id) {
      return {
        success: false,
        error: "User already belongs to a company",
      };
    }

    // Add user to company
    user.company_id = companyId;
    user.role = role;
    await user.save();

    // Update company stats
    await company.incrementStats("totalUsers");
    if (user.status === "active") {
      await company.incrementStats("activeUsers");
    }

    logSecurityEvent("USER_ADDED_TO_COMPANY", {
      userId,
      companyId,
      role,
    });

    return {
      success: true,
      user,
    };
  } catch (error) {
    console.error("Error adding user to company:", error);
    return { success: false, error: error.message };
  }
}

/**
 * Remove user from company
 */
export async function removeUserFromCompany(userId, companyId) {
  await connectToDatabase();

  try {
    const user = await User.findById(userId);
    if (!user) {
      return { success: false, error: "User not found" };
    }

    if (user.company_id?.toString() !== companyId.toString()) {
      return {
        success: false,
        error: "User does not belong to this company",
      };
    }

    // Remove user from company
    user.company_id = null;
    user.status = "suspended";
    await user.save();

    // Deactivate user's budget
    await UserBudget.updateMany(
      { user_id: userId, company_id: companyId },
      { is_active: false }
    );

    // Update company stats
    const company = await Company.findById(companyId);
    if (company) {
      await company.incrementStats("totalUsers", -1);
      if (user.status === "active") {
        await company.incrementStats("activeUsers", -1);
      }
    }

    logSecurityEvent("USER_REMOVED_FROM_COMPANY", {
      userId,
      companyId,
    });

    return {
      success: true,
      user,
    };
  } catch (error) {
    console.error("Error removing user from company:", error);
    return { success: false, error: error.message };
  }
}

/**
 * Get company details
 */
export async function getCompany(companyId) {
  await connectToDatabase();

  try {
    const company = await Company.findById(companyId);
    if (!company) {
      return { success: false, error: "Company not found" };
    }

    return {
      success: true,
      company,
    };
  } catch (error) {
    console.error("Error getting company:", error);
    return { success: false, error: error.message };
  }
}

/**
 * List companies (admin)
 */
export async function listCompanies(options = {}) {
  await connectToDatabase();

  try {
    const {
      status = null,
      plan = null,
      search = null,
      limit = 50,
      skip = 0,
      sort = { createdAt: -1 },
    } = options;

    const query = {};
    if (status) query.status = status;
    if (plan) query.plan = plan;
    if (search) {
      query.$or = [
        { name: { $regex: search, $options: "i" } },
        { slug: { $regex: search, $options: "i" } },
      ];
    }

    const [companies, total] = await Promise.all([
      Company.find(query)
        .populate("createdBy", "name email")
        .sort(sort)
        .limit(limit)
        .skip(skip)
        .lean(),
      Company.countDocuments(query),
    ]);

    return {
      success: true,
      companies,
      total,
      page: Math.floor(skip / limit) + 1,
      pages: Math.ceil(total / limit),
    };
  } catch (error) {
    console.error("Error listing companies:", error);
    return { success: false, error: error.message };
  }
}

/**
 * Get company with full details (including credits, users, etc.)
 */
export async function getCompanyDetails(companyId) {
  await connectToDatabase();

  try {
    const [company, creditAccount, userCount, activeUserCount] = await Promise.all([
      Company.findById(companyId).populate("createdBy", "name email"),
      CompanyCreditAccount.findOne({ company_id: companyId }),
      User.countDocuments({ company_id: companyId }),
      User.countDocuments({ company_id: companyId, status: "active" }),
    ]);

    if (!company) {
      return { success: false, error: "Company not found" };
    }

    // Get top users
    const topUsers = await User.find({ company_id: companyId, status: "active" })
      .sort({ totalTokensUsed: -1 })
      .limit(5)
      .select("name email role totalTokensUsed totalMessages")
      .lean();

    return {
      success: true,
      details: {
        company,
        credits: creditAccount
          ? {
              remaining: creditAccount.remaining_credits,
              total: creditAccount.total_credits,
              usage_percentage: creditAccount.usage_percentage,
              status: creditAccount.getBalanceStatus(),
            }
          : null,
        users: {
          total: userCount,
          active: activeUserCount,
          top: topUsers,
        },
        limits: company.getPlanLimits(),
      },
    };
  } catch (error) {
    console.error("Error getting company details:", error);
    return { success: false, error: error.message };
  }
}

/**
 * Change company plan
 */
export async function changeCompanyPlan(companyId, newPlan, changedBy) {
  await connectToDatabase();

  try {
    const company = await Company.findById(companyId);
    if (!company) {
      return { success: false, error: "Company not found" };
    }

    const oldPlan = company.plan;
    company.plan = newPlan;

    // Update settings based on new plan
    const planDefaults = {
      free: { maxUsers: 3 },
      starter: { maxUsers: 10 },
      pro: { maxUsers: 50 },
      enterprise: { maxUsers: -1 },
    };

    company.settings.maxUsers = planDefaults[newPlan].maxUsers;

    await company.save();

    logSecurityEvent("COMPANY_PLAN_CHANGED", {
      companyId,
      oldPlan,
      newPlan,
      changedBy,
    });

    return {
      success: true,
      company,
      old_plan: oldPlan,
      new_plan: newPlan,
    };
  } catch (error) {
    console.error("Error changing company plan:", error);
    return { success: false, error: error.message };
  }
}

/**
 * Get company statistics (for admin dashboard)
 */
export async function getCompanyStatistics() {
  await connectToDatabase();

  try {
    const stats = await Company.getStatistics();

    const totalUsers = await User.countDocuments();
    const activeCompanies = await Company.countDocuments({ status: "active" });

    return {
      success: true,
      statistics: {
        companies: stats,
        total_users: totalUsers,
        active_companies: activeCompanies,
      },
    };
  } catch (error) {
    console.error("Error getting company statistics:", error);
    return { success: false, error: error.message };
  }
}

/**
 * Update company settings
 */
export async function updateCompanySettings(companyId, settings, updatedBy) {
  await connectToDatabase();

  try {
    const company = await Company.findById(companyId);
    if (!company) {
      return { success: false, error: "Company not found" };
    }

    company.settings = {
      ...company.settings,
      ...settings,
    };

    await company.save();

    logSecurityEvent("COMPANY_SETTINGS_UPDATED", {
      companyId,
      updatedBy,
      settings: Object.keys(settings),
    });

    return {
      success: true,
      company,
    };
  } catch (error) {
    console.error("Error updating company settings:", error);
    return { success: false, error: error.message };
  }
}

export default {
  createCompany,
  updateCompany,
  suspendCompany,
  activateCompany,
  deleteCompany,
  addUserToCompany,
  removeUserFromCompany,
  getCompany,
  listCompanies,
  getCompanyDetails,
  changeCompanyPlan,
  getCompanyStatistics,
  updateCompanySettings,
};
