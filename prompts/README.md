# Prompts

Prompts the extension sends to an LLM at runtime, kept as plain files so they can be reviewed and diffed like code instead of being buried in string literals.

| File | Used by | Purpose |
|---|---|---|
| `analyze-ci-log.system.md` | `src/lib/logAnalyzer.ts` | System prompt for CI failure analysis. The user message is `Log:\n<redacted snippet>`. |

Rules:
- Files are bundled at build time with Vite's `?raw` import, so a change here ships with the next build.
- The JSON shape the prompt asks for is the contract with `parseAnalysisResponse()`. If you change a field name, update the parser and its tests (`src/lib/logAnalyzer.test.ts`) in the same commit.
- Never put secrets, customer data or real log excerpts in a prompt file.

The planning prompt and spec used to *build* the project (rather than run it) are in [`../docs/PRD.md`](../docs/PRD.md).
