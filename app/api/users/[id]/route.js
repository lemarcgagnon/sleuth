// app/api/users/[id]/route.js
import { NextResponse } from "next/server";
import { connectToDatabase } from "@/lib/db/mongoose";
import User from "@/models/User";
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

// GET /api/users/[id] - Get user details (Admin and Manager)
export async function GET(request, { params }) {
  try {
    const authUser = await requireManager(request);

    // Rate limiting
    const clientId = getClientIdentifier(request);
    const rateLimitResult = apiRateLimiter.check(clientId);
    if (!rateLimitResult.allowed) {
      return NextResponse.json({ error: "Too many requests" }, { status: 429 });
    }

    const { id } = await params;

    if (!isValidObjectId(id)) {
      return NextResponse.json({ error: "Invalid user ID" }, { status: 400 });
    }

    await connectToDatabase();

    // Find the user to view
    const user = await User.findById(id)
      .select("-password -emailVerificationToken -passwordResetToken")
      .populate("company_id", "name slug status plan")
      .populate("departmentId", "name")
      .lean();

    if (!user) {
      return NextResponse.json({ error: "User not found" }, { status: 404 });
    }

    // Managers can only view users in their company
    if (authUser.role === "manager") {
      // If companyId is not in token (old token), fetch it from database
      let managerCompanyId = authUser.companyId;

      if (!managerCompanyId) {
        const dbManagerUser = await User.findById(authUser.userId).select('company_id').lean();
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

      const userCompanyId = user.company_id?._id?.toString() || user.company_id?.toString();
      if (userCompanyId !== managerCompanyId) {
        return NextResponse.json(
          { error: "You can only view users in your company" },
          { status: 403 }
        );
      }
    }

    return NextResponse.json(user);
  } catch (error) {
    if (error.message === "Authentication required") {
      return unauthorizedResponse();
    }
    if (error.message === "Manager access required") {
      return forbiddenResponse();
    }

    console.error("GET /api/users/[id] error:", error);
    return NextResponse.json(
      { error: "Failed to fetch user details" },
      { status: 500 }
    );
  }
}

// PUT /api/users/[id] - Update user (Admin and Manager)
export async function PUT(request, { params }) {
  try {
    const authUser = await requireManager(request);

    // Rate limiting
    const clientId = getClientIdentifier(request);
    const rateLimitResult = apiRateLimiter.check(clientId);
    if (!rateLimitResult.allowed) {
      return NextResponse.json({ error: "Too many requests" }, { status: 429 });
    }

    const { id } = await params;

    if (!isValidObjectId(id)) {
      return NextResponse.json({ error: "Invalid user ID" }, { status: 400 });
    }

    await connectToDatabase();

    const body = await request.json();
    const {
      email,
      password,
      name,
      firstName,
      lastName,
      phone,
      dateOfBirth,
      company_id,
      jobTitle,
      role,
      status,
      emailVerified,
      tokens,
      departmentId,
    } = body;

    // Find the user to update
    const user = await User.findById(id);
    if (!user) {
      return NextResponse.json({ error: "User not found" }, { status: 404 });
    }

    // Managers can only edit users in their company
    if (authUser.role === "manager") {
      // If companyId is not in token (old token), fetch it from database
      let managerCompanyId = authUser.companyId;

      if (!managerCompanyId) {
        const dbManagerUser = await User.findById(authUser.userId).select('company_id').lean();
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
      if (user.company_id?.toString() !== managerCompanyId) {
        return NextResponse.json(
          { error: "You can only edit users in your company" },
          { status: 403 }
        );
      }
      // Store for later use
      authUser.companyId = managerCompanyId;
      // Managers cannot edit other managers or admins
      if (user.role === "manager" || user.role === "admin") {
        return NextResponse.json(
          { error: "Managers cannot edit manager or admin accounts" },
          { status: 403 }
        );
      }
      // Managers cannot assign manager or admin roles
      if (role && (role === "manager" || role === "admin")) {
        return NextResponse.json(
          { error: "Managers cannot assign manager or admin roles" },
          { status: 403 }
        );
      }
      // Managers cannot change company_id
      if (company_id && company_id !== authUser.companyId) {
        return NextResponse.json(
          { error: "Managers cannot transfer users to other companies" },
          { status: 403 }
        );
      }
    }

    // Update email if provided
    if (email && email !== user.email) {
      const emailValidation = validateEmail(email);
      if (!emailValidation.valid) {
        return NextResponse.json(
          { error: emailValidation.error },
          { status: 400 }
        );
      }

      // Check if email already exists
      const existingUser = await User.findOne({
        email: emailValidation.sanitized,
        _id: { $ne: id },
      });

      if (existingUser) {
        return NextResponse.json(
          { error: "Email already registered" },
          { status: 409 }
        );
      }

      user.email = emailValidation.sanitized;
    }

    // Update password if provided
    if (password) {
      const passwordValidation = validatePassword(password);
      if (!passwordValidation.valid) {
        return NextResponse.json(
          { error: passwordValidation.error },
          { status: 400 }
        );
      }
      user.password = await hashPassword(password);
    }

    // Update basic fields
    if (name) user.name = sanitizeInput(name);
    if (firstName) user.firstName = sanitizeInput(firstName);
    if (lastName) user.lastName = sanitizeInput(lastName);
    if (phone) user.phone = sanitizeInput(phone);
    if (dateOfBirth) user.dateOfBirth = new Date(dateOfBirth);
    if (jobTitle) user.jobTitle = sanitizeInput(jobTitle);
    if (departmentId) {
      if (!isValidObjectId(departmentId)) {
        return NextResponse.json(
          { error: "Invalid department ID" },
          { status: 400 }
        );
      }
      user.departmentId = departmentId;
    }

    // Update role (admins only can change to manager/admin)
    if (role) {
      if (!["user", "manager", "admin"].includes(role)) {
        return NextResponse.json({ error: "Invalid role" }, { status: 400 });
      }
      user.role = role;
    }

    // Update status
    if (status) {
      if (
        !["active", "suspended", "deleted", "pending_verification", "pending_approval"].includes(
          status
        )
      ) {
        return NextResponse.json({ error: "Invalid status" }, { status: 400 });
      }
      user.status = status;
    }

    // Update email verification (admins only)
    if (typeof emailVerified !== "undefined" && authUser.role === "admin") {
      user.emailVerified = emailVerified;
    }

    // Update company_id (admins only)
    if (company_id && authUser.role === "admin") {
      if (!isValidObjectId(company_id)) {
        return NextResponse.json(
          { error: "Invalid company ID" },
          { status: 400 }
        );
      }
      user.company_id = company_id;
    }

    // Update token balance if provided
    if (tokens && typeof tokens.balance !== "undefined") {
      user.tokens = user.tokens || {};
      user.tokens.balance = tokens.balance;
    }

    await user.save();

    logSecurityEvent("USER_UPDATED", {
      updatedBy: authUser.userId,
      updatedUserId: user._id,
      changes: Object.keys(body),
    });

    return NextResponse.json(user.toJSON());
  } catch (error) {
    if (error.message === "Authentication required") {
      return unauthorizedResponse();
    }
    if (error.message === "Manager access required") {
      return forbiddenResponse();
    }

    console.error("PUT /api/users/[id] error:", error);
    return NextResponse.json(
      { error: "Failed to update user" },
      { status: 500 }
    );
  }
}

// DELETE /api/users/[id] - Delete user (Admin and Manager)
export async function DELETE(request, { params }) {
  try {
    const authUser = await requireManager(request);

    // Rate limiting
    const clientId = getClientIdentifier(request);
    const rateLimitResult = apiRateLimiter.check(clientId);
    if (!rateLimitResult.allowed) {
      return NextResponse.json({ error: "Too many requests" }, { status: 429 });
    }

    const { id } = await params;

    if (!isValidObjectId(id)) {
      return NextResponse.json({ error: "Invalid user ID" }, { status: 400 });
    }

    await connectToDatabase();

    const user = await User.findById(id);
    if (!user) {
      return NextResponse.json({ error: "User not found" }, { status: 404 });
    }

    // Managers can only delete users in their company
    if (authUser.role === "manager") {
      // If companyId is not in token (old token), fetch it from database
      let managerCompanyId = authUser.companyId;

      if (!managerCompanyId) {
        const dbManagerUser = await User.findById(authUser.userId).select('company_id').lean();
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
      if (user.company_id?.toString() !== managerCompanyId) {
        return NextResponse.json(
          { error: "You can only delete users in your company" },
          { status: 403 }
        );
      }
      // Managers cannot delete other managers or admins
      if (user.role === "manager" || user.role === "admin") {
        return NextResponse.json(
          { error: "Managers cannot delete manager or admin accounts" },
          { status: 403 }
        );
      }
    }

    // Prevent self-deletion
    if (user._id.toString() === authUser.userId) {
      return NextResponse.json(
        { error: "You cannot delete your own account" },
        { status: 400 }
      );
    }

    await User.findByIdAndDelete(id);

    logSecurityEvent("USER_DELETED", {
      deletedBy: authUser.userId,
      deletedUserId: user._id,
      email: user.email,
      role: user.role,
    });

    return NextResponse.json({
      success: true,
      message: "User deleted successfully",
    });
  } catch (error) {
    if (error.message === "Authentication required") {
      return unauthorizedResponse();
    }
    if (error.message === "Manager access required") {
      return forbiddenResponse();
    }

    console.error("DELETE /api/users/[id] error:", error);
    return NextResponse.json(
      { error: "Failed to delete user" },
      { status: 500 }
    );
  }
}
