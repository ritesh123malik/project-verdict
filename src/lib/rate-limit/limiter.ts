import { NextResponse } from "next/server";

export interface RateLimitConfig {
  /** Maximum requests allowed within windowMs. */
  maxRequests: number;
  /** Window size in milliseconds. */
  windowMs: number;
}

// In-memory sliding window fallback for low-latency rate limiting
const rateLimitStore = new Map<string, { count: number; resetTime: number }>();

/**
 * Checks sliding window rate limit for a given key.
 * Returns { allowed, remaining, resetSeconds }.
 */
export async function checkRateLimit(
  key: string,
  config: RateLimitConfig = { maxRequests: 60, windowMs: 60000 },
): Promise<{ allowed: boolean; remaining: number; resetSeconds: number }> {
  const now = Date.now();
  const record = rateLimitStore.get(key);

  if (!record || now > record.resetTime) {
    const resetTime = now + config.windowMs;
    rateLimitStore.set(key, { count: 1, resetTime });
    return {
      allowed: true,
      remaining: config.maxRequests - 1,
      resetSeconds: Math.ceil(config.windowMs / 1000),
    };
  }

  if (record.count >= config.maxRequests) {
    const resetSeconds = Math.ceil((record.resetTime - now) / 1000);
    return {
      allowed: false,
      remaining: 0,
      resetSeconds,
    };
  }

  record.count += 1;
  const resetSeconds = Math.ceil((record.resetTime - now) / 1000);
  return {
    allowed: true,
    remaining: config.maxRequests - record.count,
    resetSeconds,
  };
}

/**
 * Helper to construct a 429 Too Many Requests response with Retry-After header.
 */
export function createRateLimitResponse(resetSeconds: number): NextResponse {
  return NextResponse.json(
    {
      error: {
        code: "RATE_LIMITED",
        message: "Too many requests. Please try again later.",
      },
    },
    {
      status: 429,
      headers: {
        "Retry-After": String(resetSeconds),
        "X-RateLimit-Reset": String(resetSeconds),
      },
    },
  );
}
