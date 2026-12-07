# CI Log Lens — Carrd Landing Page Blueprint

Use this as a section-by-section guide when building on carrd.co.
Recommended Carrd template: **dark/minimal** (e.g., "Starter" or "Saas" style).

---

## Section 1: Hero

**Headline:**
Stop reading CI logs. Get instant AI root cause analysis.

**Subheadline:**
CI Log Lens analyzes your GitHub Actions failures in seconds — surfacing the root cause, a step-by-step fix, and the exact lines that matter. Right in your browser.

**CTA Button 1:** Get Notified at Launch (links to email signup form below)
**CTA Button 2:** Watch Demo (90 sec) (links to Loom embed / YouTube)

**Background:** Dark gradient (#0f172a → #1e293b) or subtle grid pattern

---

## Section 2: Problem

**Section Title:**
CI failures shouldn't take 30 minutes to debug.

**Body:**
Every failed build sends you digging through thousands of log lines. You scroll, you Ctrl+F, you Google cryptic error messages. By the time you find the actual problem, you've lost focus and momentum.

**Three pain-point cards (icon + short text):**

1. Endless scrolling — GitHub Actions logs can be 5,000+ lines. The error is buried somewhere in the middle.
2. Context switching — You leave your IDE to read logs, then search Stack Overflow, then come back. Repeat.
3. Tribal knowledge — Senior devs "just know" what common errors mean. Everyone else wastes time.

---

## Section 3: Solution (Before / After)

**Section Title:**
Before vs. After CI Log Lens

| Before | After |
|--------|-------|
| Open failed run page | Open failed run page |
| Scroll through 5,000 lines | CI Log Lens auto-analyzes |
| Ctrl+F "error", "fail", "exit code" | Root cause appears in 10 seconds |
| Google the error message | Step-by-step fix is right there |
| Ask a teammate what it means | Confidence level + time estimate included |
| **~30 minutes per failure** | **~2 minutes per failure** |

**Below the table — screenshot or GIF placeholder:**
[Insert screenshot of InsightCard showing root cause + suggested fix on a GitHub Actions page]

---

## Section 4: How It Works

**Section Title:**
Get started in 2 minutes.

**Three steps (numbered, with icons):**

1. Install the extension — Add CI Log Lens from the Chrome Web Store. One click.
2. Add your API keys — Enter your GitHub token and OpenAI API key in settings. One-time setup.
3. Navigate to a failed build — Go to any GitHub Actions run page. Analysis appears automatically.

---

## Section 5: Features

**Section Title:**
Everything you need to debug faster.

**Feature cards (icon + title + description):**

1. Instant Root Cause Analysis
   When a GitHub Actions job fails, CI Log Lens analyzes the logs and explains why in plain English.

2. Step-by-Step Fix Suggestions
   Get numbered instructions to resolve the failure — no more guessing or Googling error messages.

3. Confidence + Time Estimates
   See confidence level (Low / Medium / High) and estimated fix time so you can prioritize your work.

4. Failure History Dashboard
   Track CI failure trends over time. See most common errors, total analyses, and patterns.

5. Private & Secure
   Your logs never leave your browser. API calls go directly from your machine to GitHub and OpenAI — no third-party servers.

6. Dark Mode
   Follows your system preference automatically. Looks great day or night.

---

## Section 6: Pricing

**Section Title:**
Simple, transparent pricing.

| | Free | Pro | Team |
|---|---|---|---|
| **Price** | $0 | $39/mo | $199/mo |
| Analyses per month | 10 | Unlimited | Unlimited |
| Repos | Single | Unlimited | Unlimited |
| History retention | 30 days | 90 days | 1 year |
| Slack integration | — | Yes | Yes |
| Shared knowledge base | — | — | Yes |
| Team dashboard | — | — | Yes |
| SSO | — | — | Yes |

**CTA below pricing:** Get Notified at Launch — Free Pro for 1 month

---

## Section 7: Social Proof (placeholder)

**Section Title:**
Built for DevOps engineers, by DevOps engineers.

**Placeholder testimonial slots (fill after beta):**

> "I used to spend 30 minutes per CI failure. Now it takes 2 minutes."
> — [Name], Senior DevOps Engineer at [Company]

> "The fix suggestions are surprisingly accurate. It's like having a senior engineer on call."
> — [Name], Platform Engineer at [Company]

**Stats bar (update with real numbers post-launch):**
- X,XXX installs
- XX,XXX analyses run
- ~28 min saved per failure

---

## Section 8: Email Signup (Pre-Launch CTA)

**Section Title:**
Be the first to know.

**Subheadline:**
Sign up for launch notifications and get free Pro access for your first month.

**Form fields:**
- Email address (required)
- Role (optional dropdown): DevOps Engineer / Platform Engineer / SRE / Engineering Manager / Fullstack Dev / Other

**Submit button:** Notify Me at Launch

**Fine print:**
No spam. Unsubscribe anytime. We'll email you once when we launch + your free Pro code.

**Email service:** Use Carrd's built-in form → connect to Mailchimp, ConvertKit, or Buttondown (free tier works for <1,000 subscribers).

---

## Section 9: Footer

**Links:**
- GitHub (link to repo if open-sourcing)
- Twitter/X
- support@ciloglens.com
- Privacy Policy (link to a simple privacy page — see below)

**Copyright:**
© 2026 CI Log Lens. All rights reserved.

---

## Carrd Setup Notes

### Recommended Carrd Plan
- **Pro Standard ($19/yr)** — supports forms, custom domains, and enough sections.

### Custom Domain
- Point `ciloglens.com` or `www.ciloglens.com` to Carrd via CNAME.

### Email Signup Integration
- Carrd → Form → "Email" action sends to your inbox (simplest)
- OR connect Carrd form to **Buttondown** (free for <100 subs) or **ConvertKit** (free for <1,000 subs)

### Images Needed
1. **Hero screenshot/GIF** — InsightCard on a GitHub Actions page (dark or light mode)
2. **Before/After comparison** — Side-by-side of raw logs vs InsightCard
3. **Extension icon** — 128px icon for branding
4. **Demo video thumbnail** — For the Loom/YouTube embed

### Colors (match extension branding)
- Background: #0f172a (slate-900) or #020617 (slate-950)
- Card background: #1e293b (slate-800)
- Primary accent: #3b82f6 (blue-500)
- Secondary accent: #eab308 (yellow-500, for the Zap icon brand)
- Text: #f8fafc (slate-50)
- Muted text: #94a3b8 (slate-400)

### Fonts
- Headings: Inter or Cal Sans (bold)
- Body: Inter (regular)