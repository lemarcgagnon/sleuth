// lib/security/rate-limit.js

/**
 * Simple in-memory rate limiter
 * For production, use Redis or a proper rate limiting service
 */
class RateLimiter {
  constructor(maxRequests = 10, windowMs = 60000) {
    this.maxRequests = maxRequests;
    this.windowMs = windowMs;
    this.requests = new Map();
  }

  // Clean up old entries periodically
  cleanup() {
    const now = Date.now();
    for (const [key, data] of this.requests.entries()) {
      if (now - data.resetTime > this.windowMs) {
        this.requests.delete(key);
      }
    }
  }

  check(identifier) {
    this.cleanup();

    const now = Date.now();
    const userData = this.requests.get(identifier);

    if (!userData) {
      // First request
      this.requests.set(identifier, {
        count: 1,
        resetTime: now + this.windowMs,
      });
      return { allowed: true, remaining: this.maxRequests - 1 };
    }

    if (now > userData.resetTime) {
      // Window expired, reset
      this.requests.set(identifier, {
        count: 1,
        resetTime: now + this.windowMs,
      });
      return { allowed: true, remaining: this.maxRequests - 1 };
    }

    if (userData.count >= this.maxRequests) {
      // Limit exceeded
      const retryAfter = Math.ceil((userData.resetTime - now) / 1000);
      return {
        allowed: false,
        remaining: 0,
        retryAfter,
      };
    }

    // Increment count
    userData.count++;
    return {
      allowed: true,
      remaining: this.maxRequests - userData.count,
    };
  }
}

// Export rate limiter instances
export const chatRateLimiter = new RateLimiter(10, 60000); // 10 messages per minute
export const apiRateLimiter = new RateLimiter(100, 60000); // 100 API calls per minute
export const authRateLimiter = new RateLimiter(5, 900000); // 5 login attempts per 15 minutes

/**
 * Get client identifier from request (IP address)
 */
export function getClientIdentifier(request) {
  // Try to get real IP from headers (for proxies/load balancers)
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) {
    return forwarded.split(",")[0].trim();
  }

  const realIp = request.headers.get("x-real-ip");
  if (realIp) {
    return realIp;
  }

  // Fallback to connection IP
  return request.ip || "unknown";
}
