// lib/security/logger.js

/**
 * Security event logging
 */
export function logSecurityEvent(type, details) {
  const timestamp = new Date().toISOString();
  console.warn(`[SECURITY] ${timestamp} - ${type}:`, details);

  // TODO: In production, send to logging service (Sentry, LogRocket, DataDog, etc.)
  // Example:
  // if (process.env.NODE_ENV === 'production') {
  //   sendToLoggingService({ type, details, timestamp });
  // }
}

/**
 * Log authentication events
 */
export function logAuthEvent(type, userId, details = {}) {
  logSecurityEvent(`AUTH_${type}`, {
    userId,
    ...details,
  });
}

/**
 * Log API access
 */
export function logAPIAccess(endpoint, method, userId, statusCode) {
  if (process.env.LOG_API_ACCESS === "true") {
    console.log(`[API] ${method} ${endpoint} - User: ${userId} - Status: ${statusCode}`);
  }
}
