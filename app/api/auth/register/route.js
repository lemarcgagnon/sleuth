// app/api/auth/register/route.js
import { NextResponse } from "next/server";
import { connectToDatabase } from "@/lib/db/mongoose";
import User from "@/models/User";
import { hashPassword } from "@/lib/auth/password";
import { createToken } from "@/lib/auth/session";
import {
  validateEmail,
  validatePassword,
  sanitizeInput,
} from "@/lib/security";
import { authRateLimiter, getClientIdentifier } from "@/lib/security";
import { logAuthEvent, logSecurityEvent } from "@/lib/security";
import {
  generateVerificationToken,
  sendVerificationEmail,
} from "@/lib/email/sender";

export async function POST(request) {
  const clientId = getClientIdentifier(request);

  try {
    // Rate limiting for auth
    const rateLimitResult = authRateLimiter.check(clientId);
    if (!rateLimitResult.allowed) {
      logSecurityEvent("RATE_LIMIT_EXCEEDED", {
        endpoint: "/api/auth/register",
        clientId,
      });
      return NextResponse.json(
        { error: "Too many registration attempts. Please try again later." },
        { status: 429 }
      );
    }

    const body = await request.json();
    const {
      email,
      password,
      name,
      firstName,
      lastName,
      phone,
      dateOfBirth,
      company,
      jobTitle,
      billing,
      shipping,
      termsAccepted,
    } = body;

    // Validate email
    const emailValidation = validateEmail(email);
    if (!emailValidation.valid) {
      return NextResponse.json(
        { error: emailValidation.error },
        { status: 400 }
      );
    }

    // Validate password
    const passwordValidation = validatePassword(password);
    if (!passwordValidation.valid) {
      return NextResponse.json(
        { error: passwordValidation.error },
        { status: 400 }
      );
    }

    // Validate name
    if (!name || name.trim().length === 0) {
      return NextResponse.json(
        { error: "Name is required" },
        { status: 400 }
      );
    }

    // Validate phone format if provided
    if (phone && !/^[\d\s\-\+\(\)]+$/.test(phone)) {
      return NextResponse.json(
        { error: "Invalid phone number format" },
        { status: 400 }
      );
    }

    // Validate terms acceptance
    if (termsAccepted !== true) {
      return NextResponse.json(
        { error: "You must accept the terms and conditions" },
        { status: 400 }
      );
    }

    const sanitizedName = sanitizeInput(name);

    await connectToDatabase();

    // Check if user already exists
    const existingUser = await User.findOne({
      email: emailValidation.sanitized,
    });

    if (existingUser) {
      logSecurityEvent("REGISTRATION_DUPLICATE_EMAIL", {
        email: emailValidation.sanitized,
        clientId,
      });
      return NextResponse.json(
        { error: "Email already registered" },
        { status: 409 }
      );
    }

    // Hash password
    const hashedPassword = await hashPassword(password);

    // Generate email verification token
    const verificationToken = generateVerificationToken();
    const verificationExpires = new Date(Date.now() + 24 * 60 * 60 * 1000); // 24 hours

    // Determine initial status: if billing/company info provided, require approval
    const requiresApproval = !!(company || billing?.company);
    const initialStatus = requiresApproval
      ? "pending_approval"
      : "pending_verification";

    // Prepare user data
    const userData = {
      email: emailValidation.sanitized,
      password: hashedPassword,
      name: sanitizedName,
      role: "user",
      status: initialStatus,
      emailVerified: false,
      emailVerificationToken: verificationToken,
      emailVerificationExpires: verificationExpires,
      termsAcceptedAt: new Date(),
      termsAcceptedVersion: "1.0",
    };

    // Add optional profile fields
    if (firstName) userData.firstName = sanitizeInput(firstName);
    if (lastName) userData.lastName = sanitizeInput(lastName);
    if (phone) userData.phone = sanitizeInput(phone);
    if (dateOfBirth) userData.dateOfBirth = new Date(dateOfBirth);
    if (company) userData.company = sanitizeInput(company);
    if (jobTitle) userData.jobTitle = sanitizeInput(jobTitle);

    // Add billing information
    if (billing) {
      userData.billing = {
        company: billing.company ? sanitizeInput(billing.company) : undefined,
        address: billing.address
          ? {
              line1: billing.address.line1
                ? sanitizeInput(billing.address.line1)
                : undefined,
              line2: billing.address.line2
                ? sanitizeInput(billing.address.line2)
                : undefined,
              city: billing.address.city
                ? sanitizeInput(billing.address.city)
                : undefined,
              state: billing.address.state
                ? sanitizeInput(billing.address.state)
                : undefined,
              postalCode: billing.address.postalCode
                ? sanitizeInput(billing.address.postalCode)
                : undefined,
              country: billing.address.country
                ? sanitizeInput(billing.address.country)
                : undefined,
            }
          : undefined,
        taxId: billing.taxId ? sanitizeInput(billing.taxId) : undefined,
        vatNumber: billing.vatNumber
          ? sanitizeInput(billing.vatNumber)
          : undefined,
      };
    }

    // Add shipping information
    if (shipping) {
      userData.shipping = {
        address: shipping.address
          ? {
              line1: shipping.address.line1
                ? sanitizeInput(shipping.address.line1)
                : undefined,
              line2: shipping.address.line2
                ? sanitizeInput(shipping.address.line2)
                : undefined,
              city: shipping.address.city
                ? sanitizeInput(shipping.address.city)
                : undefined,
              state: shipping.address.state
                ? sanitizeInput(shipping.address.state)
                : undefined,
              postalCode: shipping.address.postalCode
                ? sanitizeInput(shipping.address.postalCode)
                : undefined,
              country: shipping.address.country
                ? sanitizeInput(shipping.address.country)
                : undefined,
            }
          : undefined,
        phone: shipping.phone ? sanitizeInput(shipping.phone) : undefined,
        instructions: shipping.instructions
          ? sanitizeInput(shipping.instructions)
          : undefined,
      };
    }

    // Create user
    const user = await User.create(userData);

    // Send verification email
    try {
      await sendVerificationEmail(user, verificationToken);
      logAuthEvent("VERIFICATION_EMAIL_SENT", user._id, { clientId });
    } catch (emailError) {
      console.error("Failed to send verification email:", emailError);
      // Don't fail registration if email fails - user can resend
    }

    // Create token (but user still needs to verify email)
    const token = createToken(user);

    logAuthEvent("REGISTER_SUCCESS", user._id, { clientId });

    return NextResponse.json(
      {
        user: user.toJSON(),
        token,
        message:
          "Registration successful! Please check your email to verify your account.",
        requiresVerification: true,
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("POST /api/auth/register error:", error);
    logSecurityEvent("REGISTRATION_ERROR", {
      error: error.message,
      clientId,
    });

    return NextResponse.json(
      { error: "Failed to register user" },
      { status: 500 }
    );
  }
}
