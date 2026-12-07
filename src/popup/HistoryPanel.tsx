import { useState, useEffect } from "react";
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
} from "recharts";
import type { AnalysisRecord } from "@/lib/db";
import { ExternalLink } from "lucide-react";

interface HistoryData {
  recent: AnalysisRecord[];
  monthly: AnalysisRecord[];
  last30: AnalysisRecord[];
}

// ─── Category helpers ───────────────────────────────────────────────────────

function categorize(rootCause: string): string {
  const lower = rootCause.toLowerCase();
  if (lower.includes("test")) return "Test Failures";
  if (lower.includes("database") || lower.includes("connection"))
    return "Database Errors";
  if (lower.includes("timeout") || lower.includes("timed out"))
    return "Timeout Errors";
  return "Build Errors";
}

const PIE_COLORS = ["#3b82f6", "#f59e0b", "#ef4444", "#10b981"];

// ─── Sparkline data builder ─────────────────────────────────────────────────

function buildSparklineData(records: AnalysisRecord[]) {
  const dayMap = new Map<string, number>();

  // Fill last 30 days with 0
  for (let i = 29; i >= 0; i--) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    const key = d.toISOString().split("T")[0];
    dayMap.set(key, 0);
  }

  for (const r of records) {
    const key = new Date(r.timestamp).toISOString().split("T")[0];
    if (dayMap.has(key)) {
      dayMap.set(key, (dayMap.get(key) ?? 0) + 1);
    }
  }

  return Array.from(dayMap, ([date, count]) => ({
    date: date.slice(5), // "MM-DD"
    count,
  }));
}

// ─── Pie data builder ───────────────────────────────────────────────────────

function buildPieData(records: AnalysisRecord[]) {
  const counts = new Map<string, number>();
  for (const r of records) {
    const cat = categorize(r.rootCause);
    counts.set(cat, (counts.get(cat) ?? 0) + 1);
  }

  return Array.from(counts, ([name, value]) => ({ name, value }))
    .sort((a, b) => b.value - a.value)
    .slice(0, 4)
    .map((item, i) => ({ ...item, fill: PIE_COLORS[i % PIE_COLORS.length] }));
}

// ─── Relative time ──────────────────────────────────────────────────────────

function timeAgo(timestamp: number): string {
  const diff = Date.now() - timestamp;
  const mins = Math.floor(diff / 60_000);
  if (mins < 1) return "just now";
  if (mins < 60) return `${mins}m ago`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  return `${days}d ago`;
}

// ─── Confidence badge color ─────────────────────────────────────────────────

function confidenceColor(c: string): string {
  switch (c) {
    case "High":
      return "text-green-600 bg-green-50";
    case "Medium":
      return "text-blue-600 bg-blue-50";
    default:
      return "text-yellow-600 bg-yellow-50";
  }
}

// ─── Component ──────────────────────────────────────────────────────────────

export function HistoryPanel() {
  const [data, setData] = useState<HistoryData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    chrome.runtime.sendMessage({ type: "GET_HISTORY" }, (response) => {
      if (chrome.runtime.lastError) {
        setLoading(false);
        return;
      }
      if (response?.status === "ok" && response.data) {
        setData(response.data as HistoryData);
      }
      setLoading(false);
    });
  }, []);

  if (loading) {
    return (
      <div className="space-y-3 animate-pulse">
        <div className="h-8 bg-slate-100 rounded w-1/3" />
        <div className="h-24 bg-slate-100 rounded" />
        <div className="h-32 bg-slate-100 rounded" />
      </div>
    );
  }

  if (!data || data.monthly.length === 0) {
    return (
      <p className="text-sm text-muted-foreground py-4 text-center">
        No analyses yet. Navigate to a failed CI job to get started.
      </p>
    );
  }

  const sparkData = buildSparklineData(data.last30);
  const pieData = buildPieData(data.monthly);

  return (
    <div className="space-y-4">
      {/* Header: total count */}
      <div className="text-center">
        <span className="text-3xl font-bold text-foreground">
          {data.monthly.length}
        </span>
        <p className="text-xs text-muted-foreground">analyses this month</p>
      </div>

      {/* Charts row */}
      <div className="flex gap-2">
        {/* Sparkline */}
        <div className="flex-[3] min-w-0 h-24">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={sparkData}>
              <XAxis dataKey="date" hide />
              <YAxis hide allowDecimals={false} />
              <Tooltip
                contentStyle={{
                  fontSize: 11,
                  padding: "4px 8px",
                  borderRadius: 6,
                }}
                labelStyle={{ fontSize: 10 }}
              />
              <Line
                type="monotone"
                dataKey="count"
                stroke="#3b82f6"
                strokeWidth={2}
                dot={false}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>

        {/* Pie chart */}
        {pieData.length > 0 && (
          <div className="flex-[2] min-w-0 h-24">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={pieData}
                  cx="50%"
                  cy="50%"
                  innerRadius={18}
                  outerRadius={36}
                  dataKey="value"
                  stroke="none"
                />
                <Tooltip
                  contentStyle={{
                    fontSize: 11,
                    padding: "4px 8px",
                    borderRadius: 6,
                  }}
                />
              </PieChart>
            </ResponsiveContainer>
          </div>
        )}
      </div>

      {/* Pie legend */}
      {pieData.length > 0 && (
        <div className="flex flex-wrap gap-x-3 gap-y-1 justify-center">
          {pieData.map((d, i) => (
            <span key={d.name} className="flex items-center gap-1 text-[10px] text-muted-foreground">
              <span
                className="inline-block w-2 h-2 rounded-full"
                style={{ backgroundColor: PIE_COLORS[i % PIE_COLORS.length] }}
              />
              {d.name} ({d.value})
            </span>
          ))}
        </div>
      )}

      {/* Recent analyses table */}
      <div>
        <h4 className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-2">
          Recent Analyses
        </h4>
        <div className="max-h-48 overflow-y-auto space-y-1">
          {data.recent.map((r) => (
            <button
              key={r.id}
              onClick={() => window.open(r.jobUrl, "_blank")}
              className="w-full flex items-center gap-2 rounded-md border p-2 text-left hover:bg-accent/50 transition-colors text-xs"
            >
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-1">
                  <span className="font-medium truncate">
                    {r.owner}/{r.repo}
                  </span>
                  <ExternalLink className="h-2.5 w-2.5 text-muted-foreground shrink-0" />
                </div>
                <p className="text-muted-foreground truncate">{r.rootCause}</p>
              </div>
              <div className="flex flex-col items-end gap-0.5 shrink-0">
                <span
                  className={`px-1.5 py-0.5 rounded text-[10px] font-medium ${confidenceColor(r.confidence)}`}
                >
                  {r.confidence}
                </span>
                <span className="text-[10px] text-muted-foreground">
                  {timeAgo(r.timestamp)}
                </span>
              </div>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
