import { useState, useEffect } from "react";
import { Button } from "../components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "../components/ui/card";
import { Settings, Zap, History } from "lucide-react";
import { HistoryPanel } from "./HistoryPanel";
import { WelcomeModal } from "./WelcomeModal";

interface UsageInfo {
  tier: "free" | "pro" | "team";
  count: number;
  limit: number;
  resetDate: string;
}

export function Popup() {
  const [status, setStatus] = useState<"idle" | "analyzing" | "done">("idle");
  const [usage, setUsage] = useState<UsageInfo | null>(null);
  const [showHistory, setShowHistory] = useState(false);
  const [showWelcome, setShowWelcome] = useState(false);

  useEffect(() => {
    chrome.runtime.sendMessage({ type: "GET_USAGE" }, (response) => {
      if (chrome.runtime.lastError) return;
      if (response?.status === "ok" && response.data) {
        setUsage(response.data as UsageInfo);
      }
    });

    // Show welcome modal if no keys are configured yet
    chrome.storage.local.get(["githubToken", "apiKey", "onboardingDone"], (result) => {
      if (!result.onboardingDone && !result.githubToken && !result.apiKey) {
        setShowWelcome(true);
      }
    });
  }, []);

  const handleAnalyze = () => {
    setStatus("analyzing");
    chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
      const tab = tabs[0];
      if (!tab?.id || !tab.url?.includes("github.com/")) {
        setStatus("idle");
        return;
      }
      if (!tab.url?.includes("/actions/runs/")) {
        setStatus("idle");
        return;
      }
      chrome.tabs.sendMessage(tab.id, { type: "TRIGGER_ANALYSIS" }, () => {
        if (chrome.runtime.lastError) {
          console.warn(
            "[CI Log Lens] Content script not available:",
            chrome.runtime.lastError.message,
          );
          setStatus("idle");
          return;
        }
        setStatus("done");
      });
    });
  };

  const isPro = usage?.tier === "pro" || usage?.tier === "team";
  const usagePercent = usage
    ? Math.min((usage.count / usage.limit) * 100, 100)
    : 0;
  const atLimit = usage ? usage.count >= usage.limit : false;

  const dismissWelcome = () => {
    setShowWelcome(false);
    chrome.storage.local.set({ onboardingDone: true });
  };

  if (showWelcome) {
    return (
      <div className="w-96 p-4 bg-background text-foreground">
        <WelcomeModal onDismiss={dismissWelcome} />
      </div>
    );
  }

  return (
    <div className="w-96 p-4 bg-background text-foreground max-h-[600px] overflow-y-auto">
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="flex items-center gap-2 text-lg">
            <Zap className="h-5 w-5 text-yellow-500" />
            CI Log Lens
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <p className="text-sm text-muted-foreground">
            Navigate to a GitHub Actions run page and click Analyze to surface
            errors and get AI-powered fix suggestions.
          </p>

          {/* Usage indicator */}
          {usage && (
            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-xs">
                <span className="text-muted-foreground">
                  {isPro
                    ? "Unlimited analyses"
                    : `${usage.count}/${usage.limit} analyses used`}
                </span>
                {!isPro && (
                  <span className="text-muted-foreground">this month</span>
                )}
              </div>
              {!isPro && (
                <div className="h-2 w-full rounded-full bg-slate-100 overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all ${
                      atLimit
                        ? "bg-red-500"
                        : usagePercent >= 80
                          ? "bg-amber-500"
                          : "bg-blue-500"
                    }`}
                    style={{ width: `${usagePercent}%` }}
                  />
                </div>
              )}
            </div>
          )}

          <Button
            className="w-full"
            onClick={handleAnalyze}
            disabled={status === "analyzing"}
          >
            {status === "analyzing" ? "Analyzing..." : "Analyze Current Run"}
          </Button>

          <div className="flex gap-2">
            <Button
              variant={showHistory ? "default" : "outline"}
              size="sm"
              className="flex-1 gap-1"
              onClick={() => setShowHistory(!showHistory)}
            >
              <History className="h-4 w-4" />
              {showHistory ? "Hide History" : "View History"}
            </Button>
            <Button
              variant="outline"
              size="sm"
              className="flex-1 gap-1"
              onClick={() => chrome.runtime.openOptionsPage()}
            >
              <Settings className="h-4 w-4" />
              Settings
            </Button>
          </div>

          {/* History panel */}
          {showHistory && (
            <div className="pt-2 border-t">
              <HistoryPanel />
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
