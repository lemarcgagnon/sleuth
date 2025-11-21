// lib/billing/company-credits.js
import { connectToDatabase } from "@/lib/db/mongoose";
import CompanyCreditAccount from "@/models/CompanyCreditAccount";
import Company from "@/models/Company";
import Transaction from "@/models/Transaction";
import { logSecurityEvent } from "@/lib/security/logger";

/**
 * Get company credit account (creates if doesn't exist)
 */
export async function getCompanyCredits(companyId) {
  await connectToDatabase();

  try {
    let account = await CompanyCreditAccount.findOne({ company_id: companyId });

    if (!account) {
      // Create account with initial free credits based on plan
      const company = await Company.findById(companyId);
      const initialCredits = company?.plan === "free" ? 1000 : 0;

      account = await CompanyCreditAccount.create({
        company_id: companyId,
        total_credits: initialCredits,
        remaining_credits: initialCredits,
        lifetime_granted: initialCredits > 0 ? initialCredits : 0,
        last_granted_date: initialCredits > 0 ? new Date() : undefined,
      });
    }

    return { success: true, account };
  } catch (error) {
    console.error("Error getting company credits:", error);
    return { success: false, error: error.message };
  }
}

/**
 * Check if company has enough credits
 */
export async function checkCompanyHasCredits(companyId, amount) {
  await connectToDatabase();

  try {
    const result = await getCompanyCredits(companyId);
    if (!result.success) {
      return { hasCredits: false, error: result.error };
    }

    const hasEnough = result.account.hasCredits(amount);

    return {
      hasCredits: hasEnough,
      available: result.account.remaining_credits,
      required: amount,
      deficit: hasEnough ? 0 : amount - result.account.remaining_credits,
    };
  } catch (error) {
    console.error("Error checking company credits:", error);
    return { hasCredits: false, error: error.message };
  }
}

/**
 * Deduct credits from company account
 */
export async function deductCompanyCredits(companyId, amount, description, metadata = {}) {
  await connectToDatabase();

  try {
    const result = await getCompanyCredits(companyId);
    if (!result.success) {
      throw new Error(result.error);
    }

    const account = result.account;

    // Check if enough credits
    if (!account.hasCredits(amount)) {
      logSecurityEvent("INSUFFICIENT_COMPANY_CREDITS", {
        companyId,
        required: amount,
        available: account.remaining_credits,
      });

      return {
        success: false,
        error: "Insufficient credits",
        available: account.remaining_credits,
        required: amount,
      };
    }

    // Deduct credits
    await account.deductCredits(amount);

    // Record transaction
    await Transaction.create({
      userId: metadata.userId || null,
      company_id: companyId,
      type: "debit",
      amount: -amount,
      description,
      category: "usage",
      status: "completed",
      metadata: {
        ...metadata,
        remaining_balance: account.remaining_credits,
      },
    });

    // Check if low balance alerts should be sent
    const alerts = [];
    if (account.shouldSendCriticalAlert()) {
      alerts.push("critical");
      await account.markAlertSent("critical");
    } else if (account.shouldSendLowBalanceAlert()) {
      alerts.push("low");
      await account.markAlertSent("low");
    }

    // Check auto-recharge
    let autoRecharged = false;
    if (account.shouldAutoRecharge()) {
      // Auto-recharge logic would go here
      // For now, just flag it
      alerts.push("auto_recharge_needed");
    }

    return {
      success: true,
      account,
      remaining: account.remaining_credits,
      deducted: amount,
      alerts,
      autoRecharged,
    };
  } catch (error) {
    console.error("Error deducting company credits:", error);
    return { success: false, error: error.message };
  }
}

/**
 * Add credits to company account (purchase or grant)
 */
export async function addCompanyCredits(companyId, amount, source, grantedBy = null, metadata = {}) {
  await connectToDatabase();

  try {
    const result = await getCompanyCredits(companyId);
    if (!result.success) {
      throw new Error(result.error);
    }

    const account = result.account;

    // Add credits
    await account.addCredits(amount, source);

    // Determine transaction type and category
    const transactionType = source === "purchase" ? "credit" : "credit_grant";
    const category = source === "purchase" ? "purchase" : "grant";

    // Record transaction
    await Transaction.create({
      userId: grantedBy,
      company_id: companyId,
      type: transactionType,
      amount: amount,
      description:
        source === "purchase"
          ? `Purchased ${amount} credits`
          : `Granted ${amount} credits`,
      category,
      status: "completed",
      metadata: {
        ...metadata,
        source,
        remaining_balance: account.remaining_credits,
        granted_by: grantedBy,
      },
    });

    logSecurityEvent("COMPANY_CREDITS_ADDED", {
      companyId,
      amount,
      source,
      grantedBy,
      new_balance: account.remaining_credits,
    });

    return {
      success: true,
      account,
      remaining: account.remaining_credits,
      added: amount,
    };
  } catch (error) {
    console.error("Error adding company credits:", error);
    return { success: false, error: error.message };
  }
}

/**
 * Purchase credits for company (using payment provider)
 */
export async function purchaseCompanyCredits(
  companyId,
  amount,
  paymentMethodId,
  purchasedBy,
  metadata = {}
) {
  await connectToDatabase();

  try {
    // Validate amount
    if (amount <= 0) {
      return { success: false, error: "Amount must be positive" };
    }

    // Calculate cost (example: $0.001 per credit)
    const costPerCredit = 0.001;
    const totalCost = amount * costPerCredit;

    // Here you would integrate with Stripe/PayPal to process payment
    // For now, we'll simulate a successful payment

    // Add credits after successful payment
    const result = await addCompanyCredits(companyId, amount, "purchase", purchasedBy, {
      ...metadata,
      payment_method_id: paymentMethodId,
      total_cost: totalCost,
      cost_per_credit: costPerCredit,
    });

    if (!result.success) {
      return result;
    }

    // Update company stats
    await Company.findByIdAndUpdate(companyId, {
      $inc: { "stats.totalSpent": totalCost },
    });

    return {
      success: true,
      account: result.account,
      remaining: result.remaining,
      purchased: amount,
      cost: totalCost,
    };
  } catch (error) {
    console.error("Error purchasing company credits:", error);
    return { success: false, error: error.message };
  }
}

/**
 * Grant free credits to company (admin only)
 */
export async function grantCompanyCredits(companyId, amount, grantedBy, reason, metadata = {}) {
  await connectToDatabase();

  try {
    if (amount <= 0) {
      return { success: false, error: "Amount must be positive" };
    }

    const result = await addCompanyCredits(companyId, amount, "grant", grantedBy, {
      ...metadata,
      reason,
    });

    if (!result.success) {
      return result;
    }

    logSecurityEvent("ADMIN_GRANTED_CREDITS", {
      companyId,
      amount,
      grantedBy,
      reason,
    });

    return result;
  } catch (error) {
    console.error("Error granting company credits:", error);
    return { success: false, error: error.message };
  }
}

/**
 * Transfer credits between companies (admin only)
 */
export async function transferCredits(
  fromCompanyId,
  toCompanyId,
  amount,
  transferredBy,
  reason,
  metadata = {}
) {
  await connectToDatabase();

  try {
    if (amount <= 0) {
      return { success: false, error: "Amount must be positive" };
    }

    // Get both accounts
    const [fromResult, toResult] = await Promise.all([
      getCompanyCredits(fromCompanyId),
      getCompanyCredits(toCompanyId),
    ]);

    if (!fromResult.success || !toResult.success) {
      return { success: false, error: "Failed to get company accounts" };
    }

    const fromAccount = fromResult.account;
    const toAccount = toResult.account;

    // Check source has enough credits
    if (!fromAccount.hasCredits(amount)) {
      return {
        success: false,
        error: "Insufficient credits in source account",
        available: fromAccount.remaining_credits,
      };
    }

    // Perform transfer
    await fromAccount.transferTo(toAccount, amount);

    // Record transactions
    await Transaction.create([
      {
        userId: transferredBy,
        company_id: fromCompanyId,
        type: "transfer_out",
        amount: -amount,
        description: `Transferred ${amount} credits to another company`,
        category: "transfer",
        status: "completed",
        metadata: {
          ...metadata,
          to_company_id: toCompanyId,
          transferred_by: transferredBy,
          reason,
        },
      },
      {
        userId: transferredBy,
        company_id: toCompanyId,
        type: "transfer_in",
        amount: amount,
        description: `Received ${amount} credits from another company`,
        category: "transfer",
        status: "completed",
        metadata: {
          ...metadata,
          from_company_id: fromCompanyId,
          transferred_by: transferredBy,
          reason,
        },
      },
    ]);

    logSecurityEvent("ADMIN_TRANSFERRED_CREDITS", {
      fromCompanyId,
      toCompanyId,
      amount,
      transferredBy,
      reason,
    });

    return {
      success: true,
      from: {
        companyId: fromCompanyId,
        remaining: fromAccount.remaining_credits,
      },
      to: {
        companyId: toCompanyId,
        remaining: toAccount.remaining_credits,
      },
      transferred: amount,
    };
  } catch (error) {
    console.error("Error transferring credits:", error);
    return { success: false, error: error.message };
  }
}

/**
 * Get credit balance for company
 */
export async function getCompanyCreditBalance(companyId) {
  await connectToDatabase();

  try {
    const result = await getCompanyCredits(companyId);
    if (!result.success) {
      return result;
    }

    const account = result.account;

    return {
      success: true,
      balance: {
        remaining: account.remaining_credits,
        total: account.total_credits,
        used: account.total_credits - account.remaining_credits,
        usage_percentage: account.usage_percentage,
        status: account.getBalanceStatus(),
      },
      lifetime: {
        purchased: account.lifetime_purchased,
        granted: account.lifetime_granted,
        used: account.lifetime_used,
      },
      dates: {
        last_purchase: account.last_purchase_date,
        last_used: account.last_used_date,
        last_granted: account.last_granted_date,
      },
    };
  } catch (error) {
    console.error("Error getting company credit balance:", error);
    return { success: false, error: error.message };
  }
}

/**
 * Get credit transaction history for company
 */
export async function getCompanyCreditHistory(companyId, options = {}) {
  await connectToDatabase();

  try {
    const {
      limit = 50,
      skip = 0,
      type = null,
      startDate = null,
      endDate = null,
    } = options;

    const query = { company_id: companyId };

    if (type) {
      query.type = type;
    }

    if (startDate || endDate) {
      query.createdAt = {};
      if (startDate) query.createdAt.$gte = new Date(startDate);
      if (endDate) query.createdAt.$lte = new Date(endDate);
    }

    const [transactions, total] = await Promise.all([
      Transaction.find(query)
        .sort({ createdAt: -1 })
        .limit(limit)
        .skip(skip)
        .lean(),
      Transaction.countDocuments(query),
    ]);

    return {
      success: true,
      transactions,
      total,
      page: Math.floor(skip / limit) + 1,
      pages: Math.ceil(total / limit),
    };
  } catch (error) {
    console.error("Error getting company credit history:", error);
    return { success: false, error: error.message };
  }
}

/**
 * Get low balance companies (admin)
 */
export async function getLowBalanceCompanies(threshold = 5000) {
  await connectToDatabase();

  try {
    const accounts = await CompanyCreditAccount.find({
      remaining_credits: { $lte: threshold },
    })
      .populate("company_id", "name status plan")
      .sort({ remaining_credits: 1 })
      .lean();

    return {
      success: true,
      companies: accounts.map((account) => ({
        company: account.company_id,
        remaining_credits: account.remaining_credits,
        status: account.getBalanceStatus
          ? account.getBalanceStatus()
          : { status: "low" },
        last_used: account.last_used_date,
      })),
      count: accounts.length,
    };
  } catch (error) {
    console.error("Error getting low balance companies:", error);
    return { success: false, error: error.message };
  }
}

/**
 * Configure auto-recharge for company
 */
export async function configureAutoRecharge(
  companyId,
  enabled,
  threshold,
  amount,
  paymentMethodId = null
) {
  await connectToDatabase();

  try {
    const result = await getCompanyCredits(companyId);
    if (!result.success) {
      return result;
    }

    const account = result.account;

    await account.configureAutoRecharge({
      enabled,
      threshold,
      amount,
      payment_method_id: paymentMethodId,
    });

    return {
      success: true,
      auto_recharge: {
        enabled,
        threshold,
        amount,
      },
    };
  } catch (error) {
    console.error("Error configuring auto-recharge:", error);
    return { success: false, error: error.message };
  }
}

/**
 * Reset credits for company (admin only - for testing/special cases)
 */
export async function resetCompanyCredits(companyId, newBalance, resetBy, reason) {
  await connectToDatabase();

  try {
    const result = await getCompanyCredits(companyId);
    if (!result.success) {
      return result;
    }

    const account = result.account;
    const oldBalance = account.remaining_credits;

    await account.resetCredits(newBalance);

    // Record transaction
    await Transaction.create({
      userId: resetBy,
      company_id: companyId,
      type: "adjustment",
      amount: newBalance - oldBalance,
      description: `Credits reset: ${reason}`,
      category: "adjustment",
      status: "completed",
      metadata: {
        old_balance: oldBalance,
        new_balance: newBalance,
        reset_by: resetBy,
        reason,
      },
    });

    logSecurityEvent("ADMIN_RESET_COMPANY_CREDITS", {
      companyId,
      oldBalance,
      newBalance,
      resetBy,
      reason,
    });

    return {
      success: true,
      old_balance: oldBalance,
      new_balance: newBalance,
    };
  } catch (error) {
    console.error("Error resetting company credits:", error);
    return { success: false, error: error.message };
  }
}

export default {
  getCompanyCredits,
  checkCompanyHasCredits,
  deductCompanyCredits,
  addCompanyCredits,
  purchaseCompanyCredits,
  grantCompanyCredits,
  transferCredits,
  getCompanyCreditBalance,
  getCompanyCreditHistory,
  getLowBalanceCompanies,
  configureAutoRecharge,
  resetCompanyCredits,
};
