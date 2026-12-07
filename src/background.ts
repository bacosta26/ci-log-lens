/// <reference types="chrome" />

import type {
  AnalyzeFailureMessage,
  ExtensionMessage,
  ExtensionResponse,
} from "@/types/messages";
import { fetchGitHubLogs } from "@/lib/githubApi";
import { extractErrorSnippet } from "@/lib/logParser";
import { analyzeLog } from "@/lib/logAnalyzer";
import { canAnalyze, incrementCount, getUsageInfo } from "@/lib/rateLimiter";
import {
  saveAnalysisRecord,
  getRecentAnalyses,
  getMonthlyAnalyses,
  getAnalysesSince,
  getCachedAnalysis,
  cacheAnalysis,
  pruneCache,
  updateFeedback,
} from "@/lib/db";

const LOG_PREFIX = "[CI Log Lens]";

// ─── Service Worker (Background Script) ─────────────────────────────────────

chrome.runtime.onInstalled.addListener(() => {
  console.log(`${LOG_PREFIX} Extension installed`);
  pruneCache().then((n) => {
    if (n > 0) console.log(`${LOG_PREFIX} Pruned ${n} expired cache entries`);
  });
});

// ─── Helpers ─────────────────────────────────────────────────────────────────

function getStorageValue(key: string): Promise<string | undefined> {
  return new Promise((resolve) => {
    chrome.storage.local.get([key], (result) => {
      resolve(result[key] as string | undefined);
    });
  });
}

// ─── Analyze Failure Handler ─────────────────────────────────────────────────

async function handleAnalyzeFailure(
  payload: AnalyzeFailureMessage["payload"],
): Promise<ExtensionResponse> {
  const { run, jobName, failedStep } = payload;

  console.log(
    `${LOG_PREFIX} ANALYZE_FAILURE:`,
    `${run.owner}/${run.repo} run #${run.runId} job "${jobName}"`,
    failedStep ? `step "${failedStep}"` : "",
  );

  // 1. Get GitHub token from storage
  const token = await getStorageValue("githubToken");
  if (!token) {
    return {
      status: "error",
      message:
        "No GitHub token configured. Set one in extension settings or run: chrome.storage.local.set({ githubToken: 'ghp_...' })",
    };
  }

  // 2. Fetch logs from GitHub API (ZIP download + extraction)
  const logsResult = await fetchGitHubLogs(
    run.owner,
    run.repo,
    run.runId,
    jobName,
    token,
  );

  if (!logsResult.success) {
    console.error(`${LOG_PREFIX} Log fetch failed:`, logsResult.error);
    return { status: "error", message: logsResult.error };
  }

  // 3. Extract error-relevant snippet
  const rawLogLines = logsResult.data.split("\n").length;
  const logSnippet = extractErrorSnippet(logsResult.data);
  const snippetLines = logSnippet.split("\n").length;

  console.log(
    `${LOG_PREFIX} Log snippet: ${snippetLines} lines (from ${rawLogLines} total)`,
  );

  // 4. Check cache — skip OpenAI if we've seen this log before
  const cached = await getCachedAnalysis(logSnippet);
  if (cached) {
    console.log(`${LOG_PREFIX} Cache hit for "${jobName}" — skipping OpenAI call`);

    // Still save to history so the dashboard stays current
    const jobUrl = `https://github.com/${run.owner}/${run.repo}/actions/runs/${run.runId}`;
    await saveAnalysisRecord({
      id: crypto.randomUUID(),
      timestamp: Date.now(),
      platform: "github",
      owner: run.owner,
      repo: run.repo,
      jobId: run.runId,
      jobUrl,
      rootCause: cached.rootCause,
      confidence: cached.confidence,
      estimatedTime: cached.estimatedTime,
    });

    return {
      status: "ok",
      data: {
        jobName,
        logSnippet,
        rawLogLength: rawLogLines,
        snippetLength: snippetLines,
        analysis: cached,
      },
    };
  }

  // 5. Get OpenAI API key from storage
  const apiKey = await getStorageValue("apiKey");
  if (!apiKey) {
    return {
      status: "ok",
      data: {
        jobName,
        logSnippet,
        rawLogLength: rawLogLines,
        snippetLength: snippetLines,
        analysis: null,
      },
      message: "No OpenAI API key configured. Log snippet extracted but not analyzed.",
    };
  }

  // 6. Check rate limit before calling OpenAI
  if (!(await canAnalyze())) {
    const usage = await getUsageInfo();
    return {
      status: "error",
      message: "RATE_LIMIT_REACHED",
      data: {
        jobName,
        resetDate: usage.resetDate,
        count: usage.count,
        limit: usage.limit,
      },
    };
  }

  // 7. Send snippet to OpenAI for analysis
  const analysisResult = await analyzeLog(logSnippet, apiKey);

  if (!analysisResult.success) {
    console.error(`${LOG_PREFIX} OpenAI analysis failed:`, analysisResult.error);
    return {
      status: "ok",
      data: {
        jobName,
        logSnippet,
        rawLogLength: rawLogLines,
        snippetLength: snippetLines,
        analysis: null,
      },
      message: analysisResult.error,
    };
  }

  // 8. Cache the result for future lookups
  await cacheAnalysis(logSnippet, analysisResult.data);

  // 9. Increment usage count after successful analysis
  await incrementCount();

  // 10. Save to history database
  const jobUrl = `https://github.com/${run.owner}/${run.repo}/actions/runs/${run.runId}`;
  await saveAnalysisRecord({
    id: crypto.randomUUID(),
    timestamp: Date.now(),
    platform: "github",
    owner: run.owner,
    repo: run.repo,
    jobId: run.runId,
    jobUrl,
    rootCause: analysisResult.data.rootCause,
    confidence: analysisResult.data.confidence,
    estimatedTime: analysisResult.data.estimatedTime,
  });

  console.log(
    `${LOG_PREFIX} Analysis complete — confidence: ${analysisResult.data.confidence}`,
  );

  return {
    status: "ok",
    data: {
      jobName,
      logSnippet,
      rawLogLength: rawLogLines,
      snippetLength: snippetLines,
      analysis: analysisResult.data,
    },
  };
}

// ─── Message Router ──────────────────────────────────────────────────────────

chrome.runtime.onMessage.addListener(
  (
    message: ExtensionMessage,
    _sender: chrome.runtime.MessageSender,
    sendResponse: (response: ExtensionResponse) => void,
  ) => {
    switch (message.type) {
      case "ANALYZE_FAILURE": {
        handleAnalyzeFailure(message.payload).then(sendResponse);
        return true; // async sendResponse
      }
      case "ANALYZE_LOG": {
        sendResponse({ status: "ok", data: null });
        break;
      }
      case "GET_SETTINGS": {
        chrome.storage.local.get(["apiKey", "model"], (result) => {
          sendResponse({ status: "ok", data: result });
        });
        return true; // async sendResponse
      }
      case "TRIGGER_ANALYSIS": {
        sendResponse({ status: "ok" });
        break;
      }
      case "GET_USAGE": {
        getUsageInfo().then((usage) => {
          sendResponse({ status: "ok", data: usage });
        });
        return true; // async sendResponse
      }
      case "GET_HISTORY": {
        Promise.all([
          getRecentAnalyses(10),
          getMonthlyAnalyses(),
          getAnalysesSince(30),
        ]).then(([recent, monthly, last30]) => {
          sendResponse({
            status: "ok",
            data: { recent, monthly, last30 },
          });
        });
        return true; // async sendResponse
      }
      case "SUBMIT_FEEDBACK": {
        updateFeedback(message.payload.rootCause, message.payload.feedback).then(
          () => sendResponse({ status: "ok" }),
        );
        return true; // async sendResponse
      }
    }
  },
);
