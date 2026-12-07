/**
 * @vitest-environment happy-dom
 */
import { describe, it, expect, beforeEach, vi } from "vitest";
import { detectFailures } from "./failureDetector";

// Suppress console.log from the detector
vi.spyOn(console, "log").mockImplementation(() => {});

function setBodyHTML(html: string) {
  document.body.innerHTML = html;
}

beforeEach(() => {
  document.body.innerHTML = "";
});

describe("detectFailures", () => {
  it("detects failed jobs via octicon-x-circle-fill", () => {
    setBodyHTML(`
      <div>
        <div>
          <svg class="octicon-x-circle-fill"></svg>
          <a>Build and Test</a>
        </div>
      </div>
    `);

    const result = detectFailures();
    expect(result.failedJobs).toHaveLength(1);
    expect(result.failedJobs[0].jobName).toBe("Build and Test");
    expect(result.runFailed).toBe(true);
  });

  it("detects multiple failed jobs", () => {
    setBodyHTML(`
      <div>
        <div>
          <svg class="octicon-x-circle-fill"></svg>
          <a>Lint</a>
        </div>
        <div>
          <svg class="octicon-x-circle-fill"></svg>
          <a>Unit Tests</a>
        </div>
      </div>
    `);

    const result = detectFailures();
    expect(result.failedJobs).toHaveLength(2);
    expect(result.failedJobs.map((j) => j.jobName)).toContain("Lint");
    expect(result.failedJobs.map((j) => j.jobName)).toContain("Unit Tests");
  });

  it("deduplicates jobs with the same name", () => {
    setBodyHTML(`
      <div>
        <div>
          <svg class="octicon-x-circle-fill"></svg>
          <a>Build</a>
        </div>
        <div>
          <svg class="octicon-x-circle-fill"></svg>
          <a>Build</a>
        </div>
      </div>
    `);

    const result = detectFailures();
    expect(result.failedJobs).toHaveLength(1);
  });

  it("falls back to [title='failed'] elements", () => {
    setBodyHTML(`
      <div>
        <div>
          <span title="failed"></span>
          <a>Deploy</a>
        </div>
      </div>
    `);

    const result = detectFailures();
    expect(result.failedJobs).toHaveLength(1);
    expect(result.failedJobs[0].jobName).toBe("Deploy");
  });

  it("returns empty when no failures detected", () => {
    setBodyHTML(`
      <div>
        <svg class="octicon-check-circle-fill"></svg>
        <a>Build</a>
      </div>
    `);

    const result = detectFailures();
    expect(result.failedJobs).toHaveLength(0);
    expect(result.runFailed).toBe(false);
  });

  it("detects running jobs via pending octicons", () => {
    setBodyHTML(`
      <div>
        <svg class="octicon-dot-fill"></svg>
        <a>Build</a>
      </div>
    `);

    const result = detectFailures();
    expect(result.hasRunningJobs).toBe(true);
  });

  it("handles empty DOM", () => {
    setBodyHTML("");
    const result = detectFailures();
    expect(result.failedJobs).toHaveLength(0);
    expect(result.runFailed).toBe(false);
    expect(result.hasRunningJobs).toBe(false);
  });

  it("ignores job names that are too short", () => {
    setBodyHTML(`
      <div>
        <svg class="octicon-x-circle-fill"></svg>
        <a>X</a>
      </div>
    `);

    const result = detectFailures();
    // "X" is length 1, should be skipped
    expect(result.failedJobs).toHaveLength(0);
  });

  it("does not detect 'Re-run jobs' button as a failed job", () => {
    setBodyHTML(`
      <div>
        <svg class="octicon-x-circle-fill"></svg>
        <button>Re-run jobs</button>
      </div>
    `);

    const result = detectFailures();
    expect(result.failedJobs).toHaveLength(0);
  });

  it("does not detect 'Re-run failed jobs' button as a failed job", () => {
    setBodyHTML(`
      <div>
        <svg class="octicon-x-circle-fill"></svg>
        <button>Re-run failed jobs</button>
      </div>
    `);

    const result = detectFailures();
    expect(result.failedJobs).toHaveLength(0);
  });
});
