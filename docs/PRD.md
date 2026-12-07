> **Note (added later):** This is the original planning document, generated from my prompt (the first heading below) and used as the phased spec I gave to Claude Code. It is kept as a record of how the project was planned, not as a description of what was built.
>
> **Differences from the shipped extension:**
> - Only **GitHub Actions** is supported. The CircleCI (Phase 5) and GitLab CI integrations were never built.
> - The paid tier, backend, Slack integration and go-to-market plan were not implemented. Pricing and market figures are planning assumptions.
> - Secret redaction (`src/lib/redact.ts`) was added after this spec; see "A mistake I caught" in the README.

# Drill deeper for idea 1 with full PRD, tech stack, and go-to-market plan. I also want clear specs for developing an MVP that I can start feeding to Claude code for building this

Now I'll create a comprehensive PRD with tech stack, GTM plan, and Claude-ready MVP specs for **Idea \#1: GitHub/Linear/Jira AI Log Intelligence Browser Extension**.

# CI LogLens - Product Requirements Document

**Version:** 1.0
**Product Type:** Chrome Extension (Manifest V3)
**Target Launch:** Q2 2026
**Primary Market:** DevOps engineers, SREs, engineering leads at startups and scale-ups (teams of 10–500 developers)

***

## Executive Summary

CI LogLens is a browser extension that watches CI/CD failure logs in GitHub Actions, CircleCI, GitLab CI and surfaces AI-powered actionable insights directly in the browser tab. When a pipeline fails, users see instant root cause analysis, suggested fixes, links to similar past failures, and estimated time to resolve—without leaving their workflow.

**Market Opportunity:** CI/CD tools market is \$8B+ growing to \$38B+ by 2035 at 15–20% CAGR. 70%+ of engineering teams report CI log fatigue as a top pain point. DevOps engineers spend 5–15 hours/week diagnosing failed builds. Existing log analysis tools (Datadog, LogicMonitor) are expensive enterprise dashboards (\$500–\$5,000/month)—no lightweight "in-browser" solution exists.[^1][^2][^3][^4][^5][^6][^7][^8][^9][^10]

**Business Model:** Freemium SaaS with tiered pricing:

- **Free:** Single repo, 10 AI analyses/month, basic insights
- **Pro (\$39/user/mo):** Unlimited repos, unlimited AI analyses, advanced root cause, Slack integration, 90-day history
- **Team (\$199/mo for 5 users):** Shared insights, team knowledge base, custom rules, SSO
- **Enterprise (Custom):** Multi-org, dedicated support, SLA, custom integrations

**Revenue Target:** \$15K–\$40K MRR within 12 months (400–1,000 users at \$30–\$50/user/mo average)[^11][^12][^13][^14]

***

## Problem Statement

### Current Pain Points

1. **Log parsing fatigue:** CI logs are verbose (1,000–10,000+ lines); engineers spend 15–45 minutes scrolling to find the actual error.[^2][^3][^1]
2. **Cryptic error messages:** Build failures surface generic errors ("Exit code 1," "Test failed") without context; engineers waste hours debugging.[^15][^1][^2]
3. **Repeated failures:** Teams hit the same errors repeatedly but lack shared knowledge base; every engineer "rediscovers" the fix.[^16][^8]
4. **Context-switching overhead:** Engineers check CI tab, read logs, switch to Slack/docs to search for solutions, then back to code—breaking flow state.[^3][^4]
5. **No proactive insights:** Existing tools are reactive (logs after failure); no prediction or pattern detection.[^5][^3][^16]

### Target User Personas

**Primary: "DevOps Dan" (Individual Contributor)**

- Age: 26–38, DevOps Engineer, SRE, or Backend Engineer at 20–200 person startup
- Lives in GitHub, CircleCI, GitLab CI dashboards 4+ hours/day
- Pain: "I spend 2 hours/day diagnosing failed builds, and half the time it's a flaky test or env config issue"
- Goal: Instant root cause analysis without reading 5,000 lines of logs
- Budget authority: Can expense \$30–\$50/month tools without approval

**Secondary: "Engineering Manager Emily"**

- Age: 32–45, Engineering Manager or Tech Lead at 50–500 person company
- Pain: "My team's CI failure rate is 30%+ and it's killing velocity; everyone asks me 'why did this fail?'"
- Goal: Team-wide visibility into CI patterns, reusable fixes, reduce MTTR (mean time to resolution)
- Budget authority: \$500–\$2,000/month for team tools

**Tertiary: "Startup Steve" (Founder/CTO)**

- Age: 30–50, Technical co-founder at early-stage startup (<50 people)
- Pain: "CI failures block deploys and I can't afford dedicated DevOps; engineers spend too much time debugging"
- Goal: Faster time to production, less CI maintenance overhead
- Budget authority: \$100–\$500/month for essential tools

***

## Solution Overview

### Core Value Proposition

**"Instant AI root cause analysis for CI failures. Stop reading logs, start fixing bugs."**

### MVP Feature Set (V1.0 - Launch Target: 8 weeks)

#### 1. **AI Log Analysis Overlay**

- **What:** When a GitHub Actions, CircleCI, or GitLab CI job fails, extension automatically:

1. Detects failure (monitors DOM for red "failed" status)
2. Extracts relevant log snippet (last 200–500 lines around error)
3. Sends to OpenAI API (GPT-4o-mini) for analysis
4. Surfaces structured insight card with:
        - **Root Cause:** Plain English explanation ("Test `UserAuthTest` failed due to database connection timeout")
        - **Suggested Fix:** Actionable next steps ("Check db config in `env.test`, verify container networking")
        - **Similar Past Failures:** Links to previous builds with same error pattern (if available)
        - **Estimated Time to Fix:** Low/Medium/High confidence estimate (5 min, 30 min, 2+ hours)
        - **Stack Trace Highlight:** Key lines from log with error highlighted
- **Where:** Inline card injected below "Job failed" banner on GitHub Actions/CircleCI/GitLab CI job pages
- **How:** Content script monitors CI dashboard, service worker calls LLM API, Shadow DOM card rendered inline


#### 2. **GitHub Actions Integration (MVP Priority \#1)**

- **What:** Full support for GitHub Actions workflow logs
- **Trigger Points:**
    - Workflow run page (`github.com/{org}/{repo}/actions/runs/{id}`)
    - Individual job log page
- **Log Extraction:** Uses GitHub Actions API (`GET /repos/{owner}/{repo}/actions/runs/{run_id}/logs`) to fetch logs[^1][^15]
- **Fallback:** If API unavailable, scrapes DOM log viewer


#### 3. **CircleCI Integration (MVP Priority \#2)**

- **What:** Support for CircleCI build logs
- **Trigger Points:** Build detail page (`circleci.com/gh/{org}/{repo}/{build}`)
- **Log Extraction:** Uses CircleCI API v1.1 (`GET /project/{vcs}/{org}/{repo}/{build_num}`) for logs[^17][^18][^2]
- **Note:** CircleCI v2 API doesn't expose logs yet; fallback to v1.1 until updated[^17]


#### 4. **GitLab CI Integration (MVP Priority \#3)**

- **What:** Support for GitLab CI job logs
- **Trigger Points:** Job log page (`gitlab.com/{org}/{repo}/-/jobs/{id}`)
- **Log Extraction:** GitLab Jobs API (`GET /projects/{id}/jobs/{job_id}/trace`)


#### 5. **Free Tier Rate Limiting**

- **What:** Free users get 10 AI analyses per month
- **Tracking:** Store analysis count in Chrome Storage with monthly reset
- **Upgrade Prompt:** After hitting limit, show "Upgrade to Pro for unlimited analyses" banner


#### 6. **Historical Analysis Dashboard**

- **What:** Click extension icon → see last 30 days of analyzed failures with:
    - Failure timeline (sparkline chart)
    - Most common errors (pie chart)
    - Top failing repos/jobs
    - Average MTTR
- **Storage:** IndexedDB for local analysis history (90 days max for free, unlimited for Pro)

***

## Technical Architecture

### Tech Stack

#### **Frontend (Chrome Extension)**

| Component | Technology | Rationale |
| :-- | :-- | :-- |
| **Manifest** | Manifest V3 | Required for Chrome Web Store; service workers for background tasks[^19][^20][^21] |
| **UI Framework** | React 18 + TypeScript | Component-based, type-safe; Shadow DOM support for isolated styling[^22][^23] |
| **Styling** | Tailwind CSS + shadcn/ui | Utility-first prevents CI dashboard CSS conflicts; shadcn for cards, toasts[^24][^25] |
| **State Management** | Zustand | Lightweight, simple API for extension state |
| **Build Tool** | Vite + CRXJS plugin | Fast HMR; CRXJS handles Manifest V3 bundling[^22][^26] |
| **Charts** | Recharts | Lightweight React charting for failure trends |

#### **Backend / AI Layer**

| Component | Technology | Rationale |
| :-- | :-- | :-- |
| **LLM API** | OpenAI API (GPT-4o-mini) | Best cost/performance for log analysis (\$0.60/1M input, \$2.40/1M output)[^27][^28][^29] |
| **Log Parsing** | Custom regex + prompt engineering | Extract error lines, stack traces, exit codes from unstructured logs |
| **CI Platform APIs** | GitHub REST API, CircleCI v1.1 API, GitLab API | Official APIs for fetching logs programmatically[^1][^15][^2][^17][^18] |
| **Data Storage** | Chrome Storage API + IndexedDB (Dexie.js) | Persist user config, analysis history, cached insights locally |
| **Caching** | IndexedDB with 7-day TTL | Cache AI responses for identical log patterns (reduce API costs) |

#### **Optional Backend (Post-MVP for Team Tier)**

| Component | Technology | Rationale |
| :-- | :-- | :-- |
| **API Proxy** | Node.js + Express + AWS Lambda | Centralize LLM calls for team plans (share knowledge base across users) |
| **Database** | PostgreSQL (Supabase) | Store team insights, shared fixes, custom rules |
| **Auth** | Clerk or Supabase Auth | User accounts, team management, subscription billing |
| **Payments** | Stripe Billing | Subscription management (\$39/mo Pro, \$199/mo Team) |
| **Knowledge Base** | Vector DB (Pinecone or Supabase pgvector) | Store past failure embeddings for "similar failures" matching |


***

## AI Analysis Pipeline

### Input: Raw CI Log

**Example (GitHub Actions failure):**

```
Run npm test
npm ERR! Test failed. See above for more details.
npm ERR! A complete log of this run can be found in:
npm ERR!     /home/runner/.npm/_logs/2026-02-06T12_00_00_000Z-debug-0.log
    at ChildProcess.exithandler (node:child_process:419:12)
    at ChildProcess.emit (node:events:520:28)
    
FAIL src/auth/UserAuthTest.js
  ● UserAuthTest › should authenticate user with valid credentials
    
    expect(received).toBe(expected) // Object.is equality
    
    Expected: 200
    Received: 500
    
      23 |     const response = await request(app).post('/auth/login').send(validUser);
      24 |     expect(response.statusCode).toBe(200);
         |                                  ^
      25 |   });
      
    at Object.<anonymous> (src/auth/UserAuthTest.js:24:34)

Error: connect ECONNREFUSED 127.0.0.1:5432
    at TCPConnectWrap.afterConnect [as oncomplete] (node:net:1555:16)
```


### Processing Steps

1. **Log Extraction:**
    - Fetch full log via CI platform API (GitHub Actions, CircleCI, GitLab)
    - Identify error boundaries (last 200–500 lines before exit)
    - Extract key patterns: exit codes, test names, stack traces, error keywords
2. **Prompt Construction:**

```
You are a DevOps expert analyzing CI/CD failure logs. Given the log below, provide:

1. Root Cause (2-3 sentences, plain English)
2. Suggested Fix (numbered list, 3-5 actionable steps)
3. Relevant Log Lines (quote the most important 3-5 lines)
4. Confidence (Low/Medium/High)
5. Estimated Time to Fix (5 min / 30 min / 2+ hours)

Log:
{extracted_log_snippet}

Format response as JSON:
{
  "rootCause": "...",
  "suggestedFix": ["step 1", "step 2", ...],
  "relevantLines": ["line 1", "line 2", ...],
  "confidence": "Medium",
  "estimatedTime": "30 min"
}
```

3. **LLM API Call:**
    - Send prompt to OpenAI API (GPT-4o-mini for cost efficiency)
    - Estimated cost: \$0.002–\$0.01 per analysis (500–2,000 tokens input, 200–500 tokens output)[^27][^28][^29]
    - Response time: 2–5 seconds
4. **Response Parsing:**
    - Parse JSON response
    - Validate structure (fallback to raw text if malformed)
    - Cache in IndexedDB (key = hash of log snippet, TTL = 7 days)
5. **UI Rendering:**
    - Inject Shadow DOM card below CI failure banner
    - Display structured insight with expandable sections
    - Add "Copy fix to clipboard" and "Share with team" buttons

***

## Extension Architecture Diagram

```
┌─────────────────────────────────────────────────────────────┐
│          GITHUB ACTIONS / CIRCLECI / GITLAB CI              │
│  ┌───────────────────────────────────────────────────────┐ │
│  │  Workflow Run Failed ❌                               │ │
│  │  Job: Build and Test                                  │ │
│  │  Exit code: 1                                         │ │
│  │  [View raw logs] [Re-run job]                        │ │
│  └───────────────────────────────────────────────────────┘ │
│             ↓ (Extension detects failure)                  │
└─────────────────────────────────────────────────────────────┘
                            ↓
┌─────────────────────────────────────────────────────────────┐
│              CONTENT SCRIPT (content.tsx)                   │
│  - Monitors CI dashboard DOM for "failed" status            │
│  - Extracts job/run ID from URL                             │
│  - Sends message to service worker: "analyzeLogs"           │
└─────────────────────────────────────────────────────────────┘
                            ↓
┌─────────────────────────────────────────────────────────────┐
│          SERVICE WORKER (background.ts)                     │
│  1. Receives "analyzeLogs" message from content script      │
│  2. Fetches logs via CI platform API (GitHub/CircleCI/GitLab) │
│  3. Extracts error snippet (last 200-500 lines)             │
│  4. Checks IndexedDB cache (hash of log snippet)            │
│  5. If cache miss → Call OpenAI API with structured prompt  │
│  6. Parse JSON response, cache result (7-day TTL)           │
│  7. Send insight back to content script                     │
└─────────────────────────────────────────────────────────────┘
                            ↓
                   (if cache miss)
                            ↓
┌─────────────────────────────────────────────────────────────┐
│                  OPENAI API (GPT-4o-mini)                   │
│  - Receives prompt with log snippet + instructions          │
│  - Returns structured JSON with root cause + fix            │
│  - Cost: ~$0.002-$0.01 per analysis                         │
└─────────────────────────────────────────────────────────────┘
                            ↓
┌─────────────────────────────────────────────────────────────┐
│          CONTENT SCRIPT (insight card render)               │
│  ┌──────────────────────────────────────────────────────┐  │
│  │  🔍 CI LogLens Analysis                              │  │
│  │  ───────────────────────────────────────────────────│  │
│  │  Root Cause:                                         │  │
│  │  Test `UserAuthTest` failed because database         │  │
│  │  connection refused (port 5432 not reachable).       │  │
│  │                                                       │  │
│  │  Suggested Fix:                                      │  │
│  │  1. Verify PostgreSQL container is running          │  │
│  │  2. Check DATABASE_URL in .env.test                 │  │
│  │  3. Ensure db service starts before tests           │  │
│  │                                                       │  │
│  │  Confidence: High | Est. Time: 15 min               │  │
│  │  [Copy fix] [Share with team] [View full log]       │  │
│  └──────────────────────────────────────────────────────┘  │
└─────────────────────────────────────────────────────────────┘
```


***

## File Structure \& Component Breakdown

### Project Structure

```
ci-loglens/
├── manifest.json                 # Manifest V3 config
├── package.json
├── tsconfig.json
├── vite.config.ts                # Vite + CRXJS
├── src/
│   ├── background/
│   │   ├── background.ts         # Service worker (CI API calls, LLM calls, caching)
│   │   ├── logAnalyzer.ts        # OpenAI API wrapper + prompt engineering
│   │   ├── ciPlatforms/
│   │   │   ├── github.ts         # GitHub Actions API client
│   │   │   ├── circleci.ts       # CircleCI API client
│   │   │   └── gitlab.ts         # GitLab CI API client
│   │   └── logParser.ts          # Extract error snippets from raw logs
│   ├── content/
│   │   ├── content.tsx           # Content script (monitors CI dashboards)
│   │   ├── InsightCard.tsx       # React component for AI insight overlay
│   │   ├── detectors/
│   │   │   ├── githubDetector.ts # Detect GitHub Actions failures
│   │   │   ├── circleciDetector.ts # Detect CircleCI failures
│   │   │   └── gitlabDetector.ts # Detect GitLab CI failures
│   │   └── shadowDOM.ts          # Shadow DOM injection helper
│   ├── popup/
│   │   ├── Popup.tsx             # Extension popup (analysis history dashboard)
│   │   ├── HistoryChart.tsx      # Failure timeline + top errors
│   │   └── UpgradePrompt.tsx     # Free tier limit reached CTA
│   ├── options/
│   │   └── Options.tsx           # Options page (API key, preferences)
│   ├── lib/
│   │   ├── storage.ts            # Chrome Storage + IndexedDB helpers
│   │   ├── messaging.ts          # Chrome runtime messaging utils
│   │   ├── cache.ts              # Analysis cache logic (IndexedDB)
│   │   └── rateLimiter.ts        # Free tier 10/month rate limit
│   ├── types/
│   │   └── index.ts              # TypeScript interfaces
│   └── assets/
│       ├── icon-16.png
│       ├── icon-48.png
│       └── icon-128.png
└── public/
    └── setup-guide.html          # Onboarding guide (get API keys)
```


***

## MVP Development Spec (Claude-Ready)

### Phase 1: Core Extension Scaffold + GitHub Actions Detection (Week 1)

**Goal:** Extension detects GitHub Actions failures and logs job ID to console

**Tasks:**

1. Initialize Vite + React + TypeScript project with CRXJS
2. Create `manifest.json` with:
    - `manifest_version: 3`
    - `permissions: ["storage", "activeTab"]`
    - `host_permissions: ["https://github.com/*", "https://api.github.com/*", "https://api.openai.com/*"]`
    - `content_scripts` targeting `https://github.com/*/*/actions/runs/*`
    - `background.service_worker: "background.ts"`
3. Create service worker (`background.ts`) that logs "Extension loaded"
4. Create content script (`content.tsx`) that:
    - Detects GitHub Actions "failed" status (query DOM for `[data-test-id="status-badge-failed"]` or similar)
    - Extracts run ID from URL (`/actions/runs/{id}`)
    - Logs to console: "Detected failure for run ID: {id}"
5. Test: Navigate to a failed GitHub Actions run, verify console log appears

**Acceptance Criteria:**

- Extension loads without errors
- Content script successfully detects GitHub Actions failures
- Run ID extracted and logged to console

***

### Phase 2: GitHub Actions API Integration + Log Fetching (Week 2)

**Goal:** Fetch raw logs from GitHub Actions API

**Tasks:**

1. In `Options.tsx`, create form for user to input GitHub Personal Access Token (PAT)
    - Explain: "Required to fetch logs from private repos. Create token at github.com/settings/tokens with `repo` scope"
    - Save token to `chrome.storage.local` (encrypted)
2. In `background.ts`, implement `fetchGitHubLogs()`:
    - Use GitHub REST API: `GET /repos/{owner}/{repo}/actions/runs/{run_id}/logs`[^15][^1]
    - API returns ZIP file with logs; extract failed job log
    - If API call fails (rate limit, auth error), show error toast
3. Create `logParser.ts`:
    - Function `extractErrorSnippet(fullLog: string): string`
    - Logic: Find last occurrence of "Error", "FAIL", "Exception", "exit code", extract 200–500 lines around it
    - Handle edge cases (log <200 lines, multiple errors)
4. Test: Trigger analysis on failed GitHub Actions run, verify logs fetched and error snippet extracted

**Acceptance Criteria:**

- Users can save GitHub PAT in options
- Extension successfully fetches logs via GitHub API
- Error snippet correctly extracted (200–500 lines around failure)

***

### Phase 3: OpenAI API Integration + Structured Analysis (Week 3)

**Goal:** Send logs to OpenAI API and get structured JSON response

**Tasks:**

1. In `Options.tsx`, add input for OpenAI API key
    - Link to OpenAI pricing page[^29][^27]
    - Save key to `chrome.storage.local` (encrypted)
2. Create `logAnalyzer.ts`:
    - Function `analyzeLog(errorSnippet: string): Promise<AnalysisResult>`
    - Construct prompt (see "AI Analysis Pipeline" section above)
    - Call OpenAI API (use `gpt-4o-mini` model for cost efficiency)[^28][^27][^29]
    - Parse JSON response into TypeScript interface:

```typescript
interface AnalysisResult {
  rootCause: string;
  suggestedFix: string[];
  relevantLines: string[];
  confidence: 'Low' | 'Medium' | 'High';
  estimatedTime: string;
}
```

    - Handle errors (malformed JSON, API timeout, rate limit)
3. Implement caching in `cache.ts`:
    - Hash log snippet (use SHA-256)
    - Check IndexedDB for cached result (key = hash, TTL = 7 days)
    - If cache hit, return immediately; if miss, call API and cache result
4. Test: Run analysis on 3 different failure types, verify JSON responses parsed correctly

**Acceptance Criteria:**

- OpenAI API successfully called with structured prompt
- JSON response parsed into `AnalysisResult` type
- Caching works (second analysis of same log returns instantly)

***

### Phase 4: Insight Card UI + Shadow DOM Injection (Week 4)

**Goal:** Display AI analysis in styled card below GitHub Actions failure banner

**Tasks:**

1. Create `InsightCard.tsx` React component:
    - Props: `analysis: AnalysisResult, onClose: () => void`
    - UI sections:
        - Header: "🔍 CI LogLens Analysis" + close button
        - Root Cause (bold headline + 2-3 sentence explanation)
        - Suggested Fix (numbered list)
        - Confidence badge + Estimated Time badge
        - Footer: [Copy fix] [Share] [View full log] buttons
    - Style with Tailwind CSS (use shadcn/ui Card component)
2. In `content.tsx`, implement `injectInsightCard()`:
    - Find GitHub Actions failure banner DOM element
    - Create Shadow DOM container (prevent CSS conflicts)[^24][^25]
    - Render `InsightCard` inside Shadow DOM using ReactDOM
    - Position card immediately below failure banner (margin-top: 16px)
3. Wire up background → content messaging:
    - Service worker sends `{ type: 'ANALYSIS_COMPLETE', data: AnalysisResult }` to content script
    - Content script receives message, calls `injectInsightCard(data)`
4. Test: Trigger analysis, verify card renders with correct data and styling

**Acceptance Criteria:**

- Insight card displays all analysis data (root cause, fix, confidence, time)
- Shadow DOM prevents CSS conflicts with GitHub UI
- Card positioned correctly below failure banner
- Close button removes card from DOM

***

### Phase 5: CircleCI + GitLab CI Support (Week 5)

**Goal:** Extend extension to work on CircleCI and GitLab CI

**Tasks:**

1. Create `circleciDetector.ts`:
    - Detect CircleCI build page (`circleci.com/gh/{org}/{repo}/{build}`)
    - Query DOM for "Failed" status badge
    - Extract build number from URL
2. Create `circleci.ts` API client:
    - Implement `fetchCircleCILogs(org, repo, buildNum, token)`
    - Use CircleCI API v1.1: `GET /project/{vcs}/{org}/{repo}/{build_num}`[^18][^2][^17]
    - Note: v2 API doesn't support logs yet; use v1.1 with fallback[^17]
3. Create `gitlabDetector.ts` + `gitlab.ts` (similar pattern):
    - Detect GitLab CI job page (`gitlab.com/{org}/{repo}/-/jobs/{id}`)
    - Use GitLab Jobs API: `GET /projects/{id}/jobs/{job_id}/trace`
4. Update `manifest.json` host_permissions:
    - Add `https://circleci.com/*`, `https://gitlab.com/*`, respective API domains
5. Test: Trigger analyses on CircleCI and GitLab CI failures, verify logs fetched and cards rendered

**Acceptance Criteria:**

- Extension detects failures on CircleCI and GitLab CI
- Logs fetched via respective APIs
- Insight cards render correctly on all 3 platforms

***

### Phase 6: Rate Limiting + Upgrade Flow (Week 6)

**Goal:** Enforce free tier limit (10 analyses/month) and prompt upgrade

**Tasks:**

1. Create `rateLimiter.ts`:
    - Track analysis count in `chrome.storage.local` with structure:

```typescript
{
  analysisCount: number,
  resetDate: string, // ISO date of next month start
  tier: 'free' | 'pro' | 'team'
}
```

    - Function `canAnalyze(): boolean` - checks if count < 10 for free tier
    - Function `incrementCount(): void` - increments count after each analysis
    - Function `resetIfNeeded(): void` - resets count if current date > resetDate
2. In `background.ts`, add rate limit check before calling OpenAI API:
    - If `canAnalyze() === false`, send message to content script: `{ type: 'RATE_LIMIT_REACHED' }`
    - Content script shows `UpgradePrompt` component instead of insight card
3. Create `UpgradePrompt.tsx`:
    - Message: "You've used all 10 free analyses this month. Upgrade to Pro for unlimited analyses."
    - CTA button: "Upgrade to Pro (\$39/mo)" → links to pricing page
    - Show analyses remaining badge in extension popup
4. Test: Run 10 analyses, verify 11th shows upgrade prompt instead of analysis

**Acceptance Criteria:**

- Free tier limited to 10 analyses per calendar month
- Count resets automatically on first of each month
- Upgrade prompt displays correctly when limit reached
- Extension popup shows "X/10 analyses used this month"

***

### Phase 7: History Dashboard in Popup (Week 7)

**Goal:** Extension popup shows analysis history and failure trends

**Tasks:**

1. In `background.ts`, save each analysis to IndexedDB:
    - Schema: `{ id, timestamp, platform, repo, jobId, rootCause, confidence, estimatedTime }`
    - Max 90 days history for free tier, unlimited for Pro
2. In `Popup.tsx`, fetch and display:
    - **Total analyses this month** (large number at top)
    - **Failure timeline** (sparkline chart showing analyses per day, last 30 days) using Recharts
    - **Top 3 root causes** (pie chart: database errors, test failures, build errors, etc.)
    - **Recent analyses table** (last 10: timestamp, repo, root cause snippet, confidence)
    - **"View all" button** → opens full history page
3. Add loading state (skeleton loader) while fetching from IndexedDB
4. Add empty state ("No analyses yet. Navigate to a failed CI job to get started")
5. Test: Click extension icon after running 5+ analyses, verify dashboard loads within 1 second

**Acceptance Criteria:**

- Popup displays total analyses + timeline sparkline
- Pie chart shows top 3 root cause categories
- Recent analyses table lists last 10 with clickable links to original CI job
- Dashboard loads <1 second

***

### Phase 8: Polish + Chrome Web Store Prep (Week 8)

**Goal:** Production-ready MVP, submitted to Chrome Web Store

**Tasks:**

1. **UX Polish:**
    - Add loading spinners to insight card ("Analyzing logs..." with animated icon)
    - Toast notifications for success/error (using shadcn/ui Toast)
    - Smooth animations (card slide-in, fade-in)
    - Dark mode support (detect system preference, apply Tailwind dark: classes)
2. **Error Handling:**
    - Graceful API errors (GitHub rate limit, OpenAI timeout, invalid API keys)
    - Retry logic with exponential backoff (3 retries for network errors)
    - User-friendly error messages ("Couldn't fetch logs. Check your GitHub token permissions.")
3. **Onboarding Flow:**
    - First-time user sees welcome modal: "Get started in 3 steps: 1) Add GitHub token, 2) Add OpenAI key, 3) Navigate to failed CI job"
    - Setup guide page (public/setup-guide.html) with screenshots
4. **Chrome Web Store Assets:**
    - 128x128 icon (magnifying glass + code symbol)
    - 440x280 promotional tile (screenshot of insight card)
    - 1280x800 screenshot 1 (GitHub Actions with insight card)
    - 640x400 screenshot 2 (popup dashboard)
    - Store listing description (see Marketing Copy section below)
5. **Privacy Policy + Terms:** Draft privacy policy (hosted on GitHub Pages)
6. **Testing:**
    - Test on 10+ different failure types (test failures, build errors, timeout errors, OOM errors)
    - Cross-platform test (GitHub Actions, CircleCI, GitLab CI)
    - Cross-browser test (Chrome, Edge, Brave)
7. Submit to Chrome Web Store for review

**Acceptance Criteria:**

- Extension passes Chrome Web Store review
- No console errors in production build
- Privacy policy published and linked in manifest
- Onboarding flow tested with 3 new users (all successfully set up)

***

## Go-To-Market Strategy

### Launch Phase (Weeks 1-4)

**Goal:** 200 installs, 20 paying users (\$600-800 MRR)

#### 1. **Pre-Launch (Week -2 to 0)**

- [ ] Build landing page (Carrd or Webflow):
    - Headline: "Stop reading CI logs. Get instant AI root cause analysis."
    - Hero section: Loom demo video (90 sec): Show GitHub Actions failure → extension analyzes → insight card appears
    - Problem/Solution sections with before/after screenshots
    - Pricing table (Free/Pro/Team)
    - Email signup: "Get notified at launch + free Pro for 1 month"
    - Target: 150 email signups
- [ ] Record 2 demo videos:
    - **Short (90 sec):** For landing page hero, showing single analysis end-to-end
    - **Long (5 min):** YouTube tutorial showing setup + 3 different failure types
- [ ] Set up Stripe Billing:
    - Products: Pro (\$39/mo), Team (\$199/mo)
    - Generate payment links, integrate with simple auth (Clerk or Supabase)
    - Webhook handler for subscription events


#### 2. **Launch Day (Week 1)**

- [ ] **Hacker News "Show HN":**
    - Title: "Show HN: CI LogLens – AI root cause analysis for CI failures (browser extension)"
    - Post: Short description + link to Chrome Web Store + demo GIF
    - Engage in comments for 48 hours (respond to every question/feedback)
    - Target: 300+ upvotes, 100+ comments, 1,000+ installs
- [ ] **Reddit r/devops, r/cicd, r/ExperiencedDevs:**
    - Post: "I built a Chrome extension that uses AI to explain CI failures (Show \& Tell)"
    - Include before/after screenshots + short demo video
    - Respond to all comments within 1 hour
    - Target: 150 upvotes combined, 500 installs
- [ ] **Product Hunt:**
    - Launch as "Product of the Day" candidate
    - Prepare 5 teaser posts (Twitter, LinkedIn) 2 days before launch
    - Ask 15 beta testers to upvote/comment at 12:01am PT
    - Target: Top 5 product of the day, 700 installs


#### 3. **Twitter/X Campaign (Week 1-2)**

- [ ] Thread: "I analyzed 1,000 CI failures. Here are the 10 most common errors and how to fix them 🧵"
    - Include insight card screenshots for each error type
    - Mention extension at end: "Want instant analysis like this? Try CI LogLens"
    - Target: 50K impressions, 200 installs
- [ ] Engage with DevOps influencers (Kelsey Hightower, Charity Majors, etc.):
    - Reply to their CI/CD tweets with relevant insights from extension data
    - DM 10 influencers with personalized demo + free Pro account


#### 4. **Email Outreach (Week 2-3)**

- [ ] Cold email to 100 DevOps engineers (LinkedIn Sales Navigator):
    - Subject: "Spent 3 hours debugging a CI failure yesterday?"
    - Body: Empathize with pain, offer free Pro tier for 3 months in exchange for feedback
    - Target: 25% open rate, 10% reply rate, 5 signups
- [ ] Email 150 landing page signups:
    - Subject: "CI LogLens is live 🚀 (Free Pro for early adopters)"
    - Include demo video + install link + discount code (LAUNCH50 = 50% off first 3 months)
    - Target: 20% click-through, 15% conversion to paid (20-25 Pro users = \$780-975 MRR)

***

### Growth Phase (Months 2-6)

**Goal:** 2,000 installs, 150 paying users (\$6K MRR)

#### 5. **SEO + Content Marketing**

- [ ] Write 3 high-value blog posts:
    - "The 10 Most Common CI/CD Errors and How to Fix Them" (with real data from extension)
    - "How We Reduced CI Debug Time by 80% Using AI Log Analysis"
    - "CI LogLens vs. Manual Log Reading: Time Saved Analysis"
    - Post on Dev.to, Medium, Hashnode, personal blog
    - Submit to Hacker News, r/devops, r/programming
- [ ] Create comparison pages:
    - "CI LogLens vs. Datadog Log Management"
    - "CI LogLens vs. LogicMonitor"
    - Target keywords: "CI log analysis," "AI devops tools," "GitHub Actions debugging"


#### 6. **Integration \& Partnership Strategy**

- [ ] **Slack App Integration:**
    - Build Slack bot that posts CI failure analysis to \#engineering channel
    - Message format: "🔍 CI failure detected in `api-service` | Root cause: Database timeout | Fix: [link]"
    - List on Slack App Directory
    - Target: 50 team installs via Slack organic discovery
- [ ] **GitHub Marketplace Listing:**
    - Package as GitHub Action that can be added to workflows
    - Action posts comment on PR when CI fails with analysis
    - List on GitHub Marketplace (free tier to drive adoption)
    - Target: 100 installs via Marketplace
- [ ] **Partner with CI/CD Tool Vendors:**
    - Reach out to CircleCI, GitLab, Buildkite partnerships teams
    - Offer co-marketing (guest blog post, webinar, joint case study)
    - Get listed in their "recommended tools" directories


#### 7. **Community Engagement**

- [ ] Answer CI/CD questions on Stack Overflow (tag: github-actions, circleci, gitlab-ci)
    - Provide detailed answers, mention extension when relevant (not spammy)
    - Target: 20 high-quality answers, 5K+ views total
- [ ] Weekly Twitter thread: "This week's weirdest CI failure" (real examples from user data, anonymized)
    - Build brand as "CI debugging experts"
    - Target: 10K impressions/week, steady install growth
- [ ] Host AMA on r/devops: "I built an AI tool that analyzed 10K+ CI failures. AMA about common patterns"


#### 8. **Referral Program**

- [ ] Implement in-app referral:
    - After successful analysis, show "Share with your team" CTA
    - Give both referrer and referee 1 month free Pro
    - Track via unique referral codes
    - Target: 20% of Pro users refer 1+ person (3:1 viral coefficient)

***

### Scale Phase (Months 7-12)

**Goal:** 5,000 installs, 500 paying users (\$20K MRR)

#### 9. **Enterprise Sales Motion**

- [ ] Build enterprise collateral:
    - One-pager: ROI calculator (hours saved × average eng hourly rate)
    - Case study: "How [Company X] reduced MTTR by 60% with CI LogLens"
    - Security whitepaper (SOC 2, data handling, encryption)
- [ ] Outbound to 50 mid-market companies (\$5M–\$50M revenue, 50–500 engineers):
    - LinkedIn outreach to VPEs, Engineering Directors
    - Offer custom pilot: Free Team tier for 3 months + dedicated onboarding call
    - Target: 10% reply rate, 5 enterprise customers @ \$500–\$2,000/mo each
- [ ] Attend conferences:
    - DevOpsDays (sponsor local events, demo booth)
    - KubeCon (if budget allows, \$5K–\$10K booth)
    - AWS re:Invent (demo extension in expo hall)


#### 10. **Product-Led Growth Loops**

- [ ] **Viral mechanics:**
    - "Share this insight" button → generates shareable link with analysis (public, no login)
    - Link preview shows insight card → drives installs from shared links
    - Target: 10% of analyses shared, 5% of recipients install
- [ ] **GitHub App notifications:**
    - PR comment bot: "@username, CI failed. See analysis: [link]"
    - Mentions notify team members → drives team adoption
- [ ] **Slack viral loop:**
    - Slack bot mentions users: "@jane, CI failure in your service. [Analysis link]"
    - Users click link → see paywall → upgrade to Pro


#### 11. **Paid Acquisition (if budget allows)**

- [ ] Google Ads (\$1,000/month budget):
    - Target keywords: "GitHub Actions debugging," "CI log analysis," "DevOps tools"
    - Landing page with demo video + free trial CTA
    - Target: \$20 CPA, 50 signups/month
- [ ] LinkedIn Ads (\$500/month):
    - Target: DevOps Engineers, SREs, Platform Engineers at tech companies
    - Sponsored content: "Stop wasting time on CI failures" + demo video
    - Target: \$30 CPA, 15-20 signups/month

***

## Pricing Strategy

### Free Tier

**Target:** Individual developers, hobbyists, evaluation users

**Includes:**

- Single repository (any CI platform)
- 10 AI analyses per month
- Basic insights (root cause, suggested fix)
- 30-day analysis history
- Community support (GitHub Discussions)

**Why free tier:** Viral growth (word-of-mouth via shared insights), evaluation funnel, individual devs become champions at companies

***

### Pro Tier - \$39/user/month

**Target:** Individual DevOps engineers, SREs, power users

**Includes:**

- Unlimited repositories (across GitHub, CircleCI, GitLab)
- Unlimited AI analyses
- Advanced insights (similar past failures, confidence scores, time estimates)
- 90-day analysis history + export to CSV
- Slack integration (daily failure digest)
- Priority email support (24-hour response)

**Upgrade trigger:** "You've used 10/10 analyses this month" prompt in UI → "Upgrade to Pro for unlimited"

***

### Team Tier - \$199/month (up to 5 users, \$35/additional user)

**Target:** Engineering teams 5–50 people at startups/scale-ups

**Includes:**

- Everything in Pro
- Shared team knowledge base (past analyses searchable by all team members)
- Custom rules (flag specific error patterns, auto-assign to team members)
- Team dashboard (aggregate failure trends, top failing services, team MTTR)
- SSO (Google Workspace, Okta, Azure AD)
- Slack + Microsoft Teams integration (post to team channels)
- Dedicated onboarding call (1 hour)
- Priority support (4-hour response, Slack Connect channel)

**Upgrade trigger:** "Invite teammate" prompt → "Upgrade to Team for shared knowledge base and collaboration"

***

### Enterprise Tier - Custom Pricing (starts at \$1,000/month)

**Target:** Mid-market and enterprise companies (100–1,000+ engineers, multi-org setups)

**Includes:**

- Everything in Team
- Unlimited users
- Multi-organization support (analyze logs across 10+ orgs)
- Custom integrations (PagerDuty, Datadog, ServiceNow, Jira)
- Advanced analytics (failure prediction, anomaly detection, cost impact)
- Dedicated account manager + quarterly business reviews
- SLA (99.9% uptime, 1-hour critical support response)
- Custom MSA and BAA (for healthcare, finance, govt)
- On-premise deployment option (self-hosted LLM)

**Sales motion:** Inbound demo requests from landing page + outbound cold email/LinkedIn to VPEs at Series B+ startups

***

## Marketing Copy (Chrome Web Store Listing)

### Title

**CI LogLens - AI Root Cause Analysis for CI Failures**

### Short Description (132 chars max)

Instant AI analysis for GitHub Actions, CircleCI, GitLab CI failures. Get root cause + fix suggestions without reading 5K line logs.

### Detailed Description

**Stop wasting hours debugging CI failures.**

CI LogLens uses AI to instantly analyze your CI/CD logs and surface actionable insights—right in your browser, the moment a build fails.

**✨ Features**

🔍 **Instant Root Cause Analysis**
When a GitHub Actions, CircleCI, or GitLab CI job fails, CI LogLens automatically analyzes the logs and explains *why* in plain English.

🛠️ **Actionable Fix Suggestions**
Get numbered, step-by-step instructions to resolve the failure—no more guessing or Googling error messages.

⏱️ **Time Estimates**
See confidence level (Low/Medium/High) and estimated time to fix (5 min / 30 min / 2+ hours) so you can prioritize.

📊 **Failure Dashboard**
Track your CI failure trends over time. See most common errors, total analyses, and team MTTR.

🔒 **Private \& Secure**
Your logs never leave your browser. API calls go directly from your machine to GitHub/OpenAI—no third-party servers.

⚡ **Works Where You Work**
Seamlessly integrates with GitHub Actions, CircleCI, and GitLab CI dashboards. More platforms coming soon.

**🚀 Get Started in 2 Minutes**

1. Install the extension
2. Add your GitHub token + OpenAI API key (one-time setup)
3. Navigate to a failed CI job—analysis appears automatically

**💰 Pricing**

- **Free:** 10 analyses/month, single repo, 30-day history
- **Pro (\$39/mo):** Unlimited analyses, unlimited repos, Slack integration, 90-day history
- **Team (\$199/mo):** Shared knowledge base, team dashboard, SSO, custom rules

**📖 Use Cases**

- **DevOps Engineers:** Reduce CI debug time from 30 min → 5 min per failure
- **Engineering Managers:** Track team failure patterns, reduce MTTR, improve CI reliability
- **Startup CTOs:** Save engineering hours without hiring dedicated DevOps

**🛡️ Security \& Privacy**

- Read-only access to CI logs (no write permissions)
- API keys encrypted locally using Chrome's native encryption
- No data stored on external servers (browser-direct to GitHub/OpenAI APIs)
- Open-source (coming soon): github.com/yourorg/ci-loglens

**📧 Support**

Need help? Email support@ciloglens.com or visit docs.ciloglens.com

**⭐ Love CI LogLens?**

Leave a review! Your feedback helps us improve and reach more DevOps teams fighting CI chaos.

***

## Success Metrics (OKRs)

### Launch (Months 0-3)

| Metric | Target | How to Measure |
| :-- | :-- | :-- |
| **Total Installs** | 1,000 | Chrome Web Store analytics |
| **Active Users (WAU)** | 400 (40% retention) | Track analysis events in background.ts |
| **Paying Users** | 30 | Stripe subscription count |
| **MRR** | \$1,200 | Stripe MRR dashboard |
| **Hacker News Launch** | 300+ upvotes | HN page rank + traffic |
| **Demo Video Views** | 2,000 | Loom + YouTube analytics |

### Growth (Months 4-6)

| Metric | Target | How to Measure |
| :-- | :-- | :-- |
| **Total Installs** | 3,000 | Chrome Web Store |
| **Active Users (WAU)** | 1,200 | Extension analytics |
| **Paying Users** | 120 | Stripe |
| **MRR** | \$4,800 | Stripe (\$39 avg per user) |
| **Free → Pro Conversion** | 6% | Track upgrade events |
| **Avg Analyses Per User** | 15/month | IndexedDB aggregate |

### Scale (Months 7-12)

| Metric | Target | How to Measure |
| :-- | :-- | :-- |
| **Total Installs** | 8,000 | Chrome Web Store |
| **Active Users (WAU)** | 3,200 | Extension analytics |
| **Paying Users** | 400 | Stripe |
| **MRR** | \$16,000 | Stripe |
| **Enterprise Customers** | 8 | Manual tracking (Notion CRM) |
| **NPS Score** | 55+ | In-app survey after 30 days |


***

## Risk Mitigation

### Technical Risks

| Risk | Likelihood | Impact | Mitigation |
| :-- | :-- | :-- | :-- |
| **OpenAI API rate limits / cost spike** | Medium | High (extension stops working or bleeds money) | Cache aggressively (7-day TTL), use GPT-4o-mini (10x cheaper than GPT-4)[^27][^28], implement per-user budget caps |
| **CI platform DOM changes** | High | Medium (detection breaks) | Abstract DOM selectors into config JSON; monitor CI platform release notes; ship hotfix <24hrs |
| **GitHub/CircleCI/GitLab API rate limits** | Medium | Medium (can't fetch logs) | Exponential backoff, surface errors gracefully, cache logs locally for 1 hour |
| **Poor AI analysis quality** | Medium | High (user trust lost) | A/B test prompts, collect feedback ("Was this helpful?"), retrain prompt with 100+ examples |

### Business Risks

| Risk | Likelihood | Impact | Mitigation |
| :-- | :-- | :-- | :-- |
| **GitHub/CircleCI launches competing AI feature** | Medium | Critical (product obsolete) | Focus on UX/speed (in-browser instant vs cloud dashboard); add unique features (team knowledge base, custom rules); pivot to multi-platform aggregation |
| **Low free → paid conversion** | Medium | High (no revenue) | Add friction to free tier (10/month hard limit); clear upgrade prompts after each analysis; free trial of Pro (14 days) |
| **High CAC, unsustainable economics** | Low | High (burn cash) | Focus on organic (HN, Reddit, SEO) first; only run paid ads if LTV:CAC > 4:1; optimize onboarding funnel (90%+ activation) |
| **OpenAI API cost too high** | Medium | High (negative margins) | Monitor per-user API spend; cap free tier strictly; consider self-hosted LLM for Enterprise (Llama 3 fine-tuned) |


***

## Next Steps (Action Plan for You)

### Week 1: Validation \& Setup

- [ ] Run 10 customer interviews (recruit via r/devops, LinkedIn DevOps groups, Twitter DMs)
- [ ] Set up GitHub repo + project structure (use CRXJS starter or Plasmo)
- [ ] Create landing page with Loom demo placeholder (record 90-sec concept video showing problem → solution)
- [ ] Set up Stripe account + create products (Pro \$39/mo, Team \$199/mo)


### Week 2-8: Build MVP

- [ ] Follow Phase 1-8 spec above (feed each phase to Claude for implementation)
- [ ] Test with 5 beta users (friends or interviewees from Week 1)
- [ ] Record polished demo video (use real GitHub Actions failures with variety of error types)


### Week 9: Launch

- [ ] Submit to Chrome Web Store (allow 3–7 days for review)
- [ ] Post to Hacker News, Reddit, Product Hunt (coordinate same-day blitz)
- [ ] Email 150 signups from landing page with LAUNCH50 discount code


### Week 10-12: Iterate

- [ ] Monitor analytics (installs, WAU, analysis count, upgrade rate)
- [ ] Collect user feedback (in-app "Was this helpful?" after each analysis + NPS survey after 7 days)
- [ ] Ship 2-3 quick wins based on feedback (e.g., add CircleCI support if highly requested, improve prompt for specific error types)

***

## Claude Code Prompts (Copy-Paste Ready)

### Prompt 1: Initialize Project

```
Create a Chrome extension project using Vite + React + TypeScript with the CRXJS plugin. The project should:

1. Use Manifest V3
2. Include a service worker (background.ts)
3. Include a content script (content.tsx) that injects into https://github.com/*/*/actions/runs/*
4. Include a popup (Popup.tsx)
5. Use Tailwind CSS + shadcn/ui for styling
6. Set up these permissions in manifest.json:
   - storage
   - activeTab
   - host_permissions for github.com, api.github.com, api.openai.com

Generate the complete file structure with placeholder content for each file. Include a README.md with setup instructions.
```


***

### Prompt 2: GitHub Actions Failure Detection

```
Implement GitHub Actions failure detection in content.tsx:

1. Query the DOM for GitHub Actions "failed" status badge (selector: [data-testid="status-badge-failed"] or .d-flex.color-fg-danger)
2. Extract the following from the page:
   - Run ID from URL (pattern: /actions/runs/{id})
   - Repository owner and name from URL
   - Job name from page heading
3. When failure detected:
   - Send message to service worker: chrome.runtime.sendMessage({ action: "analyzeFailure", data: { runId, owner, repo, jobName } })
   - Show loading indicator (toast notification: "Analyzing logs...")
4. Handle edge cases:
   - Multiple failed jobs in same workflow (analyze each separately)
   - Page navigation (remove old indicators, detect new failures)
   - Successful re-runs after failure (don't re-analyze)

Use TypeScript interfaces for message structure. Log to console for debugging.
```


***

### Prompt 3: GitHub API Log Fetching

```
Implement GitHub Actions log fetching in background.ts:

1. Create function fetchGitHubLogs(owner, repo, runId, token):
   - Use GitHub REST API: GET /repos/{owner}/{repo}/actions/runs/{run_id}/logs
   - API returns ZIP file; use JSZip library to extract
   - Find the failed job log file (look for "failed" in filename or step status)
   - Return raw log content as string

2. Handle errors:
   - 401/403 → "Invalid GitHub token. Update in options."
   - 404 → "Logs not found. May be expired."
   - 429 → "GitHub API rate limit. Retry in X minutes."
   - Network error → Retry 3 times with exponential backoff

3. Create logParser.ts with function extractErrorSnippet(fullLog: string):
   - Find last occurrence of keywords: "Error", "FAIL", "Exception", "exit code", "at "
   - Extract 200-500 lines around error (100 lines before, 100-400 lines after)
   - If log <200 lines, return entire log
   - Remove ANSI color codes (regex: /\x1b\[[0-9;]*m/g)

Use fetch API for GitHub calls. Return { success: boolean, data?: string, error?: string }.
```


***

### Prompt 4: OpenAI API Integration + Prompt Engineering

```
Implement OpenAI API log analysis in logAnalyzer.ts:

1. Create function analyzeLog(errorSnippet: string, apiKey: string):
   - Construct prompt (see below)
   - Call OpenAI API: POST https://api.openai.com/v1/chat/completions
   - Model: gpt-4o-mini (cost-efficient)
   - Response format: JSON (use response_format: { type: "json_object" })
   - Parse response into TypeScript interface:
     interface AnalysisResult {
       rootCause: string;
       suggestedFix: string[];
       relevantLines: string[];
       confidence: 'Low' | 'Medium' | 'High';
       estimatedTime: string;
     }

2. Prompt template:
   "You are a DevOps expert analyzing CI/CD failure logs. Given the log below, provide:
   1. Root Cause (2-3 sentences explaining WHY the build failed in plain English)
   2. Suggested Fix (3-5 numbered actionable steps to resolve)
   3. Relevant Log Lines (quote the 3-5 most important lines from the log)
   4. Confidence (Low if unclear, Medium if likely, High if certain)
   5. Estimated Time to Fix (5 min / 30 min / 2+ hours based on complexity)
   
   Format as JSON:
   {
     "rootCause": "...",
     "suggestedFix": ["step 1", "step 2", ...],
     "relevantLines": ["line 1", "line 2", ...],
     "confidence": "Medium",
     "estimatedTime": "30 min"
   }
   
   Log:
   {errorSnippet}"

3. Error handling:
   - 401 → "Invalid OpenAI API key"
   - 429 → "OpenAI rate limit. Retry in X seconds."
   - Malformed JSON → Parse with fallback regex
   - Timeout (>30 sec) → Show "Analysis taking longer than expected"

Return Promise<AnalysisResult | { error: string }>.
```


***

### Prompt 5: Insight Card UI with Shadow DOM

```
Create InsightCard.tsx React component:

1. Props:
   interface InsightCardProps {
     analysis: AnalysisResult;
     onClose: () => void;
     onCopy: () => void;
   }

2. UI Structure (use shadcn/ui Card + Badge components):
   - Header: "🔍 CI LogLens Analysis" + close button (X)
   - Root Cause section: Bold headline + 2-3 sentence explanation
   - Suggested Fix section: Numbered list (<ol>) with each step
   - Relevant Lines section: Code block (<pre>) with syntax highlighting
   - Footer: 
     - Confidence badge (color-coded: Low=yellow, Medium=blue, High=green)
     - Estimated Time badge
     - Action buttons: [Copy Fix] [Share] [View Full Log]

3. Styling with Tailwind:
   - Card: white background, shadow-lg, rounded-lg, max-width 600px
   - Root Cause: text-lg font-semibold text-slate-900
   - Suggested Fix: list-decimal pl-5 space-y-2
   - Code block: bg-slate-900 text-slate-100 rounded p-4 font-mono text-sm
   - Badges: inline-flex items-center px-3 py-1 rounded-full

4. In content.tsx, implement injectInsightCard(analysis):
   - Find GitHub Actions failure banner (selector: .flash.flash-error or [role="alert"])
   - Create shadow DOM container:
     const container = document.createElement('div');
     const shadowRoot = container.attachShadow({ mode: 'open' });
   - Inject Tailwind styles into shadow root (use <style> tag with CDN link)
   - Render InsightCard using ReactDOM.createRoot(shadowRoot).render(...)
   - Position container below failure banner (insertAdjacentElement('afterend'))

Handle edge cases: If banner not found, append to page top. If card already exists, replace it.
```


***

### Prompt 6: Rate Limiting + Upgrade Flow

```
Implement rate limiting in rateLimiter.ts:

1. Define storage structure in chrome.storage.local:
   interface RateLimitData {
     tier: 'free' | 'pro' | 'team';
     analysisCount: number;
     resetDate: string; // ISO date string
   }

2. Implement functions:
   - async canAnalyze(): Promise<boolean>
     * Get RateLimitData from storage
     * If resetDate < today, reset count to 0 and update resetDate to next month start
     * If tier === 'free' and count >= 10, return false
     * Otherwise return true
   
   - async incrementCount(): Promise<void>
     * Get current count, increment by 1, save to storage
   
   - async resetCount(): Promise<void>
     * Set count to 0, set resetDate to first day of next month

3. In background.ts, before calling OpenAI API:
   if (!(await canAnalyze())) {
     chrome.runtime.sendMessage({ type: 'RATE_LIMIT_REACHED' });
     return;
   }
   // ... proceed with analysis
   await incrementCount();

4. Create UpgradePrompt.tsx component:
   - Message: "You've reached the free tier limit (10 analyses/month)"
   - Subtext: "Resets on [date]. Upgrade to Pro for unlimited analyses."
   - CTA button: "Upgrade to Pro - $39/mo" → opens pricing page in new tab
   - Show in place of InsightCard when RATE_LIMIT_REACHED message received

5. In Popup.tsx, show usage badge:
   - "8/10 analyses used this month" (progress bar + text)
   - If tier === 'pro', show "Unlimited analyses"

Test: Run 10 analyses, verify 11th shows upgrade prompt. Manually change resetDate in storage to yesterday, verify count resets on next analysis.
```


***

### Prompt 7: Analysis History Dashboard

```
Implement analysis history in Popup.tsx:

1. In background.ts, after each successful analysis, save to IndexedDB:
   interface AnalysisRecord {
     id: string; // UUID
     timestamp: number; // Date.now()
     platform: 'github' | 'circleci' | 'gitlab';
     owner: string;
     repo: string;
     jobId: string;
     jobUrl: string;
     rootCause: string;
     confidence: string;
     estimatedTime: string;
   }
   
   Use Dexie.js:
   const db = new Dexie('CILogLens');
   db.version(1).stores({
     analyses: 'id, timestamp, platform, owner, repo'
   });
   await db.analyses.add(record);

2. In Popup.tsx, fetch and display:
   - Total analyses this month: Filter by timestamp >= first day of current month
   - Sparkline chart (last 30 days): Group analyses by day, use Recharts LineChart
   - Pie chart (top 3 categories): Categorize rootCause using keywords:
     * "test" → Test Failures
     * "database", "connection" → Database Errors
     * "timeout", "timed out" → Timeout Errors
     * default → Build Errors
   - Recent analyses table: Last 10 records, columns: [Time, Repo, Root Cause, Confidence]
     * Clicking row opens jobUrl in new tab

3. UI Layout:
   - Header: Total count (large number) + "analyses this month"
   - Row 1: Sparkline (left 60%) + Pie chart (right 40%)
   - Row 2: Recent analyses table (full width, scrollable)
   - Footer: [View All History] button → opens full-page history view

4. Loading state: Show skeleton loader while fetching from IndexedDB
5. Empty state: "No analyses yet. Navigate to a failed CI job to get started."

Test: Run 5 analyses over 3 days, verify charts update correctly. Check that clicking table row opens correct CI job URL.
```


***

Want me to generate more detailed specs for CircleCI/GitLab integrations, or help you architect the backend for Team tier features (shared knowledge base, custom rules)?
<span style="display:none">[^30][^31][^32][^33][^34][^35][^36][^37][^38][^39][^40][^41][^42]</span>

<div align="center">⁂</div>

[^1]: https://github.com/orgs/community/discussions/168215

[^2]: https://discuss.circleci.com/t/retrieving-logs-or-raw-output-for-workflows-jobs/46121

[^3]: https://www.ibm.com/think/topics/ai-for-log-analysis

[^4]: https://www.datadoghq.com/blog/ai-powered-log-parsing/

[^5]: https://www.logicmonitor.com/blog/how-to-analyze-logs-using-artificial-intelligence

[^6]: https://www.datainsightsmarket.com/reports/ci-cd-tools-1452774

[^7]: https://www.marketresearchfuture.com/reports/continuous-integration-and-delivery-tool-market-35906

[^8]: https://www.mordorintelligence.com/industry-reports/continuous-integration-tools-market

[^9]: https://www.6wresearch.com/market-takeaways-view/how-big-is-the-cicd-market

[^10]: https://www.precedenceresearch.com/continuous-delivery-market

[^11]: https://extensionpay.com/articles/browser-extensions-make-money

[^12]: https://www.rickblyth.com/blog/how-much-money-i-made-developing-chrome-extensions

[^13]: https://www.amraandelma.com/extension-marketing-statistics/

[^14]: https://www.starterstory.com/ideas/browser-extension-business/success-stories

[^15]: https://notes.kodekloud.com/docs/GitHub-Actions-Certification/GitHub-Actions-Core-Concepts/Access-the-workflow-logs-from-GitHubs-REST-API

[^16]: https://github.com/AmSh4/Logs_Guard-AI

[^17]: https://discuss.circleci.com/t/downloading-build-logs-with-v2-api/44780

[^18]: https://circleci.com/docs/api/v2/

[^19]: https://dev.to/javediqbal8381/understanding-chrome-extensions-a-developers-guide-to-manifest-v3-233l

[^20]: https://voicewriter.io/blog/the-architecture-of-chrome-extension-permissions-a-deep-dive

[^21]: https://developer.chrome.com/docs/extensions/develop/migrate/what-is-mv3

[^22]: https://github.com/crxjs/chrome-extension-tools/discussions/1040

[^23]: https://github.com/hacess/chrome-extension-manifest-v3-executeScript

[^24]: https://dev.to/plasmo/injecting-ui-into-website-with-browser-extension-quickly-and-safely-2o85

[^25]: https://stackoverflow.com/questions/14588277/overlaying-the-page-contents-from-google-chrome-extension

[^26]: https://github.com/crxjs/chrome-extension-tools/discussions/643

[^27]: https://openai.com/api/pricing/

[^28]: https://intuitionlabs.ai/articles/llm-api-pricing-comparison-2025

[^29]: https://platform.openai.com/docs/pricing

[^30]: https://github.com/orgs/community/discussions/144594

[^31]: https://github.com/orgs/community/discussions/64052

[^32]: https://platform.openai.com/docs/guides/realtime-costs

[^33]: https://stackoverflow.com/questions/70474845/inject-javascript-from-content-script-with-a-chrome-extension-v3

[^34]: https://stackoverflow.com/questions/57683827/how-do-i-run-a-github-webhook-after-my-github-actions-workflow-has-finished

[^35]: https://www.linkedin.com/posts/kwkramer_i-got-a-bunch-of-questions-about-the-cost-activity-7367240082434482177-7gKo

[^36]: https://github.com/crxjs/chrome-extension-tools/discussions/395

[^37]: https://www.reddit.com/r/chrome_extensions/comments/1plfm7z/how_do_you_price_a_chrome_extension/

[^38]: https://www.youtube.com/watch?v=a84IrcPqa8M

[^39]: https://webmobtech.com/blog/real-cost-custom-chrome-extension-development/

[^40]: https://circleci.com/docs/guides/test/collect-test-data/

[^41]: https://news.ycombinator.com/item?id=46631094

[^42]: https://www.reddit.com/r/devops/comments/1kfyv61/logwhisperer_aipowered_log_summarizer_that_runs/

