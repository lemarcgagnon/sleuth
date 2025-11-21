// app/api/admin/credits/grant/route.js
import { NextResponse } from "next/server";
import { connectToDatabase } from "@/lib/db/mongoose";
import {
  requireAdmin,
  unauthorizedResponse,
  forbiddenResponse,
} from "@/lib/auth/middleware";
import { grantCompanyCredits } from "@/lib/billing/company-credits";
import {
  isValidObjectId,
  sanitizeInput,
  apiRateLimiter,
  getClientIdentifier,
} from "@/lib/security";

/**
 * POST /api/admin/credits/grant
 * Grant credits to a company (admin only)
 */
export async function POST(request) {
  try {
    const user = await requireAdmin(request);

    // Rate limiting
    const clientId = getClientIdentifier(request);
    const rateLimitResult = apiRateLimiter.check(clientId);
    if (!rateLimitResult.allowed) {
      return NextResponse.json({ error: "Too many requests" }, { status: 429 });
    }

    const body = await request.json();
    const { company_id, amount, reason } = body;

    // Validate company_id
    if (!company_id || !isValidObjectId(company_id)) {
      return NextResponse.json(
        { error: "Invalid company ID" },
        { status: 400 }
      );
    }

    // Validate amount
    if (!amount || typeof amount !== "number" || amount <= 0) {
      return NextResponse.json(
        { error: "Amount must be a positive number" },
        { status: 400 }
      );
    }

    if (amount > 10000000) {
      return NextResponse.json(
        { error: "Amount cannot exceed 10,000,000 credits" },
        { status: 400 }
      );
    }

    // Validate reason
    if (!reason || reason.trim().length === 0) {
      return NextResponse.json(
        { error: "Reason for granting credits is required" },
        { status: 400 }
      );
    }

    await connectToDatabase();

    const result = await grantCompanyCredits(
      company_id,
      amount,
      user.userId,
      sanitizeInput(reason)
    );

    if (!result.success) {
      return NextResponse.json(
        { error: result.error },
        { status: 400 }
      );
    }

    return NextResponse.json({
      message: `Granted ${amount} credits successfully`,
      company_id,
      amount,
      remaining: result.remaining,
    });
  } catch (error) {
    if (error.message === "Authentication required") {
      return unauthorizedResponse();
    }
    if (error.message === "Admin access required") {
      return forbiddenResponse();
    }

    console.error("POST /api/admin/credits/grant error:", error);
    return NextResponse.json(
      { error: "Failed to grant credits" },
      { status: 500 }
    );
  }
}
