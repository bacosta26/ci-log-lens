// ─── Run Context ─────────────────────────────────────────────────────────────

export interface RunInfo {
  owner: string;
  repo: string;
  runId: string;
}

// ─── Message Discriminated Union ─────────────────────────────────────────────

export interface AnalyzeFailureMessage {
  type: "ANALYZE_FAILURE";
  payload: {
    run: RunInfo;
    jobName: string;
    failedStep?: string;
  };
}

export interface AnalyzeLogMessage {
  type: "ANALYZE_LOG";
}

export interface GetSettingsMessage {
  type: "GET_SETTINGS";
}

export interface TriggerAnalysisMessage {
  type: "TRIGGER_ANALYSIS";
}

export interface GetUsageMessage {
  type: "GET_USAGE";
}

export interface GetHistoryMessage {
  type: "GET_HISTORY";
}

export interface SubmitFeedbackMessage {
  type: "SUBMIT_FEEDBACK";
  payload: {
    rootCause: string;
    feedback: "helpful" | "not_helpful";
  };
}

export type ExtensionMessage =
  | AnalyzeFailureMessage
  | AnalyzeLogMessage
  | GetSettingsMessage
  | TriggerAnalysisMessage
  | GetUsageMessage
  | GetHistoryMessage
  | SubmitFeedbackMessage;

// ─── Response ────────────────────────────────────────────────────────────────

export interface ExtensionResponse<T = unknown> {
  status: "ok" | "error";
  data?: T;
  message?: string;
}
