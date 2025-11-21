// app/api/settings/providers/route.js
import { NextResponse } from "next/server";
import { getAvailableProviders, getProviderMetadata } from "@/lib/llm-providers";
import {
  apiRateLimiter,
  getClientIdentifier,
} from "@/lib/security";

// GET /api/settings/providers - Get all available LLM providers
export async function GET(request) {
  try {
    // Rate limiting
    const clientId = getClientIdentifier(request);
    const rateLimitResult = apiRateLimiter.check(clientId);

    if (!rateLimitResult.allowed) {
      return NextResponse.json(
        { error: "Too many requests" },
        { status: 429 }
      );
    }

    const { searchParams } = new URL(request.url);
    const providerName = searchParams.get("name");

    // If specific provider requested, return its metadata
    if (providerName) {
      try {
        const metadata = getProviderMetadata(providerName);
        return NextResponse.json(metadata);
      } catch (error) {
        return NextResponse.json(
          { error: error.message },
          { status: 404 }
        );
      }
    }

    // Return all available providers
    const providers = getAvailableProviders();
    return NextResponse.json(providers);
  } catch (error) {
    console.error("GET /api/settings/providers error:", error);
    return NextResponse.json(
      { error: "Failed to fetch providers" },
      { status: 500 }
    );
  }
}
