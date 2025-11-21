// lib/billing/user-budgets.js
import { connectToDatabase } from "@/lib/db/mongoose";
import UserBudget from "@/models/UserBudget";
import User from "@/models/User";
import { logSecurityEvent } from "@/lib/security/logger";

/**
 * Get user budget (returns null if no budget set)
 */
export async function getUserBudget(userId, companyId = null) {
  await connectToDatabase();

  try {
    // If companyId not provided, get it from user
    if (!companyId) {
      const user = await User.findById(userId).select("company_id");
      if (!user || !user.company_id) {
        return { success: false, error: "User has no company" };
      }
      companyId = user.company_id;
    }

    const budget = await UserBudget.findOne({
      user_id: userId,
      company_id: companyId,
      is_active: true,
    });

    return { success: true, budget };
  } catch (error) {
    console.error("Error getting user budget:", error);
    return { success: false, error: error.message };
  }
}

/**
 * Check if user has enough budget available
 */
export async function checkBudgetAvailable(userId, amount, companyId = null) {
  await connectToDatabase();

  try {
    const result = await getUserBudget(userId, companyId);
    if (!result.success) {
      return { available: false, error: result.error };
    }

    // If no budget set, allow (unlimited)
    if (!result.budget) {
      return { available: true, unlimited: true };
    }

    const budget = result.budget;

    // Check if period has ended
    if (budget.isPeriodEnded()) {
      await budget.resetPeriod();
    }

    // Check if unlimited
    if (budget.is_unlimited) {
      return { available: true, unlimited: true };
    }

    // Check if budget exceeded
    const hasEnough = budget.hasTokensAvailable(amount);

    return {
      available: hasEnough,
      unlimited: false,
      remaining: budget.remaining_tokens,
      required: amount,
      deficit: hasEnough ? 0 : amount - budget.remaining_tokens,
      usage_percentage: budget.usage_percentage,
    };
  } catch (error) {
    console.error("Error checking budget availability:", error);
    return { available: false, error: error.message };
  }
}

/**
 * Consume budget (deduct tokens)
 */
export async function consumeBudget(userId, amount, companyId = null, metadata = {}) {
  await connectToDatabase();

  try {
    const result = await getUserBudget(userId, companyId);
    if (!result.success) {
      return result;
    }

    // If no budget set, nothing to consume (unlimited)
    if (!result.budget) {
      return { success: true, unlimited: true };
    }

    const budget = result.budget;

    // Check if period has ended and reset if needed
    if (budget.isPeriodEnded()) {
      await budget.resetPeriod();
    }

    // If unlimited, just track lifetime usage
    if (budget.is_unlimited) {
      budget.lifetime_tokens_used += amount;
      budget.last_usage_date = new Date();
      await budget.save();
      return { success: true, unlimited: true, budget };
    }

    // Check if enough budget
    if (!budget.hasTokensAvailable(amount)) {
      logSecurityEvent("USER_BUDGET_EXCEEDED", {
        userId,
        companyId: budget.company_id,
        required: amount,
        available: budget.remaining_tokens,
      });

      return {
        success: false,
        error: "Budget exceeded",
        available: budget.remaining_tokens,
        required: amount,
      };
    }

    // Consume tokens
    await budget.consumeTokens(amount);

    // Check if alert should be sent
    const shouldAlert = budget.shouldSendAlert();
    if (shouldAlert) {
      await budget.markAlertSent();
    }

    return {
      success: true,
      budget,
      consumed: amount,
      remaining: budget.remaining_tokens,
      usage_percentage: budget.usage_percentage,
      alert_sent: shouldAlert,
    };
  } catch (error) {
    console.error("Error consuming budget:", error);
    return { success: false, error: error.message };
  }
}

/**
 * Set or update user budget (manager/admin only)
 */
export async function setUserBudget(
  userId,
  companyId,
  maxTokens,
  allocatedBy,
  options = {}
) {
  await connectToDatabase();

  try {
    // Validate user belongs to company
    const user = await User.findById(userId).select("company_id role");
    if (!user) {
      return { success: false, error: "User not found" };
    }

    if (user.company_id?.toString() !== companyId.toString()) {
      return { success: false, error: "User does not belong to this company" };
    }

    // Check if budget exists
    let budget = await UserBudget.findOne({
      user_id: userId,
      company_id: companyId,
    });

    if (budget) {
      // Update existing budget
      await budget.updateLimit(maxTokens, allocatedBy);

      // Update options if provided
      if (options.period_type) budget.period_type = options.period_type;
      if (options.is_unlimited !== undefined) budget.is_unlimited = options.is_unlimited;
      if (options.notes) budget.notes = options.notes;

      await budget.save();

      logSecurityEvent("USER_BUDGET_UPDATED", {
        userId,
        companyId,
        maxTokens,
        allocatedBy,
      });
    } else {
      // Create new budget
      budget = await UserBudget.create({
        user_id: userId,
        company_id: companyId,
        max_tokens_per_period: maxTokens,
        allocated_by: allocatedBy,
        ...options,
      });

      logSecurityEvent("USER_BUDGET_CREATED", {
        userId,
        companyId,
        maxTokens,
        allocatedBy,
      });
    }

    return { success: true, budget };
  } catch (error) {
    console.error("Error setting user budget:", error);
    return { success: false, error: error.message };
  }
}

/**
 * Set unlimited budget for user
 */
export async function setUnlimitedBudget(userId, companyId, allocatedBy) {
  await connectToDatabase();

  try {
    let budget = await UserBudget.findOne({
      user_id: userId,
      company_id: companyId,
    });

    if (budget) {
      await budget.setUnlimited(allocatedBy);
    } else {
      budget = await UserBudget.create({
        user_id: userId,
        company_id: companyId,
        max_tokens_per_period: 0, // Ignored when unlimited
        is_unlimited: true,
        allocated_by: allocatedBy,
      });
    }

    logSecurityEvent("USER_BUDGET_SET_UNLIMITED", {
      userId,
      companyId,
      allocatedBy,
    });

    return { success: true, budget };
  } catch (error) {
    console.error("Error setting unlimited budget:", error);
    return { success: false, error: error.message };
  }
}

/**
 * Remove/deactivate user budget
 */
export async function removeBudget(userId, companyId) {
  await connectToDatabase();

  try {
    const budget = await UserBudget.findOne({
      user_id: userId,
      company_id: companyId,
    });

    if (!budget) {
      return { success: false, error: "Budget not found" };
    }

    await budget.deactivate();

    logSecurityEvent("USER_BUDGET_REMOVED", {
      userId,
      companyId,
    });

    return { success: true };
  } catch (error) {
    console.error("Error removing budget:", error);
    return { success: false, error: error.message };
  }
}

/**
 * Get all budgets for a company
 */
export async function getCompanyBudgets(companyId, options = {}) {
  await connectToDatabase();

  try {
    const { status = "active", sort = { used_tokens_current_period: -1 } } = options;

    const query = { company_id: companyId };
    if (status === "active") query.is_active = true;

    const budgets = await UserBudget.find(query)
      .populate("user_id", "name email role status")
      .populate("allocated_by", "name email")
      .sort(sort)
      .lean();

    return { success: true, budgets, count: budgets.length };
  } catch (error) {
    console.error("Error getting company budgets:", error);
    return { success: false, error: error.message };
  }
}

/**
 * Get budget report for user
 */
export async function getUserBudgetReport(userId, companyId = null) {
  await connectToDatabase();

  try {
    const result = await getUserBudget(userId, companyId);
    if (!result.success) {
      return result;
    }

    if (!result.budget) {
      return {
        success: true,
        report: {
          has_budget: false,
          unlimited: true,
          message: "No budget restrictions",
        },
      };
    }

    const budget = result.budget;

    // Check if period ended
    if (budget.isPeriodEnded()) {
      await budget.resetPeriod();
    }

    const report = budget.getReport();

    return { success: true, report, has_budget: true };
  } catch (error) {
    console.error("Error getting user budget report:", error);
    return { success: false, error: error.message };
  }
}

/**
 * Reset expired periods (run as cron job)
 */
export async function resetExpiredPeriods() {
  await connectToDatabase();

  try {
    const expiredBudgets = await UserBudget.findExpiredPeriods();

    let resetCount = 0;
    for (const budget of expiredBudgets) {
      await budget.resetPeriod();
      resetCount++;
    }

    console.log(`Reset ${resetCount} expired budget periods`);

    return { success: true, reset_count: resetCount };
  } catch (error) {
    console.error("Error resetting expired periods:", error);
    return { success: false, error: error.message };
  }
}

/**
 * Get users exceeding budget threshold in company
 */
export async function getUsersExceedingThreshold(companyId, thresholdPercentage = 80) {
  await connectToDatabase();

  try {
    const budgets = await UserBudget.find({
      company_id: companyId,
      is_active: true,
      is_unlimited: false,
    })
      .populate("user_id", "name email")
      .lean();

    const exceeding = budgets.filter((budget) => {
      const percentage =
        (budget.used_tokens_current_period / budget.max_tokens_per_period) * 100;
      return percentage >= thresholdPercentage;
    });

    return {
      success: true,
      users: exceeding.map((budget) => ({
        user: budget.user_id,
        usage: {
          used: budget.used_tokens_current_period,
          limit: budget.max_tokens_per_period,
          percentage: Math.round(
            (budget.used_tokens_current_period / budget.max_tokens_per_period) * 100
          ),
        },
        period: {
          start: budget.period_start,
          end: budget.period_end,
        },
      })),
      count: exceeding.length,
    };
  } catch (error) {
    console.error("Error getting users exceeding threshold:", error);
    return { success: false, error: error.message };
  }
}

/**
 * Get company budget statistics
 */
export async function getCompanyBudgetStatistics(companyId) {
  await connectToDatabase();

  try {
    const stats = await UserBudget.getCompanyStatistics(companyId);

    const exceeding = await getUsersExceedingThreshold(companyId, 100);

    return {
      success: true,
      statistics: {
        ...stats,
        users_exceeded: exceeding.count,
      },
    };
  } catch (error) {
    console.error("Error getting company budget statistics:", error);
    return { success: false, error: error.message };
  }
}

/**
 * Bulk set budgets for multiple users
 */
export async function bulkSetBudgets(companyId, userBudgets, allocatedBy) {
  await connectToDatabase();

  try {
    const results = {
      success: [],
      failed: [],
    };

    for (const { userId, maxTokens, options } of userBudgets) {
      try {
        const result = await setUserBudget(
          userId,
          companyId,
          maxTokens,
          allocatedBy,
          options || {}
        );

        if (result.success) {
          results.success.push({ userId, maxTokens });
        } else {
          results.failed.push({ userId, error: result.error });
        }
      } catch (error) {
        results.failed.push({ userId, error: error.message });
      }
    }

    return {
      success: true,
      results,
      total: userBudgets.length,
      succeeded: results.success.length,
      failed: results.failed.length,
    };
  } catch (error) {
    console.error("Error bulk setting budgets:", error);
    return { success: false, error: error.message };
  }
}

/**
 * Get budget alerts that need to be sent
 */
export async function getBudgetAlertsToSend(companyId = null) {
  await connectToDatabase();

  try {
    const query = {
      is_active: true,
      is_unlimited: false,
      "alerts.enabled": true,
    };

    if (companyId) {
      query.company_id = companyId;
    }

    const budgets = await UserBudget.find(query)
      .populate("user_id", "name email")
      .populate("company_id", "name")
      .lean();

    const alerts = budgets
      .filter((budget) => {
        const percentage =
          (budget.used_tokens_current_period / budget.max_tokens_per_period) * 100;
        return percentage >= budget.alerts.threshold_percentage;
      })
      .filter((budget) => {
        // Don't send if already sent recently
        if (budget.alerts.last_alert_sent) {
          const oneDayAgo = new Date(Date.now() - 24 * 60 * 60 * 1000);
          return budget.alerts.last_alert_sent < oneDayAgo;
        }
        return true;
      });

    return {
      success: true,
      alerts: alerts.map((budget) => ({
        user: budget.user_id,
        company: budget.company_id,
        usage: {
          used: budget.used_tokens_current_period,
          limit: budget.max_tokens_per_period,
          percentage: Math.round(
            (budget.used_tokens_current_period / budget.max_tokens_per_period) * 100
          ),
        },
        budget_id: budget._id,
      })),
      count: alerts.length,
    };
  } catch (error) {
    console.error("Error getting budget alerts:", error);
    return { success: false, error: error.message };
  }
}

export default {
  getUserBudget,
  checkBudgetAvailable,
  consumeBudget,
  setUserBudget,
  setUnlimitedBudget,
  removeBudget,
  getCompanyBudgets,
  getUserBudgetReport,
  resetExpiredPeriods,
  getUsersExceedingThreshold,
  getCompanyBudgetStatistics,
  bulkSetBudgets,
  getBudgetAlertsToSend,
};
