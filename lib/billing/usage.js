// lib/billing/usage.js
/**
 * Usage tracking utilities
 * Record and aggregate usage for metered billing
 */

import { connectToDatabase } from "@/lib/db/mongoose";
import UsageRecord from "@/models/UsageRecord";
import User from "@/models/User";
import UserSubscription from "@/models/UserSubscription";

/**
 * Record usage for a user
 *
 * @param {string|ObjectId} userId - User ID
 * @param {string} metric - Metric name (e.g., "tokens", "api_calls", "storage_gb")
 * @param {number} amount - Amount of usage
 * @param {string} source - Source of usage (e.g., "llm_api", "file_upload")
 * @param {Object} options - Additional options
 * @returns {Promise<Object>} Result with success status
 *
 * @example
 * await recordUsage(userId, "tokens", 1500, "llm_api", {
 *   sourceId: conversationId,
 *   metadata: { model: "grok-2", endpoint: "/api/chat" }
 * });
 */
export async function recordUsage(userId, metric, amount, source, options = {}) {
  try {
    // Validate inputs
    if (!userId) {
      throw new Error("userId is required");
    }

    if (!metric || typeof metric !== "string") {
      throw new Error("metric must be a non-empty string");
    }

    if (typeof amount !== "number" || amount < 0) {
      throw new Error("amount must be a non-negative number");
    }

    if (!source || typeof source !== "string") {
      throw new Error("source must be a non-empty string");
    }

    await connectToDatabase();

    // Get user's current subscription
    const subscription = await UserSubscription.findOne({
      userId,
      status: { $in: ["active", "trialing"] },
    }).sort({ createdAt: -1 });

    // Calculate period dates
    const now = new Date();
    const periodStart = options.periodStart || now;
    const periodEnd = options.periodEnd || now;

    // Calculate cost if unit cost is provided
    let totalCost = null;
    if (options.unitCost !== undefined) {
      totalCost = amount * options.unitCost;
    }

    // Create usage record
    const usageRecord = await UsageRecord.create({
      userId,
      subscriptionId: subscription?._id,
      metric,
      amount,
      unit: options.unit || "count",
      periodStart,
      periodEnd,
      source,
      sourceId: options.sourceId,
      unitCost: options.unitCost,
      totalCost,
      currency: options.currency || "USD",
      metadata: options.metadata || {},
      billed: false,
    });

    // Update user's total usage if tracking tokens
    if (metric === "tokens") {
      await User.findByIdAndUpdate(userId, {
        $inc: {
          totalTokensUsed: amount,
          totalSpent: totalCost || 0,
        },
      });
    }

    return {
      success: true,
      usageRecord,
    };
  } catch (error) {
    console.error("Usage: Failed to record usage:", error.message);
    return {
      success: false,
      error: error.message,
    };
  }
}

/**
 * Get usage summary for a user in a specific period
 *
 * @param {string|ObjectId} userId - User ID
 * @param {Date} startDate - Period start date
 * @param {Date} endDate - Period end date
 * @param {string} metric - Optional metric filter
 * @returns {Promise<Object>} Usage summary
 */
export async function getUserUsageSummary(userId, startDate, endDate, metric = null) {
  try {
    await connectToDatabase();

    const usage = await UsageRecord.getUserUsageForPeriod(
      userId,
      startDate,
      endDate,
      metric
    );

    // Calculate totals
    const summary = {
      userId,
      periodStart: startDate,
      periodEnd: endDate,
      metrics: usage,
      totalCost: usage.reduce((sum, m) => sum + (m.totalCost || 0), 0),
      totalRecords: usage.reduce((sum, m) => sum + m.count, 0),
    };

    return {
      success: true,
      summary,
    };
  } catch (error) {
    console.error("Usage: Failed to get usage summary:", error.message);
    return {
      success: false,
      error: error.message,
    };
  }
}

/**
 * Get current billing period usage
 *
 * @param {string|ObjectId} userId - User ID
 * @returns {Promise<Object>} Current period usage
 */
export async function getCurrentPeriodUsage(userId) {
  try {
    await connectToDatabase();

    // Get user's active subscription
    const subscription = await UserSubscription.findOne({
      userId,
      status: { $in: ["active", "trialing"] },
    }).sort({ createdAt: -1 });

    if (!subscription) {
      return {
        success: false,
        error: "No active subscription found",
      };
    }

    // Get usage for current period
    const result = await getUserUsageSummary(
      userId,
      subscription.currentPeriodStart,
      subscription.currentPeriodEnd
    );

    return result;
  } catch (error) {
    console.error("Usage: Failed to get current period usage:", error.message);
    return {
      success: false,
      error: error.message,
    };
  }
}

/**
 * Check if user has exceeded usage limits
 *
 * @param {string|ObjectId} userId - User ID
 * @param {string} metric - Metric to check
 * @returns {Promise<Object>} Limit check result
 */
export async function checkUsageLimits(userId, metric) {
  try {
    await connectToDatabase();

    // Get user with subscription plan
    const user = await User.findById(userId).populate({
      path: "subscription",
    });

    if (!user) {
      return {
        success: false,
        error: "User not found",
      };
    }

    // Get user's plan limits
    const limits = user.getPlanLimits();
    const limit = limits[metric];

    if (limit === undefined || limit === -1) {
      // No limit or unlimited
      return {
        success: true,
        exceeded: false,
        limit: limit === -1 ? "unlimited" : null,
      };
    }

    // Get current period usage for this metric
    const subscription = await UserSubscription.findOne({
      userId,
      status: { $in: ["active", "trialing"] },
    }).sort({ createdAt: -1 });

    if (!subscription) {
      return {
        success: false,
        error: "No active subscription found",
      };
    }

    const usageResult = await getUserUsageSummary(
      userId,
      subscription.currentPeriodStart,
      subscription.currentPeriodEnd,
      metric
    );

    if (!usageResult.success) {
      return usageResult;
    }

    const metricUsage = usageResult.summary.metrics.find(
      (m) => m.metric === metric
    );
    const currentUsage = metricUsage?.totalAmount || 0;

    return {
      success: true,
      exceeded: currentUsage >= limit,
      currentUsage,
      limit,
      remaining: Math.max(0, limit - currentUsage),
      percentageUsed: (currentUsage / limit) * 100,
    };
  } catch (error) {
    console.error("Usage: Failed to check usage limits:", error.message);
    return {
      success: false,
      error: error.message,
    };
  }
}

/**
 * Get unbilled usage for invoicing
 *
 * @param {string|ObjectId} userId - User ID
 * @returns {Promise<Object>} Unbilled usage records
 */
export async function getUnbilledUsage(userId) {
  try {
    await connectToDatabase();

    const records = await UsageRecord.getUnbilledUsage(userId);

    // Group by metric
    const groupedByMetric = records.reduce((acc, record) => {
      if (!acc[record.metric]) {
        acc[record.metric] = {
          metric: record.metric,
          totalAmount: 0,
          totalCost: 0,
          records: [],
        };
      }

      acc[record.metric].totalAmount += record.amount;
      acc[record.metric].totalCost += record.totalCost || 0;
      acc[record.metric].records.push(record);

      return acc;
    }, {});

    return {
      success: true,
      unbilledUsage: Object.values(groupedByMetric),
      totalRecords: records.length,
      totalCost: records.reduce((sum, r) => sum + (r.totalCost || 0), 0),
    };
  } catch (error) {
    console.error("Usage: Failed to get unbilled usage:", error.message);
    return {
      success: false,
      error: error.message,
    };
  }
}

/**
 * Mark usage records as billed
 *
 * @param {Array} usageRecordIds - Array of usage record IDs
 * @param {string|ObjectId} invoiceId - Invoice ID
 * @returns {Promise<Object>} Result
 */
export async function markUsageAsBilled(usageRecordIds, invoiceId) {
  try {
    await connectToDatabase();

    await UsageRecord.updateMany(
      { _id: { $in: usageRecordIds } },
      {
        $set: {
          billed: true,
          invoiceId,
        },
      }
    );

    return {
      success: true,
      count: usageRecordIds.length,
    };
  } catch (error) {
    console.error("Usage: Failed to mark usage as billed:", error.message);
    return {
      success: false,
      error: error.message,
    };
  }
}

/**
 * Aggregate usage by source
 *
 * @param {string|ObjectId} userId - User ID
 * @param {Date} startDate - Start date
 * @param {Date} endDate - End date
 * @returns {Promise<Object>} Usage by source
 */
export async function getUsageBySource(userId, startDate, endDate) {
  try {
    await connectToDatabase();

    const usage = await UsageRecord.aggregate([
      {
        $match: {
          userId: userId,
          createdAt: {
            $gte: startDate,
            $lte: endDate,
          },
        },
      },
      {
        $group: {
          _id: {
            source: "$source",
            metric: "$metric",
          },
          totalAmount: { $sum: "$amount" },
          totalCost: { $sum: "$totalCost" },
          count: { $sum: 1 },
        },
      },
      {
        $sort: { totalCost: -1 },
      },
    ]);

    return {
      success: true,
      usage,
    };
  } catch (error) {
    console.error("Usage: Failed to get usage by source:", error.message);
    return {
      success: false,
      error: error.message,
    };
  }
}

export default {
  recordUsage,
  getUserUsageSummary,
  getCurrentPeriodUsage,
  checkUsageLimits,
  getUnbilledUsage,
  markUsageAsBilled,
  getUsageBySource,
};
