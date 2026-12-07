# CI Log Lens

A Chrome extension that reads a failed GitHub Actions run, pulls the relevant part of the log, removes secrets from it, and returns a structured root cause and fix from an LLM, right on the run page.

**Live:** _<!-- TODO: Chrome Web Store / demo link -->_

![CI Log Lens screenshot](docs/screenshot.png)
<!-- TODO: add docs/screenshot.png or a short GIF of the panel on a failed run -->

## Tech stack

- **TypeScript**, **React 19**, **Vite 7** with **@crxjs/vite-plugin** (Chrome Manifest V3)
- **JSZip** to unpack the GitHub Actions log archive
- **Dexie** (IndexedDB) for the local result cache and analysis history
- **OpenAI** `gpt-4o-mini` in JSON mode for the analysis
- **Tailwind CSS v4**, shadcn/ui and Recharts for the UI and history dashboard
- **Vitest** and happy-dom for tests; **GitHub Actions** for CI

## Architecture

The analysis is a small pipeline that runs in the extension's service worker:

```
GitHub run page                Service worker (src/background.ts)
──────────────                 ──────────────────────────────────────────────────────────
content script   ──message──▶  1. fetch   GitHub API: download run log ZIP (retries)   lib/githubApi.ts
 detects failed                2. extract unzip, pick the failed job's files           lib/githubApi.ts
 jobs in the DOM               3. reduce  strip ANSI, window around last error (≤500)  lib/logParser.ts
                               4. redact  mask tokens, keys, JWTs, URL creds, PEM      lib/redact.ts
                               5. cache   SHA-256 of snippet → 7-day IndexedDB cache   lib/db.ts
                               6. limit   free-tier monthly counter                    lib/rateLimiter.ts
                               7. analyze LLM, JSON mode, prompt in prompts/           lib/logAnalyzer.ts
                               8. parse   validate JSON, regex fallback                lib/logAnalyzer.ts
 floating panel  ◀──result───  9. store   history record for the popup dashboard       lib/db.ts
 (Shadow DOM)
```

Design choices:
- **Redact before anything is stored or leaves the browser.** The snippet is redacted before it is used as a cache key, saved to history, or sent to OpenAI.
- **Shrink the input before the LLM call.** A full CI log can run to tens of thousands of lines. The parser sends at most 500 lines centred on the last error, which keeps cost and latency predictable.
- **Cache by content hash.** Re-running the same broken job doesn't trigger another paid API call.
- **Structured output.** The model is asked for a fixed JSON shape (root cause, fix steps, relevant lines, confidence, time estimate), and the response is checked before it reaches the UI.

The system prompt is in [`prompts/analyze-ci-log.system.md`](prompts/analyze-ci-log.system.md). The original product spec is in [`docs/`](docs/).

## How I built it with Claude Code

I started this project from scratch, and Claude Code wrote the code.

- **My part: the spec.** I wrote the prompt that produced the product requirements document ([`docs/PRD.md`](docs/PRD.md)). That prompt asked for a phased, "Claude-ready" MVP spec I could hand to Claude Code one phase at a time.
- **Claude Code's part: the implementation.** It built the extension, the log pipeline, the UI and the unit tests from that spec.
- **My part: review.** I reviewed what it produced and pushed back where it was wrong. The most important catch is below.

Conventions for working on this repo with Claude Code are in [`CLAUDE.md`](CLAUDE.md).

## A mistake I caught

The first working version sent the extracted log snippet to OpenAI **exactly as it came out of the GitHub log archive**. CI logs often contain secrets that GitHub's `***` masking misses: tokens echoed by scripts, credentials embedded in clone URLs, connection strings, private keys printed by misconfigured steps. So any user analyzing a failed run could have been sending their secrets to a third-party API and storing them in the local cache and history.

I caught this and had it fixed:
- `src/lib/redact.ts` masks GitHub, OpenAI, Anthropic, Stripe, AWS, Google, Slack and npm tokens, as well as JWTs, PEM private keys, credentials in URLs, `Authorization` headers and generic `password=`/`secret=`/`token=` assignments.
- Redaction runs **immediately after snippet extraction**, before the cache lookup, history and the OpenAI call, so no unredacted text reaches any of them.
- `src/lib/redact.test.ts` covers each pattern, including making sure normal log output is left alone.
- The privacy policy was updated to describe the redaction accurately.

Redaction is best-effort, and GitHub's own secret masking is still the first line of defense.

## Run it locally

Requires Node.js ≥ 20.19 and npm ≥ 9.

```bash
npm install
npm test          # unit tests
npm run build     # type-check + production build into dist/
# or: npm run dev # dev server with HMR
```

Load it in Chrome:
1. Open `chrome://extensions`, enable **Developer mode**, click **Load unpacked**, and select `dist/`.
2. In the extension's **Options** page, add:
   - a **GitHub fine-grained personal access token** with only **Actions: Read-only** access to the repos you want analyzed ([create one](https://github.com/settings/personal-access-tokens/new));
   - an **OpenAI API key**.
3. Open a failed run, e.g. `https://github.com/<owner>/<repo>/actions/runs/<id>`.

| Command | Description |
|---|---|
| `npm run dev` | Vite dev server with HMR + CRXJS |
| `npm run build` | Type-check and build (`console.log` is stripped) |
| `npm test` / `npm run test:watch` | Unit tests |
| `npm run lint` | ESLint |

## Security notes

- API keys are kept in `chrome.storage.local`, are only read by the service worker, and are only sent to GitHub and OpenAI respectively.
- Host permissions are limited to GitHub, GitHub's log download host and the OpenAI API.
- The dev server only accepts cross-origin requests from `chrome-extension://` origins.
- The free-tier counter is client-side only and can be bypassed.
