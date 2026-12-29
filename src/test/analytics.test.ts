import { describe, expect, it } from "vitest";

import {
  hashVisitor,
  isStatsPath,
  normalizeOwnerKey,
  normalizePath,
  referrerHost,
  tokensMatch,
} from "@/lib/analytics";

describe("Owner analytics helpers", () => {
  it("tracks only public app pages and ignores the stats path", () => {
    expect(normalizePath("/studio")).toBe("/studio");
    expect(normalizePath("/owner-stats?key=secret")).toBeNull();
    expect(normalizePath("/api/collect-visit")).toBeNull();
  });

  it("groups referrers by host and treats missing referrers as direct", () => {
    expect(referrerHost(null)).toBe("direct");
    expect(referrerHost("https://www.pinterest.com/pin/1")).toBe("pinterest.com");
    expect(referrerHost("https://x.com/caked")).toBe("x.com");
  });

  it("hashes visitors without keeping the raw address, and checks tokens safely", () => {
    const hash = hashVisitor("salt", "2026-12-29", "203.0.113.9", "Mozilla");
    expect(hash).toHaveLength(64);
    expect(hash).not.toContain("203.0.113.9");
    expect(tokensMatch("abc", "abc")).toBe(true);
    expect(tokensMatch("abc", "abd")).toBe(false);
    expect(normalizeOwnerKey("  abc/\n")).toBe("abc");
    expect(isStatsPath("/owner-stats")).toBe(true);
    expect(isStatsPath("/owner-stats/")).toBe(true);
  });
});
