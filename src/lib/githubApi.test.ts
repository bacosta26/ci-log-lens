import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import JSZip from "jszip";
import { fetchGitHubLogs } from "./githubApi";

/** Build a GitHub-style log archive: {job}/{n}_{step}.txt */
async function buildLogZip(files: Record<string, string>): Promise<ArrayBuffer> {
  const zip = new JSZip();
  for (const [path, content] of Object.entries(files)) zip.file(path, content);
  return zip.generateAsync({ type: "arraybuffer" });
}

function zipResponse(buffer: ArrayBuffer): Response {
  return {
    ok: true,
    status: 200,
    headers: new Headers(),
    arrayBuffer: () => Promise.resolve(buffer),
  } as Response;
}

function errorResponse(status: number, headers: Record<string, string> = {}): Response {
  return { ok: false, status, headers: new Headers(headers) } as Response;
}

const fetchLogs = (jobName = "build") =>
  fetchGitHubLogs("acme", "app", "123", jobName, "ghp_test");

beforeEach(() => {
  vi.restoreAllMocks();
  vi.spyOn(console, "log").mockImplementation(() => {});
  vi.spyOn(console, "warn").mockImplementation(() => {});
});

afterEach(() => {
  vi.useRealTimers();
});

describe("fetchGitHubLogs: request", () => {
  it("calls the run logs endpoint with the bearer token", async () => {
    const buf = await buildLogZip({ "build/1_Run.txt": "ok" });
    const fetchMock = vi.fn().mockResolvedValue(zipResponse(buf));
    global.fetch = fetchMock;

    await fetchLogs();

    expect(fetchMock).toHaveBeenCalledWith(
      "https://api.github.com/repos/acme/app/actions/runs/123/logs",
      expect.objectContaining({
        headers: expect.objectContaining({ Authorization: "Bearer ghp_test" }),
      }),
    );
  });
});

describe("fetchGitHubLogs: picking the job's logs from the archive", () => {
  it("returns only the requested job's steps, not other jobs", async () => {
    const buf = await buildLogZip({
      "build/1_Checkout.txt": "build checkout",
      "build/2_Compile.txt": "error: build broke",
      "test/1_Checkout.txt": "test checkout",
      "test/2_Run tests.txt": "FAIL some.test.ts",
    });
    global.fetch = vi.fn().mockResolvedValue(zipResponse(buf));

    const result = await fetchLogs("build");

    expect(result).toEqual({
      success: true,
      data: "build checkout\nerror: build broke",
    });
  });

  it("matches the job folder case-insensitively and by substring", async () => {
    const buf = await buildLogZip({
      "Lint and Typecheck/1_Run.txt": "lint log",
      "Unit Tests/1_Run.txt": "unit log",
    });
    global.fetch = vi.fn().mockResolvedValue(zipResponse(buf));

    const result = await fetchLogs("unit tests");

    expect(result).toEqual({ success: true, data: "unit log" });
  });

  it("matches when the page's job name contains the folder name (matrix jobs)", async () => {
    // GitHub truncates/sanitizes folder names; the DOM shows the full name.
    const buf = await buildLogZip({ "test/1_Run.txt": "matrix log" });
    global.fetch = vi.fn().mockResolvedValue(zipResponse(buf));

    const result = await fetchLogs("test (ubuntu-latest, 20)");

    expect(result).toEqual({ success: true, data: "matrix log" });
  });

  it("concatenates steps in numeric order even with 10+ steps", async () => {
    const files: Record<string, string> = {};
    for (let i = 1; i <= 11; i++) files[`build/${i}_Step ${i}.txt`] = `step ${i}`;
    const buf = await buildLogZip(files);
    global.fetch = vi.fn().mockResolvedValue(zipResponse(buf));

    const result = await fetchLogs("build");

    expect(result.success).toBe(true);
    if (!result.success) return;
    const order = result.data.split("\n").map((l) => Number(l.replace("step ", "")));
    expect(order).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11]);
  });

  it("falls back to every file when no job folder matches", async () => {
    const buf = await buildLogZip({ "deploy/1_Run.txt": "deploy log" });
    global.fetch = vi.fn().mockResolvedValue(zipResponse(buf));

    const result = await fetchLogs("something-else");

    expect(result).toEqual({ success: true, data: "deploy log" });
  });

  it("explains an archive with folders but no log files", async () => {
    const zip = new JSZip();
    zip.folder("build");
    const buf = await zip.generateAsync({ type: "arraybuffer" });
    global.fetch = vi.fn().mockResolvedValue(zipResponse(buf));

    const result = await fetchLogs();

    expect(result.success).toBe(false);
    if (result.success) return;
    expect(result.error).toMatch(/no log files/);
  });
});

describe("fetchGitHubLogs: HTTP errors", () => {
  it.each([
    [401, /Invalid GitHub token/],
    [403, /Actions: Read-only/],
    [404, /Logs not found/],
  ])("maps %i to a user-facing message without retrying", async (status, msg) => {
    const fetchMock = vi.fn().mockResolvedValue(errorResponse(status));
    global.fetch = fetchMock;

    const result = await fetchLogs();

    expect(result.success).toBe(false);
    if (result.success) return;
    expect(result.error).toMatch(msg);
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it("reports GitHub rate limits using Retry-After, in minutes", async () => {
    global.fetch = vi.fn().mockResolvedValue(errorResponse(429, { "Retry-After": "120" }));

    const result = await fetchLogs();

    expect(result).toEqual({
      success: false,
      error: "GitHub API rate limit hit. Retry in 2 minutes.",
    });
  });

  it("retries transient 5xx errors with backoff and then succeeds", async () => {
    const buf = await buildLogZip({ "build/1_Run.txt": "recovered" });
    // Fake only setTimeout (the backoff); JSZip needs its other schedulers.
    vi.useFakeTimers({ toFake: ["setTimeout"] });
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(errorResponse(502))
      .mockResolvedValueOnce(errorResponse(503))
      .mockResolvedValueOnce(zipResponse(buf));
    global.fetch = fetchMock;

    const pending = fetchLogs();
    await vi.runAllTimersAsync();

    expect(await pending).toEqual({ success: true, data: "recovered" });
    expect(fetchMock).toHaveBeenCalledTimes(3);
  });

  it("gives up after 3 attempts and reports the last error", async () => {
    vi.useFakeTimers({ toFake: ["setTimeout"] });
    const fetchMock = vi.fn().mockResolvedValue(errorResponse(500));
    global.fetch = fetchMock;

    const pending = fetchLogs();
    await vi.runAllTimersAsync();

    expect(await pending).toEqual({
      success: false,
      error: "Failed after 3 retries. Last error: HTTP 500",
    });
    expect(fetchMock).toHaveBeenCalledTimes(3);
  });
});
