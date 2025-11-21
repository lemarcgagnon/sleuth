// app/api/settings/route.js
import { NextResponse } from "next/server";
import { connectToDatabase } from "@/lib/db/mongoose";
import Settings from "@/models/Settings";
import {
  apiRateLimiter,
  getClientIdentifier,
  sanitizeInput,
  logSecurityEvent,
} from "@/lib/security";

// GET /api/settings - Get all settings or filter by category
export async function GET(request) {
  try {
    // Rate limiting
    const clientId = getClientIdentifier(request);
    const rateLimitResult = apiRateLimiter.check(clientId);

    if (!rateLimitResult.allowed) {
      logSecurityEvent("RATE_LIMIT_EXCEEDED", {
        endpoint: "/api/settings",
        clientId,
      });
      return NextResponse.json(
        {
          error: "Too many requests",
          retryAfter: rateLimitResult.retryAfter,
        },
        {
          status: 429,
          headers: {
            "Retry-After": rateLimitResult.retryAfter.toString(),
          },
        }
      );
    }

    await connectToDatabase();

    const { searchParams } = new URL(request.url);
    const category = searchParams.get("category");

    let query = {};
    if (category) {
      query.category = category;
    }

    const settings = await Settings.find(query).sort({ createdAt: -1 }).lean();

    return NextResponse.json(settings);
  } catch (error) {
    console.error("GET /api/settings error:", error);
    return NextResponse.json(
      { error: "Failed to fetch settings" },
      { status: 500 }
    );
  }
}

// POST /api/settings - Create a new setting
export async function POST(request) {
  try {
    // Rate limiting
    const clientId = getClientIdentifier(request);
    const rateLimitResult = apiRateLimiter.check(clientId);

    if (!rateLimitResult.allowed) {
      logSecurityEvent("RATE_LIMIT_EXCEEDED", {
        endpoint: "/api/settings",
        clientId,
      });
      return NextResponse.json(
        {
          error: "Too many requests",
          retryAfter: rateLimitResult.retryAfter,
        },
        {
          status: 429,
          headers: {
            "Retry-After": rateLimitResult.retryAfter.toString(),
          },
        }
      );
    }

    const body = await request.json();
    const { category, key, label, value, description, isActive, isEncrypted } =
      body;

    // Validate required fields
    if (!category || !key || !label || value === undefined) {
      return NextResponse.json(
        { error: "category, key, label, and value are required" },
        { status: 400 }
      );
    }

    // Sanitize inputs
    const sanitizedKey = sanitizeInput(key);
    const sanitizedLabel = sanitizeInput(label);
    const sanitizedDescription = description
      ? sanitizeInput(description)
      : undefined;

    await connectToDatabase();

    // Check if key already exists
    const existing = await Settings.findOne({ key: sanitizedKey });
    if (existing) {
      return NextResponse.json(
        { error: "Setting with this key already exists" },
        { status: 409 }
      );
    }

    // If setting isActive, deactivate others in the same category
    if (isActive) {
      await Settings.updateMany(
        { category, isActive: true },
        { $set: { isActive: false } }
      );
    }

    const setting = await Settings.create({
      category,
      key: sanitizedKey,
      label: sanitizedLabel,
      value,
      description: sanitizedDescription,
      isActive: isActive || false,
      isEncrypted: isEncrypted || false,
    });

    return NextResponse.json(setting, { status: 201 });
  } catch (error) {
    console.error("POST /api/settings error:", error);
    return NextResponse.json(
      { error: "Failed to create setting" },
      { status: 500 }
    );
  }
}
