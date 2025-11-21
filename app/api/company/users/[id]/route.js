// app/api/company/users/[id]/route.js
import { NextResponse } from "next/server";
import { connectToDatabase } from "@/lib/db/mongoose";
import {
  requireManager,
  unauthorizedResponse,
  forbiddenResponse,
} from "@/lib/auth/middleware";
import User from "@/models/User";
import { canUserManageTarget } from "@/lib/company/verification";
import {
  isValidObjectId,
  sanitizeInput,
  apiRateLimiter,
  getClientIdentifier,
  logSecurityEvent,
} from "@/lib/security";

/**
 * GET /api/company/users/[id]
 * Get user details (manager can view users in their company)
 */
export async function GET(request, { params }) {
  try {
    const user = await requireManager(request);

    // Rate limiting
    const clientId = getClientIdentifier(request);
    const rateLimitResult = apiRateLimiter.check(clientId);
    if (!rateLimitResult.allowed) {
      return NextResponse.json({ error: "Too many requests" }, { status: 429 });
    }

    const { id } = params;

    if (!isValidObjectId(id)) {
      return NextResponse.json(
        { error: "Invalid user ID" },
        { status: 400 }
      );
    }

    await connectToDatabase();

    const targetUser = await User.findById(id)
      .select("-password")
      .populate("company_id", "name slug status plan");

    if (!targetUser) {
      return NextResponse.json(
        { error: "User not found" },
        { status: 404 }
      );
    }

    // Check if manager can view this user
    if (user.role !== "admin") {
      if (!targetUser.company_id || targetUser.company_id._id.toString() !== user.companyId) {
        return forbiddenResponse("Cannot access users in other companies");
      }
    }

    return NextResponse.json(targetUser);
  } catch (error) {
    if (error.message === "Authentication required") {
      return unauthorizedResponse();
    }
    if (error.message === "Manager access required") {
      return forbiddenResponse();
    }

    console.error("GET /api/company/users/[id] error:", error);
    return NextResponse.json(
      { error: "Failed to fetch user" },
      { status: 500 }
    );
  }
}

/**
 * PUT /api/company/users/[id]
 * Update user (manager can only update regular users in their company)
 */
export async function PUT(request, { params }) {
  try {
    const user = await requireManager(request);

    // Rate limiting
    const clientId = getClientIdentifier(request);
    const rateLimitResult = apiRateLimiter.check(clientId);
    if (!rateLimitResult.allowed) {
      return NextResponse.json({ error: "Too many requests" }, { status: 429 });
    }

    const { id } = params;

    if (!isValidObjectId(id)) {
      return NextResponse.json(
        { error: "Invalid user ID" },
        { status: 400 }
      );
    }

    await connectToDatabase();

    // Check if manager can manage this user
    const canManage = await canUserManageTarget(user.userId, id);
    if (!canManage.allowed) {
      return forbiddenResponse(canManage.reason);
    }

    const body = await request.json();
    const { name, firstName, lastName, phone, jobTitle, role } = body;

    const targetUser = canManage.target;

    // Managers can only change roles between user and manager
    if (role !== undefined) {
      if (user.role !== "admin" && !["user", "manager"].includes(role)) {
        return forbiddenResponse("Managers can only assign user or manager roles");
      }
      targetUser.role = role;
    }

    // Update allowed fields
    if (name) targetUser.name = sanitizeInput(name);
    if (firstName !== undefined) targetUser.firstName = sanitizeInput(firstName);
    if (lastName !== undefined) targetUser.lastName = sanitizeInput(lastName);
    if (phone !== undefined) targetUser.phone = sanitizeInput(phone);
    if (jobTitle !== undefined) targetUser.jobTitle = sanitizeInput(jobTitle);

    await targetUser.save();

    logSecurityEvent("MANAGER_UPDATED_USER", {
      managerId: user.userId,
      targetUserId: id,
      companyId: user.companyId,
    });

    return NextResponse.json({
      message: "User updated successfully",
      user: targetUser.toJSON(),
    });
  } catch (error) {
    if (error.message === "Authentication required") {
      return unauthorizedResponse();
    }
    if (error.message === "Manager access required") {
      return forbiddenResponse();
    }

    console.error("PUT /api/company/users/[id] error:", error);
    return NextResponse.json(
      { error: "Failed to update user" },
      { status: 500 }
    );
  }
}

/**
 * DELETE /api/company/users/[id]
 * Deactivate user (manager can only deactivate regular users in their company)
 */
export async function DELETE(request, { params }) {
  try {
    const user = await requireManager(request);

    // Rate limiting
    const clientId = getClientIdentifier(request);
    const rateLimitResult = apiRateLimiter.check(clientId);
    if (!rateLimitResult.allowed) {
      return NextResponse.json({ error: "Too many requests" }, { status: 429 });
    }

    const { id } = params;

    if (!isValidObjectId(id)) {
      return NextResponse.json(
        { error: "Invalid user ID" },
        { status: 400 }
      );
    }

    await connectToDatabase();

    // Check if manager can manage this user
    const canManage = await canUserManageTarget(user.userId, id);
    if (!canManage.allowed) {
      return forbiddenResponse(canManage.reason);
    }

    const targetUser = canManage.target;
    targetUser.status = "suspended";
    await targetUser.save();

    logSecurityEvent("MANAGER_DEACTIVATED_USER", {
      managerId: user.userId,
      targetUserId: id,
      companyId: user.companyId,
    });

    return NextResponse.json({
      message: "User deactivated successfully",
    });
  } catch (error) {
    if (error.message === "Authentication required") {
      return unauthorizedResponse();
    }
    if (error.message === "Manager access required") {
      return forbiddenResponse();
    }

    console.error("DELETE /api/company/users/[id] error:", error);
    return NextResponse.json(
      { error: "Failed to deactivate user" },
      { status: 500 }
    );
  }
}
