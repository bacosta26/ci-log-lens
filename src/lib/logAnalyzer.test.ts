import { describe, it, expect, vi, beforeEach } from "vitest";
import { analyzeLog, SYSTEM_PROMPT } from "./logAnalyzer";

// Suppress console.log/warn from the analyzer
vi.spyOn(console, "log").mockImplementation(() => {});
vi.spyOn(console, "warn").mockImplementation(() => {});

const VALID_RESPONSE = {
  rootCause: "Missing dependency in package.json",
  suggestedFix: ["Run npm install", "Check package.json"],
  relevantLines: ["Error: Cannot find module 'foo'"],
  confidence: "High",
  estimatedTime: "5 min",
};

function mockFetch(body: unknown, status = 200) {
  global.fetch = vi.fn().mockResolvedValue({
    ok: status >= 200 && status < 300,
    status,
    headers: new Headers(),
    json: () => Promise.resolve(body),
    text: () => Promise.resolve(JSON.stringify(body)),
  } as Response);
}

beforeEach(() => {
  vi.restoreAllMocks();
  vi.spyOn(console, "log").mockImplementation(() => {});
  vi.spyOn(console, "warn").mockImplementation(() => {});
});

describe("analyzeLog", () => {
  it("returns parsed analysis on valid OpenAI response", async () => {
    mockFetch({
      choices: [
        { message: { content: JSON.stringify(VALID_RESPONSE) } },
      ],
    });

    const result = await analyzeLog("some error log", "sk-test-key");
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.rootCause).toBe("Missing dependency in package.json");
      expect(result.data.confidence).toBe("High");
      expect(result.data.suggestedFix).toHaveLength(2);
    }
  });

  it("returns error on 401 (invalid API key)", async () => {
    mockFetch({ error: { message: "Invalid key" } }, 401);
    const result = await analyzeLog("log", "bad-key");
    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error).toContain("Invalid OpenAI API key");
    }
  });

  it("returns error on 429 (rate limit)", async () => {
    mockFetch({ error: { message: "Rate limited" } }, 429);
    const result = await analyzeLog("log", "sk-key");
    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error).toContain("rate limit");
    }
  });

  it("returns error when response has no content", async () => {
    mockFetch({ choices: [{ message: { content: undefined } }] });
    const result = await analyzeLog("log", "sk-key");
    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error).toContain("empty response");
    }
  });

  it("returns error when response is missing choices", async () => {
    mockFetch({});
    const result = await analyzeLog("log", "sk-key");
    expect(result.success).toBe(false);
  });

  it("handles malformed JSON with regex fallback", async () => {
    const malformed = `Here's the analysis: {"rootCause": "Disk full", "suggestedFix": ["Clear cache"], invalid json}`;
    mockFetch({
      choices: [{ message: { content: malformed } }],
    });

    const result = await analyzeLog("log", "sk-key");
    // regex fallback should extract rootCause
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.rootCause).toBe("Disk full");
    }
  });

  it("defaults confidence to Medium when missing", async () => {
    const noConfidence = {
      rootCause: "Some error",
      suggestedFix: ["Fix it"],
      relevantLines: [],
    };
    mockFetch({
      choices: [{ message: { content: JSON.stringify(noConfidence) } }],
    });

    const result = await analyzeLog("log", "sk-key");
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.confidence).toBe("Medium");
    }
  });

  it("defaults estimatedTime to Unknown when missing", async () => {
    const noTime = {
      rootCause: "Some error",
      suggestedFix: [],
      relevantLines: [],
      confidence: "Low",
    };
    mockFetch({
      choices: [{ message: { content: JSON.stringify(noTime) } }],
    });

    const result = await analyzeLog("log", "sk-key");
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.estimatedTime).toBe("Unknown");
    }
  });

  it("returns error on network failure", async () => {
    global.fetch = vi.fn().mockRejectedValue(new Error("Network error"));
    const result = await analyzeLog("log", "sk-key");
    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error).toContain("Network error");
    }
  });

  it("returns error when rootCause is not a string", async () => {
    const badShape = { rootCause: 42, suggestedFix: [] };
    mockFetch({
      choices: [{ message: { content: JSON.stringify(badShape) } }],
    });

    const result = await analyzeLog("log", "sk-key");
    // JSON parse succeeds but validation fails, then regex fallback also fails
    expect(result.success).toBe(false);
  });
});

describe("system prompt (prompts/analyze-ci-log.system.md)", () => {
  it("loads from the prompts/ file", () => {
    expect(SYSTEM_PROMPT).toMatch(/^You are a DevOps expert/);
  });

  it("asks for every field the response parser expects", () => {
    // If a field is renamed in the prompt but not the parser (or vice versa),
    // every analysis silently degrades to the regex fallback.
    for (const key of Object.keys(VALID_RESPONSE)) {
      expect(SYSTEM_PROMPT).toContain(`"${key}"`);
    }
  });
});
