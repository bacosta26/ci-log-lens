export interface FailedJob {
  jobName: string;
  /** The DOM element representing this job row (for potential highlighting) */
  element: Element;
  /** Optional failed step name if detectable from DOM */
  failedStep?: string;
}

export type FetchLogsResult =
  | { success: true; data: string }
  | { success: false; error: string };

export interface DetectionResult {
  /** Jobs detected as failed on the current page */
  failedJobs: FailedJob[];
  /** Whether the overall run status is "failure" */
  runFailed: boolean;
  /** Whether jobs are still in progress (not all completed) */
  hasRunningJobs: boolean;
}
