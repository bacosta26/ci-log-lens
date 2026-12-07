import { useState, useEffect } from "react";
import { Button } from "../components/ui/button";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "../components/ui/card";
import { Zap, Save, CheckCircle2, Eye, EyeOff, ExternalLink } from "lucide-react";

interface TokenState {
  value: string;
  saved: boolean;
  visible: boolean;
}

export function Options() {
  const [github, setGithub] = useState<TokenState>({
    value: "",
    saved: false,
    visible: false,
  });
  const [openai, setOpenai] = useState<TokenState>({
    value: "",
    saved: false,
    visible: false,
  });
  const [saving, setSaving] = useState(false);

  // Load existing values on mount
  useEffect(() => {
    chrome.storage.local.get(["githubToken", "apiKey"], (result) => {
      if (result.githubToken) {
        setGithub((s) => ({ ...s, value: result.githubToken as string }));
      }
      if (result.apiKey) {
        setOpenai((s) => ({ ...s, value: result.apiKey as string }));
      }
    });
  }, []);

  const handleSave = () => {
    setSaving(true);
    chrome.storage.local.set(
      {
        githubToken: github.value,
        apiKey: openai.value,
      },
      () => {
        setGithub((s) => ({ ...s, saved: true }));
        setOpenai((s) => ({ ...s, saved: true }));
        setSaving(false);
        setTimeout(() => {
          setGithub((s) => ({ ...s, saved: false }));
          setOpenai((s) => ({ ...s, saved: false }));
        }, 3000);
      },
    );
  };

  const mask = (val: string) =>
    val.length > 8 ? val.slice(0, 4) + "*".repeat(val.length - 8) + val.slice(-4) : val;

  return (
    <div className="min-h-screen bg-background text-foreground p-8">
      <div className="max-w-xl mx-auto space-y-6">
        {/* Header */}
        <div className="flex items-center gap-3">
          <Zap className="h-8 w-8 text-yellow-500" />
          <div>
            <h1 className="text-2xl font-bold">CI Log Lens Settings</h1>
            <p className="text-sm text-muted-foreground">
              Configure your API keys to enable log fetching and AI analysis.
            </p>
          </div>
        </div>

        {/* GitHub Token */}
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-base">GitHub Personal Access Token</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <p className="text-sm text-muted-foreground">
              Required to fetch logs from your repositories. Create a{" "}
              <strong>fine-grained</strong> token limited to the repositories you
              want analyzed, with only the{" "}
              <code className="bg-muted px-1 py-0.5 rounded text-xs">Actions: Read-only</code>{" "}
              permission. No write access is needed.
            </p>
            <div className="flex gap-2">
              <div className="relative flex-1">
                <input
                  type={github.visible ? "text" : "password"}
                  value={github.visible ? github.value : mask(github.value)}
                  onChange={(e) =>
                    setGithub({ value: e.target.value, saved: false, visible: true })
                  }
                  onFocus={() => setGithub((s) => ({ ...s, visible: true }))}
                  placeholder="ghp_xxxxxxxxxxxxxxxxxxxx"
                  className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm font-mono pr-10"
                />
                <button
                  type="button"
                  onClick={() => setGithub((s) => ({ ...s, visible: !s.visible }))}
                  className="absolute right-2 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                >
                  {github.visible ? (
                    <EyeOff className="h-4 w-4" />
                  ) : (
                    <Eye className="h-4 w-4" />
                  )}
                </button>
              </div>
            </div>
            <a
              href="https://github.com/settings/personal-access-tokens/new"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 text-xs text-blue-600 hover:underline"
            >
              Create a new token on GitHub
              <ExternalLink className="h-3 w-3" />
            </a>
          </CardContent>
        </Card>

        {/* OpenAI API Key */}
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-base">OpenAI API Key</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <p className="text-sm text-muted-foreground">
              Required for AI-powered log analysis. Uses{" "}
              <code className="bg-muted px-1 py-0.5 rounded text-xs">gpt-4o-mini</code>{" "}
              (~$0.002 per analysis).
            </p>
            <div className="flex gap-2">
              <div className="relative flex-1">
                <input
                  type={openai.visible ? "text" : "password"}
                  value={openai.visible ? openai.value : mask(openai.value)}
                  onChange={(e) =>
                    setOpenai({ value: e.target.value, saved: false, visible: true })
                  }
                  onFocus={() => setOpenai((s) => ({ ...s, visible: true }))}
                  placeholder="sk-xxxxxxxxxxxxxxxxxxxx"
                  className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm font-mono pr-10"
                />
                <button
                  type="button"
                  onClick={() => setOpenai((s) => ({ ...s, visible: !s.visible }))}
                  className="absolute right-2 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                >
                  {openai.visible ? (
                    <EyeOff className="h-4 w-4" />
                  ) : (
                    <Eye className="h-4 w-4" />
                  )}
                </button>
              </div>
            </div>
            <a
              href="https://platform.openai.com/api-keys"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 text-xs text-blue-600 hover:underline"
            >
              Get your API key from OpenAI
              <ExternalLink className="h-3 w-3" />
            </a>
          </CardContent>
        </Card>

        {/* Save button */}
        <Button className="w-full gap-2" onClick={handleSave} disabled={saving}>
          {github.saved && openai.saved ? (
            <>
              <CheckCircle2 className="h-4 w-4" />
              Saved!
            </>
          ) : (
            <>
              <Save className="h-4 w-4" />
              {saving ? "Saving..." : "Save Settings"}
            </>
          )}
        </Button>

        <p className="text-xs text-center text-muted-foreground">
          Your keys are stored locally in your browser and are never sent to any
          third-party servers. API calls go directly from your machine to
          GitHub/OpenAI.
        </p>
      </div>
    </div>
  );
}
