// @vitest-environment node
import { readFileSync } from "node:fs";
import { NextRequest } from "next/server";
import type { Mock } from "vitest";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("next-auth/jwt", () => ({ getToken: vi.fn() }));

import { getToken } from "next-auth/jwt";
import { resetRateLimits } from "@/lib/rate-limit";
import { proxy } from "./proxy";

const mockGetToken = getToken as unknown as Mock;

function redirectPath(response: Response): string {
  const location = response.headers.get("location");
  if (!location) throw new Error("expected a redirect with a Location header");
  return new URL(location).pathname;
}

function request(path: string, ip = "198.51.100.1", extraHeaders: Record<string, string> = {}) {
  return new NextRequest(`http://localhost:3000${path}`, {
    headers: { "x-forwarded-for": ip, ...extraHeaders },
  });
}

describe("proxy (rate limiting + auth guards)", () => {
  beforeEach(() => {
    resetRateLimits();
    mockGetToken.mockReset();
    mockGetToken.mockResolvedValue(null);
  });

  it("lets public pages through without decoding the JWT", async () => {
    const response = await proxy(request("/about"));

    expect(response.status).toBe(200);
    expect(response.headers.get("X-RateLimit-Limit")).toBe("120");
    expect(response.headers.get("X-RateLimit-Remaining")).toBe("119");
    expect(mockGetToken).not.toHaveBeenCalled();
  });

  it("answers 429 with a Retry-After header after 120 requests from one IP", async () => {
    for (let i = 0; i < 120; i++) {
      expect((await proxy(request("/blog"))).status).toBe(200);
    }

    const blocked = await proxy(request("/blog"));

    expect(blocked.status).toBe(429);
    expect(await blocked.text()).toBe("Too Many Requests");
    expect(Number(blocked.headers.get("Retry-After"))).toBeGreaterThanOrEqual(1);
    expect(Number(blocked.headers.get("Retry-After"))).toBeLessThanOrEqual(60);
  });

  it("does not block other IPs while one IP is limited", async () => {
    for (let i = 0; i < 121; i++) await proxy(request("/blog", "198.51.100.1"));

    expect((await proxy(request("/blog", "198.51.100.1"))).status).toBe(429);
    expect((await proxy(request("/blog", "198.51.100.2"))).status).toBe(200);
  });

  it("rate limits before any auth work happens", async () => {
    for (let i = 0; i < 121; i++) await proxy(request("/blog"));
    mockGetToken.mockClear();

    const response = await proxy(request("/admin"));

    expect(response.status).toBe(429);
    expect(mockGetToken).not.toHaveBeenCalled();
  });

  it("redirects signed-out visitors from /dashboard to the sign-in page", async () => {
    const response = await proxy(request("/dashboard/posts"));

    expect(response.status).toBe(307);
    expect(redirectPath(response)).toBe("/api/auth/signin");
  });

  it("sends non-admins away from /admin", async () => {
    mockGetToken.mockResolvedValue({ role: "EDITOR" });

    const response = await proxy(request("/admin"));

    expect(response.status).toBe(307);
    expect(redirectPath(response)).toBe("/dashboard");
  });

  it("lets admins into /admin", async () => {
    mockGetToken.mockResolvedValue({ role: "ADMIN" });

    expect((await proxy(request("/admin"))).status).toBe(200);
  });

  describe("session cookie detection (must match Auth.js)", () => {
    afterEach(() => {
      vi.unstubAllEnvs();
    });

    async function secureCookieUsedFor(req: NextRequest) {
      await proxy(req);
      return mockGetToken.mock.calls[0][0].secureCookie;
    }

    it("uses the plain cookie on http (local development)", async () => {
      vi.stubEnv("AUTH_URL", "");
      expect(await secureCookieUsedFor(request("/dashboard"))).toBe(false);
    });

    it("uses the __Secure- cookie when AUTH_URL is https, even if Next only sees http", async () => {
      vi.stubEnv("AUTH_URL", "https://creatorhub.up.railway.app");
      expect(await secureCookieUsedFor(request("/dashboard"))).toBe(true);
    });

    it("follows x-forwarded-proto behind a TLS-terminating proxy when AUTH_URL is unset", async () => {
      vi.stubEnv("AUTH_URL", "");
      expect(
        await secureCookieUsedFor(
          request("/dashboard", "198.51.100.1", { "x-forwarded-proto": "https" }),
        ),
      ).toBe(true);
    });

    it("lets an explicit http AUTH_URL win over forwarded headers", async () => {
      vi.stubEnv("AUTH_URL", "http://localhost:3000");
      expect(
        await secureCookieUsedFor(
          request("/dashboard", "198.51.100.1", { "x-forwarded-proto": "https" }),
        ),
      ).toBe(false);
    });
  });

  it("does not import Prisma or the database layer", () => {
    const source = readFileSync("src/proxy.ts", "utf8");

    expect(source).not.toMatch(/from\s+["'][^"']*(prisma|\/lib\/db)[^"']*["']/i);
  });
});
