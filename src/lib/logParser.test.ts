import { describe, it, expect } from "vitest";
import { extractErrorSnippet } from "./logParser";

function makeLines(count: number, prefix = "line"): string {
  return Array.from({ length: count }, (_, i) => `${prefix} ${i + 1}`).join(
    "\n",
  );
}

describe("extractErrorSnippet", () => {
  it("returns entire log when under 200 lines", () => {
    const log = makeLines(50);
    const result = extractErrorSnippet(log);
    expect(result.split("\n")).toHaveLength(50);
  });

  it("returns entire log when exactly 200 lines", () => {
    const log = makeLines(200);
    const result = extractErrorSnippet(log);
    expect(result.split("\n")).toHaveLength(200);
  });

  it("strips ANSI color codes", () => {
    const log = "\x1b[31mError: something failed\x1b[0m\nline 2";
    const result = extractErrorSnippet(log);
    expect(result).not.toContain("\x1b[");
    expect(result).toContain("Error: something failed");
  });

  it("finds error keyword and returns window around it", () => {
    const lines: string[] = [];
    for (let i = 0; i < 500; i++) {
      lines.push(`log output ${i}`);
    }
    // Place error keyword at line 300 (0-indexed)
    lines[300] = "Error: compilation failed";

    const result = extractErrorSnippet(lines.join("\n"));
    expect(result).toContain("Error: compilation failed");

    const resultLines = result.split("\n");
    // Window: 100 before + error line + up to 400 after, capped at 500 total
    expect(resultLines.length).toBeLessThanOrEqual(500);
    expect(resultLines.length).toBeGreaterThan(100);
  });

  it("returns tail when no error keyword found", () => {
    const lines = Array.from(
      { length: 500 },
      (_, i) => `nothing special ${i}`,
    );
    const result = extractErrorSnippet(lines.join("\n"));
    const resultLines = result.split("\n");
    // Should return last 300 lines
    expect(resultLines).toHaveLength(300);
    expect(resultLines[resultLines.length - 1]).toBe("nothing special 499");
  });

  it("finds the LAST occurrence of an error keyword", () => {
    const lines: string[] = [];
    for (let i = 0; i < 500; i++) {
      lines.push(`output ${i}`);
    }
    lines[100] = "Error: first error";
    lines[400] = "Error: last error";

    const result = extractErrorSnippet(lines.join("\n"));
    expect(result).toContain("Error: last error");
  });

  it("handles all error keywords", () => {
    const keywords = [
      "Error",
      "FAIL",
      "Exception",
      "exit code",
      "error:",
      "failed",
    ];

    for (const keyword of keywords) {
      const lines = Array.from({ length: 300 }, (_, i) => `line ${i}`);
      lines[250] = `Something ${keyword} here`;
      const result = extractErrorSnippet(lines.join("\n"));
      expect(result).toContain(keyword);
    }
  });

  it("handles empty input", () => {
    const result = extractErrorSnippet("");
    expect(result).toBe("");
  });

  it("handles single line input", () => {
    const result = extractErrorSnippet("Error: single line");
    expect(result).toContain("Error: single line");
  });

  it("caps snippet at 500 lines when error is near the top", () => {
    const lines: string[] = [];
    for (let i = 0; i < 1000; i++) {
      lines.push(`line ${i}`);
    }
    lines[50] = "Error: near the top";

    const result = extractErrorSnippet(lines.join("\n"));
    expect(result.split("\n").length).toBeLessThanOrEqual(500);
  });
});
