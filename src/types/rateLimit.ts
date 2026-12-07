export interface RateLimitData {
  tier: "free" | "pro" | "team";
  analysisCount: number;
  resetDate: string; // ISO date string (YYYY-MM-DD)
}

export const FREE_TIER_LIMIT = 10;

export const DEFAULT_RATE_LIMIT: RateLimitData = {
  tier: "free",
  analysisCount: 0,
  resetDate: getNextMonthStart(),
};

/** Returns the first day of next month as YYYY-MM-DD */
export function getNextMonthStart(): string {
  const now = new Date();
  const next = new Date(now.getFullYear(), now.getMonth() + 1, 1);
  return next.toISOString().split("T")[0];
}
