import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import {
  checkRateLimit,
  getClientIp,
  resetRateLimits,
  trackedIpCount,
} from "./rate-limit";

describe("checkRateLimit", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-12-19T12:00:00.000Z"));
    resetRateLimits();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("allows up to 120 requests per minute by default", () => {
    for (let i = 1; i <= 120; i++) {
      expect(checkRateLimit("1.1.1.1").isExceeded).toBe(false);
    }
  });

  it("blocks the 121st request inside the same minute", () => {
    for (let i = 0; i < 120; i++) checkRateLimit("1.1.1.1");

    const result = checkRateLimit("1.1.1.1");

    expect(result.isExceeded).toBe(true);
    expect(result.remaining).toBe(0);
  });

  it("keeps blocking while the window is still open", () => {
    for (let i = 0; i < 125; i++) checkRateLimit("1.1.1.1");

    vi.advanceTimersByTime(30_000);

    expect(checkRateLimit("1.1.1.1").isExceeded).toBe(true);
  });

  it("reports how many seconds are left until the window resets", () => {
    const first = checkRateLimit("1.1.1.1", 1);
    expect(first.retryAfterSeconds).toBe(60);

    vi.advanceTimersByTime(20_000);
    const blocked = checkRateLimit("1.1.1.1", 1);

    expect(blocked.isExceeded).toBe(true);
    expect(blocked.retryAfterSeconds).toBe(40);
  });

  it("rounds Retry-After up and never reports less than 1 second", () => {
    checkRateLimit("1.1.1.1", 1);

    vi.advanceTimersByTime(59_400); // 600 ms left
    expect(checkRateLimit("1.1.1.1", 1).retryAfterSeconds).toBe(1);
  });

  it("tracks every IP separately", () => {
    for (let i = 0; i < 121; i++) checkRateLimit("1.1.1.1");

    expect(checkRateLimit("1.1.1.1").isExceeded).toBe(true);
    expect(checkRateLimit("2.2.2.2").isExceeded).toBe(false);
  });

  it("starts a fresh window once the previous one has elapsed", () => {
    for (let i = 0; i < 121; i++) checkRateLimit("1.1.1.1");
    expect(checkRateLimit("1.1.1.1").isExceeded).toBe(true);

    vi.advanceTimersByTime(60_000);

    const result = checkRateLimit("1.1.1.1");
    expect(result.isExceeded).toBe(false);
    expect(result.remaining).toBe(119);
  });

  it("counts remaining requests down to zero", () => {
    expect(checkRateLimit("1.1.1.1", 3).remaining).toBe(2);
    expect(checkRateLimit("1.1.1.1", 3).remaining).toBe(1);
    expect(checkRateLimit("1.1.1.1", 3).remaining).toBe(0);
    expect(checkRateLimit("1.1.1.1", 3).remaining).toBe(0);
  });

  it("supports a custom limit and window", () => {
    expect(checkRateLimit("1.1.1.1", 2, 10_000).isExceeded).toBe(false);
    expect(checkRateLimit("1.1.1.1", 2, 10_000).isExceeded).toBe(false);
    expect(checkRateLimit("1.1.1.1", 2, 10_000).isExceeded).toBe(true);

    vi.advanceTimersByTime(10_000);

    expect(checkRateLimit("1.1.1.1", 2, 10_000).isExceeded).toBe(false);
  });

  it("treats an expired entry as a new window even when no sweep has run yet", () => {
    // 10 s window, then a call that asks for a 60 s window 15 s later:
    // the sweep is not due (15 s < 60 s) but the old entry is already expired.
    expect(checkRateLimit("1.1.1.1", 1, 10_000).isExceeded).toBe(false);
    expect(checkRateLimit("1.1.1.1", 1, 10_000).isExceeded).toBe(true);

    vi.advanceTimersByTime(15_000);

    expect(checkRateLimit("1.1.1.1", 1, 60_000).isExceeded).toBe(false);
  });

  it("forgets expired clients so the store cannot grow forever", () => {
    for (let i = 0; i < 50; i++) checkRateLimit(`10.0.0.${i}`);
    expect(trackedIpCount()).toBe(50);

    vi.advanceTimersByTime(61_000);
    checkRateLimit("203.0.113.9"); // any later call triggers the sweep

    expect(trackedIpCount()).toBe(1);
  });
});

describe("getClientIp", () => {
  it("uses the first address of x-forwarded-for (not the whole list)", () => {
    const headers = new Headers({ "x-forwarded-for": "203.0.113.7, 10.0.0.1, 10.0.0.2" });

    expect(getClientIp(headers)).toBe("203.0.113.7");
  });

  it("trims whitespace around the address", () => {
    const headers = new Headers({ "x-forwarded-for": "   198.51.100.4  " });

    expect(getClientIp(headers)).toBe("198.51.100.4");
  });

  it("falls back to x-real-ip, then to localhost", () => {
    expect(getClientIp(new Headers({ "x-real-ip": "192.0.2.10" }))).toBe("192.0.2.10");
    expect(getClientIp(new Headers())).toBe("127.0.0.1");
  });
});
