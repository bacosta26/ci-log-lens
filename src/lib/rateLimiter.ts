import type { RateLimitData } from "@/types/rateLimit";
import {
  FREE_TIER_LIMIT,
  DEFAULT_RATE_LIMIT,
  getNextMonthStart,
} from "@/types/rateLimit";

const STORAGE_KEY = "rateLimit";

/** Read rate limit data from chrome.storage.local */
async function getRateLimitData(): Promise<RateLimitData> {
  return new Promise((resolve) => {
    chrome.storage.local.get([STORAGE_KEY], (result) => {
      const data = result[STORAGE_KEY] as RateLimitData | undefined;
      resolve(data ?? { ...DEFAULT_RATE_LIMIT });
    });
  });
}

/** Write rate limit data to chrome.storage.local */
async function setRateLimitData(data: RateLimitData): Promise<void> {
  return new Promise((resolve) => {
    chrome.storage.local.set({ [STORAGE_KEY]: data }, resolve);
  });
}

/**
 * Check if the user can perform another analysis.
 * Resets the count if the billing period has rolled over.
 */
export async function canAnalyze(): Promise<boolean> {
  const data = await getRateLimitData();

  // Check if we need to reset (new billing period)
  const today = new Date().toISOString().split("T")[0];
  if (today >= data.resetDate) {
    data.analysisCount = 0;
    data.resetDate = getNextMonthStart();
    await setRateLimitData(data);
  }

  // Pro and team tiers have unlimited analyses
  if (data.tier === "pro" || data.tier === "team") {
    return true;
  }

  return data.analysisCount < FREE_TIER_LIMIT;
}

/** Increment the analysis count by 1. */
export async function incrementCount(): Promise<void> {
  const data = await getRateLimitData();
  data.analysisCount += 1;
  await setRateLimitData(data);
}

/** Reset the count to 0 and set resetDate to the first of next month. */
export async function resetCount(): Promise<void> {
  const data = await getRateLimitData();
  data.analysisCount = 0;
  data.resetDate = getNextMonthStart();
  await setRateLimitData(data);
}

/** Get current usage info for UI display. */
export async function getUsageInfo(): Promise<{
  tier: RateLimitData["tier"];
  count: number;
  limit: number;
  resetDate: string;
}> {
  const data = await getRateLimitData();

  // Auto-reset if period has passed
  const today = new Date().toISOString().split("T")[0];
  if (today >= data.resetDate) {
    data.analysisCount = 0;
    data.resetDate = getNextMonthStart();
    await setRateLimitData(data);
  }

  return {
    tier: data.tier,
    count: data.analysisCount,
    limit: FREE_TIER_LIMIT,
    resetDate: data.resetDate,
  };
}
