/**
 * Best-effort secret redaction for CI log snippets before they leave the
 * browser (OpenAI) or are persisted (IndexedDB cache / history).
 *
 * GitHub already masks registered secrets as `***`, but values that were never
 * registered as secrets (printed env vars, tokens echoed by tools, credentials
 * embedded in URLs) still appear in plain text. This catches the common shapes.
 * It is a safety net, not a guarantee.
 */

const REDACTED = "[REDACTED]";

interface Rule {
  name: string;
  pattern: RegExp;
  /** Replacement; defaults to REDACTED for the whole match. */
  replace?: string;
}

const RULES: Rule[] = [
  // PEM private key blocks (multi-line)
  {
    name: "private-key",
    pattern:
      /-----BEGIN [A-Z ]*PRIVATE KEY-----[\s\S]*?-----END [A-Z ]*PRIVATE KEY-----/g,
  },
  // GitHub tokens
  { name: "github-token", pattern: /\bgh[pousr]_[A-Za-z0-9]{30,}\b/g },
  { name: "github-pat", pattern: /\bgithub_pat_[A-Za-z0-9_]{30,}\b/g },
  // Anthropic / OpenAI keys
  { name: "anthropic-key", pattern: /\bsk-ant-[A-Za-z0-9_-]{20,}/g },
  { name: "openai-key", pattern: /\bsk-(?:proj-|svcacct-|admin-)?[A-Za-z0-9_-]{20,}/g },
  // Stripe live/test secret and restricted keys
  { name: "stripe-key", pattern: /\b[sr]k_(?:live|test)_[A-Za-z0-9]{16,}\b/g },
  // AWS access key IDs
  { name: "aws-access-key", pattern: /\b(?:AKIA|ASIA)[A-Z0-9]{16}\b/g },
  // Google API keys
  { name: "google-api-key", pattern: /\bAIza[A-Za-z0-9_-]{35}\b/g },
  // Slack tokens
  { name: "slack-token", pattern: /\bxox[abeprs]-[A-Za-z0-9-]{10,}/g },
  // npm tokens
  { name: "npm-token", pattern: /\bnpm_[A-Za-z0-9]{36}\b/g },
  // JWTs
  {
    name: "jwt",
    pattern: /\beyJ[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}/g,
  },
  // Credentials embedded in URLs: scheme://user:password@host
  {
    name: "url-credentials",
    pattern: /\b([a-z][a-z0-9+.-]*:\/\/)[^\s:/@]+:[^\s/@]+@/gi,
    replace: `$1${REDACTED}@`,
  },
  // Authorization headers: "Authorization: Bearer xyz", "Basic xyz", "token xyz"
  {
    name: "auth-header",
    pattern: /\b(authorization\s*[:=]\s*["']?(?:bearer|basic|token)\s+)[^\s"']+/gi,
    replace: `$1${REDACTED}`,
  },
  // Generic assignments: PASSWORD=..., api_key: "...", client-secret=...
  {
    name: "generic-assignment",
    pattern:
      /\b([A-Za-z0-9_.-]*(?:password|passwd|pwd|secret|token|api[_-]?key|access[_-]?key|private[_-]?key)[A-Za-z0-9_.-]*\s*[:=]\s*["']?)(?!\*\*\*|\[REDACTED\])([^\s"'&,;]{8,})/gi,
    replace: `$1${REDACTED}`,
  },
];

/** Redact likely secrets from a log snippet. */
export function redactSecrets(text: string): string {
  let out = text;
  for (const rule of RULES) {
    out = out.replace(rule.pattern, rule.replace ?? REDACTED);
  }
  return out;
}
