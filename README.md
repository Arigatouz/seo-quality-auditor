# SEO Quality & Anti-Slop Auditor (Chrome Extension v1.1.0)

> [!TIP]
> ### Download Latest Extension Build (Auto-Built on Every Push via GitHub Actions)
> - **[Download Extension ZIP (`seo-quality-anti-slop-auditor-latest.zip`)](https://arigatouz.github.io/seo-quality-auditor/downloads/seo-quality-anti-slop-auditor-latest.zip)** (1-click direct download, no GitHub login required, clean extension-only MV3 package)
> - **[Product Website & Captioned Walkthrough](https://arigatouz.github.io/seo-quality-auditor/)** · **[Latest GitHub Actions Build](https://github.com/Arigatouz/seo-quality-auditor/actions/workflows/deploy-site.yml)** · **[Build Checksum (`latest.json`)](https://arigatouz.github.io/seo-quality-auditor/downloads/latest.json)**
>
> **30-second install in Chrome, Brave, Edge, or Arc:** Click the ZIP link above -> unzip the downloaded folder -> open `chrome://extensions` (or `brave://extensions`) -> turn on **Developer mode** -> click **Load unpacked** -> select the unzipped folder.

A Manifest V3 Chrome Side Panel extension and automated evaluation suite (built by **AliDevHub**, with high-contrast dark & light themes).

It audits live webpages, blog feeds, and sitemaps with **Dual Scorecards**, separating **Search SEO & Technical Compliance (`0-100`)** from **Human Voice, Anti-Slop Craft & Reader Resonance (`0-100`)**, so lifeless AI brochure copy or textbook outlines never hide behind passing `<meta>` tags.

> **Interactive Extension Guides**
> - **[Step-by-Step Mermaid Mindmap & Execution Pipeline (`docs/pipeline.html`)](docs/pipeline.html):** Interactive 8-step walkthrough (`01 Trigger` → `08 Site & Evals`) with pan/zoom Mindmap, live data-flow diagram, payload snapshots, and copyable GitHub-ready Mermaid `.mmd` code (`mindmap`, `flowchart`, `sequenceDiagram`).
> - **[Visual Tour & Interactive Playground (`docs/features.html`)](docs/features.html):** 4-stage interactive visual tour, 12 live sandboxes, and a Human Visual / Agent Spec (`llms.txt`) toggle.
> - **[Interactive SEO & Voice Mindmap (`docs/guide.html`)](docs/guide.html):** Pan-and-zoom architecture board mapping every rule to verbatim official Google Search Central quotes.

---

## Core Capabilities

### 1. Dual Scorecards (`Search SEO 0–100` + `Human Voice 0–100`) & 4 Pillar Bars
- **Search SEO & Technical Quality (`16` source-verified checks across `4` Pillars):**
  - **Content & Originality:** Main content depth & code-to-prose balance, clichés/antithesis, scannability & sequential H1→H4 hierarchy, first-hand proof & weasel-claim checks, and contraction-safe programmatic repetition checks.
  - **E-E-A-T & Provenance:** `@graph` + `@id` `Person` / `Organization` & `ProfilePage` resolution, `article#author-bp` `author.name` purity, timezone-safe date freshness integrity (`dateModified >= datePublished`), primary citations, affiliate `rel="sponsored"`/`nofollow` compliance, and public-suffix-safe site accountability links.
  - **Metadata, Schema & Discover:** `<title>` / `<h1>` alignment & clickbait guard, SERP pixel-width meta descriptions, broken-image (`naturalWidth === 0`) & placeholder `alt="image"` checks, JSON-LD visible match, and OpenGraph / Google Discover `>=1200px` readiness.
  - **Technical, AI Features & CWV:** Self-referencing `rel="canonical"`, `hreflang` cluster reciprocity, **HTTP `X-Robots-Tag` & AI Overviews snippet eligibility** (`nosnippet` / `data-nosnippet`), hidden text / 1-char links / **Gen-AI prompt-injection spam** (with scroll-reveal `opacity: 0` protection), mobile `<meta name="viewport">`, mixed-content `http://` asset detection, and live buffered **LCP**, **INP**, **CLS**, and **TTFB** (with framework-safe support for Angular `NgOptimizedImage[fill]` and Next.js `fill`).
- **Human Voice & Anti-Slop (`6` craft & reader-resonance checks in `shared/voice-engine.js`):**
  1. **LLM Clichés & Rhetorical Antithesis:** Catches `"delve into"`, `"in today's fast-paced world"`, and repeated `"It's not just X, it's Y"` formulas without penalizing isolated technical verbs like `"leverage"`.
  2. **Heading Authenticity vs. AI Outline Scaffolding:** Flags Roman-numeral outlines (`I. Introduction: A New Dawn...`), `Executive Summary`, `Core Identity`, `Signature Features`, duplicate `H2 === H1`, and meta throat-clearing intros.
  3. **Brochure Hype vs. Lived Friction:** Contrasts press-release praise (`paradigm shift`, `distinct area of excellence`, `reactive superpowers`) against concrete debugging friction, exact versions tested, traps, and explicit `"don't"` rules.
  4. **Sentence Rhythm, Punchy Hooks & Anti-Symmetry:** Rewards crisp `4–10` word thesis lines, natural burstiness (`σ`), and flags monotonous `[Model X] leads in..., [Model Y] excels in...` catalog templates.
  5. **Reader Connection & Closing Reflection:** Supports **Auto-Adapt**, **Direct Builder Voice**, **Docs / Editorial (Neutral 3rd-Person)**, and **Reference / Cheat-Sheet** profiles, and automatically pauses English-only prose heuristics when `<html lang>` is non-English.
  6. **Concrete Specificity vs. Weasel Claims:** Flags uncited `"studies show / experts agree"` claims while crediting exact semver versions, metrics, code blocks, and tables.

### 2. Cut-the-Fluff + Socratic `[YOUR_TAKE]` Humanizer
Instead of rewriting AI slop into *fake-casual AI slop*, the **Voice** tab lists exact brochure/scaffolding lines to cut and generates **2–3 pointed Socratic questions** with `[YOUR_TAKE: ...]` and `[AUTHOR_TODO: ...]` slots.

### 3. Live `Workbench` Tab (SERP Simulator, `<5ms` Draft Re-Scorer, Safe `<img>` & JSON-LD Fixes)
- **Pixel-Width SERP Preview & Instant Draft Re-Scorer:** Edit `<title>`, `<meta name="description">`, `<h1>`, or paste rewritten Markdown/prose (debounced for large drafts) to watch **Draft SEO** and **Draft Voice** scores update live (`<5ms`).
- **Auto-Measured `<img>` Fix Snippets:** Reads `naturalWidth × naturalHeight` directly from the live tab to generate escaped, copy-ready `<img width="..." height="..." alt="...">` tags (automatically skipping Angular/Next `fill` images).
- **Safe `<head>` + `BlogPosting` / `ProfilePage` JSON-LD Generator:** Copy clean metadata and `</script>`-escaped JSON-LD populated strictly from verified DOM facts.

### 4. Single-Element Live Spotlight (`Spotlight ↗`)
Click **Spotlight ↗** on any individual finding to scroll straight to that exact DOM element on the webpage with a floating diagnostic badge.

### 5. Quote-Verified AI Critic (Local Chrome Built-in AI + 6 BYO-Key Providers)
Supports zero-key on-device Chrome AI alongside 6 cloud providers with strict HTTPS/localhost endpoint validation, request timeouts, prompt-injection fencing, optional session-only key storage (`chrome.storage.session`), and a one-time cloud consent confirmation. Every AI-reported `aiSlopFlags` item is verified against extracted page text: **any non-verbatim quote is automatically discarded**.

| Provider | Default Model | Endpoint / Mode | Notes |
| --- | --- | --- | --- |
| **Chrome Built-in AI (Local)** | `gemini-nano-local` | `LanguageModel` Prompt API (On-Device) | Zero API key, 100% local in Chrome |
| **Google Gemini API** | `gemini-2.5-flash` | `https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent` | Uses `x-goog-api-key` |
| **OpenAI API** | `gpt-4o-mini` | `https://api.openai.com/v1/chat/completions` | Uses `response_format: json_object` |
| **DeepSeek API** | `deepseek-chat` | `https://api.deepseek.com/chat/completions` | Uses `response_format: json_object` |
| **Z.ai (GLM)** | `glm-4.7` | `https://api.z.ai/api/paas/v4/chat/completions` | Supports Coding Plan endpoint override |
| **Anthropic Claude API** | `claude-sonnet-4-6` | `https://api.anthropic.com/v1/messages` | Direct browser access header |
| **Opper AI** | `claude-sonnet-4-6` | `https://api.opper.ai/v3/compat/chat/completions` | OpenAI-compatible router |

### 6. Site-Wide Scanner & Backlog Exporters (`Site & Links`)
Auto-discovers `<link rel="alternate">` feeds, `/feed`, `/feed.xml`, `/rss.xml`, `/atom.xml`, `/sitemap_index.xml`, `/sitemap.xml`, and `robots.txt` `Sitemap:` directives with strict same-origin SSRF guards and bounded fetch concurrency (`5` workers). Ranks `10 / 25 / All` pages weakest-first by `min(SEO, Voice)`, detects internal cross-link gaps & keyword cannibalization (including after Deep Audit on sitemap-only sites), and exports **Markdown**, formula-safe **CSV**, or **JSON** backlogs.

### 7. Least-Privilege Permissions & Local-First Privacy
- Uses `activeTab` + `optional_host_permissions` instead of static `<all_urls>`. Clicking the toolbar icon audits the current tab immediately with zero install warnings, and Site Scan, tab-switch audits, and cloud AI request permission only for the specific origin you choose.
- Zero developer analytics, tracking, or remote servers.

---

## Install Unpacked in Chrome

1. **[Download the latest auto-built ZIP](https://arigatouz.github.io/seo-quality-auditor/downloads/seo-quality-anti-slop-auditor-latest.zip)** and unzip it (or `git clone` this repository directly).
2. Open `chrome://extensions` (or `brave://extensions`) and enable **Developer mode**.
3. Click **Load unpacked** and select the unzipped extension folder containing `manifest.json`.
4. Visit any `http://` or `https://` webpage and click the **SEO Quality & Anti-Slop Auditor** toolbar icon.

---

## Run the 4-Layer Zero-Slop Evaluation & Test Suite

```sh
# 1. Run unit tests + Security/Hardening suite + Ground-Truth Benchmark + DOM/HTML Extractor Parity + Eval Proof Assertions
node --test tests/*.test.js evals/*.test.mjs

# 2. Re-run live dual-site evaluation (with raw-HTML proof checks)
node evals/run-blog-evals.mjs

# 3. Verify live Google Search Central URLs, HTML #fragment IDs & verbatim quotes + Chrome Web Store package
node evals/verify-google-docs.mjs && node scripts/package-extension.mjs --verify-only
```
