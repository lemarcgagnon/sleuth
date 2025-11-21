// app/api/users/route.js
import { NextResponse } from "next/server";
import { connectToDatabase } from "@/lib/db/mongoose";
import User from "@/models/User";
import Company from "@/models/Company"; // Ensure Company model is registered
import Department from "@/models/Department"; // Ensure Department model is registered
import Group from "@/models/Group"; // Ensure Group model is registered
import { hashPassword } from "@/lib/auth/password";
import {
  requireManager,
  unauthorizedResponse,
  forbiddenResponse,
} from "@/lib/auth/middleware";
import {
  validateEmail,
  validatePassword,
  isValidObjectId,
  sanitizeInput,
  apiRateLimiter,
  getClientIdentifier,
  logSecurityEvent,
} from "@/lib/security";

// GET /api/users - List all users (Admin and Manager)
export async function GET(request) {
  try {
    // Require manager auth
    const authUser = await requireManager(request);

    // Rate limiting
    const clientId = getClientIdentifier(request);
    const rateLimitResult = apiRateLimiter.check(clientId);
    if (!rateLimitResult.allowed) {
      return NextResponse.json({ error: "Too many requests" }, { status: 429 });
    }

    await connectToDatabase();

    const { searchParams } = new URL(request.url);
    const role = searchParams.get("role");
    const status = searchParams.get("status");
    const search = searchParams.get("search");
    const companyId = searchParams.get("company_id");
    const departmentId = searchParams.get("departmentId");

    // Build query
    let query = {};

    // Managers can only see users in their company
    if (authUser.role === "manager") {
      // If companyId is not in token (old token), fetch it from database
      let managerCompanyId = authUser.companyId;

      if (!managerCompanyId) {
        const managerUser = await User.findById(authUser.userId).select('company_id').lean();
        if (managerUser && managerUser.company_id) {
          managerCompanyId = managerUser.company_id.toString();
        }
      }

      if (!managerCompanyId) {
        return NextResponse.json(
          { error: "Manager must belong to a company" },
          { status: 403 }
        );
      }
      query.company_id = managerCompanyId;
    }
    // Admins can optionally filter by companyId
    else if (companyId) {
      if (!isValidObjectId(companyId)) {
        return NextResponse.json(
          { error: "Invalid company ID" },
          { status: 400 }
        );
      }
      query.company_id = companyId;
    }

    if (role) query.role = role;
    if (status) query.status = status;
    if (departmentId) {
      if (!isValidObjectId(departmentId)) {
        return NextResponse.json(
          { error: "Invalid department ID" },
          { status: 400 }
        );
      }
      query.departmentId = departmentId;
    }
    if (search) {
      query.$or = [
        { email: { $regex: search, $options: "i" } },
        { name: { $regex: search, $options: "i" } },
      ];
    }

    const users = await User.find(query)
      .sort({ createdAt: -1 })
      .select("-password")
      .populate("company_id", "name slug status plan")
      .populate("departmentId", "name")
      .lean();

    return NextResponse.json(users);
  } catch (error) {
    if (error.message === "Authentication required") {
      return unauthorizedResponse();
    }
    if (error.message === "Manager access required") {
      return forbiddenResponse();
    }

    console.error("GET /api/users error:", error);
    return NextResponse.json(
      { error: "Failed to fetch users" },
      { status: 500 }
    );
  }
}

// POST /api/users - Create new user (Admin and Manager)
export async function POST(request) {
  try {
    // Require manager auth
    const managerUser = await requireManager(request);

    // Rate limiting
    const clientId = getClientIdentifier(request);
    const rateLimitResult = apiRateLimiter.check(clientId);
    if (!rateLimitResult.allowed) {
      return NextResponse.json({ error: "Too many requests" }, { status: 429 });
    }

    const body = await request.json();
    const {
      email,
      password,
      name,
      firstName,
      lastName,
      phone,
      dateOfBirth,
      company,
      company_id,
      jobTitle,
      role,
      status,
      billing,
      shipping,
    } = body;

    // Validate email
    const emailValidation = validateEmail(email);
    if (!emailValidation.valid) {
      return NextResponse.json(
        { error: emailValidation.error },
        { status: 400 }
      );
    }

    // Validate password
    const passwordValidation = validatePassword(password);
    if (!passwordValidation.valid) {
      return NextResponse.json(
        { error: passwordValidation.error },
        { status: 400 }
      );
    }

    // Validate name
    if (!name || name.trim().length === 0) {
      return NextResponse.json({ error: "Name is required" }, { status: 400 });
    }

    const sanitizedName = sanitizeInput(name);

    // Validate role
    if (role && !["user", "manager", "admin"].includes(role)) {
      return NextResponse.json({ error: "Invalid role" }, { status: 400 });
    }

    // Prevent managers from creating manager or admin users
    if (managerUser.role === "manager" && (role === "manager" || role === "admin")) {
      return NextResponse.json(
        { error: "Managers cannot create manager or admin accounts" },
        { status: 403 }
      );
    }

    // Validate status
    if (
      status &&
      !["active", "suspended", "deleted", "pending_verification", "pending_approval"].includes(
        status
      )
    ) {
      return NextResponse.json({ error: "Invalid status" }, { status: 400 });
    }

    // Validate phone format if provided
    if (phone && !/^[\d\s\-\+\(\)]+$/.test(phone)) {
      return NextResponse.json(
        { error: "Invalid phone number format" },
        { status: 400 }
      );
    }

    // Validate company_id if provided
    if (company_id && !isValidObjectId(company_id)) {
      return NextResponse.json(
        { error: "Invalid company ID" },
        { status: 400 }
      );
    }

    // Managers can only create users in their own company
    if (managerUser.role === "manager") {
      // If companyId is not in token (old token), fetch it from database
      let managerCompanyId = managerUser.companyId;

      if (!managerCompanyId) {
        const dbManagerUser = await User.findById(managerUser.userId).select('company_id').lean();
        if (dbManagerUser && dbManagerUser.company_id) {
          managerCompanyId = dbManagerUser.company_id.toString();
        }
      }

      if (!managerCompanyId) {
        return NextResponse.json(
          { error: "Manager must belong to a company" },
          { status: 403 }
        );
      }
      // If company_id is provided, it must match manager's company
      if (company_id && company_id !== managerCompanyId) {
        return NextResponse.json(
          { error: "Managers can only create users in their own company" },
          { status: 403 }
        );
      }
      // Store the manager's company ID for later use
      managerUser.companyId = managerCompanyId;
    }

    await connectToDatabase();

    // Check if user already exists
    const existingUser = await User.findOne({
      email: emailValidation.sanitized,
    });

    if (existingUser) {
      return NextResponse.json(
        { error: "Email already registered" },
        { status: 409 }
      );
    }

    // Hash password
    const hashedPassword = await hashPassword(password);

    // Prepare user data
    const userData = {
      email: emailValidation.sanitized,
      password: hashedPassword,
      name: sanitizedName,
      role: role || "user",
      status: status || "active",
    };

    // Add optional fields if provided
    if (firstName) userData.firstName = sanitizeInput(firstName);
    if (lastName) userData.lastName = sanitizeInput(lastName);
    if (phone) userData.phone = sanitizeInput(phone);
    if (dateOfBirth) userData.dateOfBirth = new Date(dateOfBirth);
    if (company) userData.company = sanitizeInput(company); // DEPRECATED: for migration
    if (jobTitle) userData.jobTitle = sanitizeInput(jobTitle);

    // Set company_id: managers automatically assign to their company, admins can specify
    if (managerUser.role === "manager") {
      userData.company_id = managerUser.companyId;
    } else if (company_id) {
      userData.company_id = company_id;
    }

    // Add billing information if provided
    if (billing) {
      userData.billing = {
        company: billing.company ? sanitizeInput(billing.company) : undefined,
        address: billing.address
          ? {
            line1: billing.address.line1
              ? sanitizeInput(billing.address.line1)
              : undefined,
            line2: billing.address.line2
              ? sanitizeInput(billing.address.line2)
              : undefined,
            city: billing.address.city
              ? sanitizeInput(billing.address.city)
              : undefined,
            state: billing.address.state
              ? sanitizeInput(billing.address.state)
              : undefined,
            postalCode: billing.address.postalCode
              ? sanitizeInput(billing.address.postalCode)
              : undefined,
            country: billing.address.country
              ? sanitizeInput(billing.address.country)
              : undefined,
          }
          : undefined,
        taxId: billing.taxId ? sanitizeInput(billing.taxId) : undefined,
        vatNumber: billing.vatNumber
          ? sanitizeInput(billing.vatNumber)
          : undefined,
      };
    }

    // Add shipping information if provided
    if (shipping) {
      userData.shipping = {
        address: shipping.address
          ? {
            line1: shipping.address.line1
              ? sanitizeInput(shipping.address.line1)
              : undefined,
            line2: shipping.address.line2
              ? sanitizeInput(shipping.address.line2)
              : undefined,
            city: shipping.address.city
              ? sanitizeInput(shipping.address.city)
              : undefined,
            state: shipping.address.state
              ? sanitizeInput(shipping.address.state)
              : undefined,
            postalCode: shipping.address.postalCode
              ? sanitizeInput(shipping.address.postalCode)
              : undefined,
            country: shipping.address.country
              ? sanitizeInput(shipping.address.country)
              : undefined,
          }
          : undefined,
        phone: shipping.phone ? sanitizeInput(shipping.phone) : undefined,
        instructions: shipping.instructions
          ? sanitizeInput(shipping.instructions)
          : undefined,
      };
    }

    // Create user
    const user = await User.create(userData);

    logSecurityEvent("USER_CREATED_BY_ADMIN", {
      adminId: managerUser.userId,
      newUserId: user._id,
      email: user.email,
      role: user.role,
      status: user.status,
    });

    return NextResponse.json(user.toJSON(), { status: 201 });
  } catch (error) {
    if (error.message === "Authentication required") {
      return unauthorizedResponse();
    }
    if (error.message === "Manager access required") {
      return forbiddenResponse();
    }

    console.error("POST /api/users error:", error);
    return NextResponse.json(
      { error: "Failed to create user" },
      { status: 500 }
    );
  }
}
