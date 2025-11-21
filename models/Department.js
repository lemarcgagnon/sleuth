// models/Department.js
import mongoose from "mongoose";

const DepartmentSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
    },
    description: {
      type: String,
      trim: true,
    },
    // Department manager (if any)
    managerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
    },
    // Parent department for nested structure
    parentId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Department",
    },
    // Company this department belongs to
    companyId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Company",
    },
    // Created by (admin or manager)
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    status: {
      type: String,
      enum: ["active", "inactive", "archived"],
      default: "active",
    },
    // Budget management
    budget: {
      allocated: {
        type: Number,
        default: 0,
        min: 0,
      },
      spent: {
        type: Number,
        default: 0,
        min: 0,
      },
      currency: {
        type: String,
        default: "USD",
        uppercase: true,
      },
      period: {
        type: String,
        enum: ["monthly", "quarterly", "annual", "custom"],
        default: "monthly",
      },
      startDate: {
        type: Date,
        default: Date.now,
      },
      endDate: {
        type: Date,
      },
    },
    // Settings
    settings: {
      allowSubDepartments: {
        type: Boolean,
        default: true,
      },
      maxUsers: {
        type: Number,
        default: null, // null means unlimited
      },
    },
    // Metadata
    metadata: {
      type: Map,
      of: String,
    },
  },
  {
    timestamps: true,
  }
);

// Indexes
DepartmentSchema.index({ name: 1 });
DepartmentSchema.index({ companyId: 1 });
DepartmentSchema.index({ managerId: 1 });
DepartmentSchema.index({ parentId: 1 });
DepartmentSchema.index({ createdBy: 1 });
DepartmentSchema.index({ status: 1 });

// Virtual for member count
DepartmentSchema.virtual("memberCount", {
  ref: "User",
  localField: "_id",
  foreignField: "departmentId",
  count: true,
});

// Ensure virtuals are included in JSON
DepartmentSchema.set("toJSON", { virtuals: true });
DepartmentSchema.set("toObject", { virtuals: true });

// Instance methods for budget management
DepartmentSchema.methods.getRemainingBudget = function () {
  return this.budget.allocated - this.budget.spent;
};

DepartmentSchema.methods.getBudgetUtilization = function () {
  if (this.budget.allocated === 0) return 0;
  return (this.budget.spent / this.budget.allocated) * 100;
};

DepartmentSchema.methods.isBudgetExceeded = function () {
  return this.budget.spent > this.budget.allocated;
};

DepartmentSchema.methods.addSpending = async function (amount) {
  if (amount < 0) {
    throw new Error("Spending amount cannot be negative");
  }
  this.budget.spent += amount;
  await this.save();
  return this.budget;
};

DepartmentSchema.methods.updateBudget = async function (allocated, period = null) {
  if (allocated < 0) {
    throw new Error("Budget allocation cannot be negative");
  }
  this.budget.allocated = allocated;
  if (period) {
    this.budget.period = period;
  }
  await this.save();
  return this.budget;
};

export default mongoose.models.Department ||
  mongoose.model("Department", DepartmentSchema);
