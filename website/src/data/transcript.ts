export type TranscriptLine = {
  readonly startSec: number;
  readonly endSec: number;
  readonly timeLabel: string;
  readonly text: string;
};

export type TranscriptChapter = {
  readonly id: string;
  readonly label: string;
  readonly startSec: number;
  readonly timeLabel: string;
  readonly lines: readonly TranscriptLine[];
};

export const TRANSCRIPT_CHAPTERS: readonly TranscriptChapter[] = [
  {
    "id": "01-intro",
    "label": "Intro: The Slop Gap",
    "startSec": 0,
    "timeLabel": "00:00",
    "lines": [
      {
        "startSec": 0.4,
        "endSec": 4.99,
        "timeLabel": "00:00",
        "text": "Passing technical SEO tags can still hide lifeless AI slop."
      },
      {
        "startSec": 5.04,
        "endSec": 10.31,
        "timeLabel": "00:05",
        "text": "You can score 96 on metadata and schema, yet drop to 54 on human voice."
      },
      {
        "startSec": 10.36,
        "endSec": 21.29,
        "timeLabel": "00:10",
        "text": "Meet SEO Quality and Anti-Slop Auditor, a local-first Chrome Side Panel extension that checks 16 Search SEO rules alongside 6 human voice craft rules,"
      },
      {
        "startSec": 21.29,
        "endSec": 22.37,
        "timeLabel": "00:21",
        "text": "with zero tracking."
      }
    ]
  },
  {
    "id": "02-install",
    "label": "Quick Start (3 Steps)",
    "startSec": 23.37,
    "timeLabel": "00:23",
    "lines": [
      {
        "startSec": 23.78,
        "endSec": 25.86,
        "timeLabel": "00:23",
        "text": "Getting started takes ten seconds."
      },
      {
        "startSec": 25.94,
        "endSec": 31.62,
        "timeLabel": "00:25",
        "text": "Step one: install the extension in Chrome and pin the neon lens icon to your toolbar."
      },
      {
        "startSec": 31.7,
        "endSec": 37.69,
        "timeLabel": "00:31",
        "text": "Step two: open any blog post, docs page, or localhost preview, and click the icon."
      },
      {
        "startSec": 37.78,
        "endSec": 40.1,
        "timeLabel": "00:37",
        "text": "Step three: hit Audit."
      },
      {
        "startSec": 40.18,
        "endSec": 44.76,
        "timeLabel": "00:40",
        "text": "Everything runs locally in under five milliseconds with least-privilege activeTab permissions."
      }
    ]
  },
  {
    "id": "03-f01-scorecards",
    "label": "01 / 12 · Dual Scorecards",
    "startSec": 45.8,
    "timeLabel": "00:45",
    "lines": [
      {
        "startSec": 46.24,
        "endSec": 47.96,
        "timeLabel": "00:46",
        "text": "Feature one is Dual Scorecards."
      },
      {
        "startSec": 48.02,
        "endSec": 51.31,
        "timeLabel": "00:48",
        "text": "Open any webpage and click Audit in the top bar."
      },
      {
        "startSec": 51.39,
        "endSec": 63.21,
        "timeLabel": "00:51",
        "text": "You immediately see two rings side by side: Search SEO across 16 rules, and Human Voice across 6 craft rules, plus four Pillar bars."
      },
      {
        "startSec": 63.52,
        "endSec": 69.49,
        "timeLabel": "01:03",
        "text": "Switch to the Issues or Voice tabs to inspect exact measured values against official thresholds."
      }
    ]
  },
  {
    "id": "04-f02-voice",
    "label": "02 / 12 · 6-Rule Human Voice",
    "startSec": 70.57,
    "timeLabel": "01:10",
    "lines": [
      {
        "startSec": 71,
        "endSec": 76.48,
        "timeLabel": "01:11",
        "text": "Feature two is the six-rule Human Voice and Anti-Slop detector."
      },
      {
        "startSec": 76.54,
        "endSec": 87.28,
        "timeLabel": "01:16",
        "text": "Click the Voice tab to check for AI clichés, Roman-numeral textbook outlines, vendor hype, flat rhythm, and weak specificity."
      },
      {
        "startSec": 87.46,
        "endSec": 95.86,
        "timeLabel": "01:27",
        "text": "Check the auto-detected Voice Mode badge at the top, or open Settings to switch between Builder, Neutral Editorial, and Reference profiles."
      },
      {
        "startSec": 95.94,
        "endSec": 99.22,
        "timeLabel": "01:35",
        "text": "Non-English pages pause English heuristics automatically."
      }
    ]
  },
  {
    "id": "05-f03-workbench",
    "label": "03 / 12 · Authoring Workbench",
    "startSec": 100.17,
    "timeLabel": "01:40",
    "lines": [
      {
        "startSec": 100.58,
        "endSec": 103.78,
        "timeLabel": "01:40",
        "text": "Feature three is the live Authoring Workbench."
      },
      {
        "startSec": 103.8,
        "endSec": 111.74,
        "timeLabel": "01:43",
        "text": "Switch to the Workbench tab and your title, H1, meta description, and prose prefill automatically."
      },
      {
        "startSec": 111.82,
        "endSec": 122.33,
        "timeLabel": "01:51",
        "text": "Edit any field to watch the desktop 600-pixel SERP meter and live SEO and Voice deltas update in under five milliseconds."
      },
      {
        "startSec": 122.33,
        "endSec": 128.22,
        "timeLabel": "02:02",
        "text": "Below that, copy auto-measured image dimension tags and safe BlogPosting JSON-LD in one click."
      }
    ]
  },
  {
    "id": "06-f04-spotlight",
    "label": "04 / 12 · Spotlight & Highlighter",
    "startSec": 129.4,
    "timeLabel": "02:09",
    "lines": [
      {
        "startSec": 129.81,
        "endSec": 133.13,
        "timeLabel": "02:09",
        "text": "Feature four is Single-Element Spotlight and batch highlighting."
      },
      {
        "startSec": 133.21,
        "endSec": 139.52,
        "timeLabel": "02:13",
        "text": "Expand any SEO or Voice check card to view its verified findings, then click Spotlight on any row."
      },
      {
        "startSec": 139.61,
        "endSec": 146.53,
        "timeLabel": "02:19",
        "text": "The active browser tab smoothly scrolls to that exact heading, paragraph, link, or image with a floating diagnostic badge."
      },
      {
        "startSec": 146.69,
        "endSec": 151.74,
        "timeLabel": "02:26",
        "text": "Responsive fill images and scroll-reveal animations are filtered out automatically."
      }
    ]
  },
  {
    "id": "07-f05-socratic",
    "label": "05 / 12 · Fluff-Cut & [YOUR_TAKE]",
    "startSec": 152.63,
    "timeLabel": "02:32",
    "lines": [
      {
        "startSec": 153.07,
        "endSec": 156.63,
        "timeLabel": "02:33",
        "text": "Feature five is Fluff-Cut and Socratic [YOUR_TAKE] prompts."
      },
      {
        "startSec": 156.71,
        "endSec": 162.01,
        "timeLabel": "02:36",
        "text": "Open the Voice tab to see exact brochure and outline phrases marked for removal."
      },
      {
        "startSec": 162.19,
        "endSec": 169.69,
        "timeLabel": "02:42",
        "text": "Click Copy [YOUR_TAKE] Prompt to strip hollow intro fluff and drop in two sharp reflection questions."
      },
      {
        "startSec": 169.79,
        "endSec": 177.32,
        "timeLabel": "02:49",
        "text": "Answer them in your own words to add real engineering judgment without letting an LLM invent fake war stories."
      }
    ]
  },
  {
    "id": "08-f06-ai-critic",
    "label": "06 / 12 · Quote-Verified AI Critic",
    "startSec": 178.23,
    "timeLabel": "02:58",
    "lines": [
      {
        "startSec": 178.68,
        "endSec": 182.39,
        "timeLabel": "02:58",
        "text": "Feature six is the optional Quote-Verified AI Critic."
      },
      {
        "startSec": 182.83,
        "endSec": 194.33,
        "timeLabel": "03:02",
        "text": "Open Settings and pick Chrome Built-in AI for zero-key on-device Gemini Nano, or connect Gemini, OpenAI, DeepSeek, Z.ai, Claude, or Opper with optional session-only"
      },
      {
        "startSec": 194.62,
        "endSec": 195.38,
        "timeLabel": "03:14",
        "text": "key storage."
      },
      {
        "startSec": 195.72,
        "endSec": 202.53,
        "timeLabel": "03:15",
        "text": "Click AI Review in the toolbar to watch the live progress card and timer, cancel anytime, and know every quoted slop flag is verified"
      },
      {
        "startSec": 202.61,
        "endSec": 203.95,
        "timeLabel": "03:22",
        "text": "verbatim against your page."
      }
    ]
  },
  {
    "id": "09-f07-site-scanner",
    "label": "07 / 12 · Site Feed & Sitemap Scanner",
    "startSec": 205.1,
    "timeLabel": "03:25",
    "lines": [
      {
        "startSec": 205.53,
        "endSec": 209.77,
        "timeLabel": "03:25",
        "text": "Feature seven is the migration-aware Site Feed and Sitemap Scanner."
      },
      {
        "startSec": 209.85,
        "endSec": 215.02,
        "timeLabel": "03:29",
        "text": "Open any page on your domain, switch to Site and Links, and click Scan Feed."
      },
      {
        "startSec": 215.11,
        "endSec": 229.18,
        "timeLabel": "03:35",
        "text": "It auto-discovers alternate RSS links, WordPress feeds, robots.txt sitemaps, and multi-child sitemap indexes under a strict same-origin guard, while recognizing one-time CMS batch imports"
      },
      {
        "startSec": 229.33,
        "endSec": 230.83,
        "timeLabel": "03:49",
        "text": "without false spam alerts."
      }
    ]
  },
  {
    "id": "10-f08-deep-audit",
    "label": "08 / 12 · Deep Audit & Exports",
    "startSec": 231.77,
    "timeLabel": "03:51",
    "lines": [
      {
        "startSec": 232.18,
        "endSec": 236.2,
        "timeLabel": "03:52",
        "text": "Feature eight is Multi-Post Deep Audit and backlog exports."
      },
      {
        "startSec": 236.26,
        "endSec": 242.45,
        "timeLabel": "03:56",
        "text": "Inside Site and Links, choose 10, 25, or All posts, then click Deep Audit."
      },
      {
        "startSec": 242.62,
        "endSec": 254.87,
        "timeLabel": "04:02",
        "text": "A bounded five-worker pool runs the exact static HTML parity engine across your site and ranks every URL weakest-first across SEO and Voice."
      },
      {
        "startSec": 255.06,
        "endSec": 260.34,
        "timeLabel": "04:15",
        "text": "Export the prioritized fix list as Markdown, formula-safe CSV, or JSON."
      }
    ]
  },
  {
    "id": "11-f09-link-gaps",
    "label": "09 / 12 · Link Gaps & Cannibalization",
    "startSec": 261.53,
    "timeLabel": "04:21",
    "lines": [
      {
        "startSec": 261.98,
        "endSec": 265.89,
        "timeLabel": "04:21",
        "text": "Feature nine is Internal Link Gaps and Cannibalization detection."
      },
      {
        "startSec": 265.98,
        "endSec": 273.03,
        "timeLabel": "04:25",
        "text": "Right below your Deep Audit table, the extension surfaces topically related posts that share zero cross-links with your current article."
      },
      {
        "startSec": 273.14,
        "endSec": 281.53,
        "timeLabel": "04:33",
        "text": "It also flags title pairs with 45 percent or higher overlap so you can differentiate scopes or merge competing posts before they split search"
      },
      {
        "startSec": 281.53,
        "endSec": 282.15,
        "timeLabel": "04:41",
        "text": "traffic."
      }
    ]
  },
  {
    "id": "12-f10-history",
    "label": "10 / 12 · Dual History & Re-Audit",
    "startSec": 283.03,
    "timeLabel": "04:43",
    "lines": [
      {
        "startSec": 283.47,
        "endSec": 287.87,
        "timeLabel": "04:43",
        "text": "Feature ten is Dual Score History and clean re-audits."
      },
      {
        "startSec": 287.9,
        "endSec": 293.49,
        "timeLabel": "04:47",
        "text": "Every audit saves up to ten local snapshots per URL inside Chrome storage."
      },
      {
        "startSec": 293.58,
        "endSec": 301.29,
        "timeLabel": "04:53",
        "text": "After editing a draft, click Re-audit to see separate plus-SEO and plus-Voice delta pills right under the rings."
      },
      {
        "startSec": 301.38,
        "endSec": 307.65,
        "timeLabel": "05:01",
        "text": "Use Clear and Re-audit anytime to wipe older runs for that URL and capture a fresh baseline."
      }
    ]
  },
  {
    "id": "13-f11-cwv",
    "label": "11 / 12 · Core Web Vitals & UX",
    "startSec": 308.53,
    "timeLabel": "05:08",
    "lines": [
      {
        "startSec": 308.99,
        "endSec": 312.36,
        "timeLabel": "05:08",
        "text": "Feature eleven covers Core Web Vitals and Technical UX guardrails."
      },
      {
        "startSec": 312.97,
        "endSec": 321.84,
        "timeLabel": "05:12",
        "text": "Load your page, click once if you want to measure INP responsiveness, and expand the Core Web Vitals card to check buffered LCP, INP,"
      },
      {
        "startSec": 321.85,
        "endSec": 324.88,
        "timeLabel": "05:21",
        "text": "CLS, and TTFB timings."
      },
      {
        "startSec": 324.97,
        "endSec": 332.88,
        "timeLabel": "05:24",
        "text": "The engine also inspects HTTP X-Robots-Tag headers, mobile viewport settings, broken images, and mixed-content assets."
      }
    ]
  },
  {
    "id": "14a-f12-themes-docs",
    "label": "12A / 12 · Copy MD, Themes & 2026 Docs",
    "startSec": 333.93,
    "timeLabel": "05:33",
    "lines": [
      {
        "startSec": 334.38,
        "endSec": 339.65,
        "timeLabel": "05:34",
        "text": "Feature twelve starts with Markdown export, themes, and verified 2026 Search docs."
      },
      {
        "startSec": 339.74,
        "endSec": 349.04,
        "timeLabel": "05:39",
        "text": "Click Copy MD in the toolbar to export a full dual-score report, toggle smoothly between Dark and High-Contrast Light themes, or open the 2026"
      },
      {
        "startSec": 349.04,
        "endSec": 352.93,
        "timeLabel": "05:49",
        "text": "Docs tab to inspect verbatim Google Search Central citations."
      }
    ]
  },
  {
    "id": "14b-f12-interactive-guide",
    "label": "12B / 12 · Visual Tour, Mindmap, Pipeline & Agent Spec",
    "startSec": 354,
    "timeLabel": "05:54",
    "lines": [
      {
        "startSec": 354.42,
        "endSec": 361.33,
        "timeLabel": "05:54",
        "text": "Then click Guide to explore three interactive offline playbooks bundled inside the extension."
      },
      {
        "startSec": 361.4,
        "endSec": 366.79,
        "timeLabel": "06:01",
        "text": "Start in the Visual Tour to test dual rings and highlights side by side."
      },
      {
        "startSec": 366.88,
        "endSec": 372.97,
        "timeLabel": "06:06",
        "text": "Jump into the pan-and-zoom SEO Mindmap to inspect every rule and official quote."
      },
      {
        "startSec": 373.06,
        "endSec": 381.88,
        "timeLabel": "06:13",
        "text": "Step through the Mermaid Execution Pipeline to trace the local data flow, or switch to Agent Spec to copy the entire handbook in Markdown"
      },
      {
        "startSec": 381.88,
        "endSec": 384.17,
        "timeLabel": "06:21",
        "text": "or JSON for AI coding agents."
      }
    ]
  },
  {
    "id": "15-outro",
    "label": "Summary & Get Started",
    "startSec": 385.27,
    "timeLabel": "06:25",
    "lines": [
      {
        "startSec": 385.63,
        "endSec": 396.59,
        "timeLabel": "06:25",
        "text": "Sixteen Search SEO checks, six Human Voice craft rules, local Chrome Built-in AI plus six cloud APIs, and 50 passing automated tests, all open"
      },
      {
        "startSec": 396.62,
        "endSec": 399.42,
        "timeLabel": "06:36",
        "text": "source under MIT with zero telemetry."
      },
      {
        "startSec": 399.51,
        "endSec": 406.48,
        "timeLabel": "06:39",
        "text": "Install SEO Quality and Anti-Slop Auditor, built by AliDevHub, and publish work that actually sounds human."
      }
    ]
  }
] as const;
