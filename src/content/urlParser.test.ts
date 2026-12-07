import { describe, it, expect } from "vitest";
import { parseRunUrl, buildRunKey } from "./urlParser";

describe("parseRunUrl", () => {
  it("parses a standard GitHub Actions run URL", () => {
    const result = parseRunUrl(
      "https://github.com/acme/widget/actions/runs/12345",
    );
    expect(result).toEqual({
      owner: "acme",
      repo: "widget",
      runId: "12345",
    });
  });

  it("parses URL with job suffix", () => {
    const result = parseRunUrl(
      "https://github.com/acme/widget/actions/runs/12345/jobs/67890",
    );
    expect(result).toEqual({
      owner: "acme",
      repo: "widget",
      runId: "12345",
    });
  });

  it("parses URL with attempt suffix", () => {
    const result = parseRunUrl(
      "https://github.com/acme/widget/actions/runs/12345/attempts/3",
    );
    expect(result).toEqual({
      owner: "acme",
      repo: "widget",
      runId: "12345",
    });
  });

  it("returns null for non-matching URLs", () => {
    expect(parseRunUrl("https://github.com/acme/widget")).toBeNull();
    expect(parseRunUrl("https://github.com/acme/widget/pulls")).toBeNull();
    expect(parseRunUrl("https://google.com")).toBeNull();
    expect(parseRunUrl("not-a-url")).toBeNull();
  });

  it("handles owner/repo with hyphens and dots", () => {
    const result = parseRunUrl(
      "https://github.com/my-org/my.repo/actions/runs/999",
    );
    expect(result).toEqual({
      owner: "my-org",
      repo: "my.repo",
      runId: "999",
    });
  });
});

describe("buildRunKey", () => {
  it("builds a key with default attempt 1", () => {
    const result = buildRunKey(
      "https://github.com/acme/widget/actions/runs/12345",
    );
    expect(result).toBe("acme/widget/12345/attempt-1");
  });

  it("includes the attempt number when present", () => {
    const result = buildRunKey(
      "https://github.com/acme/widget/actions/runs/12345/attempts/3",
    );
    expect(result).toBe("acme/widget/12345/attempt-3");
  });

  it("returns null for non-matching URLs", () => {
    expect(buildRunKey("https://google.com")).toBeNull();
  });
});
