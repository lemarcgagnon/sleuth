// app/api/admin/users/[id]/route.js
import { NextResponse } from "next/server";
import { connectToDatabase } from "@/lib/db/mongoose";
import User from "@/models/User";
import Company from "@/models/Company";
import {
  requireAdmin,
  requireManager,
  unauthorizedResponse,
  forbiddenResponse,
} from "@/lib/auth/middleware";
import { isValidObjectId } from "@/lib/security";

// GET /api/admin/users/[id] - Get detailed user information (Admin and Manager)
export async function GET(request, { params }) {
  try {
    const authUser = await requireManager(request);

    const { id } = await params;

    if (!isValidObjectId(id)) {
      return NextResponse.json({ error: "Invalid user ID" }, { status: 400 });
    }

    await connectToDatabase();

    // Get user with detailed information
    const user = await User.findById(id)
      .select("-password -emailVerificationToken -passwordResetToken")
      .populate("company_id", "name slug status plan")
      .populate("approvedBy", "name email")
      .populate("rejectedBy", "name email")
      .lean();

    if (!user) {
      return NextResponse.json({ error: "User not found" }, { status: 404 });
    }

    // Managers can only view users in their company
    if (authUser.role === "manager") {
      // If companyId is not in token (old token), fetch it from database
      let managerCompanyId = authUser.companyId;

      if (!managerCompanyId) {
        const User = (await import('@/models/User')).default;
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
      if (user.company_id?._id?.toString() !== managerCompanyId) {
        return NextResponse.json(
          { error: "You can only view users in your company" },
          { status: 403 }
        );
      }
    }

    // Get additional stats
    const userData = {
      ...user,
      stats: {
        totalConversations: user.totalConversations || 0,
        totalMessages: user.totalMessages || 0,
        totalTokensUsed: user.totalTokensUsed || 0,
        totalSpent: user.totalSpent || 0,
        tokenBalance: user.tokens?.balance || 0,
        tokenUsed: user.tokens?.used || 0,
        tokenLimit: user.tokens?.limit || 0,
        tokenResetDate: user.tokens?.resetDate || null,
      },
      subscription: {
        plan: user.subscription?.plan || "free",
        status: user.subscription?.status || "active",
        startDate: user.subscription?.startDate || null,
        endDate: user.subscription?.endDate || null,
      },
    };

    return NextResponse.json(userData);
  } catch (error) {
    if (error.message === "Authentication required") {
      return unauthorizedResponse();
    }
    if (error.message === "Admin access required") {
      return forbiddenResponse();
    }

    console.error("GET /api/admin/users/[id] error:", error);
    return NextResponse.json(
      { error: "Failed to fetch user details" },
      { status: 500 }
    );
  }
}

// PATCH /api/admin/users/[id] - Update user status or details (Admin and Manager)
export async function PATCH(request, { params }) {
  try {
    const authUser = await requireManager(request);
    const { id } = await params;

    if (!isValidObjectId(id)) {
      return NextResponse.json({ error: "Invalid user ID" }, { status: 400 });
    }

    await connectToDatabase();

    const body = await request.json();
    const { status, role, emailVerified, tokens } = body;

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
    }

    // Update fields
    if (status) user.status = status;
    if (role) user.role = role;
    if (typeof emailVerified !== "undefined") user.emailVerified = emailVerified;

    // Update token balance if provided
    if (tokens && typeof tokens.balance !== "undefined") {
      user.tokens.balance = tokens.balance;
    }

    await user.save();

    return NextResponse.json({
      success: true,
      user: user.toJSON()
    });
  } catch (error) {
    if (error.message === "Authentication required") {
      return unauthorizedResponse();
    }
    if (error.message === "Admin access required") {
      return forbiddenResponse();
    }

    console.error("PATCH /api/admin/users/[id] error:", error);
    return NextResponse.json(
      { error: "Failed to update user" },
      { status: 500 }
    );
  }
}
