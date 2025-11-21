// app/api/settings/[id]/route.js
import { NextResponse } from "next/server";
import { connectToDatabase } from "@/lib/db/mongoose";
import Settings from "@/models/Settings";
import {
  isValidObjectId,
  apiRateLimiter,
  getClientIdentifier,
  sanitizeInput,
  logSecurityEvent,
} from "@/lib/security";

// GET /api/settings/:id - Get a specific setting
export async function GET(request, { params }) {
  try {
    const { id } = await params;

    // Validate ObjectId
    if (!isValidObjectId(id)) {
      logSecurityEvent("INVALID_OBJECT_ID", {
        endpoint: "/api/settings/[id]",
        id,
      });
      return NextResponse.json({ error: "Invalid setting ID" }, { status: 400 });
    }

    // Rate limiting
    const clientId = getClientIdentifier(request);
    const rateLimitResult = apiRateLimiter.check(clientId);

    if (!rateLimitResult.allowed) {
      return NextResponse.json(
        { error: "Too many requests" },
        { status: 429 }
      );
    }

    await connectToDatabase();

    const setting = await Settings.findById(id).lean();

    if (!setting) {
      return NextResponse.json(
        { error: "Setting not found" },
        { status: 404 }
      );
    }

    return NextResponse.json(setting);
  } catch (error) {
    console.error("GET /api/settings/[id] error:", error);
    return NextResponse.json(
      { error: "Failed to fetch setting" },
      { status: 500 }
    );
  }
}

// PUT /api/settings/:id - Update a setting
export async function PUT(request, { params }) {
  try {
    const { id } = await params;

    // Validate ObjectId
    if (!isValidObjectId(id)) {
      logSecurityEvent("INVALID_OBJECT_ID", {
        endpoint: "/api/settings/[id]",
        id,
      });
      return NextResponse.json({ error: "Invalid setting ID" }, { status: 400 });
    }

    // Rate limiting
    const clientId = getClientIdentifier(request);
    const rateLimitResult = apiRateLimiter.check(clientId);

    if (!rateLimitResult.allowed) {
      return NextResponse.json(
        { error: "Too many requests" },
        { status: 429 }
      );
    }

    const body = await request.json();
    const { label, value, description, isActive } = body;

    await connectToDatabase();

    const setting = await Settings.findById(id);

    if (!setting) {
      return NextResponse.json(
        { error: "Setting not found" },
        { status: 404 }
      );
    }

    // If setting isActive, deactivate others in the same category
    if (isActive && !setting.isActive) {
      await Settings.updateMany(
        { category: setting.category, isActive: true },
        { $set: { isActive: false } }
      );
    }

    // Update fields
    if (label !== undefined) setting.label = sanitizeInput(label);
    if (value !== undefined) setting.value = value;
    if (description !== undefined)
      setting.description = sanitizeInput(description);
    if (isActive !== undefined) setting.isActive = isActive;

    await setting.save();

    return NextResponse.json(setting);
  } catch (error) {
    console.error("PUT /api/settings/[id] error:", error);
    return NextResponse.json(
      { error: "Failed to update setting" },
      { status: 500 }
    );
  }
}

// DELETE /api/settings/:id - Delete a setting
export async function DELETE(request, { params }) {
  try {
    const { id } = await params;

    // Validate ObjectId
    if (!isValidObjectId(id)) {
      logSecurityEvent("INVALID_OBJECT_ID", {
        endpoint: "/api/settings/[id]",
        id,
      });
      return NextResponse.json({ error: "Invalid setting ID" }, { status: 400 });
    }

    // Rate limiting
    const clientId = getClientIdentifier(request);
    const rateLimitResult = apiRateLimiter.check(clientId);

    if (!rateLimitResult.allowed) {
      return NextResponse.json(
        { error: "Too many requests" },
        { status: 429 }
      );
    }

    await connectToDatabase();

    const deleted = await Settings.findByIdAndDelete(id);

    if (!deleted) {
      return NextResponse.json(
        { error: "Setting not found" },
        { status: 404 }
      );
    }

    return NextResponse.json({ message: "Setting deleted" });
  } catch (error) {
    console.error("DELETE /api/settings/[id] error:", error);
    return NextResponse.json(
      { error: "Failed to delete setting" },
      { status: 500 }
    );
  }
}
