// app/api/company/credits/purchase/route.js
import { NextResponse } from "next/server";
import { connectToDatabase } from "@/lib/db/mongoose";
import {
  requireManager,
  unauthorizedResponse,
  forbiddenResponse,
} from "@/lib/auth/middleware";
import { purchaseCompanyCredits } from "@/lib/billing/company-credits";
import {
  apiRateLimiter,
  getClientIdentifier,
} from "@/lib/security";

/**
 * POST /api/company/credits/purchase
 * Purchase credits for company (manager/admin)
 */
export async function POST(request) {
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

    const body = await request.json();
    const { amount, payment_method_id } = body;

    // Validate amount
    if (!amount || typeof amount !== "number" || amount <= 0) {
      return NextResponse.json(
        { error: "Amount must be a positive number" },
        { status: 400 }
      );
    }

    // Minimum purchase
    if (amount < 1000) {
      return NextResponse.json(
        { error: "Minimum purchase is 1,000 credits" },
        { status: 400 }
      );
    }

    // Maximum purchase
    if (amount > 10000000) {
      return NextResponse.json(
        { error: "Maximum purchase is 10,000,000 credits" },
        { status: 400 }
      );
    }

    // Validate payment method (in production, this would verify Stripe payment method)
    if (!payment_method_id) {
      return NextResponse.json(
        { error: "Payment method is required" },
        { status: 400 }
      );
    }

    await connectToDatabase();

    const result = await purchaseCompanyCredits(
      companyId,
      amount,
      payment_method_id,
      user.userId
    );

    if (!result.success) {
      return NextResponse.json(
        { error: result.error },
        { status: 400 }
      );
    }

    return NextResponse.json({
      message: `Successfully purchased ${amount} credits`,
      purchase: {
        amount: result.purchased,
        cost: result.cost,
        remaining_credits: result.remaining,
      },
    });
  } catch (error) {
    if (error.message === "Authentication required") {
      return unauthorizedResponse();
    }
    if (error.message === "Manager access required") {
      return forbiddenResponse();
    }

    console.error("POST /api/company/credits/purchase error:", error);
    return NextResponse.json(
      { error: "Failed to purchase credits" },
      { status: 500 }
    );
  }
}
