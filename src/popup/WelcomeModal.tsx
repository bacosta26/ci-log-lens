import { Button } from "../components/ui/button";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "../components/ui/card";
import { Zap, Key, GitBranch, Play } from "lucide-react";

interface WelcomeModalProps {
  onDismiss: () => void;
}

const STEPS = [
  {
    icon: Key,
    title: "Add your GitHub token",
    description: "Create a fine-grained token with read-only Actions access to fetch CI logs.",
  },
  {
    icon: GitBranch,
    title: "Add your OpenAI API key",
    description: "Used for AI-powered log analysis (~$0.002 per analysis).",
  },
  {
    icon: Play,
    title: "Navigate to a failed CI job",
    description: "Go to any GitHub Actions run page — analysis starts automatically.",
  },
];

export function WelcomeModal({ onDismiss }: WelcomeModalProps) {
  const handleSetup = () => {
    chrome.runtime.openOptionsPage();
    onDismiss();
  };

  return (
    <Card className="animate-fade-in">
      <CardHeader className="pb-2 text-center">
        <CardTitle className="flex flex-col items-center gap-2 text-lg">
          <Zap className="h-8 w-8 text-yellow-500" />
          Welcome to CI Log Lens
        </CardTitle>
        <p className="text-sm text-muted-foreground font-normal">
          Get started in 3 steps
        </p>
      </CardHeader>
      <CardContent className="space-y-4">
        <ol className="space-y-3">
          {STEPS.map((step, i) => (
            <li key={i} className="flex items-start gap-3">
              <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground text-xs font-bold">
                {i + 1}
              </span>
              <div>
                <p className="text-sm font-medium">{step.title}</p>
                <p className="text-xs text-muted-foreground">
                  {step.description}
                </p>
              </div>
            </li>
          ))}
        </ol>

        <div className="flex gap-2 pt-1">
          <Button className="flex-1" onClick={handleSetup}>
            Open Settings
          </Button>
          <Button variant="outline" className="flex-1" onClick={onDismiss}>
            I'll do this later
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
