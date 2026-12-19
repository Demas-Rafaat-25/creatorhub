import { NextRequest, NextResponse } from "next/server";
import { getToken } from "next-auth/jwt";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";

// Network boundary. Two jobs, both stateless and cheap:
//   1. per-IP rate limiting (in memory)
//   2. role checks read straight from the JWT cookie
// No database / Prisma calls are allowed in this file.

// 120 requests per minute per IP. RATE_LIMIT_PER_MINUTE only exists so tests
// and load checks can raise the ceiling; it is not needed in normal use.
const RATE_LIMIT = Number.parseInt(process.env.RATE_LIMIT_PER_MINUTE ?? "", 10) || 120;

function isUnder(pathname: string, base: string) {
  return pathname === base || pathname.startsWith(`${base}/`);
}

export async function proxy(req: NextRequest) {
  // 1) Rate limit first, so abusive clients never reach auth or the app
  const ip = getClientIp(req.headers);
  const { isExceeded, retryAfterSeconds, limit, remaining } = checkRateLimit(ip, RATE_LIMIT);

  if (isExceeded) {
    return new NextResponse("Too Many Requests", {
      status: 429,
      headers: { "Retry-After": retryAfterSeconds.toString() },
    });
  }

  // 2) Auth guards (only the protected areas pay for decoding the JWT)
  const { pathname } = req.nextUrl;

  if (isUnder(pathname, "/admin") || isUnder(pathname, "/dashboard")) {
    const token = await getToken({
      req,
      secret: process.env.AUTH_SECRET,
      secureCookie: req.nextUrl.protocol === "https:",
    });

    if (isUnder(pathname, "/admin") && (!token || token.role !== "ADMIN")) {
      return NextResponse.redirect(new URL("/dashboard", req.url));
    }

    if (isUnder(pathname, "/dashboard") && !token) {
      return NextResponse.redirect(new URL("/api/auth/signin", req.url));
    }
  }

  const response = NextResponse.next();
  response.headers.set("X-RateLimit-Limit", String(limit));
  response.headers.set("X-RateLimit-Remaining", String(remaining));
  return response;
}

export const config = {
  // Every page and API route, but not build assets or static images
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp|avif|ico)$).*)",
  ],
};
