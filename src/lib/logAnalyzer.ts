import type { AnalysisResult, AnalyzeLogResult } from "@/types/analysis";

const LOG_PREFIX = "[CI Log Lens]";
const OPENAI_URL = "https://api.openai.com/v1/chat/completions";
const MODEL = "gpt-4o-mini";
const TIMEOUT_MS = 30_000;

const SYSTEM_PROMPT = `You are a DevOps expert analyzing CI/CD failure logs. Given the log below, provide:
1. Root Cause (2-3 sentences explaining WHY the build failed in plain English)
2. Suggested Fix (3-5 numbered actionable steps to resolve)
3. Relevant Log Lines (quote the 3-5 most important lines from the log)
4. Confidence (Low if unclear, Medium if likely, High if certain)
5. Estimated Time to Fix (5 min / 30 min / 2+ hours based on complexity)

Format as JSON:
{
  "rootCause": "...",
  "suggestedFix": ["step 1", "step 2", ...],
  "relevantLines": ["line 1", "line 2", ...],
  "confidence": "Medium",
  "estimatedTime": "30 min"
}`;

/**
 * Send a CI log snippet to OpenAI for analysis.
 */
export async function analyzeLog(
  errorSnippet: string,
  apiKey: string,
): Promise<AnalyzeLogResult> {
  console.log(
    `${LOG_PREFIX} Sending ${errorSnippet.split("\n").length} lines to OpenAI (${MODEL})`,
  );

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), TIMEOUT_MS);

  try {
    const response = await fetch(OPENAI_URL, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model: MODEL,
        response_format: { type: "json_object" },
        messages: [
          { role: "system", content: SYSTEM_PROMPT },
          { role: "user", content: `Log:\n${errorSnippet}` },
        ],
        temperature: 0.2,
      }),
      signal: controller.signal,
    });

    if (!response.ok) {
      return handleHttpError(response);
    }

    const json = await response.json();
    const content: string | undefined =
      json.choices?.[0]?.message?.content;

    if (!content) {
      return { success: false, error: "OpenAI returned an empty response." };
    }

    return parseAnalysisResponse(content);
  } catch (err) {
    if (err instanceof DOMException && err.name === "AbortError") {
      return {
        success: false,
        error: "Analysis taking longer than expected. Try again later.",
      };
    }
    const message = err instanceof Error ? err.message : String(err);
    return { success: false, error: `OpenAI request failed: ${message}` };
  } finally {
    clearTimeout(timeout);
  }
}

/**
 * Map HTTP error codes to user-friendly messages.
 */
async function handleHttpError(response: Response): Promise<AnalyzeLogResult> {
  switch (response.status) {
    case 401:
      return {
        success: false,
        error: "Invalid OpenAI API key. Update in extension settings.",
      };
    case 429: {
      const retryAfter = response.headers.get("Retry-After");
      const seconds = retryAfter ? parseInt(retryAfter, 10) : null;
      const msg = seconds
        ? `OpenAI rate limit. Retry in ${seconds} seconds.`
        : "OpenAI rate limit hit. Please wait and try again.";
      return { success: false, error: msg };
    }
    default: {
      let body = "";
      try {
        const json = await response.json();
        body = json.error?.message ?? JSON.stringify(json);
      } catch {
        body = await response.text().catch(() => "");
      }
      return {
        success: false,
        error: `OpenAI API error (${response.status}): ${body}`,
      };
    }
  }
}

/**
 * Parse the JSON response from OpenAI into an AnalysisResult.
 * Falls back to regex extraction if JSON.parse fails.
 */
function parseAnalysisResponse(content: string): AnalyzeLogResult {
  try {
    const parsed = JSON.parse(content);
    const result = validateAnalysisResult(parsed);
    if (result) {
      return { success: true, data: result };
    }
    return {
      success: false,
      error: "OpenAI response missing required fields.",
    };
  } catch {
    console.warn(`${LOG_PREFIX} JSON parse failed, trying regex fallback`);
    return regexFallback(content);
  }
}

/**
 * Validate and coerce a parsed object into AnalysisResult.
 */
function validateAnalysisResult(obj: unknown): AnalysisResult | null {
  if (typeof obj !== "object" || obj === null) return null;

  const o = obj as Record<string, unknown>;

  if (typeof o.rootCause !== "string") return null;

  const validConfidence = ["Low", "Medium", "High"] as const;
  const confidence = validConfidence.includes(
    o.confidence as (typeof validConfidence)[number],
  )
    ? (o.confidence as AnalysisResult["confidence"])
    : "Medium";

  return {
    rootCause: o.rootCause,
    suggestedFix: Array.isArray(o.suggestedFix)
      ? o.suggestedFix.map(String)
      : [],
    relevantLines: Array.isArray(o.relevantLines)
      ? o.relevantLines.map(String)
      : [],
    confidence,
    estimatedTime: typeof o.estimatedTime === "string" ? o.estimatedTime : "Unknown",
  };
}

/**
 * Last-resort extraction using regex when OpenAI returns malformed JSON.
 */
function regexFallback(content: string): AnalyzeLogResult {
  const rootCauseMatch = content.match(/"rootCause"\s*:\s*"([^"]+)"/);
  if (!rootCauseMatch) {
    return {
      success: false,
      error: "Failed to parse OpenAI response.",
    };
  }

  const suggestedFix: string[] = [];
  const fixRegex = /"suggestedFix"\s*:\s*\[([^\]]*)\]/s;
  const fixMatch = content.match(fixRegex);
  if (fixMatch) {
    const items = fixMatch[1].match(/"([^"]+)"/g);
    if (items) {
      for (const item of items) {
        suggestedFix.push(item.replace(/^"|"$/g, ""));
      }
    }
  }

  const relevantLines: string[] = [];
  const linesRegex = /"relevantLines"\s*:\s*\[([^\]]*)\]/s;
  const linesMatch = content.match(linesRegex);
  if (linesMatch) {
    const items = linesMatch[1].match(/"([^"]+)"/g);
    if (items) {
      for (const item of items) {
        relevantLines.push(item.replace(/^"|"$/g, ""));
      }
    }
  }

  const confidenceMatch = content.match(
    /"confidence"\s*:\s*"(Low|Medium|High)"/,
  );
  const timeMatch = content.match(/"estimatedTime"\s*:\s*"([^"]+)"/);

  return {
    success: true,
    data: {
      rootCause: rootCauseMatch[1],
      suggestedFix,
      relevantLines,
      confidence:
        (confidenceMatch?.[1] as AnalysisResult["confidence"]) ?? "Medium",
      estimatedTime: timeMatch?.[1] ?? "Unknown",
    },
  };
}
