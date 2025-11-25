// app/api/admin/companies/[id]/route.js
import { NextResponse } from "next/server";
import { connectToDatabase } from "@/lib/db/mongoose";
import {
  requireAdmin,
  unauthorizedResponse,
  forbiddenResponse,
} from "@/lib/auth/middleware";
import {
  getCompanyDetails,
  updateCompany,
  deleteCompany,
} from "@/lib/company/management";
import {
  sanitizeInput,
  isValidObjectId,
  apiRateLimiter,
  getClientIdentifier,
} from "@/lib/security";

/**
 * GET /api/admin/companies/[id]
 * Get company details (admin only)
 */
export async function GET(request, { params }) {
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

    const result = await getCompanyDetails(id);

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
    if (error.message === "Admin access required") {
      return forbiddenResponse();
    }

    console.error("GET /api/admin/companies/[id] error:", error);
    return NextResponse.json(
      { error: "Failed to fetch company" },
      { status: 500 }
    );
  }
}

/**
 * PUT /api/admin/companies/[id]
 * Update company (admin only)
 */
export async function PUT(request, { params }) {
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
    const { name, description, plan, status, settings, billing, contact } = body;

    // Validate plan if provided
    if (plan && !["free", "starter", "pro", "enterprise"].includes(plan)) {
      return NextResponse.json(
        { error: "Invalid plan" },
        { status: 400 }
      );
    }

    // Validate status if provided
    if (status && !["active", "suspended", "deleted", "trial"].includes(status)) {
      return NextResponse.json(
        { error: "Invalid status" },
        { status: 400 }
      );
    }

    // Build updates object
    const updates = {};
    if (name !== undefined) updates.name = sanitizeInput(name);
    if (description !== undefined) updates.description = sanitizeInput(description);
    if (plan !== undefined) updates.plan = plan;
    if (status !== undefined) updates.status = status;
    if (settings !== undefined) updates.settings = settings;
    if (billing !== undefined) updates.billing = billing;
    if (contact !== undefined) updates.contact = contact;

    await connectToDatabase();

    const result = await updateCompany(id, updates, user.userId);

    if (!result.success) {
      return NextResponse.json(
        { error: result.error },
        { status: result.error === "Company not found" ? 404 : 400 }
      );
    }

    return NextResponse.json({
      message: "Company updated successfully",
      company: result.company,
    });
  } catch (error) {
    if (error.message === "Authentication required") {
      return unauthorizedResponse();
    }
    if (error.message === "Admin access required") {
      return forbiddenResponse();
    }

    console.error("PUT /api/admin/companies/[id] error:", error);
    return NextResponse.json(
      { error: "Failed to update company" },
      { status: 500 }
    );
  }
}

/**
 * DELETE /api/admin/companies/[id]
 * Soft delete company (admin only)
 */
export async function DELETE(request, { params }) {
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

    const result = await deleteCompany(id, user.userId);

    if (!result.success) {
      return NextResponse.json(
        { error: result.error },
        { status: result.error === "Company not found" ? 404 : 400 }
      );
    }

    return NextResponse.json({
      message: "Company deleted successfully",
    });
  } catch (error) {
    if (error.message === "Authentication required") {
      return unauthorizedResponse();
    }
    if (error.message === "Admin access required") {
      return forbiddenResponse();
    }

    console.error("DELETE /api/admin/companies/[id] error:", error);
    return NextResponse.json(
      { error: "Failed to delete company" },
      { status: 500 }
    );
  }
}
