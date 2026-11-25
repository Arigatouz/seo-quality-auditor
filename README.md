# Google Quality & Anti-Slop Auditor (Chrome Extension)

A Manifest V3 Chrome Side Panel extension styled with the **AliDevHub Design System** (`#0a0a0f` / `#12121a` / `#00f3ff` / `#ff00ff` cyberpunk neon-noir dark & high-contrast light themes). It audits live webpages, blog posts, feeds, and sitemaps against Google Search Central documentation and the Search Quality Rater Guidelines (including the October–November 2026 updates).

> **Interactive Web & Extension Guides**
> - **[Addon Features & How-To Guide (`docs/features.html`)](docs/features.html)** — Interactive 10-feature showcase with step-by-step instructions and clickable UI previews.
> - **[Interactive SEO Mindmap (`docs/guide.html`)](docs/guide.html)** — Pan-and-zoom drawing board mapping all 16 scoring rules directly to official Google docs.

---

## Table of Contents

1. [How It Works (Workflow)](#how-it-works-workflow)
2. [Install Unpacked in Chrome](#install-unpacked-in-chrome)
3. [Feature-by-Feature How-To Guide](#feature-by-feature-how-to-guide)
   - [1. 16-Rule Page Audit & Scorecard](#1-16-rule-page-audit--scorecard)
   - [2. Live On-Page DOM Highlighter](#2-live-on-page-dom-highlighter)
   - [3. Targeted Enhancement Prompts (`Issue` & `All Issues`)](#3-targeted-enhancement-prompts-issue--all-issues)
   - [4. BYO-Key AI Semantic Reviewer (6 Providers)](#4-byo-key-ai-semantic-reviewer-6-providers)
   - [5. Site-Wide Feed & Sitemap Scanner (`Scan Feed`)](#5-site-wide-feed--sitemap-scanner-scan-feed)
   - [6. 10-Post Deep Audit Ranking](#6-10-post-deep-audit-ranking)
   - [7. Internal Link Gaps & Keyword Cannibalization](#7-internal-link-gaps--keyword-cannibalization)
   - [8. Before / After Score History & Deltas](#8-before--after-score-history--deltas)
   - [9. Core Web Vitals & Technical UX](#9-core-web-vitals--technical-ux)
   - [10. Markdown Export, Auto-Audit, Themes & 2026 Docs](#10-markdown-export-auto-audit-themes--2026-docs)
4. [Privacy & Caveats](#privacy--caveats)
5. [Run Automated Tests & Blog Evals](#run-automated-tests--blog-evals)

---

## How It Works (Workflow)

```mermaid
flowchart LR
  A["1. Open Active Tab"] --> B["2. Click Audit\n(0–100 Score & Tier)"]
  B --> C["3. Highlight on Page\n(Spot Clichés / Walls / Images)"]
  C --> D["4. Copy Prompt for Enhancement\n([AUTHOR_TODO] Guardrails)"]
  D --> E["5. Re-Audit & Verify\n(+pts History Delta & AI Review)"]
```

---

## Install Unpacked in Chrome

1. Open `chrome://extensions` in Google Chrome.
2. Enable **Developer mode** (top-right toggle).
3. Click **Load unpacked** and select this repository folder (`/Users/alig/SEO` or your cloned folder).
4. Open any article or landing page (e.g., `https://blog.alidevhub.com`) and click the **Google Quality & Anti-Slop Auditor** toolbar icon to open the Side Panel.

---

## Feature-by-Feature How-To Guide

### 1. 16-Rule Page Audit & Scorecard
*Where:* **Top Bar → `Audit`** · **`All Checks` / `Issues (N)` tabs**

1. Open any webpage and click **Audit** (or turn on **Auto-audit when switching or loading tabs** in **Settings (`⚙`)**).
2. Inspect the Scorecard ring (`0–100`) and Risk Tier badge:
   - **Low Derank Risk:** `score >= 82` and `0` failed checks.
   - **Needs Human Polish:** `score 62–81`, `1–2` failed checks, or `>= 4` warnings.
   - **High Derank Risk:** `score < 62` or `>= 3` failed checks.
3. Click **`Issues (N)`** to filter straight to Risk/Polish items, or **`Expand all / Collapse all`** to inspect every check card and its official Google reference link.

> Main-content extraction separates `<article>` / `<main>` from nav/footer chrome and treats `<pre>` code blocks as legitimate technical content.

---

### 2. Live On-Page DOM Highlighter
*Where:* **Check Card → `Highlight on page`** · **Toolbar → `Clear highlights`**

1. Expand any check card with flagged DOM matches (such as **AI Filler & Clichés**, **Human Readability & Cadence**, or **Images & Alt Quality**).
2. Click **Highlight on page**.
3. Chrome scrolls smoothly to the first matching node and draws an isolated visual outline over each flagged paragraph or `<img>` directly on the live webpage.
4. Click **Clear highlights** in the Side Panel toolbar to remove all visual markers cleanly.

---

### 3. Targeted Enhancement Prompts (`Issue` & `All Issues`)
*Where:* **Check Card → `Copy Prompt for Enhancement`** · **Toolbar → `Copy All Prompt`**

1. Click **Settings (`⚙`)** to customize:
   - **Target Audience / Tone:** `Technical / Engineering`, `Tutorial / Step-by-Step`, or `General Reader`.
   - **Include extracted page text & headings in copied prompts:** Toggle on/off.
   - **Max Extracted Content Length:** `3,000`, `6,000`, or `12,000` characters.
2. Click **Copy Prompt for Enhancement** inside any individual `Risk` / `Polish` card to copy a focused prompt with that issue's exact evidence and official Google quote/URL—or click **Copy All Prompt** in the toolbar to combine every active issue.
3. Paste into your LLM or editor. Built-in guardrails instruct the AI to preserve your code/voice and insert `[AUTHOR_TODO: ...]` markers rather than fabricating fake benchmarks or personal stories.

---

### 4. BYO-Key AI Semantic Reviewer (6 Providers)
*Where:* **Settings (`⚙`) → `Optional AI Semantic Reviewer (BYO Key)`** · **Toolbar → `AI Review`**

Evaluate real *Information Gain* and *E-E-A-T* depth using your own API key (stored locally per provider in `chrome.storage.local` and sent **only** to your selected provider):

1. Open **Settings (`⚙`)** and select a **Provider**.
2. Paste your API key, customize **Model ID** (or leave blank for the default), and optionally set a **Custom Endpoint URL**.
3. Click **Test Connection** to verify credentials and measure live response latency, then click **Save Settings**.
4. After running **Audit**, click **AI Review** in the toolbar to inspect `Information Gain (0–100)`, `Verdict`, `E-E-A-T Strengths`, `AI Slop Flags`, and `Rewrite Suggestions`.

| Provider | Default Model | Default Endpoint | Notes |
| --- | --- | --- | --- |
| **Google Gemini API** | `gemini-2.5-flash` | `https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent` | Uses `x-goog-api-key` |
| **OpenAI API** | `gpt-4o-mini` | `https://api.openai.com/v1/chat/completions` | Uses `response_format: json_object` |
| **DeepSeek API** | `deepseek-chat` | `https://api.deepseek.com/chat/completions` | Uses `response_format: json_object` |
| **Z.ai (GLM)** | `glm-4.7` | `https://api.z.ai/api/paas/v4/chat/completions` | Supports Coding Plan endpoint override (`https://api.z.ai/api/coding/paas/v4/chat/completions`) and models like `glm-5.3` / `glm-4.7-flash` |
| **Anthropic Claude API** | `claude-sonnet-4-6` | `https://api.anthropic.com/v1/messages` | Uses `anthropic-dangerous-direct-browser-access: true` |
| **Opper AI** | `claude-sonnet-4-6` | `https://api.opper.ai/v3/compat/chat/completions` | OpenAI-compatible multi-model router |

---

### 5. Site-Wide Feed & Sitemap Scanner (`Scan Feed`)
*Where:* **Tab → `Site & Links` → `Scan Feed`**

1. Navigate to any page on your domain and open the **Site & Links** tab.
2. Click **Scan Feed** to inspect `/feed.xml`, `/rss.xml`, or `/sitemap.xml` automatically.
3. Review total discovered posts, daily publishing burst checks (flags `>= 5 posts/day`), and duplicate or templated title clusters mapped to Google's Scaled Content Abuse policy.

---

### 6. 10-Post Deep Audit Ranking
*Where:* **Tab → `Site & Links` → `Deep Audit (10 Posts)`**

1. Click **Deep Audit (10 Posts)** in the **Site & Links** tab.
2. The extension fetches up to 10 recent post URLs from your origin feed/sitemap and runs the deterministic scoring engine on each.
3. Inspect the ranked table sorted **weakest-first** so you immediately know which existing articles drag quality down and need an update first.

---

### 7. Internal Link Gaps & Keyword Cannibalization
*Where:* **Tab → `Site & Links` (runs automatically with `Deep Audit (10 Posts)`)**

- Scroll below the 10-post table after running **Deep Audit (10 Posts)** to inspect:
  - **Missing Internal Links:** Pairs of related posts sharing topic tokens with zero outbound links connecting them.
  - **Cannibalization Warnings:** Pairs of posts with `>= 45%` title token overlap that may compete for the same search intent.

---

### 8. Before / After Score History & Deltas
*Where:* **Tab → `History`** · **Scorecard Delta Pill**

1. Run **Audit** on an article before editing to store its baseline snapshot locally (`up to 10 snapshots per URL` in `chrome.storage.local`).
2. Edit your post, reload the tab, and click **Audit** again.
3. The Scorecard displays your exact delta (`+pts`), and the **History** tab lists saved timestamps per URL with a **Clear History** button whenever you want to reset local logs.

---

### 9. Core Web Vitals & Technical UX
*Where:* **`All Checks` → `Core Web Vitals & Page Experience`**

1. Let the target page finish loading and click **Audit**.
2. Inspect live buffered **LCP** (`<= 2.5s` good), **CLS** (`<= 0.1` good), and **TTFB** (`<= 800ms` good) metrics, plus automated checks for missing `<img>` `width`/`height` dimensions, `loading="lazy"` on above-the-fold hero images, and render-blocking `<head>` scripts.

---

### 10. Markdown Export, Auto-Audit, Themes & 2026 Docs
*Where:* **Toolbar → `Copy MD Report` / `Theme` / `Guide ?`** · **Tab → `2026 Docs`**

- **`Copy MD Report`:** Copies a complete Markdown report with the score summary, tier, and flagged check recommendations.
- **`Theme: Auto / Dark / Light`:** Cycles through system-matched `Auto`, `AliDevHub Dark`, and `AliDevHub Light`.
- **`Guide ?` & `Visual Guide ↗`:** Opens the interactive **SEO Mindmap Drawing Board** ([docs/guide.html](docs/guide.html)) with pan/zoom, animated connector flows, live sandboxes, and a top switcher to **[docs/features.html](docs/features.html)**.
- **`2026 Docs` Tab:** Browse verified October–November 2026 Google Search Central updates and launch **Features & How-To ↗** directly from the panel.

---

## Privacy & Caveats

- **Local-First Storage:** Settings, score history, and per-provider API keys stay inside `chrome.storage.local` on your machine.
- **Direct API Calls Only When Triggered:** BYO-Key requests go directly from Chrome to the AI provider you selected—only when you click **AI Review** or **Test Connection**.
- **Official Signals vs. Proprietary Algorithms:** Google's SpamBrain and core ranking weights are proprietary. This tool measures observable structural, metadata, performance, and quality signals documented in Google Search Central and the Search Quality Evaluator Guidelines.

---

## Run Automated Tests & Blog Evals

```sh
# Run unit tests + eval assertions + guide integrity tests
node --test tests/audit-engine.test.js tests/ai-reviewer.test.js tests/guide-docs.test.js evals/assert-eval-quality.test.mjs

# Re-run live blog evaluation script (requires network access)
node evals/run-blog-evals.mjs
```
