import { Button } from "../components/ui/button";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "../components/ui/card";
import { Lock, ExternalLink } from "lucide-react";
import { PRICING_URL } from "@/config";

interface UpgradePromptProps {
  resetDate: string;
  onDismiss: () => void;
}

export function UpgradePrompt({ resetDate, onDismiss }: UpgradePromptProps) {
  const formattedDate = new Date(resetDate + "T00:00:00").toLocaleDateString(
    undefined,
    { month: "long", day: "numeric", year: "numeric" },
  );

  return (
    <Card className="shadow-lg border border-amber-200 bg-amber-50 dark:border-amber-800 dark:bg-amber-950">
      <CardHeader className="pb-2 pt-3 px-4">
        <CardTitle className="flex items-center gap-2 text-sm font-semibold text-amber-900">
          <Lock className="h-4 w-4" />
          Free Tier Limit Reached
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-3 px-4 pb-3 pt-0">
        <p className="text-sm text-amber-800 dark:text-amber-200">
          You've used all 10 free analyses this month.
        </p>
        <p className="text-xs text-amber-700 dark:text-amber-300">
          Resets on {formattedDate}.
          {PRICING_URL && " Upgrade to Pro for unlimited analyses."}
        </p>
        <div className="flex gap-2">
          {PRICING_URL && (
            <Button
              size="sm"
              className="flex-1 gap-1 bg-amber-600 hover:bg-amber-700 text-white"
              onClick={() =>
                window.open(PRICING_URL!, "_blank", "noopener,noreferrer")
              }
            >
              <ExternalLink className="h-3 w-3" />
              Upgrade to Pro — $39/mo
            </Button>
          )}
          <Button
            size="sm"
            variant="outline"
            className="border-amber-300 text-amber-800 hover:bg-amber-100 dark:border-amber-700 dark:text-amber-200 dark:hover:bg-amber-900"
            onClick={onDismiss}
          >
            Dismiss
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
