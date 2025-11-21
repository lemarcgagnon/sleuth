// app/api/admin/companies/[id]/suspend/route.js
import { NextResponse } from "next/server";
import { connectToDatabase } from "@/lib/db/mongoose";
import {
  requireAdmin,
  unauthorizedResponse,
  forbiddenResponse,
} from "@/lib/auth/middleware";
import { suspendCompany } from "@/lib/company/management";
import {
  isValidObjectId,
  sanitizeInput,
  apiRateLimiter,
  getClientIdentifier,
} from "@/lib/security";

/**
 * PATCH /api/admin/companies/[id]/suspend
 * Suspend a company (admin only)
 */
export async function PATCH(request, { params }) {
  try {
    const user = await requireAdmin(request);

    // Rate limiting
    const clientId = getClientIdentifier(request);
    const rateLimitResult = apiRateLimiter.check(clientId);
    if (!rateLimitResult.allowed) {
      return NextResponse.json({ error: "Too many requests" }, { status: 429 });
    }

    const { id } = params;

    // Validate ObjectId
    if (!isValidObjectId(id)) {
      return NextResponse.json(
        { error: "Invalid company ID" },
        { status: 400 }
      );
    }

    const body = await request.json();
    const { reason } = body;

    if (!reason || reason.trim().length === 0) {
      return NextResponse.json(
        { error: "Suspension reason is required" },
        { status: 400 }
      );
    }

    await connectToDatabase();

    const result = await suspendCompany(id, user.userId, sanitizeInput(reason));

    if (!result.success) {
      return NextResponse.json(
        { error: result.error },
        { status: result.error === "Company not found" ? 404 : 400 }
      );
    }

    return NextResponse.json({
      message: "Company suspended successfully",
      company: result.company,
    });
  } catch (error) {
    if (error.message === "Authentication required") {
      return unauthorizedResponse();
    }
    if (error.message === "Admin access required") {
      return forbiddenResponse();
    }

    console.error("PATCH /api/admin/companies/[id]/suspend error:", error);
    return NextResponse.json(
      { error: "Failed to suspend company" },
      { status: 500 }
    );
  }
}
