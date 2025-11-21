// app/api/me/company/route.js
import { NextResponse } from "next/server";
import { connectToDatabase } from "@/lib/db/mongoose";
import {
  requireAuth,
  unauthorizedResponse,
} from "@/lib/auth/middleware";
import User from "@/models/User";
import Company from "@/models/Company";
import { getCompanyCreditBalance } from "@/lib/billing/company-credits";
import {
  apiRateLimiter,
  getClientIdentifier,
} from "@/lib/security";

/**
 * GET /api/me/company
 * Get current user's company information (read-only)
 */
export async function GET(request) {
  try {
    const user = await requireAuth(request);

    // Rate limiting
    const clientId = getClientIdentifier(request);
    const rateLimitResult = apiRateLimiter.check(clientId);
    if (!rateLimitResult.allowed) {
      return NextResponse.json({ error: "Too many requests" }, { status: 429 });
    }

    await connectToDatabase();

    // Get user's company
    const userDoc = await User.findById(user.userId).select("company_id role");
    if (!userDoc) {
      return NextResponse.json(
        { error: "User not found" },
        { status: 404 }
      );
    }

    if (!userDoc.company_id) {
      return NextResponse.json({
        has_company: false,
        message: "User does not belong to a company",
      });
    }

    // Get company details
    const company = await Company.findById(userDoc.company_id)
      .select("name slug description status plan settings contact stats createdAt")
      .lean();

    if (!company) {
      return NextResponse.json(
        { error: "Company not found" },
        { status: 404 }
      );
    }

    // Get company credits
    const creditsResult = await getCompanyCreditBalance(userDoc.company_id);

    const response = {
      has_company: true,
      company: {
        id: company._id,
        name: company.name,
        slug: company.slug,
        description: company.description,
        status: company.status,
        plan: company.plan,
        contact: company.contact,
        stats: {
          totalUsers: company.stats?.totalUsers || 0,
          activeUsers: company.stats?.activeUsers || 0,
          totalMessages: company.stats?.totalMessages || 0,
          totalTokensUsed: company.stats?.totalTokensUsed || 0,
        },
        createdAt: company.createdAt,
      },
      credits: creditsResult.success
        ? {
            remaining: creditsResult.balance.remaining,
            status: creditsResult.balance.status,
          }
        : null,
      user_role: userDoc.role,
      settings: {
        // Only show relevant settings to regular users
        allowUserPurchaseCredits: company.settings?.allowUserPurchaseCredits || false,
      },
    };

    return NextResponse.json(response);
  } catch (error) {
    if (error.message === "Authentication required") {
      return unauthorizedResponse();
    }

    console.error("GET /api/me/company error:", error);
    return NextResponse.json(
      { error: "Failed to fetch company information" },
      { status: 500 }
    );
  }
}
