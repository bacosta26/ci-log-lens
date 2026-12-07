const ANSI_REGEX = /\x1b\[[0-9;]*m/g;

const ERROR_KEYWORDS = [
  "Error",
  "FAIL",
  "Exception",
  "exit code",
  "error:",
  "failed",
] as const;

const LINES_BEFORE = 100;
const LINES_AFTER = 400;
const MAX_SNIPPET_LINES = 500;
const SMALL_LOG_THRESHOLD = 200;
const FALLBACK_TAIL_LINES = 300;

/**
 * Extract the error-relevant snippet from a CI log.
 *
 * 1. Strips ANSI color codes
 * 2. If the log is small (<= 200 lines), returns the entire log
 * 3. Searches backwards for the last error keyword match
 * 4. Returns a window of 100 lines before → 400 lines after the match
 * 5. If no keyword found, returns the last 300 lines (tail)
 */
export function extractErrorSnippet(fullLog: string): string {
  const cleaned = fullLog.replace(ANSI_REGEX, "");
  const lines = cleaned.split("\n");

  if (lines.length <= SMALL_LOG_THRESHOLD) {
    return cleaned;
  }

  // Search backwards for the last occurrence of any error keyword
  let matchLineIndex = -1;
  for (let i = lines.length - 1; i >= 0; i--) {
    const line = lines[i];
    for (const keyword of ERROR_KEYWORDS) {
      if (line.includes(keyword)) {
        matchLineIndex = i;
        break;
      }
    }
    if (matchLineIndex >= 0) break;
  }

  // No keyword found — return tail of log
  if (matchLineIndex < 0) {
    const start = Math.max(0, lines.length - FALLBACK_TAIL_LINES);
    return lines.slice(start).join("\n");
  }

  // Extract window around the match
  const start = Math.max(0, matchLineIndex - LINES_BEFORE);
  const end = Math.min(lines.length, matchLineIndex + LINES_AFTER + 1);
  const snippet = lines.slice(start, Math.min(start + MAX_SNIPPET_LINES, end));

  return snippet.join("\n");
}
