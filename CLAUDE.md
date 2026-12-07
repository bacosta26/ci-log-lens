# CLAUDE.md

Guidance for Claude Code (and humans) working in this repo.

## What this is

CI Log Lens is a Chrome Manifest V3 extension. On a failed GitHub Actions run page it downloads the run logs, extracts and redacts the error-relevant snippet, and asks an LLM (OpenAI `gpt-4o-mini`) for a structured diagnosis. See README.md for the pipeline diagram.

## Commands

```bash
npm test           # vitest, run once. Must pass before every commit
npm run lint       # eslint (0 errors required)
npx tsc -b         # type-check
npm run build      # tsc + vite build → dist/
```

CI (`.github/workflows/ci.yml`) runs lint, typecheck, test and build on every push and PR.

## Layout

- `src/background.ts`: service worker. Owns the pipeline: fetch → extract → **redact** → cache → rate-limit → analyze → store.
- `src/lib/`: framework-free logic (GitHub API, log parsing, redaction, LLM call, cache/history, rate limiting). Most tests live here.
- `src/content/`: content script injected into `github.com/*/*/actions/runs/*`. UI is rendered inside a Shadow DOM.
- `src/popup/`, `src/options/`: React pages for the toolbar popup and settings.
- `src/types/`: shared types, including the message contract between content script and service worker (`messages.ts`).
- `prompts/`: runtime LLM prompts, imported with `?raw`. See `prompts/README.md`.
- `docs/`: the original PRD. It is a historical spec, **not** the source of truth for current features.

## Conventions

- **Security invariants (do not regress):**
  - Every log snippet goes through `redactSecrets()` *before* it is used as a cache key, saved to history, or sent to any API. If you add a new sink for log text, redact first.
  - API keys live only in `chrome.storage.local` and are only read in the service worker. Never log them, never send them to the content script.
  - Keep `host_permissions` in `manifest.json` minimal. Adding a host needs a reason.
  - The dev server CORS allows only `chrome-extension://` origins. Never set it to `*`.
- **Errors are values.** Library functions return `{ success: true, data } | { success: false, error }` with a user-readable `error`. They don't throw across module boundaries. Messages to the content script use `ExtensionResponse` (`status: "ok" | "error"`).
- **Logging:** prefix with `[CI Log Lens]` (`LOG_PREFIX`). `console.log`/`console.debug` are stripped from production builds; use `console.warn`/`console.error` for anything that must survive.
- **Imports:** use the `@/` alias for `src/`.
- **Product URLs** go in `src/config.ts` and stay `null` until the destination really exists. UI that depends on them hides itself while they're `null`.
- **Prompts:** edit `prompts/*.md`, not string literals in code. The JSON shape in the prompt is a contract with `parseAnalysisResponse()`, so change both together.
- **Tests:** colocated `*.test.ts` next to the module. Mock `fetch` and `chrome.*`; tests must never hit the network or need real keys. Any new `lib/` function needs tests, and redaction changes need both a "masks X" case and a "leaves normal output alone" case.
- **UI:** Tailwind v4 + shadcn primitives in `src/components/ui/`. Content-script UI must stay inside the Shadow DOM so it doesn't clash with GitHub's styles.

## Don'ts

- Don't add features from `docs/PRD.md` (CircleCI, GitLab, paid tier) without being asked. They aren't built.
- Don't commit `dist/`, `.env*` or real tokens in fixtures. Use obviously fake values (e.g. `ghp_` + repeated `x`).
- Don't push or change repo settings unless explicitly asked.
