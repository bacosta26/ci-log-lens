import Dexie, { type EntityTable } from "dexie";
import type { AnalysisResult } from "@/types/analysis";

export interface AnalysisRecord {
  id: string;
  timestamp: number;
  platform: "github" | "circleci" | "gitlab";
  owner: string;
  repo: string;
  jobId: string;
  jobUrl: string;
  rootCause: string;
  confidence: string;
  estimatedTime: string;
  feedback?: "helpful" | "not_helpful";
}

export interface CachedAnalysis {
  hash: string;
  timestamp: number;
  result: AnalysisResult;
}

const CACHE_TTL_MS = 7 * 24 * 60 * 60 * 1000; // 7 days

const db = new Dexie("CILogLens") as Dexie & {
  analyses: EntityTable<AnalysisRecord, "id">;
  cache: EntityTable<CachedAnalysis, "hash">;
};

db.version(1).stores({
  analyses: "id, timestamp, platform, owner, repo",
});

db.version(2).stores({
  analyses: "id, timestamp, platform, owner, repo",
  cache: "hash, timestamp",
});

export { db };

// ─── Cache Helpers ──────────────────────────────────────────────────────────

async function hashSnippet(snippet: string): Promise<string> {
  const data = new TextEncoder().encode(snippet);
  const hashBuffer = await crypto.subtle.digest("SHA-256", data);
  return Array.from(new Uint8Array(hashBuffer))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

/** Look up a cached analysis by log snippet. Returns null if miss or expired. */
export async function getCachedAnalysis(
  snippet: string,
): Promise<AnalysisResult | null> {
  const hash = await hashSnippet(snippet);
  const entry = await db.cache.get(hash);
  if (!entry) return null;
  if (Date.now() - entry.timestamp > CACHE_TTL_MS) {
    await db.cache.delete(hash);
    return null;
  }
  return entry.result;
}

/** Save an analysis result to the cache, keyed by log snippet hash. */
export async function cacheAnalysis(
  snippet: string,
  result: AnalysisResult,
): Promise<void> {
  const hash = await hashSnippet(snippet);
  await db.cache.put({ hash, timestamp: Date.now(), result });
}

/** Remove expired cache entries (call periodically). */
export async function pruneCache(): Promise<number> {
  const cutoff = Date.now() - CACHE_TTL_MS;
  return db.cache.where("timestamp").below(cutoff).delete();
}

// ─── History Helpers ────────────────────────────────────────────────────────

/** Save a completed analysis to the history database. */
export async function saveAnalysisRecord(
  record: AnalysisRecord,
): Promise<void> {
  await db.analyses.add(record);
}

/** Get the most recent N analysis records. */
export async function getRecentAnalyses(
  limit: number = 10,
): Promise<AnalysisRecord[]> {
  return db.analyses.orderBy("timestamp").reverse().limit(limit).toArray();
}

/** Get all analyses from the current month. */
export async function getMonthlyAnalyses(): Promise<AnalysisRecord[]> {
  const now = new Date();
  const monthStart = new Date(now.getFullYear(), now.getMonth(), 1).getTime();
  return db.analyses.where("timestamp").aboveOrEqual(monthStart).toArray();
}

/** Get analyses from the last N days. */
export async function getAnalysesSince(days: number): Promise<AnalysisRecord[]> {
  const since = Date.now() - days * 24 * 60 * 60 * 1000;
  return db.analyses.where("timestamp").aboveOrEqual(since).toArray();
}

/** Update feedback on the most recent analysis matching a rootCause. */
export async function updateFeedback(
  rootCause: string,
  feedback: "helpful" | "not_helpful",
): Promise<void> {
  const recent = await db.analyses
    .orderBy("timestamp")
    .reverse()
    .limit(20)
    .toArray();
  const record = recent.find((r) => r.rootCause === rootCause);
  if (record) {
    await db.analyses.update(record.id, { feedback });
  }
}
