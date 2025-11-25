// app/api/admin/companies/route.js
import { NextResponse } from "next/server";
import { connectToDatabase } from "@/lib/db/mongoose";
import {
  requireAdmin,
  requireManager,
  unauthorizedResponse,
  forbiddenResponse,
} from "@/lib/auth/middleware";
// import {
//   createCompany,
//   listCompanies,
// } from "@/lib/company/management";
import {
  validateEmail,
  sanitizeInput,
  apiRateLimiter,
  getClientIdentifier,
} from "@/lib/security";

/**
 * GET /api/admin/companies
 * List all companies (admin and manager)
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

    const { searchParams } = new URL(request.url);
    const status = searchParams.get("status");
    const plan = searchParams.get("plan");
    const search = searchParams.get("search");
    const limit = parseInt(searchParams.get("limit") || "50", 10);
    const page = parseInt(searchParams.get("page") || "1", 10);

    // Dynamic import to avoid circular dependencies
    const { listCompanies } = await import("@/lib/company/management");

    const result = await listCompanies({
      status,
      plan,
      search,
      limit,
      skip: (page - 1) * limit,
    });

    if (!result.success) {
      return NextResponse.json({ error: result.error }, { status: 400 });
    }

    return NextResponse.json({
      companies: result.companies,
      pagination: {
        total: result.total,
        page: result.page,
        pages: result.pages,
        limit,
      },
    });
  } catch (error) {
    if (error.message === "Authentication required") {
      return unauthorizedResponse();
    }
    if (error.message === "Admin access required" || error.message === "Manager access required") {
      return forbiddenResponse();
    }

    console.error("GET /api/admin/companies error:", error);
    return NextResponse.json(
      { error: "Failed to fetch companies" },
      { status: 500 }
    );
  }
}

/**
 * POST /api/admin/companies
 * Create a new company (admin only)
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
    const {
      name,
      description,
      plan,
      settings,
      billing,
      contact,
    } = body;

    // Validate name
    if (!name || name.trim().length === 0) {
      return NextResponse.json(
        { error: "Company name is required" },
        { status: 400 }
      );
    }

    if (name.length < 2) {
      return NextResponse.json(
        { error: "Company name must be at least 2 characters" },
        { status: 400 }
      );
    }

    // Validate plan
    if (plan && !["free", "starter", "pro", "enterprise"].includes(plan)) {
      return NextResponse.json(
        { error: "Invalid plan" },
        { status: 400 }
      );
    }

    // Validate contact email if provided
    if (contact?.primaryEmail) {
      const emailValidation = validateEmail(contact.primaryEmail);
      if (!emailValidation.valid) {
        return NextResponse.json(
          { error: `Invalid contact email: ${emailValidation.error}` },
          { status: 400 }
        );
      }
      contact.primaryEmail = emailValidation.sanitized;
    }

    // Validate billing email if provided
    if (billing?.billingEmail) {
      const emailValidation = validateEmail(billing.billingEmail);
      if (!emailValidation.valid) {
        return NextResponse.json(
          { error: `Invalid billing email: ${emailValidation.error}` },
          { status: 400 }
        );
      }
      billing.billingEmail = emailValidation.sanitized;
    }

    await connectToDatabase();

    // Dynamic import
    const { createCompany } = await import("@/lib/company/management");

    const result = await createCompany(
      {
        name: sanitizeInput(name),
        description: description ? sanitizeInput(description) : undefined,
        plan: plan || "free",
        settings: settings || {},
        billing: billing || {},
        contact: contact || {},
      },
      user.userId
    );

    if (!result.success) {
      return NextResponse.json(
        { error: result.error },
        { status: 400 }
      );
    }

    return NextResponse.json(
      {
        message: "Company created successfully",
        company: result.company,
      },
      { status: 201 }
    );
  } catch (error) {
    if (error.message === "Authentication required") {
      return unauthorizedResponse();
    }
    if (error.message === "Admin access required") {
      return forbiddenResponse();
    }

    console.error("POST /api/admin/companies error:", error);
    return NextResponse.json(
      { error: "Failed to create company" },
      { status: 500 }
    );
  }
}
