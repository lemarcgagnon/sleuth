// app/api/company/route.js
import { NextResponse } from "next/server";
import { connectToDatabase } from "@/lib/db/mongoose";
import {
  requireManager,
  unauthorizedResponse,
  forbiddenResponse,
} from "@/lib/auth/middleware";
import { getCompanyDetails, updateCompanySettings } from "@/lib/company/management";
import { getCompanyCreditBalance } from "@/lib/billing/company-credits";
import {
  sanitizeInput,
  apiRateLimiter,
  getClientIdentifier,
} from "@/lib/security";

/**
 * GET /api/company
 * Get current user's company details (manager/admin)
 */
export async function GET(request) {
  try {
    const user = await requireManager(request);

    // Rate limiting
    const clientId = getClientIdentifier(request);
    const rateLimitResult = apiRateLimiter.check(clientId);
    if (!rateLimitResult.allowed) {
      return NextResponse.json({ error: "Too many requests" }, { status: 429 });
    }

    await connectToDatabase();

    // Get user's company ID
    const companyId = user.companyId;
    if (!companyId) {
      return NextResponse.json(
        { error: "User does not belong to a company" },
        { status: 400 }
      );
    }

    // Get company details
    const result = await getCompanyDetails(companyId);

    if (!result.success) {
      return NextResponse.json(
        { error: result.error },
        { status: result.error === "Company not found" ? 404 : 400 }
      );
    }

    return NextResponse.json(result.details);
  } catch (error) {
    if (error.message === "Authentication required") {
      return unauthorizedResponse();
    }
    if (error.message === "Manager access required") {
      return forbiddenResponse();
    }

    console.error("GET /api/company error:", error);
    return NextResponse.json(
      { error: "Failed to fetch company details" },
      { status: 500 }
    );
  }
}

/**
 * PUT /api/company
 * Update current user's company settings (manager only)
 */
export async function PUT(request) {
  try {
    const user = await requireManager(request);

    // Rate limiting
    const clientId = getClientIdentifier(request);
    const rateLimitResult = apiRateLimiter.check(clientId);
    if (!rateLimitResult.allowed) {
      return NextResponse.json({ error: "Too many requests" }, { status: 429 });
    }

    const companyId = user.companyId;
    if (!companyId) {
      return NextResponse.json(
        { error: "User does not belong to a company" },
        { status: 400 }
      );
    }

    // Managers can only update their own company
    if (user.role !== "admin" && user.companyId !== companyId) {
      return forbiddenResponse("Cannot update other company's settings");
    }

    const body = await request.json();
    const { settings, contact } = body;

    // Managers can only update certain settings, not plan/status
    const allowedSettings = {};
    if (settings) {
      // Only allow updating specific settings
      if (settings.allowUserSignup !== undefined) {
        allowedSettings.allowUserSignup = settings.allowUserSignup;
      }
      if (settings.requireApproval !== undefined) {
        allowedSettings.requireApproval = settings.requireApproval;
      }
      if (settings.allowUserPurchaseCredits !== undefined) {
        allowedSettings.allowUserPurchaseCredits = settings.allowUserPurchaseCredits;
      }
    }

    await connectToDatabase();

    const updates = {};
    if (Object.keys(allowedSettings).length > 0) {
      updates.settings = allowedSettings;
    }
    if (contact) {
      updates.contact = {
        primaryEmail: contact.primaryEmail ? sanitizeInput(contact.primaryEmail) : undefined,
        phone: contact.phone ? sanitizeInput(contact.phone) : undefined,
        website: contact.website ? sanitizeInput(contact.website) : undefined,
      };
    }

    if (Object.keys(updates).length === 0) {
      return NextResponse.json(
        { error: "No valid updates provided" },
        { status: 400 }
      );
    }

    const result = await updateCompanySettings(companyId, updates, user.userId);

    if (!result.success) {
      return NextResponse.json(
        { error: result.error },
        { status: 400 }
      );
    }

    return NextResponse.json({
      message: "Company settings updated successfully",
      company: result.company,
    });
  } catch (error) {
    if (error.message === "Authentication required") {
      return unauthorizedResponse();
    }
    if (error.message === "Manager access required") {
      return forbiddenResponse();
    }

    console.error("PUT /api/company error:", error);
    return NextResponse.json(
      { error: "Failed to update company settings" },
      { status: 500 }
    );
  }
}
