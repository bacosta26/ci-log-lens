# CI Log Lens

AI-powered Chrome extension that analyzes GitHub Actions CI logs — surfaces errors, provides fix suggestions, and helps you understand CI failures instantly.

## Tech Stack

- **Vite** + **React 19** + **TypeScript** — fast builds, modern DX
- **@crxjs/vite-plugin** — Chrome Extension bundling with HMR support
- **Manifest V3** — latest Chrome extension platform
- **Tailwind CSS v4** + **shadcn/ui** — styling and accessible UI primitives
- **Dexie** (IndexedDB) — local analysis history and result cache
- **JSZip** — extracts the GitHub Actions log archive
- **Recharts** — history dashboard charts
- **Vitest** + **happy-dom** — unit tests

## Project Structure

```
ci_log_lens/
├── manifest.json                 # Chrome Extension manifest (MV3)
├── vite.config.ts                # Vite + CRXJS + Tailwind config
├── vitest.config.ts              # Test config
├── privacy-policy.html           # Privacy policy (for Chrome Web Store listing)
├── src/
│   ├── background.ts             # Service worker: fetch logs → redact → cache → OpenAI → history
│   ├── config.ts                 # Product URLs (e.g. PRICING_URL)
│   ├── index.css                 # Tailwind + shadcn theme tokens
│   ├── content/                  # Injected into GitHub Actions run pages
│   │   ├── content.tsx           # Entry: detects failures, messages the background script
│   │   ├── ContentPanel.tsx      # Floating panel (Shadow DOM) with per-job results
│   │   ├── InsightCard.tsx       # Root cause / fix / relevant lines card
│   │   ├── UpgradePrompt.tsx     # Free-tier limit notice
│   │   ├── failureDetector.ts    # Finds failed jobs in the page DOM
│   │   ├── navigationObserver.ts # Handles GitHub's SPA (Turbo) navigation
│   │   ├── urlParser.ts          # Parses owner/repo/run id from the URL
│   │   └── toast.ts
│   ├── popup/                    # Toolbar popup: usage, history dashboard, onboarding
│   ├── options/                  # Settings page: GitHub token + OpenAI key
│   ├── lib/
│   │   ├── githubApi.ts          # Downloads + unzips run logs (with retries)
│   │   ├── logParser.ts          # Extracts the error-relevant snippet
│   │   ├── redact.ts             # Masks secrets before caching / sending to OpenAI
│   │   ├── logAnalyzer.ts        # OpenAI call + response parsing
│   │   ├── rateLimiter.ts        # Free-tier monthly counter
│   │   ├── db.ts                 # Dexie: history + 7-day result cache
│   │   └── utils.ts              # cn() helper
│   ├── components/ui/            # shadcn Button, Card
│   └── types/                    # Shared types (messages, analysis, github, rate limit)
└── package.json
```

Tests live next to the code they cover (`*.test.ts`).

## Prerequisites

- Node.js >= 20.19 (required by Vite 7)
- npm >= 9

## Setup

```bash
npm install
npm run dev     # dev server with HMR
```

## Loading the Extension in Chrome

1. Run `npm run dev` (or `npm run build`)
2. Open `chrome://extensions` and enable **Developer mode**
3. Click **Load unpacked** and select the `dist` folder
4. Open the extension's **Options** page and add:
   - a **GitHub fine-grained personal access token** scoped to the repos you want analyzed, with only **Actions: Read-only** permission ([create one](https://github.com/settings/personal-access-tokens/new)). Org repositories may require the org to approve the token.
   - an **OpenAI API key**
5. Open a failed run, e.g. `https://github.com/<owner>/<repo>/actions/runs/<id>`

## Scripts

| Command | Description |
|---|---|
| `npm run dev` | Start Vite dev server with HMR + CRXJS |
| `npm run build` | Type-check and build for production (`console.log` calls are stripped) |
| `npm test` | Run unit tests once |
| `npm run test:watch` | Run tests in watch mode |
| `npm run lint` | Run ESLint |
| `npm run preview` | Preview production build |

## Permissions

| Permission | Purpose |
|---|---|
| `storage` | Persist settings (API keys), usage count |
| `activeTab` | Let the popup trigger analysis on the current tab |
| `https://github.com/*` | Content script on GitHub Actions run pages |
| `https://api.github.com/*` | Fetch run logs via the GitHub API |
| `https://*.githubusercontent.com/*` | Follow the log archive download redirect |
| `https://api.openai.com/*` | Send log snippets to OpenAI for analysis |

## How analysis works

1. The content script detects failed jobs on a run page and messages the service worker.
2. The service worker downloads the run's log ZIP, picks the job's files, and extracts the error-relevant snippet (≤ 500 lines).
3. **Likely secrets are redacted** (API keys, tokens, JWTs, private keys, credentials in URLs, `password=`-style assignments). This is best-effort; GitHub's own `***` masking of registered secrets is the first line of defense.
4. If the same snippet was analyzed in the last 7 days, the cached result is reused; otherwise it is sent to OpenAI (`gpt-4o-mini`).
5. The result is shown in the page panel and saved to local history.

## Security notes

- Keys are stored in `chrome.storage.local` and only used by the service worker. They are never sent anywhere except GitHub and OpenAI respectively.
- The dev server only accepts cross-origin requests from `chrome-extension://` origins. Don't loosen this to `*`.
- The free-tier counter is client-side only and can be bypassed by the user; see the PRD for the planned paid tier.
