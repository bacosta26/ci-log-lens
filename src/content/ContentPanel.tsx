import { useState, useEffect, useCallback, useMemo } from "react";
import { Button } from "../components/ui/button";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "../components/ui/card";
import { X, Zap, AlertCircle, Loader2, RefreshCw, CheckCircle2 } from "lucide-react";
import { InsightCard } from "./InsightCard";
import { UpgradePrompt } from "./UpgradePrompt";
import type { AnalysisResult } from "@/types/analysis";

interface DetectedJob {
  jobName: string;
  failedStep?: string;
  analysisStatus: "analyzing" | "done" | "error";
  analysis?: AnalysisResult;
  error?: string;
}

export function ContentPanel() {
  const [open, setOpen] = useState(false);
  const [failedJobs, setFailedJobs] = useState<DetectedJob[]>([]);
  const [expandedJob, setExpandedJob] = useState<string | null>(null);
  const [rateLimitResetDate, setRateLimitResetDate] = useState<string | null>(null);

  // Listen for detection events from content.tsx
  useEffect(() => {
    function handleDetection(event: Event) {
      const customEvent = event as CustomEvent<
        Array<{ jobName: string; failedStep?: string }>
      >;
      const newJobs: DetectedJob[] = customEvent.detail.map((j) => ({
        jobName: j.jobName,
        failedStep: j.failedStep,
        analysisStatus: "analyzing" as const,
      }));

      setFailedJobs((prev) => {
        const existing = new Map(prev.map((j) => [j.jobName, j]));
        for (const job of newJobs) {
          existing.set(job.jobName, job);
        }
        return Array.from(existing.values());
      });

      setOpen(true);
    }

    function handleAnalysisResult(event: Event) {
      const { jobName, status, analysis, error } = (
        event as CustomEvent<{
          jobName: string;
          status: "done" | "error";
          analysis: AnalysisResult | null;
          error?: string;
        }>
      ).detail;

      setFailedJobs((prev) =>
        prev.map((j) =>
          j.jobName === jobName
            ? {
                ...j,
                analysisStatus: status,
                analysis: analysis ?? undefined,
                error,
              }
            : j,
        ),
      );

      // Auto-expand the first completed analysis
      if (status === "done" && analysis) {
        setExpandedJob((current) => current ?? jobName);
      }
    }

    function handleRateLimit(event: Event) {
      const { resetDate } = (event as CustomEvent<{ resetDate: string }>).detail;
      setRateLimitResetDate(resetDate);
    }

    window.addEventListener("ci-log-lens:failures-detected", handleDetection);
    window.addEventListener("ci-log-lens:analysis-result", handleAnalysisResult);
    window.addEventListener("ci-log-lens:rate-limit", handleRateLimit);
    return () => {
      window.removeEventListener("ci-log-lens:failures-detected", handleDetection);
      window.removeEventListener("ci-log-lens:analysis-result", handleAnalysisResult);
      window.removeEventListener("ci-log-lens:rate-limit", handleRateLimit);
    };
  }, []);

  const handleReAnalyze = useCallback(() => {
    setFailedJobs([]);
    setExpandedJob(null);
    setRateLimitResetDate(null);
    window.dispatchEvent(new CustomEvent("ci-log-lens:re-analyze"));
  }, []);

  // Group completed jobs that share an identical root cause into a single row.
  // Jobs that are still analyzing or errored are always shown individually.
  const renderGroups = useMemo(() => {
    const seenRootCauses = new Map<string, string>(); // rootCause → primary job name
    const aliasMap = new Map<string, string[]>();      // primary name → alias names
    const items: DetectedJob[] = [];

    for (const job of failedJobs) {
      if (job.analysisStatus === "done" && job.analysis?.rootCause) {
        const primary = seenRootCauses.get(job.analysis.rootCause);
        if (primary) {
          const aliases = aliasMap.get(primary) ?? [];
          aliases.push(job.jobName);
          aliasMap.set(primary, aliases);
          continue;
        }
        seenRootCauses.set(job.analysis.rootCause, job.jobName);
      }
      items.push(job);
    }

    return items.map((job) => ({
      job,
      aliases: aliasMap.get(job.jobName) ?? [],
    }));
  }, [failedJobs]);

  // If the expanded job has been folded into a group as an alias,
  // treat its group's primary job as the expanded one.
  const activeJob = useMemo(() => {
    if (!expandedJob) return null;
    const group = renderGroups.find(({ aliases }) => aliases.includes(expandedJob));
    return group ? group.job.jobName : expandedJob;
  }, [renderGroups, expandedJob]);

  const jobCount = failedJobs.length;

  if (!open) {
    return (
      <button
        onClick={() => setOpen(true)}
        className="fixed bottom-4 right-4 z-[9999] flex items-center gap-2 rounded-full bg-primary px-4 py-2 text-sm font-medium text-primary-foreground shadow-lg hover:bg-primary/90 transition-colors"
      >
        <Zap className="h-4 w-4" />
        CI Log Lens
        {jobCount > 0 && (
          <span className="ml-1 flex h-5 w-5 items-center justify-center rounded-full bg-destructive text-[10px] font-bold text-white">
            {jobCount}
          </span>
        )}
      </button>
    );
  }

  return (
    <div className="fixed bottom-4 right-4 z-[9999] w-[420px] max-h-[80vh] flex flex-col animate-slide-in-up">
      <Card className="shadow-2xl border border-border flex flex-col overflow-hidden bg-card text-card-foreground">
        <CardHeader className="flex flex-row items-center justify-between pb-2 shrink-0">
          <CardTitle className="flex items-center gap-2 text-base">
            <Zap className="h-4 w-4 text-yellow-500" />
            CI Log Lens
            {jobCount > 0 && (
              <span className="text-xs font-normal text-muted-foreground">
                {jobCount} failed job{jobCount > 1 ? "s" : ""}
              </span>
            )}
          </CardTitle>
          <Button variant="ghost" size="icon" onClick={() => setOpen(false)}>
            <X className="h-4 w-4" />
          </Button>
        </CardHeader>
        <CardContent className="space-y-3 overflow-y-auto pb-3">
          {/* Rate limit banner */}
          {rateLimitResetDate && (
            <UpgradePrompt
              resetDate={rateLimitResetDate}
              onDismiss={() => setRateLimitResetDate(null)}
            />
          )}

          {renderGroups.length === 0 ? (
            <p className="text-sm text-muted-foreground py-2">
              No failed jobs detected on this page. Navigate to a GitHub Actions
              run with failures, or click Re-analyze to rescan.
            </p>
          ) : (
            renderGroups.map(({ job, aliases }) => (
              <div key={job.jobName} className="space-y-2">
                {/* Job header row */}
                <button
                  onClick={() =>
                    setExpandedJob(
                      activeJob === job.jobName ? null : job.jobName,
                    )
                  }
                  className="w-full rounded-md border p-3 space-y-1 text-left hover:bg-accent/50 transition-colors"
                >
                  <div className="flex items-center gap-2 text-sm font-medium">
                    {job.analysisStatus === "analyzing" ? (
                      <Loader2 className="h-4 w-4 animate-spin text-blue-500 shrink-0" />
                    ) : job.analysisStatus === "done" ? (
                      <CheckCircle2 className="h-4 w-4 text-green-500 shrink-0" />
                    ) : (
                      <AlertCircle className="h-4 w-4 text-destructive shrink-0" />
                    )}
                    <span className="truncate">{job.jobName}</span>
                    {aliases.length > 0 && (
                      <span className="ml-auto shrink-0 rounded-full bg-muted px-2 py-0.5 text-[10px] font-medium text-muted-foreground">
                        +{aliases.length} more
                      </span>
                    )}
                  </div>
                  {job.failedStep && (
                    <p className="text-xs text-muted-foreground ml-6">
                      Step: {job.failedStep}
                    </p>
                  )}
                  {aliases.length > 0 && (
                    <p className="text-xs text-muted-foreground ml-6">
                      Also affects: {aliases.join(", ")}
                    </p>
                  )}
                  <p className="text-xs text-muted-foreground ml-6">
                    {job.analysisStatus === "analyzing"
                      ? "Analyzing logs..."
                      : job.analysisStatus === "error"
                        ? job.error ?? "Analysis failed. Try again."
                        : "Click to view analysis"}
                  </p>
                </button>

                {/* Loading skeleton — shown when expanded and still analyzing */}
                {activeJob === job.jobName && job.analysisStatus === "analyzing" && (
                  <Card className="shadow-lg border border-border bg-card text-card-foreground animate-fade-in">
                    <CardContent className="space-y-3 px-4 py-4">
                      <div className="flex items-center gap-2 text-sm text-muted-foreground">
                        <Loader2 className="h-4 w-4 animate-spin text-blue-500" />
                        Analyzing logs...
                      </div>
                      <div className="space-y-2">
                        <div className="h-3 w-3/4 rounded bg-muted animate-pulse" />
                        <div className="h-3 w-full rounded bg-muted animate-pulse" />
                        <div className="h-3 w-5/6 rounded bg-muted animate-pulse" />
                      </div>
                      <div className="space-y-2 pt-1">
                        <div className="h-3 w-1/2 rounded bg-muted animate-pulse" />
                        <div className="h-3 w-2/3 rounded bg-muted animate-pulse" />
                      </div>
                      <div className="flex gap-2 pt-1">
                        <div className="h-5 w-16 rounded-full bg-muted animate-pulse" />
                        <div className="h-5 w-16 rounded-full bg-muted animate-pulse" />
                      </div>
                    </CardContent>
                  </Card>
                )}

                {/* InsightCard — shown when expanded and analysis is available */}
                {activeJob === job.jobName && job.analysis && (
                  <InsightCard
                    jobName={job.jobName}
                    analysis={job.analysis}
                    onClose={() => setExpandedJob(null)}
                    onCopy={() => {
                      /* copy handled inside InsightCard */
                    }}
                  />
                )}
              </div>
            ))
          )}

          <Button
            className="w-full gap-2"
            size="sm"
            variant="outline"
            onClick={handleReAnalyze}
          >
            <RefreshCw className="h-3 w-3" />
            Re-analyze
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}
