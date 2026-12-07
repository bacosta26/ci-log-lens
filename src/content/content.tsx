import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { ContentPanel } from "./ContentPanel";
import { parseRunUrl, buildRunKey } from "./urlParser";
import { detectFailures } from "./failureDetector";
import { observeNavigation } from "./navigationObserver";
import { showToast } from "./toast";
import type { AnalyzeFailureMessage, RunInfo } from "@/types/messages";
import type { FailedJob } from "@/types/github";
import type { AnalysisResult } from "@/types/analysis";
import contentCss from "./content.css?inline";

const LOG_PREFIX = "[CI Log Lens]";
const CONTAINER_ID = "ci-log-lens-root";

/** Tracks "runKey::jobName" strings already sent for analysis */
const analyzedJobs = new Set<string>();

// ─── Core Logic ──────────────────────────────────────────────────────────────

function processPage(url: string = window.location.href) {
  const runInfo = parseRunUrl(url);
  if (!runInfo) {
    console.log(`${LOG_PREFIX} Not on an actions run page, skipping`);
    return;
  }

  const runKey = buildRunKey(url);
  console.log(`${LOG_PREFIX} Processing run: ${runKey}`);

  // Delay to let DOM settle after navigation
  setTimeout(() => {
    const result = detectFailures();

    if (result.failedJobs.length === 0 && result.hasRunningJobs) {
      console.log(
        `${LOG_PREFIX} No failures yet, jobs still running. Will re-check on DOM change.`,
      );
      return;
    }

    if (result.failedJobs.length === 0) {
      console.log(`${LOG_PREFIX} No failed jobs detected.`);
      return;
    }

    // Filter to only jobs we haven't already analyzed for this run attempt
    const newFailures = result.failedJobs.filter((job) => {
      const key = `${runKey}::${job.jobName}`;
      return !analyzedJobs.has(key);
    });

    if (newFailures.length === 0) {
      console.log(
        `${LOG_PREFIX} All failed jobs already analyzed for this run.`,
      );
      return;
    }

    showToast(
      `Analyzing ${newFailures.length} failed job${newFailures.length > 1 ? "s" : ""}...`,
    );

    for (const job of newFailures) {
      sendAnalyzeMessage(runInfo, job, runKey!);
    }

    dispatchDetectionEvent(newFailures);
  }, 500);
}

function sendAnalyzeMessage(runInfo: RunInfo, job: FailedJob, runKey: string) {
  const message: AnalyzeFailureMessage = {
    type: "ANALYZE_FAILURE",
    payload: {
      run: runInfo,
      jobName: job.jobName,
      failedStep: job.failedStep,
    },
  };

  const jobKey = `${runKey}::${job.jobName}`;
  analyzedJobs.add(jobKey);

  console.log(
    `${LOG_PREFIX} Sending ANALYZE_FAILURE for job: ${job.jobName}`,
  );

  try {
    chrome.runtime.sendMessage(message, (response) => {
      if (chrome.runtime.lastError) {
        console.error(
          `${LOG_PREFIX} Message error:`,
          chrome.runtime.lastError.message,
        );
        analyzedJobs.delete(jobKey); // allow retry
        dispatchAnalysisResult(job.jobName, "error", null, chrome.runtime.lastError.message);
        return;
      }

      console.log(`${LOG_PREFIX} Response for ${job.jobName}:`, response);

      if (response?.message === "RATE_LIMIT_REACHED") {
        dispatchRateLimitEvent(response.data?.resetDate);
        dispatchAnalysisResult(
          job.jobName,
          "error",
          null,
          "Free tier limit reached.",
        );
      } else if (response?.status === "ok" && response.data?.analysis) {
        dispatchAnalysisResult(job.jobName, "done", response.data.analysis);
      } else if (response?.status === "error") {
        dispatchAnalysisResult(job.jobName, "error", null, response.message);
      } else {
        // Log snippet extracted but no analysis (e.g. missing API key)
        dispatchAnalysisResult(
          job.jobName,
          "error",
          null,
          response?.message ?? "No analysis returned.",
        );
      }
    });
  } catch {
    // Extension was reloaded — old content script's runtime is dead
    showToast("Extension was updated. Please refresh the page.", "error");
  }
}

/** Dispatch a CustomEvent so the React ContentPanel can pick up new failures */
function dispatchDetectionEvent(jobs: FailedJob[]) {
  const detail = jobs.map((j) => ({
    jobName: j.jobName,
    failedStep: j.failedStep,
  }));
  window.dispatchEvent(
    new CustomEvent("ci-log-lens:failures-detected", { detail }),
  );
}

/** Dispatch analysis result to ContentPanel */
function dispatchAnalysisResult(
  jobName: string,
  status: "done" | "error",
  analysis: AnalysisResult | null,
  error?: string,
) {
  window.dispatchEvent(
    new CustomEvent("ci-log-lens:analysis-result", {
      detail: { jobName, status, analysis, error },
    }),
  );
}

/** Notify ContentPanel that the rate limit was reached */
function dispatchRateLimitEvent(resetDate?: string) {
  window.dispatchEvent(
    new CustomEvent("ci-log-lens:rate-limit", {
      detail: { resetDate: resetDate ?? "" },
    }),
  );
}

// ─── Navigation Handlers ─────────────────────────────────────────────────────

function handleNavigate(url: string) {
  console.log(`${LOG_PREFIX} SPA navigation to: ${url}`);
  processPage(url);
}

function handleDomChange() {
  processPage();
}

// ─── Mount React Panel ───────────────────────────────────────────────────────

function mountPanel() {
  if (document.getElementById(CONTAINER_ID)) return;

  const host = document.createElement("div");
  host.id = CONTAINER_ID;
  document.body.appendChild(host);

  const shadow = host.attachShadow({ mode: "open" });

  // Inject scoped styles into the shadow DOM
  const style = document.createElement("style");
  style.textContent = contentCss;
  shadow.appendChild(style);

  const mountPoint = document.createElement("div");
  shadow.appendChild(mountPoint);

  createRoot(mountPoint).render(
    <StrictMode>
      <ContentPanel />
    </StrictMode>,
  );
}

// ─── Re-analyze Handler (from ContentPanel via CustomEvent) ─────────────────

function handleReAnalyze() {
  console.log(`${LOG_PREFIX} Re-analyze requested from panel`);
  const runKey = buildRunKey();
  if (runKey) {
    for (const key of analyzedJobs) {
      if (key.startsWith(runKey)) {
        analyzedJobs.delete(key);
      }
    }
  }
  processPage();
}

// ─── Initialize ──────────────────────────────────────────────────────────────

function initialize() {
  mountPanel();

  observeNavigation({
    onNavigate: handleNavigate,
    onDomChange: handleDomChange,
  });

  window.addEventListener("ci-log-lens:re-analyze", handleReAnalyze);

  processPage();
}

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", initialize);
} else {
  initialize();
}

// ─── Message Listener (from popup / background) ─────────────────────────────

chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
  if (message.type === "TRIGGER_ANALYSIS") {
    console.log(`${LOG_PREFIX} Analysis triggered from popup`);
    handleReAnalyze();
    sendResponse({ status: "ok" });
  }
});
