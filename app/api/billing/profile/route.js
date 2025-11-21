// app/api/billing/profile/route.js
import { NextResponse } from "next/server";
import { connectToDatabase } from "@/lib/db/mongoose";
import User from "@/models/User";
import {
  requireAuth,
  unauthorizedResponse,
} from "@/lib/auth/middleware";
import {
  sanitizeInput,
  apiRateLimiter,
  getClientIdentifier,
  logSecurityEvent,
} from "@/lib/security";

/**
 * GET /api/billing/profile
 * Get user's billing profile
 */
export async function GET(request) {
  try {
    const user = await requireAuth(request);

    // Rate limiting
    const clientId = getClientIdentifier(request);
    const rateLimitResult = apiRateLimiter.check(clientId);
    if (!rateLimitResult.allowed) {
      return NextResponse.json({ error: "Too many requests" }, { status: 429 });
    }

    await connectToDatabase();

    const userDoc = await User.findById(user.userId).select(
      "billing shipping email name phone company"
    );

    if (!userDoc) {
      return NextResponse.json({ error: "User not found" }, { status: 404 });
    }

    return NextResponse.json({
      billing: userDoc.billing || {},
      shipping: userDoc.shipping || {},
      email: userDoc.email,
      name: userDoc.name,
      phone: userDoc.phone,
      company: userDoc.company,
    });
  } catch (error) {
    if (error.message === "Authentication required") {
      return unauthorizedResponse();
    }

    console.error("GET /api/billing/profile error:", error);
    return NextResponse.json(
      { error: "Failed to fetch billing profile" },
      { status: 500 }
    );
  }
}

/**
 * PUT /api/billing/profile
 * Update user's billing profile
 */
export async function PUT(request) {
  try {
    const user = await requireAuth(request);

    // Rate limiting
    const clientId = getClientIdentifier(request);
    const rateLimitResult = apiRateLimiter.check(clientId);
    if (!rateLimitResult.allowed) {
      return NextResponse.json({ error: "Too many requests" }, { status: 429 });
    }

    const body = await request.json();
    const { billing, shipping } = body;

    await connectToDatabase();

    const userDoc = await User.findById(user.userId);

    if (!userDoc) {
      return NextResponse.json({ error: "User not found" }, { status: 404 });
    }

    // Update billing information
    if (billing) {
      if (!userDoc.billing) userDoc.billing = {};

      if (billing.company !== undefined) {
        userDoc.billing.company = sanitizeInput(billing.company);
      }

      if (billing.address) {
        if (!userDoc.billing.address) userDoc.billing.address = {};

        if (billing.address.line1 !== undefined) {
          userDoc.billing.address.line1 = sanitizeInput(billing.address.line1);
        }
        if (billing.address.line2 !== undefined) {
          userDoc.billing.address.line2 = sanitizeInput(billing.address.line2);
        }
        if (billing.address.city !== undefined) {
          userDoc.billing.address.city = sanitizeInput(billing.address.city);
        }
        if (billing.address.state !== undefined) {
          userDoc.billing.address.state = sanitizeInput(billing.address.state);
        }
        if (billing.address.postalCode !== undefined) {
          userDoc.billing.address.postalCode = sanitizeInput(
            billing.address.postalCode
          );
        }
        if (billing.address.country !== undefined) {
          userDoc.billing.address.country = sanitizeInput(
            billing.address.country
          );
        }
      }

      if (billing.taxId !== undefined) {
        userDoc.billing.taxId = sanitizeInput(billing.taxId);
      }
      if (billing.vatNumber !== undefined) {
        userDoc.billing.vatNumber = sanitizeInput(billing.vatNumber);
      }
    }

    // Update shipping information
    if (shipping) {
      if (!userDoc.shipping) userDoc.shipping = {};

      if (shipping.address) {
        if (!userDoc.shipping.address) userDoc.shipping.address = {};

        if (shipping.address.line1 !== undefined) {
          userDoc.shipping.address.line1 = sanitizeInput(
            shipping.address.line1
          );
        }
        if (shipping.address.line2 !== undefined) {
          userDoc.shipping.address.line2 = sanitizeInput(
            shipping.address.line2
          );
        }
        if (shipping.address.city !== undefined) {
          userDoc.shipping.address.city = sanitizeInput(shipping.address.city);
        }
        if (shipping.address.state !== undefined) {
          userDoc.shipping.address.state = sanitizeInput(
            shipping.address.state
          );
        }
        if (shipping.address.postalCode !== undefined) {
          userDoc.shipping.address.postalCode = sanitizeInput(
            shipping.address.postalCode
          );
        }
        if (shipping.address.country !== undefined) {
          userDoc.shipping.address.country = sanitizeInput(
            shipping.address.country
          );
        }
      }

      if (shipping.phone !== undefined) {
        userDoc.shipping.phone = sanitizeInput(shipping.phone);
      }
      if (shipping.instructions !== undefined) {
        userDoc.shipping.instructions = sanitizeInput(shipping.instructions);
      }
    }

    await userDoc.save();

    logSecurityEvent("BILLING_PROFILE_UPDATED", {
      userId: user.userId,
      updatedFields: {
        billing: !!billing,
        shipping: !!shipping,
      },
    });

    return NextResponse.json({
      message: "Billing profile updated successfully",
      billing: userDoc.billing,
      shipping: userDoc.shipping,
    });
  } catch (error) {
    if (error.message === "Authentication required") {
      return unauthorizedResponse();
    }

    console.error("PUT /api/billing/profile error:", error);
    return NextResponse.json(
      { error: "Failed to update billing profile" },
      { status: 500 }
    );
  }
}
