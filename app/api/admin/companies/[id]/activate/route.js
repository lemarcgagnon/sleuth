// app/api/admin/companies/[id]/activate/route.js
import { NextResponse } from "next/server";
import { connectToDatabase } from "@/lib/db/mongoose";
import {
  requireAdmin,
  unauthorizedResponse,
  forbiddenResponse,
} from "@/lib/auth/middleware";
import { activateCompany } from "@/lib/company/management";
import {
  isValidObjectId,
  apiRateLimiter,
  getClientIdentifier,
} from "@/lib/security";

/**
 * PATCH /api/admin/companies/[id]/activate
 * Activate a suspended company (admin only)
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

    await connectToDatabase();

    const result = await activateCompany(id);

    if (!result.success) {
      return NextResponse.json(
        { error: result.error },
        { status: result.error === "Company not found" ? 404 : 400 }
      );
    }

    return NextResponse.json({
      message: "Company activated successfully",
      company: result.company,
    });
  } catch (error) {
    if (error.message === "Authentication required") {
      return unauthorizedResponse();
    }
    if (error.message === "Admin access required") {
      return forbiddenResponse();
    }

    console.error("PATCH /api/admin/companies/[id]/activate error:", error);
    return NextResponse.json(
      { error: "Failed to activate company" },
      { status: 500 }
    );
  }
}
