// app/api/auth/me/route.js
import { NextResponse } from "next/server";
import { connectToDatabase } from "@/lib/db/mongoose";
import User from "@/models/User";
import { requireAuth, unauthorizedResponse } from "@/lib/auth/middleware";

export async function GET(request) {
  try {
    const authUser = await requireAuth(request);

    await connectToDatabase();

    const user = await User.findById(authUser.userId);

    if (!user) {
      return NextResponse.json({ error: "User not found" }, { status: 404 });
    }

    return NextResponse.json({ user: user.toJSON() });
  } catch (error) {
    if (error.message === "Authentication required") {
      return unauthorizedResponse();
    }

    console.error("GET /api/auth/me error:", error);
    return NextResponse.json(
      { error: "Failed to get user" },
      { status: 500 }
    );
  }
}
