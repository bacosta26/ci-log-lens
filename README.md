# CI Log Lens

AI-powered Chrome extension that analyzes GitHub Actions CI logs — surfaces errors, provides fix suggestions, and helps you understand CI failures instantly.

## Tech Stack

- **Vite** + **React 19** + **TypeScript** — fast builds, modern DX
- **@crxjs/vite-plugin** — Chrome Extension bundling with HMR support
- **Manifest V3** — latest Chrome extension platform
- **Tailwind CSS v4** — utility-first styling
- **shadcn/ui** — accessible, composable UI primitives
- **Lucide React** — icon library

## Project Structure

```
ci_log_lens/
├── manifest.json              # Chrome Extension manifest (MV3)
├── vite.config.ts             # Vite + CRXJS + Tailwind config
├── index.html                 # Root HTML (used by CRXJS)
├── src/
│   ├── background.ts          # Service worker (API calls, message routing)
│   ├── index.css              # Tailwind + shadcn theme tokens
│   ├── content/
│   │   ├── content.tsx        # Content script entry (injected into GitHub Actions pages)
│   │   └── ContentPanel.tsx   # Floating analysis panel overlay
│   ├── popup/
│   │   ├── index.html         # Popup HTML entry
│   │   ├── main.tsx           # Popup React mount
│   │   └── Popup.tsx          # Popup UI component
│   ├── components/
│   │   └── ui/
│   │       ├── button.tsx     # shadcn Button component
│   │       └── card.tsx       # shadcn Card component
│   ├── lib/
│   │   └── utils.ts           # cn() helper (clsx + tailwind-merge)
│   └── assets/
│       ├── icon-16.png        # Extension icon 16x16
│       ├── icon-48.png        # Extension icon 48x48
│       └── icon-128.png       # Extension icon 128x128
├── tsconfig.json
├── tsconfig.app.json
├── tsconfig.node.json
└── package.json
```

## Prerequisites

- Node.js >= 18
- npm >= 9

## Setup

```bash
# Install dependencies
npm install

# Start development server with HMR
npm run dev
```

## Loading the Extension in Chrome

1. Run `npm run dev` to start the dev server
2. Open Chrome and navigate to `chrome://extensions`
3. Enable **Developer mode** (toggle in top-right)
4. Click **Load unpacked**
5. Select the `dist` folder from this project
6. Navigate to any GitHub Actions run page (e.g. `https://github.com/<owner>/<repo>/actions/runs/<id>`) to see the content script in action
7. Click the extension icon in the toolbar to open the popup

## Build for Production

```bash
npm run build
```

The built extension will be in the `dist/` directory, ready to be loaded as an unpacked extension or packaged into a `.crx` file.

## Permissions

| Permission | Purpose |
|---|---|
| `storage` | Persist user settings (API keys, preferences) |
| `activeTab` | Access the currently active tab for log scraping |
| `https://github.com/*` | Read GitHub Actions pages |
| `https://api.github.com/*` | Fetch CI logs via GitHub API |
| `https://api.openai.com/*` | Send logs to OpenAI for analysis |

## Architecture

- **Service Worker** (`background.ts`) — handles API calls to GitHub and OpenAI, routes messages between popup and content script, manages stored settings
- **Content Script** (`content/content.tsx`) — injected into GitHub Actions run pages, renders a floating panel with analysis results
- **Popup** (`popup/Popup.tsx`) — extension toolbar popup for triggering analysis and accessing settings

## Scripts

| Command | Description |
|---|---|
| `npm run dev` | Start Vite dev server with HMR + CRXJS |
| `npm run build` | Type-check and build for production |
| `npm run lint` | Run ESLint |
| `npm run preview` | Preview production build |
