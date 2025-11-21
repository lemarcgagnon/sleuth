// app/api/departments/route.js
import { NextResponse } from "next/server";
import { connectToDatabase } from "@/lib/db/mongoose";
import Department from "@/models/Department";
import User from "@/models/User";
import Company from "@/models/Company"; // Ensure Company model is registered
import {
  requireManager,
  unauthorizedResponse,
  forbiddenResponse,
} from "@/lib/auth/middleware";
import {
  sanitizeInput,
  isValidObjectId,
} from "@/lib/security";

// GET /api/departments - List all departments (Admin and Manager)
export async function GET(request) {
  try {
    const managerUser = await requireManager(request);

    await connectToDatabase();

    // Build query based on role
    let query = { status: { $ne: "archived" } };

    // Managers can only see departments in their company
    if (managerUser.role === "manager" && managerUser.companyId) {
      // Let Mongoose handle the ObjectId conversion automatically
      query.companyId = managerUser.companyId;
    }

    const departments = await Department.find(query)
      .populate("managerId", "name email")
      .populate("companyId", "name")
      .populate("parentId", "name")
      .sort({ name: 1 })
      .lean();

    console.log(`[API] GET /departments: Found ${departments.length} depts for user ${managerUser.email} (Company: ${managerUser.companyId})`);
    if (departments.length > 0) {
      console.log("[API] First dept sample:", JSON.stringify(departments[0], null, 2));
    }

    // Get member counts for each department
    const departmentIds = departments.map((d) => d._id);
    const memberCounts = await User.aggregate([
      { $match: { departmentId: { $in: departmentIds } } },
      { $group: { _id: "$departmentId", count: { $sum: 1 } } },
    ]);

    const countMap = {};
    memberCounts.forEach((c) => {
      countMap[c._id.toString()] = c.count;
    });

    const result = departments.map((dept) => ({
      ...dept,
      memberCount: countMap[dept._id.toString()] || 0,
    }));

    return NextResponse.json(result);
  } catch (error) {
    if (error.message === "Authentication required") {
      return unauthorizedResponse();
    }
    if (error.message === "Manager access required") {
      return forbiddenResponse();
    }

    console.error("GET /api/departments error:", error);
    return NextResponse.json(
      { error: "Failed to fetch departments" },
      { status: 500 }
    );
  }
}

// POST /api/departments - Create department (Admin and Manager)
export async function POST(request) {
  try {
    const managerUser = await requireManager(request);

    const body = await request.json();
    const { name, description, managerId, parentId, companyId, budget } = body;

    // Validate required fields
    if (!name) {
      return NextResponse.json(
        { error: "Department name is required" },
        { status: 400 }
      );
    }

    // Validate budget if provided
    if (budget) {
      if (budget.allocated !== undefined && (typeof budget.allocated !== 'number' || budget.allocated < 0)) {
        return NextResponse.json(
          { error: "Budget allocated must be a non-negative number" },
          { status: 400 }
        );
      }
      if (budget.period && !["monthly", "quarterly", "annual", "custom"].includes(budget.period)) {
        return NextResponse.json(
          { error: "Invalid budget period" },
          { status: 400 }
        );
      }
    }

    const sanitizedName = sanitizeInput(name);
    const sanitizedDescription = description
      ? sanitizeInput(description)
      : "";

    // Validate managerId if provided
    if (managerId && !isValidObjectId(managerId)) {
      return NextResponse.json(
        { error: "Invalid manager ID" },
        { status: 400 }
      );
    }

    // Validate parentId if provided
    if (parentId && !isValidObjectId(parentId)) {
      return NextResponse.json(
        { error: "Invalid parent department ID" },
        { status: 400 }
      );
    }

    // Validate companyId if provided
    if (companyId && !isValidObjectId(companyId)) {
      return NextResponse.json(
        { error: "Invalid company ID" },
        { status: 400 }
      );
    }

    await connectToDatabase();

    // Check if department name already exists in the same company
    const existingDept = await Department.findOne({
      name: sanitizedName,
      companyId: companyId || null,
      status: { $ne: "archived" },
    });

    if (existingDept) {
      return NextResponse.json(
        { error: "Department name already exists in this company" },
        { status: 409 }
      );
    }

    // If manager is creating, use their companyId
    const finalCompanyId =
      managerUser.role === "manager" ? managerUser.companyId : companyId;

    // Prepare department data
    const departmentData = {
      name: sanitizedName,
      description: sanitizedDescription,
      managerId: managerId || null,
      parentId: parentId || null,
      companyId: finalCompanyId || null,
      createdBy: managerUser.userId,
      status: "active",
    };

    // Add budget if provided
    if (budget) {
      departmentData.budget = {
        allocated: budget.allocated || 0,
        spent: 0,
        currency: budget.currency || "USD",
        period: budget.period || "monthly",
        startDate: budget.startDate || new Date(),
        endDate: budget.endDate || null,
      };
    }

    // Create department
    const department = await Department.create(departmentData);

    const populatedDept = await Department.findById(department._id)
      .populate("managerId", "name email")
      .populate("companyId", "name")
      .populate("parentId", "name")
      .lean();

    return NextResponse.json(populatedDept, { status: 201 });
  } catch (error) {
    if (error.message === "Authentication required") {
      return unauthorizedResponse();
    }
    if (error.message === "Manager access required") {
      return forbiddenResponse();
    }

    console.error("POST /api/departments error:", error);
    return NextResponse.json(
      { error: "Failed to create department" },
      { status: 500 }
    );
  }
}
