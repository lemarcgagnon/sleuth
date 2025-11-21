// app/api/billing/invoices/route.js
import { NextResponse } from "next/server";
import { connectToDatabase } from "@/lib/db/mongoose";
import Invoice from "@/models/Invoice";
import {
  requireAuth,
  unauthorizedResponse,
} from "@/lib/auth/middleware";
import {
  apiRateLimiter,
  getClientIdentifier,
} from "@/lib/security";

/**
 * GET /api/billing/invoices
 * List user's invoices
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

    const { searchParams } = new URL(request.url);
    const limit = parseInt(searchParams.get("limit") || "10");
    const page = parseInt(searchParams.get("page") || "1");
    const status = searchParams.get("status");

    await connectToDatabase();

    // Build query
    const query = { userId: user.userId };
    if (status) {
      query.status = status;
    }

    // Get invoices
    const invoices = await Invoice.find(query)
      .sort({ createdAt: -1 })
      .limit(limit)
      .skip((page - 1) * limit)
      .lean();

    // Get total count
    const total = await Invoice.countDocuments(query);

    return NextResponse.json({
      invoices,
      pagination: {
        total,
        page,
        limit,
        pages: Math.ceil(total / limit),
      },
    });
  } catch (error) {
    if (error.message === "Authentication required") {
      return unauthorizedResponse();
    }

    console.error("GET /api/billing/invoices error:", error);
    return NextResponse.json(
      { error: "Failed to fetch invoices" },
      { status: 500 }
    );
  }
}
