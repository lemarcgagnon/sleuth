// app/api/admin/users/route.js
import { NextResponse } from "next/server";
import { connectToDatabase } from "@/lib/db/mongoose";
import User from "@/models/User";
import {
  requireAdmin,
  unauthorizedResponse,
  forbiddenResponse,
} from "@/lib/auth/middleware";
import {
  apiRateLimiter,
  getClientIdentifier,
  sanitizeInput,
} from "@/lib/security";

/**
 * GET /api/admin/users
 * List all users with pagination, filtering, and search (Admin only)
 */
export async function GET(request) {
  try {
    // 1. Authentication & Authorization
    const user = await requireAdmin(request);

    // 2. Rate Limiting
    const clientId = getClientIdentifier(request);
    const rateLimitResult = apiRateLimiter.check(clientId);
    if (!rateLimitResult.allowed) {
      return NextResponse.json({ error: "Too many requests" }, { status: 429 });
    }

    await connectToDatabase();

    // 3. Parse Query Parameters
    const { searchParams } = new URL(request.url);
    const page = parseInt(searchParams.get("page") || "1", 10);
    const limit = parseInt(searchParams.get("limit") || "50", 10);
    const status = searchParams.get("status");
    const role = searchParams.get("role");
    const search = searchParams.get("search");
    const sortField = searchParams.get("sortBy") || "createdAt";
    const sortOrder = searchParams.get("order") === "asc" ? 1 : -1;

    // 4. Build Query
    const query = {};

    // Filter by status
    if (status) {
      query.status = status;
    }

    // Filter by role
    if (role) {
      query.role = role;
    }

    // Search by name or email
    if (search) {
      const sanitizedSearch = sanitizeInput(search);
      const searchRegex = new RegExp(sanitizedSearch, "i");
      query.$or = [
        { name: searchRegex },
        { email: searchRegex },
      ];
    }

    // 5. Execute Query with Pagination
    const skip = (page - 1) * limit;

    const [users, total] = await Promise.all([
      User.find(query)
        .select("-password -emailVerificationToken -passwordResetToken") // Exclude sensitive fields
        .populate("company_id", "name slug plan") // Include basic company info
        .sort({ [sortField]: sortOrder })
        .skip(skip)
        .limit(limit)
        .lean(),
      User.countDocuments(query),
    ]);

    // 6. Return Response
    return NextResponse.json({
      users,
      pagination: {
        total,
        page,
        pages: Math.ceil(total / limit),
        limit,
      },
    });
  } catch (error) {
    if (error.message === "Authentication required") {
      return unauthorizedResponse();
    }
    if (error.message === "Admin access required") {
      return forbiddenResponse();
    }

    console.error("GET /api/admin/users error:", error);
    return NextResponse.json(
      { error: "Failed to fetch users" },
      { status: 500 }
    );
  }
}
