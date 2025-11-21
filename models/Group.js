// models/Group.js
import mongoose from "mongoose";

const GroupSchema = new mongoose.Schema(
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
        // Company this group belongs to
        companyId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Company",
            required: true,
            index: true,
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
GroupSchema.index({ name: 1, companyId: 1 }); // Unique name per company? Maybe not strictly enforced but good for lookups
GroupSchema.index({ status: 1 });

// Virtual for member count
GroupSchema.virtual("memberCount", {
    ref: "User",
    localField: "_id",
    foreignField: "groups",
    count: true,
});

// Ensure virtuals are included in JSON
GroupSchema.set("toJSON", { virtuals: true });
GroupSchema.set("toObject", { virtuals: true });

export default mongoose.models.Group || mongoose.model("Group", GroupSchema);
