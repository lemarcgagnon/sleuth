// lib/security/index.js
// Central export for all security utilities

export {
  isValidObjectId,
  validateMessage,
  validateConversationName,
  validateEmail,
  validatePassword,
} from "./validation.js";

export { sanitizeInput, sanitizeHTML } from "./sanitize.js";

export {
  chatRateLimiter,
  apiRateLimiter,
  authRateLimiter,
  getClientIdentifier,
} from "./rate-limit.js";

export { logSecurityEvent, logAuthEvent, logAPIAccess } from "./logger.js";
