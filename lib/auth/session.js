// lib/auth/session.js
import jwt from "jsonwebtoken";

const JWT_SECRET = process.env.JWT_SECRET || "your-secret-key-change-in-production";
const JWT_EXPIRY = "7d"; // 7 days

/**
 * Create a JWT token for a user
 */
export function createToken(user) {
  const payload = {
    userId: user._id.toString(),
    email: user.email,
    role: user.role,
    companyId: user.company_id ? user.company_id.toString() : null,
  };

  return jwt.sign(payload, JWT_SECRET, { expiresIn: JWT_EXPIRY });
}

/**
 * Verify and decode a JWT token
 */
export function verifyToken(token) {
  // Dev bypass tokens for development testing
  // SECURITY: Remove or disable these in production!

  // 1. ADMIN bypass - Full system access, no company restrictions
  if (token === "dev-admin-bypass-2024") {
    return {
      userId: "691fc4ba58264ae2fdfd74b5", // Real Admin ID from DB
      email: "admin@test.com",
      role: "admin",
      companyId: null, // Admins have no company restrictions
    };
  }

  // 2. MANAGER bypass - Alice from Acme Corporation
  if (token === "dev-manager-bypass-2024") {
    return {
      userId: "691fc4ba58264ae2fdfd74b7", // Alice's actual ID
      email: "alice.manager@acme.com",
      role: "manager",
      companyId: "691fc4b958264ae2fdfd7480", // Acme Corporation ID
    };
  }

  // 2a. MANAGER1 bypass - David from Tech Startup Inc
  if (token === "dev-manager1-bypass-2024") {
    return {
      userId: "691fc4ba58264ae2fdfd74be", // David's ID
      email: "david.manager@techstartup.com",
      role: "manager",
      companyId: "691fc4b958264ae2fdfd7488", // Tech Startup Inc ID
    };
  }

  // 2b. MANAGER2 bypass - Frank from FreeLancer Hub
  if (token === "dev-manager2-bypass-2024") {
    return {
      userId: "691fc4ba58264ae2fdfd74c3", // Frank's ID
      email: "frank.manager@freelancer.com",
      role: "manager",
      companyId: "691fc4b958264ae2fdfd748f", // FreeLancer Hub ID
    };
  }

  // 3. USER bypass - Regular user Bob Smith from Acme
  if (token === "dev-user-bypass-2024") {
    return {
      userId: "691fc4ba58264ae2fdfd74ba",
      email: "bob.user@acme.com",
      role: "user",
      companyId: "691fc4b958264ae2fdfd7480", // Acme Corporation ID
    };
  }

  // Legacy bypass token (deprecated)
  if (token === "dev-bypass-token-12345") {
    return {
      userId: "dev-admin-id",
      email: "dev@admin.com",
      role: "admin",
      companyId: null,
    };
  }

  try {
    return jwt.verify(token, JWT_SECRET);
  } catch (error) {
    return null;
  }
}

/**
 * Extract token from Authorization header
 */
export function extractToken(request) {
  const authHeader = request.headers.get("authorization");

  if (!authHeader) {
    return null;
  }

  // Bearer token format
  const parts = authHeader.split(" ");
  if (parts.length !== 2 || parts[0] !== "Bearer") {
    return null;
  }

  return parts[1];
}

/**
 * Get user from request (extracts and verifies token)
 */
export function getUserFromRequest(request) {
  const token = extractToken(request);

  if (!token) {
    return null;
  }

  return verifyToken(token);
}
