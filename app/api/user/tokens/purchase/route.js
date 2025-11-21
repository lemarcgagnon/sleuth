// app/api/user/tokens/purchase/route.js
import { NextResponse } from "next/server";
import { connectToDatabase } from "@/lib/db/mongoose";
import User from "@/models/User";
import Transaction from "@/models/Transaction";
import {
  requireAuth,
  unauthorizedResponse,
} from "@/lib/auth/middleware";
import {
  apiRateLimiter,
  getClientIdentifier,
  logSecurityEvent,
} from "@/lib/security";

// Token packages
const TOKEN_PACKAGES = {
  small: { tokens: 1000, price: 10, name: "Starter Pack" },
  medium: { tokens: 10000, price: 90, name: "Professional Pack" },
  large: { tokens: 100000, price: 800, name: "Enterprise Pack" },
};

/**
 * POST /api/user/tokens/purchase
 * Purchase tokens (simplified - in production would integrate with Stripe)
 */
export async function POST(request) {
  try {
    const authUser = await requireAuth(request);

    // Rate limiting
    const clientId = getClientIdentifier(request);
    const rateLimitResult = apiRateLimiter.check(clientId);
    if (!rateLimitResult.allowed) {
      return NextResponse.json({ error: "Too many requests" }, { status: 429 });
    }

    const body = await request.json();
    const { packageType, paymentMethodId } = body;

    // Validate package type
    if (!packageType || !TOKEN_PACKAGES[packageType]) {
      return NextResponse.json(
        { error: "Invalid package type" },
        { status: 400 }
      );
    }

    const tokenPackage = TOKEN_PACKAGES[packageType];

    await connectToDatabase();

    const user = await User.findById(authUser.userId);

    if (!user) {
      return NextResponse.json({ error: "User not found" }, { status: 404 });
    }

    // In production, this would:
    // 1. Create a Stripe payment intent
    // 2. Process payment
    // 3. On success, add tokens
    // For now, we'll simulate successful payment

    // Add tokens to user's balance
    const tokensToAdd = tokenPackage.tokens;
    user.tokens.balance += tokensToAdd;
    user.tokens.limit += tokensToAdd; // Also increase limit

    // Create transaction record
    const transaction = await Transaction.create({
      userId: user._id,
      type: "purchase",
      amount: tokenPackage.price,
      currency: "USD",
      description: `${tokenPackage.name} - ${tokensToAdd.toLocaleString()} tokens`,
      status: "completed",
      metadata: {
        tokensPurchased: tokensToAdd,
        packageType,
      },
    });

    await user.save();

    logSecurityEvent("TOKENS_PURCHASED", {
      userId: authUser.userId,
      packageType,
      tokens: tokensToAdd,
      amount: tokenPackage.price,
      transactionId: transaction._id,
    });

    return NextResponse.json({
      message: "Tokens purchased successfully",
      tokens: {
        purchased: tokensToAdd,
        newBalance: user.tokens.balance,
        newLimit: user.tokens.limit,
      },
      transaction: {
        id: transaction._id,
        amount: tokenPackage.price,
        status: "completed",
      },
    });
  } catch (error) {
    if (error.message === "Authentication required") {
      return unauthorizedResponse();
    }

    console.error("POST /api/user/tokens/purchase error:", error);
    return NextResponse.json(
      { error: "Failed to purchase tokens" },
      { status: 500 }
    );
  }
}

/**
 * GET /api/user/tokens/purchase
 * Get available token packages
 */
export async function GET(request) {
  try {
    await requireAuth(request);

    return NextResponse.json({
      packages: Object.entries(TOKEN_PACKAGES).map(([key, pkg]) => ({
        id: key,
        ...pkg,
        pricePerToken: (pkg.price / pkg.tokens).toFixed(4),
        savings: key === "medium" ? 10 : key === "large" ? 20 : 0,
      })),
    });
  } catch (error) {
    if (error.message === "Authentication required") {
      return unauthorizedResponse();
    }

    console.error("GET /api/user/tokens/purchase error:", error);
    return NextResponse.json(
      { error: "Failed to fetch packages" },
      { status: 500 }
    );
  }
}
