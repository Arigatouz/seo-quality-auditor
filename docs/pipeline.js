/**
 * Self-contained, zero-CDN, MV3-CSP & file:// compatible interactive Mermaid Mindmap
 * and Step-by-Step Pipeline Explorer for SEO Quality & Anti-Slop Auditor v1.1.0.
 */
(() => {
  const SVG_NS = 'http://www.w3.org/2000/svg';
  const STAGE_W = 1600;
  const STAGE_H = 960;
  const ROOT_X = 800;
  const ROOT_Y = 480;

  const STEPS = [
    {
      num: '01',
      id: 'step-trigger',
      shortTitle: 'Trigger & Tab',
      title: 'Trigger, Side Panel & Active Tab Context',
      timing: '~5ms IPC',
      color: '#00f3ff',
      lightColor: '#005f94',
      files: ['manifest.json', 'service-worker.js', 'sidepanel/sidepanel.js'],
      mx: 470,
      my: 145,
      leaves: [
        { label: 'Click Icon or Switch Tab', lx: 195, ly: 75 },
        { label: 'TAB_CONTEXT_CHANGED msg', lx: 185, ly: 135 },
        { label: 'executeScript() Injection', lx: 195, ly: 195 }
      ],
      flowActorFrom: 'Browser Tab / User',
      flowActorTo: 'service-worker.js → sidepanel.js',
      flowMsg: 'Opens MV3 Side Panel, validates http(s) URL, and injects content/page-extractor.js on demand.',
      summary:
        'When you click the extension icon (or switch tabs with Auto-audit enabled), the MV3 service worker wakes up, notifies the Side Panel, and prepares clean DOM extraction.',
      whatHappens: [
        'service-worker.js listens to chrome.tabs.onActivated and chrome.tabs.onUpdated and sends TAB_CONTEXT_CHANGED.',
        'sidepanel.js verifies the active tab is an inspectable http:// or https:// URL (never touching chrome:// pages).',
        'Clears stale highlights on tab change and injects content/page-extractor.js guarded by globalThis.__seoSlopAuditorInstalled.'
      ],
      payload: `{
  "type": "TAB_CONTEXT_CHANGED",
  "tabId": 412,
  "url": "https://example.com/post/chain-errors",
  "autoAudit": true
}`,
      stepMermaid: `mindmap
  root((Step 01 · Trigger))
    service-worker.js
      sidePanel.setPanelBehavior
      TAB_CONTEXT_CHANGED
    sidepanel.js
      isInspectableUrl guard
      chrome.scripting.executeScript`
    },
    {
      num: '02',
      id: 'step-extract',
      shortTitle: '1:1 Extraction',
      title: '1-for-1 Parity DOM & Static HTML Extraction',
      timing: '~40ms buffered',
      color: '#38bdf8',
      lightColor: '#0284c7',
      files: ['content/page-extractor.js', 'shared/site-scanner.js'],
      mx: 415,
      my: 355,
      leaves: [
        { label: 'Preserves <main><header><h1>', lx: 155, ly: 290 },
        { label: 'NgOptimizedImage[fill] + CWV', lx: 145, ly: 355 },
        { label: 'Tags data-seo-audit-id nodes', lx: 155, ly: 420 }
      ],
      flowActorFrom: 'content/page-extractor.js',
      flowActorTo: 'PageSnapshot Object',
      flowMsg: 'Extracts prose, code blocks, JSON-LD @graph, hreflang, buffered LCP/INP/CLS/TTFB & DOM auditIds.',
      summary:
        'Extracts a clean, UI-chrome-free PageSnapshot from the live DOM, kept in strict 1-for-1 parity with parseHtmlToSnapshot() so browser audits and CI/site scans produce identical scores.',
      whatHappens: [
        'Finds <article> or <main> (>10 words) and preserves hero <header><h1> while excluding nav, footer, aside, share badges (img.shields.io), brand lockups, and reaction widgets.',
        'Collects buffered PerformanceObserver telemetry for LCP, INP, CLS, and TTFB.',
        'Detects Angular NgOptimizedImage[fill] / Next.js fill containers so responsive images never get false missing width/height flags.',
        'Stamps inspectable paragraphs, headings, links, and images with data-seo-audit-id="seo-N" for 1-click Spotlight ↗.'
      ],
      payload: `{
  "mainContainerTag": "article",
  "allH1s": [{ "auditId": "seo-1", "text": "Chain Angular resources..." }],
  "mainProseWords": 642,
  "codeBlockCount": 5,
  "images": [{ "isFillMode": true, "hasDimensions": true }],
  "perfMetrics": { "lcpMs": 1420, "inpMs": 64, "cls": 0.004, "ttfbMs": 185 }
}`,
      stepMermaid: `mindmap
  root((Step 02 · Extraction))
    Live DOM Extractor
      Preserves hero header H1
      Buffered LCP INP CLS TTFB
      Stamps data-seo-audit-id
    1-for-1 Static HTML Parity
      Excludes shields.io & brand-lockup
      Detects NgOptimizedImage fill`
    },
    {
      num: '03',
      id: 'step-seo-engine',
      shortTitle: 'Search SEO (16)',
      title: 'Stage 1A: Search SEO & CWV Engine (0–100)',
      timing: '~3ms deterministic',
      color: '#05ffa1',
      lightColor: '#006b3a',
      files: ['shared/audit-engine.js', 'shared/google-docs.js'],
      mx: 425,
      my: 605,
      leaves: [
        { label: '4 Pillars · 16 Verified Rules', lx: 155, ly: 540 },
        { label: '@graph + @id Person/ProfilePage', lx: 145, ly: 605 },
        { label: '26 Verbatim Nov 2026 Quotes', lx: 155, ly: 670 }
      ],
      flowActorFrom: 'PageSnapshot',
      flowActorTo: 'shared/audit-engine.js',
      flowMsg: 'Computes 0–100 Search SEO score across 4 Pillars with structured { measured, expected, snippet, fix } proof.',
      summary:
        'Evaluates 16 rules mapped directly to live-verified Nov 2026 Google Search Central docs, Quality Rater Guidelines (§4.6.5/§4.6.6), and the Dec 2026 Core Update.',
      whatHappens: [
        'Infers page type (article, profile, index, or utility/legal page like /privacy) to calibrate thresholds with zero false positives.',
        'Resolves JSON-LD @graph + @id references, checks article#author-bp name purity, dateModified integrity, hreflang, and AI Overviews nosnippet blocks.',
        'Checks placeholder alt="image", affiliate rel="sponsored", 1-char hidden links, white-on-white contrast, and prompt-injection spam.',
        'Attaches verbatim Search Central quotes and exact #fragment URLs verified by evals/verify-google-docs.mjs.'
      ],
      payload: `{
  "pageType": "article",
  "overallScore": 96,
  "riskLevel": "low",
  "pillars": { "slop": 97, "eeat": 98, "metadata": 92, "cwv": 96 },
  "findings": [{
    "measured": "196 chars (SERP truncation > ~158 chars)",
    "expected": "70–160 chars (~920px desktop limit)",
    "fix": "Trim 40 character(s) in Workbench..."
  }]
}`,
      stepMermaid: `mindmap
  root((Step 03 · Search SEO))
    Pillar 1 Effort 35%
      Depth, Clichés, Cadence, Info Gain
    Pillar 2 E-E-A-T 25%
      @graph @id Person, Dates, Citations
    Pillar 3 Metadata 25%
      Title/H1, Alt="image", JSON-LD
    Pillar 4 CWV & Spam 15%
      LCP/INP/CLS, nosnippet, Prompt Injection`
    },
    {
      num: '04',
      id: 'step-voice-engine',
      shortTitle: 'Human Voice (6)',
      title: 'Stage 1B: Human Voice & Anti-Slop Craft Engine (0–100)',
      timing: '~2ms deterministic',
      color: '#ff00ff',
      lightColor: '#9d009d',
      files: ['shared/voice-engine.js'],
      mx: 480,
      my: 825,
      leaves: [
        { label: 'Auto Mode: Builder / Editorial / Ref', lx: 195, ly: 765 },
        { label: 'Outline & Brochure Slop Catcher', lx: 185, ly: 825 },
        { label: 'Lived Friction + [YOUR_TAKE]', lx: 200, ly: 885 }
      ],
      flowActorFrom: 'Prose + Headings + Code',
      flowActorTo: 'shared/voice-engine.js',
      flowMsg: 'Scores Human Voice (0–100) independently so brochure/textbook AI drafts (60) never hide behind clean SEO (96).',
      summary:
        'Runs 6 craft & reader-resonance rules so your blog never sounds like an AI textbook outline or vendor press release, while auto-relaxing narrative rules on code cheat-sheets.',
      whatHappens: [
        'Infers voice mode: builder-narrative on posts, reference-guide on code-heavy cheat-sheets (>=5 <pre> blocks), index, or profile.',
        'Flags Roman-numeral / colon-slogan headings ("I. Introduction: A New Dawn", "Final Thoughts") and intro throat-clearing.',
        'Contrasts press-release buzzwords ("Effortless Excellence", "paradigm shift") against real debugging friction (404, .cause, caveat, broke, avoid when).',
        'Generates concrete fluff cuts + 2–3 pointed Socratic [YOUR_TAKE] questions without inventing fake personal stories.'
      ],
      payload: `{
  "voiceScore": 60,
  "voiceTier": "slop",
  "voiceLabel": "Brochure / AI Textbook Tone",
  "mode": "builder-narrative",
  "failedRules": ["voice-outline-scaffolding (0)", "voice-brochure-vs-friction (22)"],
  "socraticQuestions": [
    "[YOUR_TAKE: What broke or surprised you first when testing this in Angular?]"
  ]
}`,
      stepMermaid: `mindmap
  root((Step 04 · Human Voice))
    6 Craft Rules
      Clichés & Antithesis
      Roman-Numeral Outline Scaffolding
      Brochure Hype vs Lived Friction
      Sentence Rhythm & Hooks
      Reader Reflection I/we + you
      Specificity vs Weasel Claims`
    },
    {
      num: '05',
      id: 'step-ui-spotlight',
      shortTitle: 'Dual UI & Spotlight',
      title: 'Dual Rings, Single-Element Spotlight ↗ & History Deltas',
      timing: 'Instant UI + RAF',
      color: '#ba84ff',
      lightColor: '#6b21d9',
      files: ['sidepanel/sidepanel.js', 'shared/history-store.js', 'content/page-extractor.js'],
      mx: 1130,
      my: 145,
      leaves: [
        { label: 'Dual SVG Rings + 4 Pillar Bars', lx: 1405, ly: 80 },
        { label: 'Spotlight ↗ Scroll & Badge', lx: 1415, ly: 145 },
        { label: 'Local +SEO / +Voice Deltas', lx: 1405, ly: 210 }
      ],
      flowActorFrom: 'Dual Audit Result',
      flowActorTo: 'Side Panel UI & Active Tab DOM',
      flowMsg: 'Renders side-by-side SEO & Voice rings, saves URL history snapshot, and spotlights exact DOM nodes.',
      summary:
        'Presents point-blank findings inside accessible tabs (hidden="until-found" + beforematch sync) and connects every DOM issue directly to the live webpage.',
      whatHappens: [
        'Animates Dual SVG score rings (Search SEO 0–100 + Human Voice 0–100) and 4 Pillar progress bars.',
        'Saves up to 10 snapshots per URL in chrome.storage.local and displays +SEO and +Voice delta badges since your previous run.',
        'Clicking Spotlight ↗ calls spotlightElement(auditId) via requestAnimationFrame, scrolling smoothly to that single element with a floating diagnostic pill.'
      ],
      payload: `{
  "url": "https://example.com/post/chain-errors",
  "seoDelta": +6,
  "voiceDelta": +37,
  "spotlightAction": {
    "auditId": "seo-4",
    "pill": "Outline heading 'I. Introduction': Replace with concrete problem"
  }
}`,
      stepMermaid: `mindmap
  root((Step 05 · Side Panel UI))
    Dual Scorecards
      Search SEO Ring 0-100
      Human Voice Ring 0-100
    Live Page Bridge
      Spotlight single element
      Batch Highlight all
    History Store
      +SEO & +Voice deltas`
    },
    {
      num: '06',
      id: 'step-ai-critic',
      shortTitle: 'AI Quote Verifier',
      title: 'Stage 2 (Optional): Quote-Verified AI Critic',
      timing: 'Local Chrome AI or API',
      color: '#fcee0a',
      lightColor: '#9a5b00',
      files: ['shared/ai-reviewer.js'],
      mx: 1185,
      my: 365,
      leaves: [
        { label: 'Chrome Built-in AI (0-Key Local)', lx: 1435, ly: 300 },
        { label: '6 BYO-Key Cloud Providers', lx: 1445, ly: 365 },
        { label: 'verifyFlagsAgainstSnapshot()', lx: 1435, ly: 430 }
      ],
      flowActorFrom: 'sidepanel.js (AI Review)',
      flowActorTo: 'shared/ai-reviewer.js',
      flowMsg: 'Runs local Gemini Nano or 6 cloud APIs and drops any flagged quote not found verbatim on the page.',
      summary:
        'Adds deeper semantic Information Gain and Voice Authenticity critique while making hallucinated LLM accusations impossible.',
      whatHappens: [
        'Supports zero-key Chrome Built-in AI (window.LanguageModel API, 100% on-device) plus Gemini, OpenAI, DeepSeek, Z.ai (GLM), Claude, and Opper AI.',
        'Extracts structured JSON (handling <think> blocks and reasoning_content cleanly).',
        'verifyFlagsAgainstSnapshot() checks every reported quote against normalized page text, silently dropping any non-verbatim quote and reporting droppedCount.'
      ],
      payload: `{
  "provider": "chrome-ai",
  "informationGainScore": 92,
  "voiceAuthenticityScore": 95,
  "verifiedFlags": [
    { "quote": "Effortless Excellence", "issue": "Brochure buzzword" }
  ],
  "droppedCount": 1
}`,
      stepMermaid: `mindmap
  root((Step 06 · AI Critic))
    Providers
      Chrome Built-in AI 0-Key Local
      Gemini · OpenAI · DeepSeek
      Z.ai GLM · Claude · Opper
    Hard Hallucination Gate
      verifyFlagsAgainstSnapshot
      Drops non-verbatim quotes`
    },
    {
      num: '07',
      id: 'step-workbench',
      shortTitle: '<5ms Workbench',
      title: 'Live <5ms Authoring Workbench & Socratic Humanizer',
      timing: '<5ms live keystroke',
      color: '#fb923c',
      lightColor: '#c2410c',
      files: ['shared/workbench.js', 'shared/voice-engine.js'],
      mx: 1175,
      my: 605,
      leaves: [
        { label: 'SERP Pixel Meter 600px / 920px', lx: 1435, ly: 540 },
        { label: '<5ms Draft Markdown Re-Scorer', lx: 1445, ly: 605 },
        { label: 'Exact <img> & JSON-LD Snippets', lx: 1435, ly: 670 }
      ],
      flowActorFrom: 'Author Edits in Workbench',
      flowActorTo: 'shared/workbench.js → auditPageSnapshot()',
      flowMsg: 'Re-computes SERP pixel fit, Dual SEO/Voice deltas, <img> natural dimensions, and clean JSON-LD live.',
      summary:
        'Lets you fix title/description pixel truncation, test rewritten Markdown paragraphs, and copy exact HTML/JSON-LD snippets before touching your CMS or repo.',
      whatHappens: [
        'estimateSerpMetrics() calculates proportional pixel width against Google desktop limits (~600px title, ~920px meta description).',
        'reScoreDraft() clones the current PageSnapshot, swaps in your edited Markdown headings/prose/code, and re-runs both engines in <5ms.',
        'buildImageFixSnippets() uses live DOM naturalWidth × naturalHeight (skipping NgOptimizedImage[fill]) and marks unknown text as [AUTHOR_TODO].'
      ],
      payload: `{
  "titlePx": 462,
  "descPx": 884,
  "descTruncates": false,
  "draftSeoScore": 96,
  "draftVoiceScore": 94,
  "voiceDelta": "+34 pts",
  "imgFix": "<img src=\\"...\\" width=\\"1280\\" height=\\"720\\" alt=\\"[AUTHOR_TODO]\\" />"
}`,
      stepMermaid: `mindmap
  root((Step 07 · Workbench))
    SERP Simulator
      600px Title meter
      920px Description meter
    Live Draft Re-Scorer
      Under 5ms SEO + Voice delta
    Code Generators
      naturalWidth x naturalHeight img
      Non-fabricated JSON-LD`
    },
    {
      num: '08',
      id: 'step-site-evals',
      shortTitle: 'Site Scan & Evals',
      title: 'Site-Wide Scanner, Backlog MD & 4-Layer Proof Evals',
      timing: '10 / 25 / All URLs',
      color: '#ff2a6d',
      lightColor: '#cc1144',
      files: ['shared/site-scanner.js', 'evals/run-blog-evals.mjs', 'evals/verify-google-docs.mjs'],
      mx: 1120,
      my: 825,
      leaves: [
        { label: 'CMS Batch Import Filter', lx: 1405, ly: 765 },
        { label: 'Link Gaps & Cannibalization', lx: 1415, ly: 825 },
        { label: '47+ Tests + Raw-HTML Proof Gate', lx: 1405, ly: 885 }
      ],
      flowActorFrom: '/feed.xml & /sitemap.xml',
      flowActorTo: 'Prioritized Backlog + CI Proof Gate',
      flowMsg: 'Audits whole domain weakest-first, filters historical migrations, and verifies every finding against raw HTML.',
      summary:
        'Scales from a single tab to your entire blog and portfolio, backed by a 4-layer CI suite that proves 0 unverified findings across 19 live URLs.',
      whatHappens: [
        'Discovers /feed.xml, /rss.xml, /atom.xml, /feed, robots.txt, or multi-child /sitemap.xml and distinguishes one-time CMS batch imports (identical-second 05:38:11Z timestamps) from scaled-content bursts.',
        'Audits 10, 25, or All URLs via a 5-worker same-origin pool sorted by min(SEO, Voice), finds missing internal cross-links & >=45% title cannibalization, and exports Markdown, CSV, or JSON backlogs.',
        'CI eval suite runs 47+ automated tests: unit & security checks, 5 golden fixtures, DOM/HTML parity gate, 19-URL raw-HTML proof assertions, and live Google Search Central quote verification.'
      ],
      payload: `{
  "urlsEvaluated": 19,
  "unverifiedFindings": 0,
  "cmsMigrationDetected": "2026-09-10 (05:38:11Z batch import, pass)",
  "googleDocsVerified": "26/26 URLs + #fragments + verbatim quotes",
  "automatedTests": "47+ passing"
}`,
      stepMermaid: `mindmap
  root((Step 08 · Site & Evals))
    Site-Wide Scanner
      CMS migration timestamp filter
      Internal link gaps & overlap
      Copy Site Fix Backlog MD
    4-Layer CI Proof Suite
      DOM vs HTML Parity Gate
      19-URL Raw-HTML Proof Check
      26 Live Google Docs Verifier`
    }
  ];

  // DOM References
  const stepperListEl = document.getElementById('stepper-list');
  const stepDetailEl = document.getElementById('step-detail');
  const mindmapViewport = document.getElementById('mindmap-viewport');
  const mindmapGrid = document.getElementById('mindmap-grid');
  const mindmapStage = document.getElementById('mindmap-stage');
  const mindmapSvg = document.getElementById('mindmap-svg');
  const flowchartSvg = document.getElementById('flowchart-svg');
  const sequenceStripEl = document.getElementById('sequence-strip');
  const canvasToolsEl = document.getElementById('canvas-tools');

  const btnPrev = document.getElementById('btn-prev');
  const btnPlay = document.getElementById('btn-play');
  const btnNext = document.getElementById('btn-next');
  const btnMotion = document.getElementById('btn-motion');
  const btnTheme = document.getElementById('btn-theme');
  const btnZoomIn = document.getElementById('btn-zoom-in');
  const btnZoomOut = document.getElementById('btn-zoom-out');
  const btnFit = document.getElementById('btn-fit');
  const zoomReadout = document.getElementById('zoom-readout');

  const panelsHost = document.getElementById('panels-host');
  const tabs = Array.from(document.querySelectorAll('[role="tab"]'));
  const panels = {
    mindmap: document.getElementById('panel-mindmap'),
    flowchart: document.getElementById('panel-flowchart'),
    mermaid: document.getElementById('panel-mermaid')
  };

  let activeStepIdx = 0;
  const visitedSteps = new Set([0]);
  let activeView = 'mindmap';
  let themeMode = 'auto';
  let motionRunning = !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  let playTimer = null;

  const panState = {
    x: 0,
    y: 0,
    scale: 0.86,
    dragging: false,
    startX: 0,
    startY: 0
  };

  document.documentElement.dataset.motion = motionRunning ? 'running' : 'paused';
  btnMotion.textContent = motionRunning ? 'Pause Pulse' : 'Play Pulse';

  function isDarkActive() {
    if (themeMode === 'dark') return true;
    if (themeMode === 'light') return false;
    return window.matchMedia('(prefers-color-scheme: dark)').matches;
  }

  function stepAccent(step) {
    return isDarkActive() ? step.color : step.lightColor;
  }

  function createSvgEl(tag, attrs = {}) {
    const el = document.createElementNS(SVG_NS, tag);
    for (const [k, v] of Object.entries(attrs)) {
      el.setAttribute(k, String(v));
    }
    return el;
  }

  function cubicCurve(x1, y1, x2, y2) {
    const dx = x2 - x1;
    const c1x = x1 + dx * 0.46;
    const c2x = x2 - dx * 0.42;
    return `M ${x1} ${y1} C ${c1x} ${y1}, ${c2x} ${y2}, ${x2} ${y2}`;
  }

  // ============================================================================
  // 1. Accessible Copy Button Logic (`copy-button` Modern Web Guidance compliant)
  // ============================================================================
  const copyTimers = new WeakMap();
  let lastCopyAnnouncement = '';

  function legacyClipboardCopy(text) {
    const previousFocus = document.activeElement;
    const field = Object.assign(document.createElement('textarea'), { value: text });
    field.setAttribute('readonly', '');
    field.style.cssText = 'position:fixed;inset-block-start:0;opacity:0';
    document.body.append(field);
    field.select();
    try {
      return document.execCommand('copy');
    } finally {
      field.remove();
      previousFocus?.focus({ preventScroll: true });
    }
  }

  function reportCopyStatus(button, ok) {
    const tip = button.nextElementSibling;
    clearTimeout(copyTimers.get(button));
    button.removeAttribute('data-copied');
    button.removeAttribute('data-failed');
    let message = ok ? 'Copied' : 'Copy failed';
    if (message === lastCopyAnnouncement) {
      message += '\u00A0';
    }
    lastCopyAnnouncement = message;
    if (tip) tip.textContent = '';
    void button.offsetWidth;
    button.setAttribute(ok ? 'data-copied' : 'data-failed', '');
    if (tip) {
      requestAnimationFrame(() => {
        tip.textContent = message;
      });
    }
    copyTimers.set(
      button,
      window.setTimeout(() => {
        button.removeAttribute('data-copied');
        button.removeAttribute('data-failed');
        if (tip) tip.textContent = '';
      }, 2000)
    );
  }

  async function executeCopy(button, target) {
    const text = target.matches('input, textarea') ? target.value : (target.innerText || target.textContent || '').trim();
    if (!text) return;
    try {
      if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
        await navigator.clipboard.writeText(text);
      } else if (!legacyClipboardCopy(text)) {
        throw new Error('Clipboard unavailable');
      }
      reportCopyStatus(button, true);
    } catch {
      if (legacyClipboardCopy(text)) {
        reportCopyStatus(button, true);
      } else {
        reportCopyStatus(button, false);
      }
    }
  }

  document.addEventListener(
    'command',
    (event) => {
      if (event.command && event.command.startsWith('--copy') && event.source && event.target) {
        void executeCopy(event.source, event.target);
      }
    },
    true
  );

  if (!('CommandEvent' in window)) {
    document.addEventListener('click', (event) => {
      if (event.defaultPrevented) return;
      const button = event.target.closest('button[command^="--copy"]');
      if (!button) return;
      const target = document.getElementById(button.getAttribute('commandfor') || '');
      if (target) void executeCopy(button, target);
    });
  }

  // ============================================================================
  // 2. Accessible Tabs + `hidden="until-found"` (`tabs` & `search-hidden-content`)
  // ============================================================================
  function selectView(nextView, moveFocus = false) {
    if (!panels[nextView]) return;
    activeView = nextView;
    canvasToolsEl.style.visibility = nextView === 'mindmap' ? 'visible' : 'hidden';

    for (const tab of tabs) {
      const isSelected = tab.dataset.view === nextView;
      tab.setAttribute('aria-selected', String(isSelected));
      tab.tabIndex = isSelected ? 0 : -1;
      if (isSelected && moveFocus) {
        tab.focus();
      }
    }

    for (const [viewKey, panelEl] of Object.entries(panels)) {
      if (viewKey === nextView) {
        panelEl.hidden = false;
        panelEl.tabIndex = 0;
      } else {
        panelEl.hidden = 'until-found';
        panelEl.removeAttribute('tabindex');
      }
    }

    if (nextView === 'mindmap') {
      requestAnimationFrame(() => fitMindmap(false));
    }
  }

  for (const tab of tabs) {
    tab.addEventListener('click', () => {
      selectView(tab.dataset.view, false);
    });
    tab.addEventListener('keydown', (e) => {
      const idx = tabs.indexOf(tab);
      if (e.key === 'ArrowRight') {
        e.preventDefault();
        selectView(tabs[(idx + 1) % tabs.length].dataset.view, true);
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        selectView(tabs[(idx - 1 + tabs.length) % tabs.length].dataset.view, true);
      } else if (e.key === 'Home') {
        e.preventDefault();
        selectView(tabs[0].dataset.view, true);
      } else if (e.key === 'End') {
        e.preventDefault();
        selectView(tabs[tabs.length - 1].dataset.view, true);
      }
    });
  }

  panelsHost.addEventListener('beforematch', (e) => {
    for (const [viewKey, panelEl] of Object.entries(panels)) {
      if (panelEl === e.target || panelEl.contains(e.target)) {
        selectView(viewKey, false);
        break;
      }
    }
  });

  if (!('onbeforematch' in HTMLElement.prototype)) {
    // Graceful progressive fallback: inactive panels stay hidden via boolean hidden
    for (const [viewKey, panelEl] of Object.entries(panels)) {
      if (viewKey !== activeView) panelEl.hidden = true;
    }
  }

  // ============================================================================
  // 3. Render 8-Step Stepper Bar
  // ============================================================================
  function renderStepper() {
    stepperListEl.replaceChildren();
    STEPS.forEach((step, idx) => {
      const li = document.createElement('li');
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `step-pill ${visitedSteps.has(idx) ? 'is-visited' : ''}`;
      btn.style.setProperty('--step-accent', stepAccent(step));
      if (idx === activeStepIdx) {
        btn.setAttribute('aria-current', 'step');
      }

      const numSpan = document.createElement('span');
      numSpan.className = 'step-num-badge';
      numSpan.textContent = step.num;

      const lblSpan = document.createElement('span');
      lblSpan.className = 'step-pill-label';
      lblSpan.textContent = step.shortTitle;

      btn.append(numSpan, lblSpan);
      btn.addEventListener('click', () => {
        stopAutoPlay();
        goToStep(idx, true);
      });
      li.appendChild(btn);
      stepperListEl.appendChild(li);
    });
  }

  // ============================================================================
  // 4. Render Interactive Mermaid Mindmap SVG (Panel 1)
  // ============================================================================
  function renderMindmapSvg() {
    const titleNode = mindmapSvg.querySelector('title');
    mindmapSvg.replaceChildren();
    if (titleNode) mindmapSvg.appendChild(titleNode);

    const edgesLayer = createSvgEl('g');
    const nodesLayer = createSvgEl('g');

    // Branches + Leaf Edges & Nodes
    STEPS.forEach((step, idx) => {
      const isCurrent = idx === activeStepIdx;
      const accent = stepAccent(step);

      const branchEdgeGroup = createSvgEl('g', {
        class: isCurrent ? 'is-active-branch' : ''
      });
      branchEdgeGroup.style.setProperty('--branch-color', accent);

      // Root -> Step curve
      const rootPathD = cubicCurve(ROOT_X, ROOT_Y, step.mx, step.my);
      branchEdgeGroup.append(
        createSvgEl('path', { class: 'mm-edge-track', d: rootPathD }),
        createSvgEl('path', { class: 'mm-edge-active', d: rootPathD })
      );

      // Step -> Leaves curves & pills
      for (const leaf of step.leaves) {
        const leafPathD = cubicCurve(step.mx, step.my, leaf.lx, leaf.ly);
        branchEdgeGroup.append(
          createSvgEl('path', { class: 'mm-edge-track', d: leafPathD }),
          createSvgEl('path', { class: 'mm-edge-active', d: leafPathD })
        );

        const leafW = 216;
        const leafH = 32;
        const leafG = createSvgEl('g', {
          class: `mm-leaf-group ${isCurrent ? 'is-current' : ''}`,
          transform: `translate(${leaf.lx - leafW / 2}, ${leaf.ly - leafH / 2})`
        });
        leafG.style.setProperty('--branch-color', accent);
        leafG.append(
          createSvgEl('rect', { class: 'mm-leaf-pill', width: leafW, height: leafH }),
          Object.assign(
            createSvgEl('text', {
              class: 'mm-leaf-text',
              x: leafW / 2,
              y: 20,
              'text-anchor': 'middle'
            }),
            { textContent: leaf.label }
          )
        );
        leafG.addEventListener('click', () => {
          stopAutoPlay();
          goToStep(idx, true);
        });
        nodesLayer.appendChild(leafG);
      }

      edgesLayer.appendChild(branchEdgeGroup);

      // Step Branch Card Node
      const boxW = 228;
      const boxH = 66;
      const nodeG = createSvgEl('g', {
        class: `mm-node-group ${isCurrent ? 'is-current' : ''}`,
        transform: `translate(${step.mx - boxW / 2}, ${step.my - boxH / 2})`,
        tabindex: '0',
        role: 'button',
        'aria-label': `Step ${step.num}: ${step.title}`
      });
      nodeG.style.setProperty('--branch-color', accent);

      const rect = createSvgEl('rect', { class: 'mm-node-box', width: boxW, height: boxH });
      const tagTxt = createSvgEl('text', { class: 'mm-step-tag', x: 12, y: 20 });
      tagTxt.textContent = `STEP ${step.num} · ${step.timing.toUpperCase()}`;

      const titleTxt = createSvgEl('text', { class: 'mm-title-text', x: 12, y: 40 });
      titleTxt.textContent = step.shortTitle;

      const subTxt = createSvgEl('text', { class: 'mm-sub-text', x: 12, y: 56 });
      subTxt.textContent = step.files[0];

      nodeG.append(rect, tagTxt, titleTxt, subTxt);
      nodeG.addEventListener('click', () => {
        stopAutoPlay();
        goToStep(idx, true);
      });
      nodeG.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          stopAutoPlay();
          goToStep(idx, true);
        }
      });
      nodesLayer.appendChild(nodeG);
    });

    // Center Root Mindmap Node (`root((Plugin v1.1.0))`)
    const rootG = createSvgEl('g', {
      transform: `translate(${ROOT_X}, ${ROOT_Y})`
    });
    rootG.append(
      createSvgEl('ellipse', { class: 'mm-root-circle', rx: 118, ry: 56 }),
      Object.assign(
        createSvgEl('text', { class: 'mm-step-tag', x: 0, y: -16, 'text-anchor': 'middle' }),
        { textContent: 'MERMAID MINDMAP ROOT' }
      ),
      Object.assign(
        createSvgEl('text', { class: 'mm-title-text', x: 0, y: 5, 'text-anchor': 'middle' }),
        { textContent: 'Anti-Slop Auditor v1.1' }
      ),
      Object.assign(
        createSvgEl('text', { class: 'mm-sub-text', x: 0, y: 24, 'text-anchor': 'middle' }),
        { textContent: `Active: Step ${STEPS[activeStepIdx].num} / 08` }
      )
    );
    nodesLayer.appendChild(rootG);

    mindmapSvg.append(edgesLayer, nodesLayer);
  }

  // ============================================================================
  // 5. Render Step-by-Step Mermaid Flowchart SVG (Panel 2)
  // ============================================================================
  function renderFlowchartSvg() {
    const titleNode = flowchartSvg.querySelector('title');
    flowchartSvg.replaceChildren();
    if (titleNode) flowchartSvg.appendChild(titleNode);

    const FLOW_POS = [
      { x: 135, y: 155 }, // 01 Trigger
      { x: 405, y: 155 }, // 02 Extraction
      { x: 695, y: 85 },  // 03 Google SEO
      { x: 695, y: 235 }, // 04 Human Voice
      { x: 995, y: 155 }, // 05 Dual UI & Spotlight
      { x: 995, y: 385 }, // 06 AI Critic
      { x: 695, y: 515 }, // 07 Workbench
      { x: 405, y: 515 }  // 08 Site Scan & Evals
    ];

    const FLOW_LINKS = [
      [0, 1],
      [1, 2],
      [1, 3],
      [2, 4],
      [3, 4],
      [4, 5],
      [4, 6],
      [6, 4],
      [1, 7]
    ];

    const defs = createSvgEl('defs');
    const marker = createSvgEl('marker', {
      id: 'flow-arrow',
      viewBox: '0 0 10 10',
      refX: '9',
      refY: '5',
      markerWidth: '6',
      markerHeight: '6',
      orient: 'auto-start-reverse'
    });
    marker.appendChild(createSvgEl('path', { d: 'M 0 1 L 10 5 L 0 9 z', fill: 'currentColor' }));
    defs.appendChild(marker);
    flowchartSvg.appendChild(defs);

    const edgesG = createSvgEl('g');
    for (const [fromIdx, toIdx] of FLOW_LINKS) {
      const p1 = FLOW_POS[fromIdx];
      const p2 = FLOW_POS[toIdx];
      const d = cubicCurve(p1.x, p1.y, p2.x, p2.y);
      const involvesActive = fromIdx === activeStepIdx || toIdx === activeStepIdx;
      const accent = stepAccent(STEPS[activeStepIdx]);

      const g = createSvgEl('g', { class: involvesActive ? 'is-active-branch' : '' });
      g.style.setProperty('--branch-color', accent);
      g.append(
        createSvgEl('path', { class: 'mm-edge-track', d }),
        createSvgEl('path', { class: 'mm-edge-active', d })
      );
      edgesG.appendChild(g);
    }
    flowchartSvg.appendChild(edgesG);

    const nodesG = createSvgEl('g');
    STEPS.forEach((step, idx) => {
      const pos = FLOW_POS[idx];
      const w = 224;
      const h = 76;
      const isCurrent = idx === activeStepIdx;
      const accent = stepAccent(step);

      const g = createSvgEl('g', {
        class: `mm-node-group ${isCurrent ? 'is-current' : ''}`,
        transform: `translate(${pos.x - w / 2}, ${pos.y - h / 2})`
      });
      g.style.setProperty('--branch-color', accent);
      g.append(
        createSvgEl('rect', { class: 'mm-node-box', width: w, height: h }),
        Object.assign(createSvgEl('text', { class: 'mm-step-tag', x: 12, y: 22 }), {
          textContent: `STEP ${step.num} · ${step.timing}`
        }),
        Object.assign(createSvgEl('text', { class: 'mm-title-text', x: 12, y: 44 }), {
          textContent: step.shortTitle
        }),
        Object.assign(createSvgEl('text', { class: 'mm-sub-text', x: 12, y: 62 }), {
          textContent: step.files[0]
        })
      );
      g.addEventListener('click', () => {
        stopAutoPlay();
        goToStep(idx, false);
      });
      nodesG.appendChild(g);
    });
    flowchartSvg.appendChild(nodesG);

    // Update live sequence callout below flowchart
    const cur = STEPS[activeStepIdx];
    sequenceStripEl.replaceChildren();
    const row = document.createElement('div');
    row.className = 'seq-row';
    const fromSpan = document.createElement('span');
    fromSpan.className = 'seq-actor';
    fromSpan.textContent = cur.flowActorFrom;
    const arrowSpan = document.createElement('span');
    arrowSpan.className = 'seq-arrow';
    arrowSpan.textContent = `──[ Step ${cur.num} ]──▶`;
    const toSpan = document.createElement('span');
    toSpan.className = 'seq-actor';
    toSpan.textContent = cur.flowActorTo;
    const descP = document.createElement('p');
    descP.style.margin = '8px 0 0';
    descP.textContent = cur.flowMsg;
    row.append(fromSpan, arrowSpan, toSpan);
    sequenceStripEl.append(row, descP);
  }

  // ============================================================================
  // 6. Render Right-Hand Step Inspector
  // ============================================================================
  function renderInspector() {
    const step = STEPS[activeStepIdx];
    stepDetailEl.replaceChildren();

    const top = document.createElement('div');
    top.className = 'insp-top';
    const badge = document.createElement('span');
    badge.className = 'insp-step-badge';
    badge.textContent = `STEP ${step.num} OF 08`;
    const lat = document.createElement('span');
    lat.className = 'insp-latency';
    lat.textContent = step.timing;
    top.append(badge, lat);

    const h2 = document.createElement('h2');
    h2.className = 'insp-title';
    h2.textContent = step.title;

    const sum = document.createElement('p');
    sum.className = 'insp-summary';
    sum.textContent = step.summary;

    const filesWrap = document.createElement('div');
    filesWrap.className = 'insp-files';
    for (const file of step.files) {
      const chip = document.createElement('code');
      chip.className = 'file-chip';
      chip.textContent = file;
      filesWrap.appendChild(chip);
    }

    const whatHead = document.createElement('h3');
    whatHead.className = 'insp-section-title';
    whatHead.textContent = 'What Happens Inside This Step';

    const ul = document.createElement('ul');
    ul.className = 'insp-bullets';
    for (const item of step.whatHappens) {
      const li = document.createElement('li');
      li.textContent = item;
      ul.appendChild(li);
    }

    const payHead = document.createElement('h3');
    payHead.className = 'insp-section-title';
    payHead.textContent = 'Live Data / Payload Snapshot';

    const payPre = document.createElement('pre');
    payPre.className = 'payload-box';
    payPre.tabIndex = 0;
    payPre.textContent = step.payload;

    const mmdHeadRow = document.createElement('div');
    mmdHeadRow.className = 'step-mmd-head';
    const mmdTitle = document.createElement('h3');
    mmdTitle.className = 'insp-section-title';
    mmdTitle.style.borderBottom = 'none';
    mmdTitle.textContent = `Step ${step.num} Mermaid Sub-Mindmap`;

    const copyWrap = document.createElement('span');
    copyWrap.className = 'copy-wrap';
    const copyBtn = document.createElement('button');
    copyBtn.type = 'button';
    copyBtn.className = 'copy-button';
    copyBtn.setAttribute('command', '--copy');
    copyBtn.setAttribute('commandfor', 'insp-step-mmd-code');
    const iconSpan = document.createElement('span');
    iconSpan.className = 'copy-icon';
    iconSpan.setAttribute('aria-hidden', 'true');
    const txtSpan = document.createElement('span');
    txtSpan.textContent = 'Copy Step Mermaid';
    copyBtn.append(iconSpan, txtSpan);
    const tipSpan = document.createElement('span');
    tipSpan.className = 'copy-tip';
    tipSpan.setAttribute('role', 'status');
    copyWrap.append(copyBtn, tipSpan);
    mmdHeadRow.append(mmdTitle, copyWrap);

    const mmdPre = document.createElement('pre');
    mmdPre.className = 'payload-box';
    mmdPre.tabIndex = 0;
    const mmdCode = document.createElement('code');
    mmdCode.id = 'insp-step-mmd-code';
    mmdCode.textContent = step.stepMermaid;
    mmdPre.appendChild(mmdCode);

    stepDetailEl.append(top, h2, sum, filesWrap, whatHead, ul, payHead, payPre, mmdHeadRow, mmdPre);
  }

  // ============================================================================
  // 7. Pan, Zoom & Step Navigation
  // ============================================================================
  function applyStageTransform(smooth = false) {
    mindmapStage.classList.toggle('is-smooth', smooth);
    mindmapStage.style.transform = `translate(${panState.x}px, ${panState.y}px) scale(${panState.scale})`;
    mindmapGrid.style.backgroundPosition = `${panState.x}px ${panState.y}px`;
    zoomReadout.textContent = `${Math.round(panState.scale * 100)}%`;
  }

  let lastFitScale = 0.86;

  function fitMindmap(smooth = true) {
    const rect = mindmapViewport.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const sx = (rect.width - 52) / STAGE_W;
    const sy = (rect.height - 76) / STAGE_H;
    panState.scale = Math.max(0.36, Math.min(1.06, Math.min(sx, sy)));
    lastFitScale = panState.scale;
    panState.x = (rect.width - STAGE_W * panState.scale) / 2;
    panState.y = Math.max(10, (rect.height - 28 - STAGE_H * panState.scale) / 2);
    applyStageTransform(smooth);
  }

  function focusBranchSlightly(step, smooth = true) {
    // At fit zoom all 8 branches & leaf pills are already in frame, so do not pan edges off-screen.
    if (panState.scale <= lastFitScale * 1.08) return;
    const rect = mindmapViewport.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const focusX = ROOT_X * 0.62 + step.mx * 0.38;
    const focusY = ROOT_Y * 0.62 + step.my * 0.38;
    panState.x = rect.width / 2 - focusX * panState.scale;
    panState.y = rect.height / 2 - focusY * panState.scale;
    applyStageTransform(smooth);
  }

  function goToStep(idx, panCanvas = false) {
    activeStepIdx = (idx + STEPS.length) % STEPS.length;
    visitedSteps.add(activeStepIdx);
    history.replaceState(null, '', `#${STEPS[activeStepIdx].id}`);
    renderStepper();
    renderMindmapSvg();
    renderFlowchartSvg();
    renderInspector();
    if (panCanvas && activeView === 'mindmap') {
      focusBranchSlightly(STEPS[activeStepIdx], true);
    }
    const activePill = stepperListEl.querySelector('[aria-current="step"]');
    activePill?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  }

  function stopAutoPlay() {
    if (playTimer) {
      window.clearInterval(playTimer);
      playTimer = null;
    }
    btnPlay.setAttribute('aria-pressed', 'false');
    btnPlay.textContent = 'Auto-Play ▶';
  }

  function toggleAutoPlay() {
    if (playTimer) {
      stopAutoPlay();
      return;
    }
    btnPlay.setAttribute('aria-pressed', 'true');
    btnPlay.textContent = 'Pause ■';
    playTimer = window.setInterval(() => {
      goToStep((activeStepIdx + 1) % STEPS.length, true);
    }, 3600);
  }

  btnPrev.addEventListener('click', () => {
    stopAutoPlay();
    goToStep(activeStepIdx - 1, true);
  });

  btnNext.addEventListener('click', () => {
    stopAutoPlay();
    goToStep(activeStepIdx + 1, true);
  });

  btnPlay.addEventListener('click', toggleAutoPlay);

  btnMotion.addEventListener('click', () => {
    motionRunning = !motionRunning;
    document.documentElement.dataset.motion = motionRunning ? 'running' : 'paused';
    btnMotion.textContent = motionRunning ? 'Pause Pulse' : 'Play Pulse';
  });

  const THEMES = ['auto', 'dark', 'light'];
  btnTheme.addEventListener('click', () => {
    themeMode = THEMES[(THEMES.indexOf(themeMode) + 1) % THEMES.length];
    document.documentElement.dataset.theme = themeMode;
    btnTheme.textContent = `Theme: ${themeMode[0].toUpperCase()}${themeMode.slice(1)}`;
    renderStepper();
    renderMindmapSvg();
    renderFlowchartSvg();
  });

  // Keyboard left/right arrow step shortcuts when not typing or inside tablist
  document.addEventListener('keydown', (e) => {
    if (e.target.closest('[role="tablist"], input, textarea, select')) return;
    if (e.key === 'ArrowRight') {
      stopAutoPlay();
      goToStep(activeStepIdx + 1, true);
    } else if (e.key === 'ArrowLeft') {
      stopAutoPlay();
      goToStep(activeStepIdx - 1, true);
    }
  });

  // Mindmap Canvas Drag & Wheel Zoom
  mindmapViewport.addEventListener('pointerdown', (e) => {
    if (e.target.closest('.mm-node-group, .mm-leaf-group')) return;
    stopAutoPlay();
    panState.dragging = true;
    panState.startX = e.clientX - panState.x;
    panState.startY = e.clientY - panState.y;
    mindmapViewport.classList.add('is-panning');
    mindmapViewport.setPointerCapture(e.pointerId);
  });

  mindmapViewport.addEventListener('pointermove', (e) => {
    if (!panState.dragging) return;
    panState.x = e.clientX - panState.startX;
    panState.y = e.clientY - panState.startY;
    applyStageTransform(false);
  });

  mindmapViewport.addEventListener('pointerup', (e) => {
    if (!panState.dragging) return;
    panState.dragging = false;
    mindmapViewport.classList.remove('is-panning');
    try {
      mindmapViewport.releasePointerCapture(e.pointerId);
    } catch {
      // Ignore
    }
  });

  mindmapViewport.addEventListener(
    'wheel',
    (e) => {
      e.preventDefault();
      stopAutoPlay();
      const rect = mindmapViewport.getBoundingClientRect();
      const mx = e.clientX - rect.left;
      const my = e.clientY - rect.top;
      const factor = e.deltaY < 0 ? 1.08 : 0.92;
      const nextScale = Math.max(0.4, Math.min(1.65, panState.scale * factor));
      panState.x = mx - ((mx - panState.x) / panState.scale) * nextScale;
      panState.y = my - ((my - panState.y) / panState.scale) * nextScale;
      panState.scale = nextScale;
      applyStageTransform(false);
    },
    { passive: false }
  );

  btnZoomIn.addEventListener('click', () => {
    panState.scale = Math.min(1.65, panState.scale + 0.12);
    applyStageTransform(true);
  });

  btnZoomOut.addEventListener('click', () => {
    panState.scale = Math.max(0.4, panState.scale - 0.12);
    applyStageTransform(true);
  });

  btnFit.addEventListener('click', () => {
    stopAutoPlay();
    fitMindmap(true);
  });

  window.addEventListener('resize', () => {
    if (activeView === 'mindmap') fitMindmap(false);
  });

  // Optional query params (?theme=dark|light)
  const qTheme = new URLSearchParams(location.search).get('theme');
  if (qTheme === 'dark' || qTheme === 'light' || qTheme === 'auto') {
    themeMode = qTheme;
    document.documentElement.dataset.theme = themeMode;
    btnTheme.textContent = `Theme: ${themeMode[0].toUpperCase()}${themeMode.slice(1)}`;
  }

  // Deep-link initial #step-... hash support
  let initialHash = '';
  try {
    initialHash = decodeURIComponent(location.hash.replace(/^#/, ''));
  } catch {
    initialHash = location.hash.replace(/^#/, '');
  }
  const foundIdx = STEPS.findIndex((s) => s.id === initialHash);
  if (foundIdx >= 0) activeStepIdx = foundIdx;

  renderStepper();
  renderMindmapSvg();
  renderFlowchartSvg();
  renderInspector();
  requestAnimationFrame(() => fitMindmap(false));
})();
