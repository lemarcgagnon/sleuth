// app/api/departments/[id]/route.js
import { NextResponse } from "next/server";
import { connectToDatabase } from "@/lib/db/mongoose";
import Department from "@/models/Department";
import User from "@/models/User";
import Company from "@/models/Company";
import {
  requireManager,
  unauthorizedResponse,
  forbiddenResponse,
} from "@/lib/auth/middleware";
import {
  sanitizeInput,
  isValidObjectId,
} from "@/lib/security";

// GET /api/departments/:id - Get single department
export async function GET(request, { params }) {
  try {
    await requireManager(request);

    const { id } = await params;

    if (!isValidObjectId(id)) {
      return NextResponse.json(
        { error: "Invalid department ID" },
        { status: 400 }
      );
    }

    await connectToDatabase();

    const department = await Department.findById(id)
      .populate("managerId", "name email")
      .populate("companyId", "name")
      .populate("parentId", "name")
      .lean();

    if (!department) {
      return NextResponse.json(
        { error: "Department not found" },
        { status: 404 }
      );
    }

    // Get member count
    const memberCount = await User.countDocuments({ departmentId: id });

    return NextResponse.json({
      ...department,
      memberCount,
    });
  } catch (error) {
    if (error.message === "Authentication required") {
      return unauthorizedResponse();
    }
    if (error.message === "Manager access required") {
      return forbiddenResponse();
    }

    console.error("GET /api/departments/[id] error:", error);
    return NextResponse.json(
      { error: "Failed to fetch department" },
      { status: 500 }
    );
  }
}

// PUT /api/departments/:id - Update department
export async function PUT(request, { params }) {
  try {
    const managerUser = await requireManager(request);

    const { id } = await params;

    if (!isValidObjectId(id)) {
      return NextResponse.json(
        { error: "Invalid department ID" },
        { status: 400 }
      );
    }

    const body = await request.json();
    const { name, description, managerId, parentId, status, budget } = body;

    // Validate budget if provided
    if (budget) {
      if (budget.allocated !== undefined && (typeof budget.allocated !== 'number' || budget.allocated < 0)) {
        return NextResponse.json(
          { error: "Budget allocated must be a non-negative number" },
          { status: 400 }
        );
      }
      if (budget.spent !== undefined && (typeof budget.spent !== 'number' || budget.spent < 0)) {
        return NextResponse.json(
          { error: "Budget spent must be a non-negative number" },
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

    await connectToDatabase();

    const department = await Department.findById(id);

    if (!department) {
      return NextResponse.json(
        { error: "Department not found" },
        { status: 404 }
      );
    }

    // Update fields
    if (name !== undefined) {
      const sanitizedName = sanitizeInput(name);

      // Check if name already exists in same company
      const existingDept = await Department.findOne({
        name: sanitizedName,
        companyId: department.companyId,
        _id: { $ne: id },
        status: { $ne: "archived" },
      });

      if (existingDept) {
        return NextResponse.json(
          { error: "Department name already exists in this company" },
          { status: 409 }
        );
      }

      department.name = sanitizedName;
    }

    if (description !== undefined) {
      department.description = sanitizeInput(description);
    }

    if (managerId !== undefined) {
      if (managerId && !isValidObjectId(managerId)) {
        return NextResponse.json(
          { error: "Invalid manager ID" },
          { status: 400 }
        );
      }
      department.managerId = managerId || null;
    }

    if (parentId !== undefined) {
      if (parentId && !isValidObjectId(parentId)) {
        return NextResponse.json(
          { error: "Invalid parent department ID" },
          { status: 400 }
        );
      }

      // Prevent circular references
      if (parentId === id) {
        return NextResponse.json(
          { error: "Department cannot be its own parent" },
          { status: 400 }
        );
      }

      department.parentId = parentId || null;
    }

    if (status !== undefined) {
      if (!["active", "inactive", "archived"].includes(status)) {
        return NextResponse.json(
          { error: "Invalid status" },
          { status: 400 }
        );
      }
      department.status = status;
    }

    if (budget !== undefined) {
      if (budget.allocated !== undefined) {
        department.budget.allocated = budget.allocated;
      }
      if (budget.spent !== undefined) {
        department.budget.spent = budget.spent;
      }
      if (budget.currency !== undefined) {
        department.budget.currency = budget.currency;
      }
      if (budget.period !== undefined) {
        department.budget.period = budget.period;
      }
      if (budget.startDate !== undefined) {
        department.budget.startDate = budget.startDate;
      }
      if (budget.endDate !== undefined) {
        department.budget.endDate = budget.endDate;
      }
    }

    await department.save();

    const updatedDept = await Department.findById(id)
      .populate("managerId", "name email")
      .populate("companyId", "name")
      .populate("parentId", "name")
      .lean();

    return NextResponse.json(updatedDept);
  } catch (error) {
    if (error.message === "Authentication required") {
      return unauthorizedResponse();
    }
    if (error.message === "Manager access required") {
      return forbiddenResponse();
    }

    console.error("PUT /api/departments/[id] error:", error);
    return NextResponse.json(
      { error: "Failed to update department" },
      { status: 500 }
    );
  }
}

// DELETE /api/departments/:id - Delete department
export async function DELETE(request, { params }) {
  try {
    await requireManager(request);

    const { id } = await params;

    if (!isValidObjectId(id)) {
      return NextResponse.json(
        { error: "Invalid department ID" },
        { status: 400 }
      );
    }

    await connectToDatabase();

    const department = await Department.findById(id);

    if (!department) {
      return NextResponse.json(
        { error: "Department not found" },
        { status: 404 }
      );
    }

    // Check if department has members
    const memberCount = await User.countDocuments({ departmentId: id });
    if (memberCount > 0) {
      return NextResponse.json(
        {
          error: `Cannot delete department with ${memberCount} member(s). Please reassign or remove members first.`,
        },
        { status: 400 }
      );
    }

    // Check if department has sub-departments
    const subDeptCount = await Department.countDocuments({ parentId: id });
    if (subDeptCount > 0) {
      return NextResponse.json(
        {
          error: `Cannot delete department with ${subDeptCount} sub-department(s). Please remove or reassign sub-departments first.`,
        },
        { status: 400 }
      );
    }

    await department.deleteOne();

    return NextResponse.json({
      message: "Department deleted successfully",
    });
  } catch (error) {
    if (error.message === "Authentication required") {
      return unauthorizedResponse();
    }
    if (error.message === "Manager access required") {
      return forbiddenResponse();
    }

    console.error("DELETE /api/departments/[id] error:", error);
    return NextResponse.json(
      { error: "Failed to delete department" },
      { status: 500 }
    );
  }
}
