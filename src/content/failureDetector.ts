import type { FailedJob, DetectionResult } from "@/types/github";

const LOG_PREFIX = "[CI Log Lens]";

/**
 * DOM selectors for GitHub Actions failure indicators.
 * GitHub's Primer design system uses octicon SVGs for status icons.
 * Centralized here for easy updates when GitHub changes their DOM.
 */
const SELECTORS = {
  /** Red X circle octicon for failed status */
  failedOcticon: ".octicon-x-circle-fill",
  /** Fallback: elements with title attribute indicating failure */
  failedByTitle: '[title="failed"]',
  /** Successful job octicon */
  successOcticon: ".octicon-check-circle-fill",
  /** In-progress / queued indicators */
  pendingOcticons: ".octicon-dot-fill, .octicon-clock, .anim-rotate",
} as const;

/**
 * Scan the DOM for failed jobs on the current GitHub Actions run page.
 *
 * Strategy:
 * 1. Find all failed octicon SVGs on the page
 * 2. For each, walk up the DOM to find the enclosing job row
 * 3. Extract the job name from the text content
 * 4. Fallback to [title="failed"] elements if no octicons found
 */
export function detectFailures(): DetectionResult {
  const failedJobs: FailedJob[] = [];
  const seenJobNames = new Set<string>();

  // Strategy 1: Find failed octicons and walk up to job container
  const failedIcons = document.querySelectorAll(SELECTORS.failedOcticon);
  console.log(`${LOG_PREFIX} Found ${failedIcons.length} failed octicons`);

  for (const icon of failedIcons) {
    const job = extractJobFromIcon(icon);
    if (job && !seenJobNames.has(job.jobName)) {
      seenJobNames.add(job.jobName);
      failedJobs.push(job);
    }
  }

  // Strategy 2: Fallback to [title="failed"] elements
  if (failedJobs.length === 0) {
    const failedByTitle = document.querySelectorAll(SELECTORS.failedByTitle);
    console.log(
      `${LOG_PREFIX} Fallback: found ${failedByTitle.length} [title="failed"] elements`,
    );

    for (const el of failedByTitle) {
      const job = extractJobFromIcon(el);
      if (job && !seenJobNames.has(job.jobName)) {
        seenJobNames.add(job.jobName);
        failedJobs.push(job);
      }
    }
  }

  const runFailed = failedJobs.length > 0 || hasOverallFailureStatus();
  const pendingElements = document.querySelectorAll(SELECTORS.pendingOcticons);
  const hasRunningJobs = pendingElements.length > 0;

  console.log(`${LOG_PREFIX} Detection result:`, {
    failedCount: failedJobs.length,
    runFailed,
    hasRunningJobs,
    jobNames: failedJobs.map((j) => j.jobName),
  });

  return { failedJobs, runFailed, hasRunningJobs };
}

/**
 * UI action labels that appear near failure icons but are not job names.
 * GitHub renders action buttons (Re-run, Cancel, etc.) in the same page
 * section as the failed status icon, so naive DOM walking picks them up.
 */
const UI_ACTION_PATTERNS = [
  /^re-run/i,
  /^cancel workflow/i,
  /^delete workflow/i,
  /^approve and run/i,
];

function isUIAction(name: string): boolean {
  return UI_ACTION_PATTERNS.some((re) => re.test(name));
}

/**
 * Walk up from a status icon to find the enclosing job element
 * and extract the job name from its text content.
 *
 * Priority order:
 * 1. An <a> whose href contains "/jobs/" — unambiguously a job link
 * 2. The element itself if it is such an <a>
 * 3. Any <a>/<button> whose text is not a known UI action
 */
function extractJobFromIcon(icon: Element): FailedJob | null {
  let current: Element | null = icon;

  for (let i = 0; i < 8; i++) {
    current = current.parentElement;
    if (!current) return null;

    // Best match: a link that points to a specific job page
    const jobLink = current.querySelector('a[href*="/jobs/"]');
    if (jobLink) {
      const name = jobLink.textContent?.trim().replace(/\s+/g, " ");
      if (name && name.length > 1 && name.length < 200) {
        return { jobName: name, element: current };
      }
    }

    // Also check if the current element itself is the job link
    if (
      current.tagName === "A" &&
      (current as HTMLAnchorElement).getAttribute("href")?.includes("/jobs/")
    ) {
      const name = current.textContent?.trim().replace(/\s+/g, " ");
      if (name && name.length > 1 && name.length < 200) {
        return { jobName: name, element: current };
      }
    }

    // Fallback: any link/button, but skip known page-level UI actions
    const link = current.querySelector("a, button");
    const name = link?.textContent?.trim();
    if (name && name.length > 1 && name.length < 100 && !isUIAction(name)) {
      return { jobName: name, element: current };
    }

    // Check direct text content for smaller containers
    if (current.children.length < 5) {
      const directText = getDirectTextContent(current);
      if (directText && directText.length > 1 && directText.length < 100 && !isUIAction(directText)) {
        return { jobName: directText, element: current };
      }
    }
  }

  return null;
}

/** Get text directly owned by an element, excluding child element text */
function getDirectTextContent(el: Element): string {
  let text = "";
  for (const node of el.childNodes) {
    if (node.nodeType === Node.TEXT_NODE) {
      text += node.textContent;
    }
  }
  return text.trim();
}

/** Check if the page header shows an overall failure status */
function hasOverallFailureStatus(): boolean {
  const header = document.querySelector("h1, [data-testid='run-header']");
  if (!header) return false;
  return header.querySelector(SELECTORS.failedOcticon) !== null;
}
