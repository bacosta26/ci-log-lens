import JSZip from "jszip";
import type { FetchLogsResult } from "@/types/github";

const LOG_PREFIX = "[CI Log Lens]";
const MAX_RETRIES = 3;
const BASE_DELAY_MS = 1000;

/**
 * Fetch GitHub Actions logs for a workflow run, extract the ZIP,
 * and return the log content for a specific job.
 *
 * GitHub API: GET /repos/{owner}/{repo}/actions/runs/{run_id}/logs
 * Returns a 302 redirect to a ZIP download URL.
 */
export async function fetchGitHubLogs(
  owner: string,
  repo: string,
  runId: string,
  jobName: string,
  token: string,
): Promise<FetchLogsResult> {
  const url = `https://api.github.com/repos/${owner}/${repo}/actions/runs/${runId}/logs`;
  console.log(`${LOG_PREFIX} Fetching logs: ${owner}/${repo} run #${runId}`);

  let lastError = "";

  for (let attempt = 0; attempt < MAX_RETRIES; attempt++) {
    try {
      const response = await fetch(url, {
        headers: {
          Authorization: `Bearer ${token}`,
          Accept: "application/vnd.github+json",
        },
      });

      if (!response.ok) {
        const result = handleHttpError(response);
        if (result) return result;
        // For other errors, fall through to retry
        lastError = `HTTP ${response.status}`;
        throw new Error(lastError);
      }

      const buffer = await response.arrayBuffer();
      console.log(
        `${LOG_PREFIX} Downloaded ZIP: ${(buffer.byteLength / 1024).toFixed(1)} KB`,
      );

      return await extractJobLogs(buffer, jobName);
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);

      // Don't retry auth/not-found/rate-limit errors
      if (
        message.includes("Invalid") ||
        message.includes("not found") ||
        message.includes("rate limit")
      ) {
        return { success: false, error: message };
      }

      lastError = message;
      console.warn(
        `${LOG_PREFIX} Attempt ${attempt + 1}/${MAX_RETRIES} failed: ${message}`,
      );

      if (attempt < MAX_RETRIES - 1) {
        const delay = BASE_DELAY_MS * Math.pow(2, attempt);
        await sleep(delay);
      }
    }
  }

  return {
    success: false,
    error: `Failed after ${MAX_RETRIES} retries. Last error: ${lastError}`,
  };
}

/**
 * Map HTTP error codes to user-friendly messages.
 * Returns a FetchLogsResult for known errors, or null for retriable errors.
 */
function handleHttpError(
  response: Response,
): FetchLogsResult | null {
  switch (response.status) {
    case 401:
      return {
        success: false,
        error: "Invalid GitHub token. Update in extension settings.",
      };
    case 403:
      return {
        success: false,
        error:
          "GitHub token lacks permission to read Actions logs. " +
          "Use a fine-grained token with 'Actions: Read-only' access to this repository " +
          "(org repos may require the org to approve the token).",
      };
    case 404:
      return {
        success: false,
        error:
          "Logs not found. They may have expired (GitHub retains for 90 days).",
      };
    case 429: {
      const retryAfter = response.headers.get("Retry-After");
      const minutes = retryAfter
        ? Math.ceil(parseInt(retryAfter, 10) / 60)
        : "a few";
      return {
        success: false,
        error: `GitHub API rate limit hit. Retry in ${minutes} minutes.`,
      };
    }
    default:
      return null;
  }
}

/**
 * Extract logs for a specific job from the ZIP archive.
 *
 * ZIP structure from GitHub:
 *   {job_name}/{step_number}_{step_name}.txt
 *
 * We match the job folder by case-insensitive includes match,
 * then concatenate all step files in order.
 */
async function extractJobLogs(
  buffer: ArrayBuffer,
  jobName: string,
): Promise<FetchLogsResult> {
  const zip = await JSZip.loadAsync(buffer);
  const allEntries = Object.keys(zip.files);
  const files = allEntries.filter((name) => !zip.files[name].dir);

  console.log(
    `${LOG_PREFIX} ZIP entries: ${allEntries.length} total, ${files.length} files`,
    allEntries.slice(0, 10),
  );

  if (files.length === 0) {
    const hint =
      allEntries.length > 0
        ? `Log ZIP has ${allEntries.length} folder entries but no log files — the run may still be in progress or was cancelled before logs were written.`
        : "Log ZIP is empty — the run may not have started, or its logs have expired (GitHub keeps logs 90 days).";
    return { success: false, error: hint };
  }

  // Group files by their top-level directory (job name)
  const jobFolders = new Map<string, string[]>();
  for (const filePath of files) {
    const slashIndex = filePath.indexOf("/");
    const folder = slashIndex >= 0 ? filePath.substring(0, slashIndex) : "";
    const existing = jobFolders.get(folder) ?? [];
    existing.push(filePath);
    jobFolders.set(folder, existing);
  }

  console.log(
    `${LOG_PREFIX} Job folders in ZIP:`,
    Array.from(jobFolders.keys()),
  );

  // Find the matching job folder (case-insensitive includes match)
  const normalizedJobName = jobName.toLowerCase();
  let matchedFiles: string[] | undefined;

  for (const [folder, folderFiles] of jobFolders) {
    if (folder.toLowerCase().includes(normalizedJobName)) {
      matchedFiles = folderFiles;
      break;
    }
  }

  // Reverse match: check if the DOM job name contains the folder name
  if (!matchedFiles) {
    for (const [folder, folderFiles] of jobFolders) {
      if (normalizedJobName.includes(folder.toLowerCase()) && folder.length > 0) {
        matchedFiles = folderFiles;
        break;
      }
    }
  }

  // Fallback: use all files if no match found
  if (!matchedFiles) {
    console.warn(
      `${LOG_PREFIX} No exact job match for "${jobName}", using all files`,
    );
    matchedFiles = files;
  }

  // Sort step files by step number (1_step.txt, 2_step.txt, ..., 10_step.txt).
  // A plain sort() is lexical and would put 10_ and 11_ before 2_.
  matchedFiles.sort((a, b) =>
    a.localeCompare(b, undefined, { numeric: true }),
  );

  // Concatenate all step logs
  const logParts: string[] = [];
  for (const filePath of matchedFiles) {
    const file = zip.files[filePath];
    const content = await file.async("string");
    logParts.push(content);
  }

  const fullLog = logParts.join("\n");
  console.log(
    `${LOG_PREFIX} Assembled log: ${fullLog.split("\n").length} lines from ${matchedFiles.length} files`,
  );

  return { success: true, data: fullLog };
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}
