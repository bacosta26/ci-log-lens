import { describe, it, expect } from "vitest";
import { redactSecrets } from "./redact";

// Fake values assembled at runtime so secret scanners don't flag this file.
const fake = (prefix: string, len: number, ch = "a") => prefix + ch.repeat(len);

describe("redactSecrets", () => {
  it.each([
    ["GitHub classic token", fake("ghp_", 36)],
    ["GitHub server token", fake("ghs_", 36)],
    ["GitHub fine-grained PAT", fake("github_pat_", 60)],
    ["OpenAI key", fake("sk-", 48)],
    ["OpenAI project key", fake("sk-proj-", 48)],
    ["Anthropic key", fake("sk-ant-api03-", 60)],
    ["Stripe key", fake("sk_live_", 24)],
    ["AWS access key id", fake("AKIA", 16, "A")],
    ["Google API key", fake("AIza", 35)],
    ["Slack token", fake("xoxb-", 30, "1")],
    ["npm token", fake("npm_", 36)],
    ["JWT", `${fake("eyJ", 20)}.${fake("", 20)}.${fake("", 20)}`],
  ])("redacts %s", (_label, secret) => {
    const out = redactSecrets(`some output ${secret} more output`);
    expect(out).not.toContain(secret);
    expect(out).toContain("[REDACTED]");
    expect(out).toContain("some output");
  });

  it("redacts PEM private key blocks", () => {
    const pem = [
      "-----BEGIN RSA PRIVATE KEY-----",
      "MIIEowIBAAKCAQEA" + "x".repeat(40),
      "-----END RSA PRIVATE KEY-----",
    ].join("\n");
    const out = redactSecrets(`before\n${pem}\nafter`);
    expect(out).toBe("before\n[REDACTED]\nafter");
  });

  it("redacts credentials embedded in URLs but keeps the host", () => {
    const out = redactSecrets(
      "Cloning https://deploy:hunter2secret@github.com/acme/app.git",
    );
    expect(out).toBe("Cloning https://[REDACTED]@github.com/acme/app.git");
  });

  it("redacts Authorization header values", () => {
    const out = redactSecrets("Authorization: Bearer abc.def.ghi123");
    expect(out).toBe("Authorization: Bearer [REDACTED]");
  });

  it("redacts generic secret assignments", () => {
    expect(redactSecrets("DB_PASSWORD=sup3rS3cretValue")).toBe(
      "DB_PASSWORD=[REDACTED]",
    );
    expect(redactSecrets('api_key: "abcdef123456"')).toBe(
      'api_key: "[REDACTED]"',
    );
  });

  it("leaves GitHub-masked values alone", () => {
    expect(redactSecrets("NPM_TOKEN=***")).toBe("NPM_TOKEN=***");
  });

  it("does not touch ordinary error output", () => {
    const log = [
      "Error: Cannot find module 'lodash'",
      "FAIL src/app.test.ts > renders",
      "Process completed with exit code 1.",
      "TypeError: token.split is not a function",
      "  at Object.<anonymous> (src/auth.ts:12:5)",
    ].join("\n");
    expect(redactSecrets(log)).toBe(log);
  });
});
