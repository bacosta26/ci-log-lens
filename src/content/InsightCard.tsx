import type { AnalysisResult } from "@/types/analysis";
import { Button } from "../components/ui/button";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "../components/ui/card";
import {
  X,
  Search,
  Copy,
  CheckCircle2,
  Clock,
  ChevronDown,
  ChevronUp,
  ThumbsUp,
  ThumbsDown,
} from "lucide-react";
import { useState } from "react";

interface InsightCardProps {
  jobName: string;
  analysis: AnalysisResult;
  onClose: () => void;
  onCopy: () => void;
}

const CONFIDENCE_STYLES: Record<
  AnalysisResult["confidence"],
  string
> = {
  Low: "bg-yellow-100 text-yellow-800 border-yellow-200",
  Medium: "bg-blue-100 text-blue-800 border-blue-200",
  High: "bg-green-100 text-green-800 border-green-200",
};

export function InsightCard({ jobName, analysis, onClose, onCopy }: InsightCardProps) {
  const [expanded, setExpanded] = useState(true);
  const [copied, setCopied] = useState(false);
  const [feedback, setFeedback] = useState<"helpful" | "not_helpful" | null>(null);

  const submitFeedback = (value: "helpful" | "not_helpful") => {
    setFeedback(value);
    try {
      chrome.runtime.sendMessage({
        type: "SUBMIT_FEEDBACK",
        payload: { rootCause: analysis.rootCause, feedback: value },
      });
    } catch {
      // Extension context may be invalidated
    }
  };

  const handleCopy = () => {
    const text = [
      `Root Cause: ${analysis.rootCause}`,
      "",
      "Suggested Fix:",
      ...analysis.suggestedFix.map((s, i) => `  ${i + 1}. ${s}`),
      "",
      "Relevant Lines:",
      ...analysis.relevantLines.map((l) => `  ${l}`),
      "",
      `Confidence: ${analysis.confidence}`,
      `Estimated Time: ${analysis.estimatedTime}`,
    ].join("\n");

    navigator.clipboard.writeText(text).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
      onCopy();
    });
  };

  return (
    <Card className="shadow-lg border border-border bg-card text-card-foreground animate-fade-in">
      <CardHeader className="flex flex-row items-center justify-between pb-2 pt-3 px-4">
        <CardTitle className="flex items-center gap-2 text-sm font-semibold">
          <Search className="h-4 w-4 text-blue-500" />
          <span className="truncate max-w-[220px]">{jobName}</span>
        </CardTitle>
        <div className="flex items-center gap-1">
          <Button
            variant="ghost"
            size="icon"
            className="h-6 w-6"
            onClick={() => setExpanded(!expanded)}
          >
            {expanded ? (
              <ChevronUp className="h-3 w-3" />
            ) : (
              <ChevronDown className="h-3 w-3" />
            )}
          </Button>
          <Button
            variant="ghost"
            size="icon"
            className="h-6 w-6"
            onClick={onClose}
          >
            <X className="h-3 w-3" />
          </Button>
        </div>
      </CardHeader>

      {expanded && (
        <CardContent className="space-y-3 px-4 pb-3 pt-0">
          {/* Root Cause */}
          <div>
            <h4 className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-1">
              Root Cause
            </h4>
            <p className="text-sm text-foreground leading-relaxed">
              {analysis.rootCause}
            </p>
          </div>

          {/* Suggested Fix */}
          {analysis.suggestedFix.length > 0 && (
            <div>
              <h4 className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-1">
                Suggested Fix
              </h4>
              <ol className="list-decimal pl-5 space-y-1">
                {analysis.suggestedFix.map((step, i) => (
                  <li key={i} className="text-sm text-foreground">
                    {step.replace(/^\d+\.\s*/, "")}
                  </li>
                ))}
              </ol>
            </div>
          )}

          {/* Relevant Lines */}
          {analysis.relevantLines.length > 0 && (
            <div>
              <h4 className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-1">
                Relevant Lines
              </h4>
              <pre className="bg-slate-900 text-slate-100 rounded p-3 font-mono text-xs overflow-x-auto max-h-40 overflow-y-auto">
                {analysis.relevantLines.join("\n")}
              </pre>
            </div>
          )}

          {/* Footer: Badges + Actions */}
          <div className="flex items-center justify-between pt-1">
            <div className="flex items-center gap-2">
              <span
                className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium border ${CONFIDENCE_STYLES[analysis.confidence]}`}
              >
                <CheckCircle2 className="h-3 w-3" />
                {analysis.confidence}
              </span>
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium bg-muted text-muted-foreground border border-border">
                <Clock className="h-3 w-3" />
                {analysis.estimatedTime}
              </span>
            </div>
            <Button
              variant="outline"
              size="sm"
              className="h-7 text-xs gap-1"
              onClick={handleCopy}
            >
              <Copy className="h-3 w-3" />
              {copied ? "Copied!" : "Copy Fix"}
            </Button>
          </div>

          {/* Feedback */}
          <div className="flex items-center justify-between border-t border-border pt-2">
            <span className="text-xs text-muted-foreground">
              {feedback ? "Thanks for your feedback!" : "Was this helpful?"}
            </span>
            {!feedback && (
              <div className="flex items-center gap-1">
                <Button
                  variant="ghost"
                  size="sm"
                  className="h-7 text-xs gap-1 text-muted-foreground hover:text-green-600"
                  onClick={() => submitFeedback("helpful")}
                >
                  <ThumbsUp className="h-3 w-3" />
                  Yes
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  className="h-7 text-xs gap-1 text-muted-foreground hover:text-red-500"
                  onClick={() => submitFeedback("not_helpful")}
                >
                  <ThumbsDown className="h-3 w-3" />
                  No
                </Button>
              </div>
            )}
          </div>
        </CardContent>
      )}
    </Card>
  );
}
