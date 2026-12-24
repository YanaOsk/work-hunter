import { describe, it, expect, beforeEach } from "vitest";
import { hitCounter, resetRateLimitsForTests } from "@/lib/rateLimit";
import { escapeDeep, escapeHtml } from "@/lib/html";

describe("rate limit counters", () => {
  beforeEach(() => resetRateLimitsForTests());

  it("limits after maxRequests within the window", () => {
    const now = 1_000_000;
    expect(hitCounter("a", 60_000, 2, now)).toBeNull();
    expect(hitCounter("a", 60_000, 2, now)).toBeNull();
    expect(hitCounter("a", 60_000, 2, now)).toBe(60);
  });

  it("resets after the window", () => {
    const now = 1_000_000;
    hitCounter("a", 1000, 1, now);
    expect(hitCounter("a", 1000, 1, now)).not.toBeNull();
    expect(hitCounter("a", 1000, 1, now + 1001)).toBeNull();
  });

  it("buckets are independent (Scout chat no longer eats the advisor quota)", () => {
    const now = 1_000_000;
    hitCounter("scout:u@x", 60_000, 1, now);
    expect(hitCounter("scout:u@x", 60_000, 1, now)).not.toBeNull();
    expect(hitCounter("advisor-chat:u@x", 60_000, 1, now)).toBeNull();
  });
});

describe("html escaping for the summary email", () => {
  it("escapes markup", () => {
    expect(escapeHtml(`<img src=x onerror="a">&'`)).toBe("&lt;img src=x onerror=&quot;a&quot;&gt;&amp;&#39;");
  });

  it("escapes nested state but keeps keys, numbers and nulls", () => {
    const out = escapeDeep({ a: "<b>", n: 5, z: null, list: ["<i>", { t: "\"q\"" }] });
    expect(out).toEqual({ a: "&lt;b&gt;", n: 5, z: null, list: ["&lt;i&gt;", { t: "&quot;q&quot;" }] });
  });
});
