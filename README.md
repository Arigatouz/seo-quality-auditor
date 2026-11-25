# Google Quality & Anti-Slop Auditor (Chrome Extension)

A Manifest V3 Chrome Extension (Side Panel) styled with the **AliDevHub Design System** (`#0a0a0f` / `#12121a` / `#00f3ff` / `#ff00ff` dark cyberpunk & high-contrast light themes) that audits any webpage—such as `blog.alidevhub.com`—against Google's Search Central documentation and Search Quality Rater Guidelines (including the October–November 2026 updates).

## Key Features
- **16-Rule Quality & Anti-Slop Audit:** Checks AI filler clichés, sentence cadence/readability, Information Gain & artifacts, E-E-A-T / "Who, How, Why" authorship & dates, metadata fact-checking, JSON-LD visible match, canonical/spam signals, and live **Core Web Vitals** (`LCP`, `CLS`, `TTFB`, image dimensions, lazy-loaded hero images).
- **Direct Official Google References:** Every check links straight to the verified Google Search Central section (`#anchor`) or Search Quality Evaluator Guidelines PDF, plus an interactive **Visual Guide** ([guide.html](file:///Users/alig/SEO/docs/guide.html)) accessible from the header (`Guide ?`) and from every check card.
- **Copy Prompt for Enhancement:** Every `Risk` / `Polish` issue card includes its own **Copy Prompt for Enhancement** button (plus **Copy All Prompt** and **Copy MD Report** in the toolbar), customizable in Settings (`⚙`) by target tone and extracted content length.
- **Site & Links Tab:** Scans `/feed.xml` or `/sitemap.xml` for publishing spikes/duplicates, runs a **Deep Audit (10 Posts)** ranking older articles from weakest to strongest, and suggests missing **Internal Links** + **Keyword Cannibalization** warnings.
- **Before / After Score History:** Automatically saves snapshots in `chrome.storage.local` per URL to show score deltas (`+pts`) after edits.
- **Optional BYO-Key AI Semantic Reviewer:** Configure your own **Google Gemini**, **OpenAI**, **DeepSeek**, **Z.ai (GLM)**, **Anthropic Claude**, or **Opper AI** API key (plus optional custom endpoint override and **Test Connection** button) in Settings (`⚙`) to run semantic *Information Gain* scoring and humanized rewrite suggestions.

> **Caveat:** Google's SpamBrain and core ranking weights are proprietary. This tool measures observable quality, metadata, performance, and structural signals documented in Google Search Central and the Search Quality Evaluator Guidelines.

## Install Unpacked in Chrome

1. Open `chrome://extensions` in Google Chrome.
2. Enable **Developer mode** (top-right toggle).
3. Click **Load unpacked** and select `/Users/alig/SEO`.
4. Navigate to any site (e.g. `https://blog.alidevhub.com`) and click the extension icon to open the Side Panel.

## Run Unit Tests

```sh
node --test tests/audit-engine.test.js
```
