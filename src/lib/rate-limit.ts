// In-memory, per-IP request limiter for the network boundary (src/proxy.ts).
// Deliberately tiny: no database, no Prisma, no network calls.
//
// Note: counters live in this server process only. With several instances
// (or serverless) each one keeps its own counts; use a shared store such as
// Redis if you need a global limit.

type Entry = { count: number; reset: number };

const rateLimitMap = new Map<string, Entry>();

// Hard cap so a flood of spoofed IPs cannot grow the map without bound
const MAX_TRACKED_IPS = 10_000;
let lastSweep = 0;

function sweepExpired(now: number, windowMs: number) {
  if (now - lastSweep < windowMs) return;
  lastSweep = now;
  for (const [ip, entry] of rateLimitMap) {
    if (now >= entry.reset) rateLimitMap.delete(ip);
  }
}

export type RateLimitResult = {
  isExceeded: boolean;
  retryAfterSeconds: number;
  limit: number;
  remaining: number;
};

/**
 * Counts one request for `ip` and reports whether it is over the limit.
 * Default: 120 requests per minute per IP.
 */
export function checkRateLimit(
  ip: string,
  limit = 120,
  windowMs = 60_000,
): RateLimitResult {
  const now = Date.now();
  sweepExpired(now, windowMs);

  let entry = rateLimitMap.get(ip);

  // New client, or its window has fully elapsed: start a fresh window
  if (!entry || now >= entry.reset) {
    if (!entry && rateLimitMap.size >= MAX_TRACKED_IPS) {
      // Evict the oldest tracked client (Map keeps insertion order)
      const oldest = rateLimitMap.keys().next().value;
      if (oldest !== undefined) rateLimitMap.delete(oldest);
    }
    entry = { count: 0, reset: now + windowMs };
  }

  entry.count++;
  rateLimitMap.set(ip, entry);

  return {
    isExceeded: entry.count > limit,
    retryAfterSeconds: Math.max(1, Math.ceil((entry.reset - now) / 1000)),
    limit,
    remaining: Math.max(0, limit - entry.count),
  };
}

/**
 * Best-effort client IP from the reverse proxy headers.
 * x-forwarded-for is a comma separated list ("client, proxy1, proxy2"): take the first.
 * Only trustworthy when your own reverse proxy / platform sets or overwrites it.
 */
export function getClientIp(headers: Headers): string {
  const forwardedFor = headers.get("x-forwarded-for")?.split(",")[0]?.trim();
  return forwardedFor || headers.get("x-real-ip")?.trim() || "127.0.0.1";
}

/** Test helpers */
export function resetRateLimits() {
  rateLimitMap.clear();
  lastSweep = 0;
}

export function trackedIpCount() {
  return rateLimitMap.size;
}
