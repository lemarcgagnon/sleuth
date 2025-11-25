// lib/security/sanitize.js
import validator from "validator";

/**
 * Sanitize user input to prevent XSS attacks
 * Serverless-compatible (no jsdom/DOMPurify dependency)
 */
export function sanitizeInput(input) {
  if (typeof input !== "string") {
    return input;
  }

  // Remove any HTML tags using regex (simple but effective for server-side)
  let sanitized = input.replace(/<[^>]*>/g, '');

  // Remove any script tags and their content
  sanitized = sanitized.replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, '');

  // Remove any event handlers (onclick, onerror, etc.)
  sanitized = sanitized.replace(/on\w+\s*=\s*["']?[^"']*["']?/gi, '');

  // Remove javascript: protocol
  sanitized = sanitized.replace(/javascript:/gi, '');

  // Trim whitespace
  sanitized = validator.trim(sanitized);

  // Escape special characters
  sanitized = validator.escape(sanitized);

  return sanitized;
}

/**
 * Sanitize HTML but allow safe tags
 * For serverless compatibility, we use a simple whitelist approach
 */
export function sanitizeHTML(input) {
  if (typeof input !== "string") {
    return input;
  }

  // For now, treat as plain text in serverless environment
  // If rich text is needed, consider using a different approach client-side
  return sanitizeInput(input);
}

