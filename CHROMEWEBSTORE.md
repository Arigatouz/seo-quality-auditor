# Chrome Web Store Listing: SEO Quality & Anti-Slop Auditor

> Last Updated: 2026-12-01

## Store Listing

**Extension Name**
SEO Quality & Anti-Slop Auditor

**Short Description** *(121 / 132 characters)*
Audit pages & feeds against Search quality & anti-slop voice rules, with live SERP workbench, highlights & official docs.

**Detailed Description**
Audit any webpage, blog article, or site feed against Search quality standards and human writing-craft signals right inside Chrome's Side Panel.

Key Features:
• Dual Scorecards (0–100): Separate Technical Search SEO from Human Voice & Anti-Slop Craft so flat AI brochure prose never hides behind passing metadata.
• Evidence-Backed Findings & Spotlight: Every issue shows exact measured values vs. thresholds and lets you spotlight or highlight the exact paragraph, heading, link, or image directly on the webpage.
• Flexible Voice Calibration: Auto-adapts across technical blog posts, command references, portfolios, and Neutral 3rd-Person Docs/Editorial pages, and automatically pauses English-only prose rules on non-English pages.
• Socratic Humanizer Prompts: Cut textbook outline fluff and copy tailored [YOUR_TAKE] reflection questions so you can add real judgment without fake AI filler.
• Live SERP & Tag Workbench: Preview pixel-accurate Search title (~600px) and description (~920px) truncation, re-score draft Markdown or metadata edits instantly, copy auto-measured image width/height tags, and generate safe head + JSON-LD markup.
• Site-Wide Feed & Sitemap Backlog: Auto-discover page RSS/Atom `<link rel="alternate">` feeds, WordPress `/feed`, `/sitemap_index.xml`, `/sitemap.xml`, and `robots.txt` sitemaps; rank pages weakest-first; spot missing internal cross-links or title cannibalization; and export Markdown, CSV, or JSON backlogs.
• Optional Quote-Verified AI Review: Run deeper Information Gain and Voice critiques 100% locally with Chrome Built-in AI (zero API keys), or connect your own Gemini, OpenAI, DeepSeek, Z.ai, Claude, or Opper key with strict verbatim quote verification.

How to Use:
1. Open any article, landing page, or local dev preview and click the extension icon to open the Side Panel.
2. Review your Search SEO score, Human Voice score, and 4 Pillar bars.
3. Click Spotlight on any finding to jump to that element on the page, or open Workbench to test title, description, and prose edits live.
4. Re-audit after editing to track score gains in History.

Privacy & Data Handling:
All deterministic audits, score history, settings, and optional API keys stay locally on your device (with optional session-only key storage). No analytics, tracking scripts, or developer servers ever receive your browsing data. Optional cloud AI Review is strictly user-triggered and sends only the active tab's URL, headings, and up to 4,800 characters of prose directly to the provider you choose.

**Category**
Developer Tools

**Single Purpose**
Audits webpages and site feeds against Search quality standards and human anti-slop writing signals in a side panel.

**Primary Language**
English

---

## Graphics & Assets

| Asset | Dimensions | Status | Filename |
|-------|-----------|--------|----------|
| Store Icon | 128×128 PNG | ✅ Ready (16px safe margin) | `icons/icon-128.png` |
| Toolbar Icon (48) | 48×48 PNG | ✅ Ready | `icons/icon-48.png` |
| Toolbar Icon (16) | 16×16 PNG | ✅ Ready | `icons/icon-16.png` |
| Screenshot 1 | 1280×800 | ✅ Ready | `store-assets/screenshot-1-visual-tour.png` (Visual Tour Split-Browser Dual Rings Playground) |
| Screenshot 2 | 1280×800 | ✅ Ready | `store-assets/screenshot-2-seo-mindmap.png` (Interactive SEO & Human Voice Mindmap + Inspector) |
| Screenshot 3 | 1280×800 | ✅ Ready | `store-assets/screenshot-3-pipeline.png` (Step-by-Step Mermaid Execution Pipeline) |
| Small Promo Tile (Optional) | 440×280 | 🟡 Optional before upload | Store search/category promo tile |

---

## Permissions Justification

| Permission | Type | Justification |
|------------|------|---------------|
| `sidePanel` | permissions | Displays the persistent SEO & Human Voice audit workbench alongside the webpage the user is editing or reviewing. |
| `activeTab` | permissions | Grants temporary, zero-warning access to the active tab when the user clicks the extension toolbar icon to run an audit. |
| `scripting` | permissions | Injects the on-demand DOM snapshot extractor and visual element highlighter (`content/page-extractor.js`) into the active tab when auditing or spotlighting findings. |
| `storage` | permissions | Saves user theme/voice preferences, local before/after score history per URL, and optional user-supplied AI provider keys strictly on-device (`chrome.storage.local`, or `chrome.storage.session` when session-only mode is enabled). |
| `tabs` | permissions | Reads the active tab's URL across tab switches inside the persistent Side Panel so the user can request single-origin access or open bundled documentation tabs. |
| `https://*/*`, `http://*/*` | optional_host_permissions | Requested dynamically at runtime only for the specific origin the user chooses to audit after switching tabs, scan via RSS/Sitemap, or call as a user-selected BYO-key AI provider API (never granted at install time). |

---

## Privacy & Data Use

**Does the extension collect user data to developer servers?** No (zero developer telemetry, analytics, or backend servers).
**Does the extension transmit website content when optional Cloud AI Review is triggered?** Yes. Strictly when the user clicks **AI Review** with a cloud BYO-key provider (after an in-UI consent confirmation), the active tab's URL, headings, and up to 4,800 characters of prose are sent directly from the user's browser to the provider chosen by the user. Deterministic audits and **Chrome Built-in AI (Local)** perform zero network transmission.

### Data Use Certification
- [x] Data is NOT sold to third parties
- [x] Data is NOT used for purposes unrelated to the extension's core functionality
- [x] Data is NOT used for creditworthiness or lending purposes

**Homepage URL**: `https://alidevhub.com`
**Privacy Policy URL**: `https://alidevhub.com/privacy` *(publish the extension section below on this page, or on `https://alidevhub.com/privacy/seo-auditor`, before CWS submission)*

---

### Ready-to-Publish Privacy Policy Section (for `alidevhub.com/privacy`)

> ## SEO Quality & Anti-Slop Auditor (Chrome Extension)
>
> **SEO Quality & Anti-Slop Auditor** is a local-first Chrome Side Panel extension built by AliDevHub.
>
> - **No Developer Telemetry or Servers:** The extension contains no analytics, ads, tracking scripts, or remote developer backends. We never collect, view, store, or sell your browsing history or audit results.
> - **On-Device Storage:** Theme preferences, voice calibration settings, before/after audit score history (up to 30 URLs), and optional user-supplied API keys are stored strictly on your device using `chrome.storage.local` (or `chrome.storage.session` when you enable *Session-only API keys*, which clears keys automatically when Chrome closes).
> - **On-Demand Site Access:** Core audits run via `activeTab` when you click the toolbar icon. Site-wide feed/sitemap scans and tab-switched audits request optional host permission strictly for the origin you choose, and site scans enforce same-origin requests with cookies omitted.
> - **Optional AI Review (User-Initiated Only):** Deterministic audits and Chrome Built-in AI (`LanguageModel` API) run 100% locally on your device. If you explicitly configure a cloud BYO-key provider (Google Gemini, OpenAI, DeepSeek, Z.ai, Anthropic Claude, Opper AI, or a custom HTTPS/localhost endpoint) and click **AI Review**, the extension transmits the active tab's URL, headings, and up to 4,800 characters of extracted text directly from your browser to that provider under that provider's privacy policy.
> - **Deletion:** You can clear stored history, individual API keys, or all extension data at any time from the Side Panel (**History → Clear History**, **Settings → Clear Key**) or by uninstalling the extension.

---

## Version History

| Version | Date | Changes | Status |
|---------|------|---------|--------|
| `1.1.0` | 2026-12-01 | Renamed to **SEO Quality & Anti-Slop Auditor**; migrated to `activeTab` + `optional_host_permissions`; added SSRF origin pinning, HTTPS AI endpoint validation, prompt-injection fencing, safe JSON-LD/HTML/CSV escaping, non-English language detection, Neutral/Docs editorial voice profile, WordPress/RSS/robots.txt/multi-sitemap discovery, `X-Robots-Tag`/viewport/broken-image/mixed-content checks, session-only API key option, CSV/JSON backlog exports, and first-run onboarding. | Ready for Store Assets & Submission |
| `1.0.0` | 2026-11-24 | Initial Side Panel auditor release. | Archived |
