// lib/billing/usage-tracking.js
import { connectToDatabase } from "@/lib/db/mongoose";
import UsageRecord from "@/models/UsageRecord";
import User from "@/models/User";
import Company from "@/models/Company";
import { checkCompanyHasCredits, deductCompanyCredits } from "./company-credits";
import { checkBudgetAvailable, consumeBudget } from "./user-budgets";
import { logSecurityEvent } from "@/lib/security/logger";

/**
 * Check if user can consume tokens (checks both company credits and user budget)
 */
export async function canConsumeTokens(userId, amount, companyId = null) {
  await connectToDatabase();

  try {
    // Get user and company
    const user = await User.findById(userId).select("company_id role");
    if (!user) {
      return {
        allowed: false,
        error: "User not found",
      };
    }

    const userCompanyId = companyId || user.company_id;
    if (!userCompanyId) {
      return {
        allowed: false,
        error: "User has no company",
      };
    }

    // Check company has credits
    const companyCheck = await checkCompanyHasCredits(userCompanyId, amount);
    if (!companyCheck.hasCredits) {
      return {
        allowed: false,
        reason: "company_credits",
        error: "Company has insufficient credits",
        available: companyCheck.available,
        required: amount,
        deficit: companyCheck.deficit,
      };
    }

    // Check user budget (if set)
    const budgetCheck = await checkBudgetAvailable(userId, amount, userCompanyId);
    if (!budgetCheck.available && !budgetCheck.unlimited) {
      return {
        allowed: false,
        reason: "user_budget",
        error: "User budget exceeded",
        available: budgetCheck.remaining,
        required: amount,
        deficit: budgetCheck.deficit,
        usage_percentage: budgetCheck.usage_percentage,
      };
    }

    return {
      allowed: true,
      company_credits: {
        available: companyCheck.available,
      },
      user_budget: {
        available: budgetCheck.unlimited ? "unlimited" : budgetCheck.remaining,
        unlimited: budgetCheck.unlimited,
      },
    };
  } catch (error) {
    console.error("Error checking token consumption:", error);
    return {
      allowed: false,
      error: error.message,
    };
  }
}

/**
 * Record usage and deduct from both company credits and user budget
 */
export async function recordUsageAndDeduct(
  userId,
  amount,
  source,
  description = null,
  metadata = {}
) {
  await connectToDatabase();

  try {
    // Get user and company
    const user = await User.findById(userId).select("company_id role name email");
    if (!user) {
      return { success: false, error: "User not found" };
    }

    if (!user.company_id) {
      return { success: false, error: "User has no company" };
    }

    const companyId = user.company_id;

    // Check if consumption is allowed
    const canConsume = await canConsumeTokens(userId, amount, companyId);
    if (!canConsume.allowed) {
      logSecurityEvent("TOKEN_CONSUMPTION_DENIED", {
        userId,
        companyId,
        amount,
        reason: canConsume.reason,
      });

      return {
        success: false,
        error: canConsume.error,
        reason: canConsume.reason,
        details: canConsume,
      };
    }

    // Deduct from company credits
    const companyDeduct = await deductCompanyCredits(
      companyId,
      amount,
      description || `Usage by ${user.name || user.email}`,
      {
        userId,
        source,
        ...metadata,
      }
    );

    if (!companyDeduct.success) {
      return {
        success: false,
        error: "Failed to deduct company credits",
        details: companyDeduct,
      };
    }

    // Deduct from user budget (if set)
    const budgetDeduct = await consumeBudget(userId, amount, companyId, metadata);
    // Note: Budget consumption might fail or be unlimited, but we continue

    // Record usage
    const usageRecord = await UsageRecord.create({
      userId,
      company_id: companyId,
      metric: "tokens",
      amount,
      source,
      description: description || `${source} usage`,
      unitCost: metadata.unitCost || 0.001,
      totalCost: (metadata.unitCost || 0.001) * amount,
      metadata: {
        ...metadata,
        company_credits_remaining: companyDeduct.remaining,
        user_budget_remaining: budgetDeduct.success
          ? budgetDeduct.unlimited
            ? "unlimited"
            : budgetDeduct.remaining
          : "no_budget",
      },
    });

    // Update user stats
    await User.findByIdAndUpdate(userId, {
      $inc: {
        totalTokensUsed: amount,
        "tokens.used": amount,
      },
    });

    // Update company stats
    await Company.findByIdAndUpdate(companyId, {
      $inc: {
        "stats.totalTokensUsed": amount,
      },
      $set: {
        "stats.lastActivityAt": new Date(),
      },
    });

    return {
      success: true,
      usage_record: usageRecord,
      deductions: {
        company_credits: {
          deducted: amount,
          remaining: companyDeduct.remaining,
          alerts: companyDeduct.alerts || [],
        },
        user_budget: budgetDeduct.success
          ? {
              deducted: budgetDeduct.unlimited ? 0 : amount,
              remaining: budgetDeduct.unlimited ? "unlimited" : budgetDeduct.remaining,
              usage_percentage: budgetDeduct.usage_percentage,
              alert_sent: budgetDeduct.alert_sent,
            }
          : {
              no_budget: true,
            },
      },
    };
  } catch (error) {
    console.error("Error recording usage and deducting:", error);
    return {
      success: false,
      error: error.message,
    };
  }
}

/**
 * Get usage summary for user (current period)
 */
export async function getUserUsageSummary(userId, options = {}) {
  await connectToDatabase();

  try {
    const { startDate = null, endDate = null, metric = "tokens" } = options;

    const user = await User.findById(userId).select("company_id");
    if (!user) {
      return { success: false, error: "User not found" };
    }

    // Build query
    const query = { userId };
    if (metric) query.metric = metric;

    if (startDate || endDate) {
      query.createdAt = {};
      if (startDate) query.createdAt.$gte = new Date(startDate);
      if (endDate) query.createdAt.$lte = new Date(endDate);
    } else {
      // Default to current month
      const now = new Date();
      const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
      query.createdAt = { $gte: monthStart };
    }

    // Aggregate usage
    const summary = await UsageRecord.aggregate([
      { $match: query },
      {
        $group: {
          _id: null,
          total_amount: { $sum: "$amount" },
          total_cost: { $sum: "$totalCost" },
          count: { $sum: 1 },
        },
      },
    ]);

    // Get breakdown by source
    const bySource = await UsageRecord.aggregate([
      { $match: query },
      {
        $group: {
          _id: "$source",
          amount: { $sum: "$amount" },
          cost: { $sum: "$totalCost" },
          count: { $sum: 1 },
        },
      },
      { $sort: { amount: -1 } },
    ]);

    return {
      success: true,
      summary: summary[0] || { total_amount: 0, total_cost: 0, count: 0 },
      by_source: bySource,
    };
  } catch (error) {
    console.error("Error getting user usage summary:", error);
    return { success: false, error: error.message };
  }
}

/**
 * Get usage summary for company
 */
export async function getCompanyUsageSummary(companyId, options = {}) {
  await connectToDatabase();

  try {
    const { startDate = null, endDate = null, metric = "tokens" } = options;

    // Build query
    const query = { company_id: companyId };
    if (metric) query.metric = metric;

    if (startDate || endDate) {
      query.createdAt = {};
      if (startDate) query.createdAt.$gte = new Date(startDate);
      if (endDate) query.createdAt.$lte = new Date(endDate);
    } else {
      // Default to current month
      const now = new Date();
      const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
      query.createdAt = { $gte: monthStart };
    }

    // Aggregate total usage
    const summary = await UsageRecord.aggregate([
      { $match: query },
      {
        $group: {
          _id: null,
          total_amount: { $sum: "$amount" },
          total_cost: { $sum: "$totalCost" },
          count: { $sum: 1 },
        },
      },
    ]);

    // Get breakdown by user
    const byUser = await UsageRecord.aggregate([
      { $match: query },
      {
        $group: {
          _id: "$userId",
          amount: { $sum: "$amount" },
          cost: { $sum: "$totalCost" },
          count: { $sum: 1 },
        },
      },
      { $sort: { amount: -1 } },
      { $limit: 10 },
    ]);

    // Populate user info
    const userIds = byUser.map((item) => item._id);
    const users = await User.find({ _id: { $in: userIds } }).select("name email role");
    const userMap = {};
    users.forEach((user) => {
      userMap[user._id.toString()] = user;
    });

    const byUserWithInfo = byUser.map((item) => ({
      user: userMap[item._id.toString()] || { _id: item._id, name: "Unknown" },
      amount: item.amount,
      cost: item.cost,
      count: item.count,
    }));

    // Get breakdown by source
    const bySource = await UsageRecord.aggregate([
      { $match: query },
      {
        $group: {
          _id: "$source",
          amount: { $sum: "$amount" },
          cost: { $sum: "$totalCost" },
          count: { $sum: 1 },
        },
      },
      { $sort: { amount: -1 } },
    ]);

    return {
      success: true,
      summary: summary[0] || { total_amount: 0, total_cost: 0, count: 0 },
      by_user: byUserWithInfo,
      by_source: bySource,
    };
  } catch (error) {
    console.error("Error getting company usage summary:", error);
    return { success: false, error: error.message };
  }
}

/**
 * Get detailed usage records
 */
export async function getUsageRecords(filters = {}, options = {}) {
  await connectToDatabase();

  try {
    const {
      userId = null,
      companyId = null,
      metric = null,
      source = null,
      startDate = null,
      endDate = null,
    } = filters;

    const { limit = 50, skip = 0, sort = { createdAt: -1 } } = options;

    // Build query
    const query = {};
    if (userId) query.userId = userId;
    if (companyId) query.company_id = companyId;
    if (metric) query.metric = metric;
    if (source) query.source = source;

    if (startDate || endDate) {
      query.createdAt = {};
      if (startDate) query.createdAt.$gte = new Date(startDate);
      if (endDate) query.createdAt.$lte = new Date(endDate);
    }

    const [records, total] = await Promise.all([
      UsageRecord.find(query)
        .populate("userId", "name email role")
        .sort(sort)
        .limit(limit)
        .skip(skip)
        .lean(),
      UsageRecord.countDocuments(query),
    ]);

    return {
      success: true,
      records,
      total,
      page: Math.floor(skip / limit) + 1,
      pages: Math.ceil(total / limit),
    };
  } catch (error) {
    console.error("Error getting usage records:", error);
    return { success: false, error: error.message };
  }
}

/**
 * Get usage trends (daily aggregation)
 */
export async function getUsageTrends(companyId = null, days = 30) {
  await connectToDatabase();

  try {
    const startDate = new Date();
    startDate.setDate(startDate.getDate() - days);

    const query = {
      createdAt: { $gte: startDate },
    };

    if (companyId) {
      query.company_id = companyId;
    }

    const trends = await UsageRecord.aggregate([
      { $match: query },
      {
        $group: {
          _id: {
            year: { $year: "$createdAt" },
            month: { $month: "$createdAt" },
            day: { $dayOfMonth: "$createdAt" },
          },
          total_amount: { $sum: "$amount" },
          total_cost: { $sum: "$totalCost" },
          count: { $sum: 1 },
        },
      },
      {
        $sort: { "_id.year": 1, "_id.month": 1, "_id.day": 1 },
      },
      {
        $project: {
          _id: 0,
          date: {
            $dateFromParts: {
              year: "$_id.year",
              month: "$_id.month",
              day: "$_id.day",
            },
          },
          amount: "$total_amount",
          cost: "$total_cost",
          count: "$count",
        },
      },
    ]);

    return {
      success: true,
      trends,
      period: {
        start: startDate,
        end: new Date(),
        days,
      },
    };
  } catch (error) {
    console.error("Error getting usage trends:", error);
    return { success: false, error: error.message };
  }
}

/**
 * Estimate token cost before consumption
 */
export function estimateTokenCost(amount, unitCost = 0.001) {
  return {
    tokens: amount,
    cost: amount * unitCost,
    formatted_cost: `$${(amount * unitCost).toFixed(4)}`,
  };
}

/**
 * Get top consumers in a company
 */
export async function getTopConsumers(companyId, options = {}) {
  await connectToDatabase();

  try {
    const { limit = 10, startDate = null, endDate = null } = options;

    const query = { company_id: companyId };

    if (startDate || endDate) {
      query.createdAt = {};
      if (startDate) query.createdAt.$gte = new Date(startDate);
      if (endDate) query.createdAt.$lte = new Date(endDate);
    }

    const topConsumers = await UsageRecord.aggregate([
      { $match: query },
      {
        $group: {
          _id: "$userId",
          total_tokens: { $sum: "$amount" },
          total_cost: { $sum: "$totalCost" },
          usage_count: { $sum: 1 },
        },
      },
      { $sort: { total_tokens: -1 } },
      { $limit: limit },
    ]);

    // Populate user info
    const userIds = topConsumers.map((item) => item._id);
    const users = await User.find({ _id: { $in: userIds } }).select(
      "name email role"
    );
    const userMap = {};
    users.forEach((user) => {
      userMap[user._id.toString()] = user;
    });

    const consumersWithInfo = topConsumers.map((item) => ({
      user: userMap[item._id.toString()] || { _id: item._id, name: "Unknown" },
      total_tokens: item.total_tokens,
      total_cost: item.total_cost,
      usage_count: item.usage_count,
    }));

    return {
      success: true,
      top_consumers: consumersWithInfo,
    };
  } catch (error) {
    console.error("Error getting top consumers:", error);
    return { success: false, error: error.message };
  }
}

export default {
  canConsumeTokens,
  recordUsageAndDeduct,
  getUserUsageSummary,
  getCompanyUsageSummary,
  getUsageRecords,
  getUsageTrends,
  estimateTokenCost,
  getTopConsumers,
};
