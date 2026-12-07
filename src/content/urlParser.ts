import type { RunInfo } from "@/types/messages";

const RUN_URL_PATTERN =
  /^https:\/\/github\.com\/([^/]+)\/([^/]+)\/actions\/runs\/(\d+)/;

/**
 * Parse the current GitHub Actions run URL into structured parts.
 * Expected: https://github.com/{owner}/{repo}/actions/runs/{runId}
 * May also have /jobs/{jobId} or /attempts/{attemptNumber} suffixes.
 */
export function parseRunUrl(
  url: string = window.location.href,
): RunInfo | null {
  const match = url.match(RUN_URL_PATTERN);
  if (!match) return null;

  return {
    owner: match[1],
    repo: match[2],
    runId: match[3],
  };
}

/**
 * Build a unique key for tracking analyzed runs.
 * Includes the attempt number to avoid re-analyzing successful re-runs.
 */
export function buildRunKey(
  url: string = window.location.href,
): string | null {
  const runInfo = parseRunUrl(url);
  if (!runInfo) return null;

  const attemptMatch = url.match(/\/attempts\/(\d+)/);
  const attempt = attemptMatch ? attemptMatch[1] : "1";

  return `${runInfo.owner}/${runInfo.repo}/${runInfo.runId}/attempt-${attempt}`;
}
