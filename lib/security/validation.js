// lib/security/validation.js
import mongoose from "mongoose";
import { sanitizeInput } from "./sanitize.js";

/**
 * Validate if a string is a valid MongoDB ObjectId
 * Protects against NoSQL injection
 */
export function isValidObjectId(id) {
  if (!id || typeof id !== "string") {
    return false;
  }
  return mongoose.Types.ObjectId.isValid(id) && /^[a-f\d]{24}$/i.test(id);
}

/**
 * Validate and sanitize message content
 */
export function validateMessage(message) {
  if (!message || typeof message !== "string") {
    return { valid: false, error: "Message must be a string" };
  }

  const sanitized = sanitizeInput(message);

  if (sanitized.length === 0) {
    return { valid: false, error: "Message cannot be empty" };
  }

  if (sanitized.length > 10000) {
    return { valid: false, error: "Message too long (max 10000 characters)" };
  }

  return { valid: true, sanitized };
}

/**
 * Validate conversation name
 */
export function validateConversationName(name) {
  if (!name || typeof name !== "string") {
    return { valid: false, error: "Name must be a string" };
  }

  const sanitized = sanitizeInput(name);

  if (sanitized.length === 0) {
    return { valid: false, error: "Name cannot be empty" };
  }

  if (sanitized.length > 200) {
    return { valid: false, error: "Name too long (max 200 characters)" };
  }

  return { valid: true, sanitized };
}

/**
 * Validate email format
 */
export function validateEmail(email) {
  if (!email || typeof email !== "string") {
    return { valid: false, error: "Email must be a string" };
  }

  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!emailRegex.test(email)) {
    return { valid: false, error: "Invalid email format" };
  }

  return { valid: true, sanitized: email.toLowerCase().trim() };
}

/**
 * Common weak passwords to block
 */
const COMMON_PASSWORDS = [
  "password",
  "password123",
  "12345678",
  "123456789",
  "qwerty",
  "abc123",
  "monkey",
  "letmein",
  "trustno1",
  "dragon",
  "baseball",
  "iloveyou",
  "master",
  "sunshine",
  "ashley",
  "bailey",
  "shadow",
  "superman",
  "qazwsx",
  "michael",
  "football",
];

/**
 * Validate password strength
 * Requirements:
 * - At least 8 characters
 * - At least one uppercase letter
 * - At least one lowercase letter
 * - At least one number
 * - At least one special character (recommended)
 * - Not a common password
 */
export function validatePassword(password) {
  if (!password || typeof password !== "string") {
    return { valid: false, error: "Password must be a string" };
  }

  // Length check
  if (password.length < 8) {
    return {
      valid: false,
      error: "Password must be at least 8 characters long",
    };
  }

  if (password.length > 100) {
    return { valid: false, error: "Password too long (max 100 characters)" };
  }

  // Check for uppercase letter
  const hasUppercase = /[A-Z]/.test(password);
  if (!hasUppercase) {
    return {
      valid: false,
      error: "Password must contain at least one uppercase letter",
    };
  }

  // Check for lowercase letter
  const hasLowercase = /[a-z]/.test(password);
  if (!hasLowercase) {
    return {
      valid: false,
      error: "Password must contain at least one lowercase letter",
    };
  }

  // Check for number
  const hasNumber = /\d/.test(password);
  if (!hasNumber) {
    return {
      valid: false,
      error: "Password must contain at least one number",
    };
  }

  // Check for special character (recommended but not required for basic validation)
  const hasSpecialChar = /[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?]/.test(
    password
  );

  // Check against common passwords
  if (COMMON_PASSWORDS.includes(password.toLowerCase())) {
    return {
      valid: false,
      error: "This password is too common. Please choose a stronger password.",
    };
  }

  // Check for sequential characters
  const hasSequential =
    /(?:abc|bcd|cde|def|efg|fgh|ghi|hij|ijk|jkl|klm|lmn|mno|nop|opq|pqr|qrs|rst|stu|tuv|uvw|vwx|wxy|xyz|012|123|234|345|456|567|678|789)/i.test(
      password
    );
  if (hasSequential) {
    return {
      valid: false,
      error:
        "Password contains sequential characters. Please choose a stronger password.",
    };
  }

  // Return success with strength indicator
  const strength = calculatePasswordStrength(password);

  return {
    valid: true,
    strength: strength,
    hasSpecialChar: hasSpecialChar,
    suggestions: !hasSpecialChar
      ? ["Consider adding special characters for extra security"]
      : [],
  };
}

/**
 * Calculate password strength score (0-100)
 */
function calculatePasswordStrength(password) {
  let score = 0;

  // Length score (up to 30 points)
  score += Math.min(30, password.length * 2);

  // Character diversity (up to 40 points)
  if (/[a-z]/.test(password)) score += 10;
  if (/[A-Z]/.test(password)) score += 10;
  if (/\d/.test(password)) score += 10;
  if (/[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?]/.test(password)) score += 10;

  // Complexity bonus (up to 30 points)
  const uniqueChars = new Set(password).size;
  score += Math.min(30, uniqueChars * 2);

  // Cap at 100
  return Math.min(100, score);
}
