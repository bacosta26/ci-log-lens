import { describe, it, expect, vi, beforeEach } from "vitest";
import { getNextMonthStart, FREE_TIER_LIMIT } from "@/types/rateLimit";

// Mock chrome.storage.local
const storageData: Record<string, unknown> = {};

vi.stubGlobal("chrome", {
  storage: {
    local: {
      get: vi.fn(
        (keys: string[], cb: (result: Record<string, unknown>) => void) => {
          const result: Record<string, unknown> = {};
          for (const key of keys) {
            if (key in storageData) result[key] = storageData[key];
          }
          cb(result);
        },
      ),
      set: vi.fn(
        (items: Record<string, unknown>, cb?: () => void) => {
          Object.assign(storageData, items);
          cb?.();
        },
      ),
    },
  },
});

beforeEach(() => {
  for (const key of Object.keys(storageData)) {
    delete storageData[key];
  }
});

describe("getNextMonthStart", () => {
  it("returns a valid YYYY-MM-DD string", () => {
    const result = getNextMonthStart();
    expect(result).toMatch(/^\d{4}-\d{2}-\d{2}$/);
  });

  it("returns the first of a future month", () => {
    const result = getNextMonthStart();
    // Result is YYYY-MM-DD — the day portion should always be "01"
    expect(result).toMatch(/-01$/);
    // Should be in the future
    const today = new Date().toISOString().split("T")[0];
    expect(result > today).toBe(true);
  });
});

describe("rateLimiter", () => {
  it("canAnalyze returns true when under limit", async () => {
    storageData["rateLimit"] = {
      tier: "free",
      analysisCount: 0,
      resetDate: getNextMonthStart(),
    };

    const { canAnalyze } = await import("./rateLimiter");
    expect(await canAnalyze()).toBe(true);
  });

  it("canAnalyze returns false when at limit", async () => {
    storageData["rateLimit"] = {
      tier: "free",
      analysisCount: FREE_TIER_LIMIT,
      resetDate: getNextMonthStart(),
    };

    const { canAnalyze } = await import("./rateLimiter");
    expect(await canAnalyze()).toBe(false);
  });

  it("canAnalyze returns true for pro tier regardless of count", async () => {
    storageData["rateLimit"] = {
      tier: "pro",
      analysisCount: 999,
      resetDate: getNextMonthStart(),
    };

    const { canAnalyze } = await import("./rateLimiter");
    expect(await canAnalyze()).toBe(true);
  });

  it("canAnalyze returns true for team tier regardless of count", async () => {
    storageData["rateLimit"] = {
      tier: "team",
      analysisCount: 999,
      resetDate: getNextMonthStart(),
    };

    const { canAnalyze } = await import("./rateLimiter");
    expect(await canAnalyze()).toBe(true);
  });

  it("incrementCount increases the count by 1", async () => {
    storageData["rateLimit"] = {
      tier: "free",
      analysisCount: 3,
      resetDate: getNextMonthStart(),
    };

    const { incrementCount } = await import("./rateLimiter");
    await incrementCount();

    const data = storageData["rateLimit"] as { analysisCount: number };
    expect(data.analysisCount).toBe(4);
  });

  it("canAnalyze resets count when past resetDate", async () => {
    storageData["rateLimit"] = {
      tier: "free",
      analysisCount: FREE_TIER_LIMIT,
      resetDate: "2020-01-01", // far in the past
    };

    const { canAnalyze } = await import("./rateLimiter");
    // Should reset and return true
    expect(await canAnalyze()).toBe(true);

    const data = storageData["rateLimit"] as { analysisCount: number };
    expect(data.analysisCount).toBe(0);
  });

  it("getUsageInfo returns current usage data", async () => {
    const resetDate = getNextMonthStart();
    storageData["rateLimit"] = {
      tier: "free",
      analysisCount: 5,
      resetDate,
    };

    const { getUsageInfo } = await import("./rateLimiter");
    const info = await getUsageInfo();
    expect(info.tier).toBe("free");
    expect(info.count).toBe(5);
    expect(info.limit).toBe(FREE_TIER_LIMIT);
    expect(info.resetDate).toBe(resetDate);
  });
});
