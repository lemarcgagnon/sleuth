// lib/security/sanitize.js
import validator from "validator";
import DOMPurify from "isomorphic-dompurify";

/**
 * Sanitize user input to prevent XSS attacks
 */
export function sanitizeInput(input) {
  if (typeof input !== "string") {
    return input;
  }

  // Remove any HTML tags and scripts
  const sanitized = DOMPurify.sanitize(input, {
    ALLOWED_TAGS: [], // No HTML allowed
    ALLOWED_ATTR: [],
  });

  // Additional validation
  return validator.trim(sanitized);
}

/**
 * Sanitize HTML but allow safe tags
 */
export function sanitizeHTML(input) {
  if (typeof input !== "string") {
    return input;
  }

  // Allow only safe HTML tags
  return DOMPurify.sanitize(input, {
    ALLOWED_TAGS: ["b", "i", "em", "strong", "a", "p", "br"],
    ALLOWED_ATTR: ["href"],
  });
}
