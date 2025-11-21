// app/api/admin/credits/transfer/route.js
import { NextResponse } from "next/server";
import { connectToDatabase } from "@/lib/db/mongoose";
import {
  requireAdmin,
  unauthorizedResponse,
  forbiddenResponse,
} from "@/lib/auth/middleware";
import { transferCredits } from "@/lib/billing/company-credits";
import {
  isValidObjectId,
  sanitizeInput,
  apiRateLimiter,
  getClientIdentifier,
} from "@/lib/security";

/**
 * POST /api/admin/credits/transfer
 * Transfer credits between companies (admin only)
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
    const { from_company_id, to_company_id, amount, reason } = body;

    // Validate company IDs
    if (!from_company_id || !isValidObjectId(from_company_id)) {
      return NextResponse.json(
        { error: "Invalid source company ID" },
        { status: 400 }
      );
    }

    if (!to_company_id || !isValidObjectId(to_company_id)) {
      return NextResponse.json(
        { error: "Invalid destination company ID" },
        { status: 400 }
      );
    }

    if (from_company_id === to_company_id) {
      return NextResponse.json(
        { error: "Cannot transfer to the same company" },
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

    // Validate reason
    if (!reason || reason.trim().length === 0) {
      return NextResponse.json(
        { error: "Reason for transfer is required" },
        { status: 400 }
      );
    }

    await connectToDatabase();

    const result = await transferCredits(
      from_company_id,
      to_company_id,
      amount,
      user.userId,
      sanitizeInput(reason)
    );

    if (!result.success) {
      return NextResponse.json(
        { error: result.error },
        { status: result.available !== undefined ? 402 : 400 }
      );
    }

    return NextResponse.json({
      message: `Transferred ${amount} credits successfully`,
      transfer: {
        from: result.from,
        to: result.to,
        amount: result.transferred,
      },
    });
  } catch (error) {
    if (error.message === "Authentication required") {
      return unauthorizedResponse();
    }
    if (error.message === "Admin access required") {
      return forbiddenResponse();
    }

    console.error("POST /api/admin/credits/transfer error:", error);
    return NextResponse.json(
      { error: "Failed to transfer credits" },
      { status: 500 }
    );
  }
}
