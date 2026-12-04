import { AI_PROVIDERS } from '../shared/ai-reviewer.js';
import { auditPageSnapshot, buildEnhancementPrompt } from '../shared/audit-engine.js';
import { buildSocraticHumanizerPrompt } from '../shared/voice-engine.js';
import { estimateSerpMetrics } from '../shared/workbench.js';
import { GOOGLE_DOCS } from '../shared/google-docs.js';

export const FEATURES = [
  {
    id: 'page-audit',
    index: '01',
    category: 'audit',
    categoryLabel: 'SEO, Voice & Workbench',
    where: 'Top Bar → Audit · SEO / Issues / Voice tabs',
    title: 'Dual Scorecards: Search SEO (16) + Human Voice (6)',
    tagline: 'Side-by-side 0–100 Search SEO & Human Voice rings, 4 Pillar bars, and strict proof-backed findings.',
    steps: [
      'Navigate to any blog post, portfolio page, or documentation page in Chrome.',
      'Open the Side Panel and click Audit (or enable Auto-audit in Settings).',
      'Inspect both rings side-by-side: Search SEO & Quality (16 rules across 4 Pillars) and Human Voice & Anti-Slop (6 craft, friction, and reader-resonance rules).',
      'Switch between SEO (16), Issues (N), and Voice (N) to inspect exact { measured, expected, snippet, fix } findings and verbatim Nov 2026 Google Search Central quotes.'
    ],
    proTip: 'Encyclopedic AI drafts often score ~96 on technical SEO tags while dropping to ~60 on Human Voice. Dual Scorecards expose that gap immediately.',
    demoType: 'scorecard'
  },
  {
    id: 'human-voice-detector',
    index: '02',
    category: 'audit',
    categoryLabel: 'SEO, Voice & Workbench',
    where: 'Tab → Voice · Settings (⚙) → Voice Calibration Profile',
    title: '6-Rule Human Voice & Anti-Slop Detector',
    tagline: 'Catches Roman-numeral textbook outlines, press-release buzzwords, flat cadence, and missing lived builder friction.',
    steps: [
      'Click the Voice tab after running an audit to inspect all 6 craft rules: Cliché/Antithesis, Outline Scaffolding, Brochure vs Friction, Rhythm & Hooks, Reader Reflection, and Specificity.',
      'Check the detected Voice Mode badge at the top (Direct Builder Voice on articles, or auto-relaxed Reference Cheat-Sheet / ProfilePage mode).',
      'Override the Voice Calibration Profile in Settings (⚙) anytime between Auto-Detect, Direct Builder Voice (Strict), or Technical Reference / Cheat-Sheet.'
    ],
    proTip: 'Code-dense command guides (e.g. ≥5 code blocks and ≥35% code share) automatically relax storytelling rules so cheat-sheets never get false warnings.',
    demoType: 'voice-detector'
  },
  {
    id: 'authoring-workbench',
    index: '03',
    category: 'audit',
    categoryLabel: 'SEO, Voice & Workbench',
    where: 'Tab → Workbench',
    title: 'Authoring Workbench: SERP Pixel Meter & <5ms Live Re-Scorer',
    tagline: 'Preview desktop pixel truncation (600px / 920px), edit draft Markdown with live Dual-Score deltas, and copy exact HTML/JSON-LD fixes.',
    steps: [
      'Switch to the Workbench tab after auditing a page, and your current <title>, <h1>, meta description, and Markdown prose auto-populate.',
      'Edit Title, H1, Meta Description, or Draft Body to watch the Google SERP pixel meter and live SEO / Voice deltas update in under 5ms.',
      'Scroll down to copy exact <img width="..." height="..."> snippets (measured from live DOM naturalWidth × naturalHeight while skipping Angular NgOptimizedImage[fill]) and non-fabricated JSON-LD.'
    ],
    proTip: 'Google truncates SERP snippets by pixel width (~600px title, ~920px description), not character count. Workbench checks exact proportional pixel width.',
    demoType: 'workbench'
  },
  {
    id: 'on-page-highlighter',
    index: '04',
    category: 'audit',
    categoryLabel: 'SEO, Voice & Workbench',
    where: 'Finding Row → Spotlight ↗ · Check Card → Highlight all',
    title: 'Single-Element Spotlight ↗ & Batch Highlighter',
    tagline: 'Jump straight to any flagged sentence, textbook heading, or broken image with an inline diagnostic pill.',
    steps: [
      'Expand any SEO or Voice check card to view its structured findings.',
      'Click Spotlight ↗ on a single finding to scroll directly to that exact paragraph, heading, link, or image with a floating diagnostic note.',
      'Or click Highlight all (N) to outline every matching element on the live tab in non-blocking batches, and Clear highlights when finished.'
    ],
    proTip: 'Angular NgOptimizedImage[fill], brand lockups, and img.shields.io share badges are automatically excluded so you never get false CLS/dimension highlights.',
    demoType: 'highlighter'
  },
  {
    id: 'enhancement-prompts',
    index: '05',
    category: 'prompts-ai',
    categoryLabel: 'Socratic Prompts & AI',
    where: 'Voice Tab → Copy [YOUR_TAKE] Prompt · Toolbar → Copy Fix Prompt',
    title: 'Fluff-Cut & Socratic [YOUR_TAKE] Humanizer Prompts',
    tagline: 'Strip brochure bloat directly and answer 2–3 pointed builder reflection questions instead of generating fake AI feelings.',
    steps: [
      'Open the Voice tab to inspect Immediate Brochure / Outline Fluff to Cut and tailored Socratic Reflection Questions.',
      'Click Copy [YOUR_TAKE] Prompt to copy a humanizer prompt that cuts textbook scaffolding and leaves [YOUR_TAKE: ...] slots for your real trade-offs.',
      'Or click Copy Fix Prompt on any SEO card (or Toolbar) to copy an issue-specific prompt with verbatim Google Search Central quotes and [AUTHOR_TODO] guardrails.'
    ],
    proTip: 'Never let an LLM invent fake war stories. Answering two [YOUR_TAKE] slots in your own words adds real reader resonance while keeping your short-sentence cadence.',
    demoType: 'prompts'
  },
  {
    id: 'ai-semantic-reviewer',
    index: '06',
    category: 'prompts-ai',
    categoryLabel: 'Socratic Prompts & AI',
    where: 'Settings (⚙) → Quote-Verified AI Critic · Toolbar → AI Review',
    title: 'Quote-Verified AI Critic (Local Chrome AI + 6 Cloud APIs)',
    tagline: 'Run Information Gain & Voice Authenticity critiques locally via Chrome Built-in AI (zero key) or 6 BYO-key providers, with zero hallucinated quotes.',
    steps: [
      'Open Settings (⚙) and choose Chrome Built-in AI (local LanguageModel API, no API key or cloud calls) or Gemini, OpenAI, DeepSeek, Z.ai (GLM), Claude, or Opper AI.',
      'Click Test Connection to verify readiness and measure latency, then click Save Settings.',
      'Click AI Review in the toolbar to get Information Gain (0–100), Voice Authenticity (0–100), verbatim-verified slop quotes, and Socratic [YOUR_TAKE] questions.'
    ],
    proTip: 'verifyFlagsAgainstSnapshot() automatically drops any AI-reported slop quote that is not a verbatim substring of your extracted page.',
    demoType: 'providers'
  },
  {
    id: 'site-feed-scanner',
    index: '07',
    category: 'site-history',
    categoryLabel: 'Site Scan & History',
    where: 'Tab → Site & Links → Scan Feed',
    title: 'Site-Wide Feed & Sitemap Scanner (Migration-Aware)',
    tagline: 'Scan /feed.xml, /rss.xml, or /sitemap.xml to catch scaled-content spikes while recognizing one-time CMS batch imports.',
    steps: [
      'Open any page on your domain and switch to the Site & Links tab.',
      'Click Scan Feed to inspect your origin\'s RSS, Atom, or XML sitemap automatically.',
      'Review daily publishing cadence, duplicate or templated title clusters, and CMS migration notes (e.g. identical-second Medium/HackMD import timestamps).'
    ],
    proTip: 'Localized legal/utility routes (such as /privacy and /ar/privacy) and one-time batch import timestamps (e.g. 05:38:11Z) are recognized cleanly with zero false spam alerts.',
    demoType: 'feed-scan'
  },
  {
    id: 'deep-audit-posts',
    index: '08',
    category: 'site-history',
    categoryLabel: 'Site Scan & History',
    where: 'Tab → Site & Links → Deep Audit (10 / 25 / All) & Export Backlog',
    title: 'Multi-Post Deep Audit & Markdown/CSV/JSON Backlog Export',
    tagline: 'Score 10, 25, or All site URLs on both Search SEO and Human Voice, sorted weakest-first, and export Markdown, CSV, or JSON backlogs.',
    steps: [
      'Open the Site & Links tab and select 10 Posts, 25 Posts, or All Posts in the batch selector.',
      'Click Deep Audit to fetch each URL via a 5-worker same-origin pool and run the 1-for-1 static HTML parity engine for both SEO and Human Voice scores.',
      'Export a prioritized Markdown checklist, formula-safe CSV spreadsheet, or structured JSON backlog of every failing/warning post and its exact fixes.'
    ],
    proTip: 'Sorting weakest-first across both SEO and Voice immediately shows which older blog posts sound like AI brochure copy or miss alt/dimension attributes.',
    demoType: 'deep-audit'
  },
  {
    id: 'internal-links',
    index: '09',
    category: 'site-history',
    categoryLabel: 'Site Scan & History',
    where: 'Tab → Site & Links (auto-runs with Deep Audit)',
    title: 'Internal Link Gaps & Cannibalization',
    tagline: 'Discover related posts you forgot to cross-link and spot overlapping titles competing for the same query.',
    steps: [
      'Run Deep Audit from the Site & Links tab.',
      'Scroll to the Internal Linking & Cannibalization cards rendered right below the multi-post score table.',
      'Add suggested internal links between topically related articles and merge or differentiate pairs flagged with ≥45% title overlap.'
    ],
    proTip: 'Linking older deep-dive guides from newer release posts lifts crawl discovery and reader session depth without adding filler.',
    demoType: 'internal-links'
  },
  {
    id: 'score-history',
    index: '10',
    category: 'site-history',
    categoryLabel: 'Site Scan & History',
    where: 'Tab → History · Dual Scorecard Delta Pills · Clear & Re-audit',
    title: 'Dual SEO & Voice History + Clean Re-Audit',
    tagline: 'Track up to 10 local snapshots per URL with separate +SEO and +Voice score deltas.',
    steps: [
      'Audit a draft or live post once to record baseline Search SEO and Human Voice scores in chrome.storage.local.',
      'Apply edits and click Re-audit to inspect both delta pills (e.g. +14 SEO, +35 Voice) beside the Dual Scorecard rings.',
      'Use Clear Audit to reset the view or Clear & Re-audit to wipe prior snapshots for the current URL and capture a fresh baseline.'
    ],
    proTip: 'All history stays 100% local in Chrome storage, which makes it easy to prove before/after editorial gains on client or personal posts.',
    demoType: 'history'
  },
  {
    id: 'cwv-inspector',
    index: '11',
    category: 'audit',
    categoryLabel: 'SEO, Voice & Workbench',
    where: 'SEO Tab → Core Web Vitals & Page Experience',
    title: 'Core Web Vitals (LCP, INP, CLS, TTFB) & Technical UX',
    tagline: 'Reads live buffered LCP, INP, CLS, and TTFB telemetry and checks <img> dimensions with Angular NgOptimizedImage[fill] awareness.',
    steps: [
      'Load your page, interact briefly if testing responsiveness (INP), and click Audit.',
      'Expand Core Web Vitals & Page Experience to inspect measured LCP (≤2.5s), INP (≤200ms), CLS (≤0.1), and TTFB (≤800ms).',
      'Use Spotlight ↗ to inspect non-fill images missing width/height or above-the-fold hero images misusing loading="lazy".'
    ],
    proTip: 'Responsive fill images (fill="", data-nimg="fill") are automatically recognized so Angular NgOptimizedImage containers never get invalid width/height advice.',
    demoType: 'cwv'
  },
  {
    id: 'export-automation',
    index: '12',
    category: 'setup-docs',
    categoryLabel: 'Export & 2026 Docs',
    where: 'Toolbar → Copy MD Report / Theme / Guide ? · Tab → 2026 Docs',
    title: 'Markdown Export, Auto-Audit, Themes & Verified 2026 Docs',
    tagline: 'Export full Dual-Score Markdown reports, toggle Auto/Dark/Light themes, and browse 26 verbatim-verified Google docs + Dec 2026 Core Update.',
    steps: [
      'Click Copy MD Report in the toolbar to copy a complete Markdown report with Dual SEO/Voice scores, findings, and Socratic prompts.',
      'Use Theme: Auto in the toolbar (or Settings ⚙) to switch between Auto, Dark (Neon-Noir), and High-Contrast Light, or enable Auto-audit on tab switch.',
      'Open the 2026 Docs tab for live-verified Search Status Dashboard rollouts (led by the Dec 2026 Core Update started Nov 24, 2026) or click Guide ? for the interactive Mindmap.'
    ],
    proTip: 'Every SEO and Voice check card includes a Mindmap ↗ deep link that pans straight to that exact rule node on docs/guide.html.',
    demoType: 'export'
  }
];

function createEl(tag, className, text = '') {
  const el = document.createElement(tag);
  if (className) el.className = className;
  if (text !== '') el.textContent = text;
  return el;
}

async function copyTextWithFeedback(text, button, defaultLabel) {
  try {
    await navigator.clipboard.writeText(text);
    button.textContent = 'Copied!';
  } catch {
    button.textContent = 'Copy blocked';
  }
  window.setTimeout(() => {
    button.textContent = defaultLabel;
  }, 1500);
}

function buildScorecardDemo() {
  const wrap = createEl('div');
  const toolbar = createEl('div', 'sandbox-toolbar');
  const out = createEl('div', 'sandbox-output');

  const PRESETS = [
    {
      id: 'builder',
      label: 'Builder Post (96 / 97)',
      seoScore: 96,
      voiceScore: 97,
      badgeClass: 'badge badge-pass',
      badgeText: 'Low Risk · Authentic Builder Voice',
      summary: 'Grounded Angular post with real .cause debugging, Person @id JSON-LD, and crisp short-sentence rhythm.',
      checks: [
        { name: 'Search SEO & Quality', status: 'pass', note: '96/100 · Verified schema, CWV & citations' },
        { name: 'Human Voice & Anti-Slop', status: 'pass', note: '97/100 · Real 404 friction + reader reflection' }
      ]
    },
    {
      id: 'brochure',
      label: 'AI Brochure (96 / 60)',
      seoScore: 96,
      voiceScore: 60,
      badgeClass: 'badge badge-warn',
      badgeText: 'SEO Clean · Heavy Brochure / Outline Slop',
      summary: 'Metadata and JSON-LD pass, but Voice catches 9 Roman-numeral headings ("A New Dawn") and 0 lived trade-offs.',
      checks: [
        { name: 'Outline Scaffolding', status: 'fail', note: '9 textbook/Roman-numeral headings flagged' },
        { name: 'Brochure vs Friction', status: 'fail', note: '3 press-release hype phrases, 0 friction cues' }
      ]
    },
    {
      id: 'high',
      label: 'High Risk (48 / 42)',
      seoScore: 48,
      voiceScore: 42,
      badgeClass: 'badge badge-fail',
      badgeText: 'High Derank Risk · Synthetic Filler',
      summary: 'Thin cliché-heavy prose, generic "Admin" byline, missing meta description, and un-dimensioned images.',
      checks: [
        { name: 'Author Identity', status: 'fail', note: 'Generic "Admin" byline with no Person schema' },
        { name: 'AI Filler & Clichés', status: 'fail', note: '4 clichés + mechanical antithesis in intro' }
      ]
    }
  ];

  let activePreset = PRESETS[0];

  const render = () => {
    out.replaceChildren();
    const row = createEl('div', 'demo-score-row');
    const seoRing = createEl('div', 'demo-ring', `${activePreset.seoScore}`);
    seoRing.title = 'Search SEO & Quality (0–100)';
    const voiceRing = createEl('div', 'demo-ring', `${activePreset.voiceScore}`);
    voiceRing.title = 'Human Voice & Anti-Slop (0–100)';
    const right = createEl('div');
    const badge = createEl('span', activePreset.badgeClass, activePreset.badgeText);
    const p = createEl('p', '', `SEO ${activePreset.seoScore}/100 · Voice ${activePreset.voiceScore}/100: ${activePreset.summary}`);
    p.style.margin = '4px 0 0';
    right.append(badge, p);
    row.append(seoRing, voiceRing, right);
    out.appendChild(row);

    for (const item of activePreset.checks) {
      const line = createEl('div', 'kv-line');
      line.append(createEl('strong', '', item.name), createEl('span', `badge badge-${item.status}`, item.note));
      out.appendChild(line);
    }
  };

  for (const preset of PRESETS) {
    const btn = createEl('button', 'sandbox-btn', preset.label);
    btn.type = 'button';
    btn.setAttribute('aria-pressed', String(preset === activePreset));
    btn.addEventListener('click', () => {
      activePreset = preset;
      for (const child of toolbar.querySelectorAll('[data-preset]')) {
        child.setAttribute('aria-pressed', String(child === btn));
      }
      render();
    });
    btn.dataset.preset = preset.id;
    toolbar.appendChild(btn);
  }

  render();
  wrap.append(toolbar, out);
  return wrap;
}

function buildVoiceDetectorDemo() {
  const wrap = createEl('div');
  const toolbar = createEl('div', 'sandbox-toolbar');
  const out = createEl('div', 'sandbox-output');

  let sampleMode = 'slop';
  let profile = 'auto';

  const render = () => {
    out.replaceChildren();
    const isSlop = sampleMode === 'slop';
    const snap = {
      url: 'https://example.com/post/demo',
      origin: 'https://example.com',
      pathname: '/post/demo',
      title: 'Angular Resource Notes',
      metaDescription: 'Practical error handling notes for Angular httpResource.',
      mainContainerTag: 'article',
      allH1s: [{ auditId: 'h1', text: 'Angular Resource Notes' }],
      headings: isSlop
        ? [
            { tag: 'h1', auditId: 'h1', text: 'Angular Resource Notes' },
            { tag: 'h2', auditId: 'h2', text: 'I. Introduction: A New Dawn for Signals' },
            { tag: 'h2', auditId: 'h3', text: 'II. Final Thoughts' }
          ]
        : [
            { tag: 'h1', auditId: 'h1', text: 'Angular Resource Notes' },
            { tag: 'h2', auditId: 'h2', text: 'Why upstream 404s vanish inside chain()' }
          ],
      paragraphs: isSlop
        ? [
            {
              auditId: 'p1',
              tag: 'p',
              text: 'In this comprehensive guide, we will delve into how this revolutionary powerhouse unlocks Effortless Excellence across modern enterprise ecosystems. Moreover, organizations must leverage holistic paradigms.',
              wordCount: 270
            }
          ]
        : [
            {
              auditId: 'p1',
              tag: 'p',
              text: 'When I tested chained httpResource calls in Angular 22.2.4, an upstream 404 surfaced as a generic Dependency error. Unwrap error.cause so your retry banner shows the real status, and avoid chaining independent requests.',
              wordCount: 270
            }
          ],
      codeBlockCount: sampleMode === 'reference' ? 6 : 2,
      mainCodeWords: sampleMode === 'reference' ? 240 : 40,
      mainProseWords: 270,
      totalBodyWords: 310,
      images: [],
      jsonLdBlocks: [],
      canonicals: ['https://example.com/post/demo'],
      robotsDirectives: [],
      externalMainLinks: [{ host: 'angular.dev', href: 'https://angular.dev', text: 'Angular Docs' }],
      trustLinks: [],
      authorElements: ['Alex Rivera'],
      timeElements: [],
      hiddenTextCandidates: []
    };

    const audit = auditPageSnapshot(snap, { voiceProfile: profile });
    const badgeCls = audit.voiceScore >= 85 ? 'badge-pass' : audit.voiceScore >= 65 ? 'badge-warn' : 'badge-fail';
    const voiceChecks = audit.voice?.checks || [];
    const modeName = audit.voice?.mode || audit.voiceMode || 'builder-narrative';
    out.append(
      createEl('span', `badge ${badgeCls}`, `Voice Score: ${audit.voiceScore}/100 · ${audit.voiceLabel} (Mode: ${modeName})`)
    );
    for (const vc of voiceChecks.slice(0, 3)) {
      const line = createEl('div', 'kv-line');
      line.append(createEl('strong', '', vc.title), createEl('span', `badge badge-${vc.status}`, `${vc.score}/100 · ${vc.summary}`));
      out.appendChild(line);
    }
  };

  for (const [id, label] of [
    ['slop', 'Sample: AI Brochure Draft'],
    ['builder', 'Sample: Authentic Builder Post'],
    ['reference', 'Sample: Code Cheat-Sheet']
  ]) {
    const btn = createEl('button', 'sandbox-btn', label);
    btn.type = 'button';
    btn.dataset.preset = id;
    btn.setAttribute('aria-pressed', String(id === sampleMode));
    btn.addEventListener('click', () => {
      sampleMode = id;
      for (const b of toolbar.querySelectorAll('[data-preset]')) {
        b.setAttribute('aria-pressed', String(b === btn));
      }
      render();
    });
    toolbar.appendChild(btn);
  }

  const profileSelect = createEl('select');
  profileSelect.setAttribute('aria-label', 'Voice calibration profile');
  for (const [val, label] of [
    ['auto', 'Profile: Auto-Detect'],
    ['builder-narrative', 'Profile: Direct Builder (Strict)'],
    ['reference-guide', 'Profile: Reference Cheat-Sheet']
  ]) {
    const opt = createEl('option', '', label);
    opt.value = val;
    profileSelect.appendChild(opt);
  }
  profileSelect.addEventListener('change', () => {
    profile = profileSelect.value;
    render();
  });
  toolbar.appendChild(profileSelect);

  render();
  wrap.append(toolbar, out);
  return wrap;
}

function buildWorkbenchDemo() {
  const wrap = createEl('div');
  const toolbar = createEl('div', 'sandbox-toolbar');
  const out = createEl('div', 'sandbox-output');

  let mode = 'serp';

  const render = () => {
    out.replaceChildren();
    if (mode === 'serp') {
      const metrics = estimateSerpMetrics({
        title: 'Chain Angular resources without losing the real error',
        metaDescription:
          'Chain-dependent HTTP requests with Angular httpResource and chain(). Recover the upstream 404 status cleanly via error.cause.',
        url: 'https://example.com/post/chain-errors'
      });
      out.append(
        createEl(
          'span',
          'badge badge-pass',
          `Title: ${metrics.titlePx}px / ${metrics.titleMaxPx}px · Description: ${metrics.descPx}px / ${metrics.descMaxPx}px (Fits SERP)`
        ),
        createEl('div', '', `${metrics.breadcrumb}`),
        createEl('strong', '', metrics.titlePreview),
        createEl('p', '', metrics.descPreview)
      );
    } else {
      const pre = createEl('pre', 'prompt-preview');
      pre.textContent = [
        '<!-- Measured from live DOM naturalWidth × naturalHeight (NgOptimizedImage[fill] skipped) -->',
        '<img src="https://hackmd.io/_uploads/SJIxfCwzfg.png" width="1280" height="720" alt="[AUTHOR_TODO: Describe diagram]">',
        '',
        '<!-- Non-fabricated BlogPosting JSON-LD -->',
        '{"@context":"https://schema.org","@type":"BlogPosting","headline":"Chain Angular resources","author":{"@type":"Person","name":"Alex Rivera","url":"https://example.com/about"}}'
      ].join('\n');
      out.appendChild(pre);
    }
  };

  for (const [id, label] of [
    ['serp', 'SERP Pixel Meter (600px / 920px)'],
    ['snippets', 'Copy-Ready <img> & JSON-LD Fixes']
  ]) {
    const btn = createEl('button', 'sandbox-btn', label);
    btn.type = 'button';
    btn.dataset.preset = id;
    btn.setAttribute('aria-pressed', String(id === mode));
    btn.addEventListener('click', () => {
      mode = id;
      for (const b of toolbar.querySelectorAll('[data-preset]')) {
        b.setAttribute('aria-pressed', String(b === btn));
      }
      render();
    });
    toolbar.appendChild(btn);
  }

  render();
  wrap.append(toolbar, out);
  return wrap;
}

function buildHighlighterDemo() {
  const wrap = createEl('div');
  const toolbar = createEl('div', 'sandbox-toolbar');
  const out = createEl('div', 'sandbox-output mock-article');

  const p1 = createEl(
    'p',
    'hl-cliche',
    '"I. Introduction: A New Dawn. In today\'s fast-paced digital world, let\'s delve into Angular signals."'
  );
  const p2 = createEl(
    'p',
    'hl-wall',
    'Spotlight ↗ scrolls straight to this exact element and attaches a floating diagnostic pill with measured vs expected values.'
  );
  const imgBox = createEl(
    'div',
    'mock-img-box',
    '<img src="SJIxfCwzfg.png" alt="image">  ← placeholder alt="image" & missing width/height (NgOptimizedImage[fill] skipped)'
  );
  const legend = createEl('div', 'kv-line');
  legend.append(
    createEl('span', 'badge badge-fail', 'Spotlight ↗ Outline/Cliché'),
    createEl('span', 'badge badge-warn', 'Placeholder alt="image"'),
    createEl('span', 'badge badge-info', 'Fill Images Excluded')
  );

  out.append(p1, p2, imgBox, legend);

  const btnHighlight = createEl('button', 'sandbox-btn', 'Spotlight ↗ / Highlight');
  btnHighlight.type = 'button';
  btnHighlight.setAttribute('aria-pressed', 'false');

  const btnClear = createEl('button', 'sandbox-btn', 'Clear highlights');
  btnClear.type = 'button';

  btnHighlight.addEventListener('click', () => {
    const next = !out.classList.contains('is-highlighted');
    out.classList.toggle('is-highlighted', next);
    btnHighlight.setAttribute('aria-pressed', String(next));
  });

  btnClear.addEventListener('click', () => {
    out.classList.remove('is-highlighted');
    btnHighlight.setAttribute('aria-pressed', 'false');
  });

  toolbar.append(btnHighlight, btnClear);
  wrap.append(toolbar, out);
  return wrap;
}

function buildPromptDemo() {
  const wrap = createEl('div');
  const toolbar = createEl('div', 'sandbox-toolbar');
  const out = createEl('div', 'sandbox-output');
  const pre = createEl('pre', 'prompt-preview');

  let promptKind = 'socratic';

  const sampleSnapshot = {
    url: 'https://example.com/post/angular-httpresource-errors',
    origin: 'https://example.com',
    pathname: '/post/angular-httpresource-errors',
    title: 'Handling HTTP Errors in Angular httpResource',
    metaDescription: 'Recover upstream HTTP status codes when chaining Angular resources.',
    mainContainerTag: 'article',
    allH1s: [{ auditId: 'h1', text: 'Handling HTTP Errors in Angular httpResource' }],
    headings: [
      { tag: 'h1', auditId: 'h1', text: 'Handling HTTP Errors in Angular httpResource' },
      { tag: 'h2', auditId: 'h2', text: 'I. Introduction: A New Dawn' }
    ],
    paragraphs: [
      {
        auditId: 'p1',
        tag: 'p',
        text: "In today's fast-paced digital world, let's delve into this revolutionary paradigm shift for Angular signals.",
        wordCount: 260
      }
    ],
    mainProseWords: 260,
    totalBodyWords: 260,
    codeBlockCount: 1,
    images: [],
    jsonLdBlocks: [],
    canonicals: ['https://example.com/post/angular-httpresource-errors'],
    robotsDirectives: [],
    externalMainLinks: [],
    trustLinks: [],
    authorElements: ['Alex Rivera'],
    timeElements: [],
    hiddenTextCandidates: []
  };

  const sampleAudit = auditPageSnapshot(sampleSnapshot);

  const renderPrompt = () => {
    pre.textContent =
      promptKind === 'socratic'
        ? buildSocraticHumanizerPrompt(sampleAudit, sampleSnapshot)
        : buildEnhancementPrompt(sampleAudit, sampleSnapshot, {
            audienceTone: 'technical',
            includeContent: true,
            maxContentChars: 4000,
            checkIds: ['ai-cliche-density']
          });
  };

  for (const [id, label] of [
    ['socratic', 'Socratic [YOUR_TAKE] Humanizer'],
    ['seo', 'Targeted SEO Fix Prompt']
  ]) {
    const btn = createEl('button', 'sandbox-btn', label);
    btn.type = 'button';
    btn.dataset.preset = id;
    btn.setAttribute('aria-pressed', String(id === promptKind));
    btn.addEventListener('click', () => {
      promptKind = id;
      for (const b of toolbar.querySelectorAll('[data-preset]')) {
        b.setAttribute('aria-pressed', String(b === btn));
      }
      renderPrompt();
    });
    toolbar.appendChild(btn);
  }

  const copyBtn = createEl('button', 'sandbox-btn', 'Copy Sample Prompt');
  copyBtn.type = 'button';
  copyBtn.addEventListener('click', async () => {
    await copyTextWithFeedback(pre.textContent, copyBtn, 'Copy Sample Prompt');
  });

  renderPrompt();
  out.appendChild(pre);
  toolbar.appendChild(copyBtn);
  wrap.append(toolbar, out);
  return wrap;
}

function buildProviderDemo() {
  const wrap = createEl('div');
  const toolbar = createEl('div', 'sandbox-toolbar');
  const out = createEl('div', 'sandbox-output');

  const providerIds = Object.keys(AI_PROVIDERS);
  let activeId = 'chrome-ai';

  const renderProvider = (testNote = '') => {
    out.replaceChildren();
    const cfg = AI_PROVIDERS[activeId] || AI_PROVIDERS.deepseek;

    const header = createEl('div', 'kv-line');
    header.append(
      createEl('strong', '', cfg.label),
      createEl('span', 'badge badge-info', `Default: ${cfg.defaultModel}`)
    );

    const endpoint = createEl(
      'div',
      '',
      cfg.requiresApiKey === false ? 'Runtime: Local Chrome LanguageModel API (0 network calls, 0 API keys)' : `Endpoint: ${cfg.endpoint}`
    );
    endpoint.style.fontFamily = 'var(--font-mono)';
    endpoint.style.fontSize = '11.5px';
    endpoint.style.wordBreak = 'break-all';

    const note = createEl(
      'div',
      '',
      cfg.requiresApiKey === false
        ? 'Zero setup: runs directly on-device in Chrome and still passes through verifyFlagsAgainstSnapshot().'
        : activeId === 'zai'
          ? 'Tip: Supports optional Coding Plan endpoint override (https://api.z.ai/api/coding/paas/v4/chat/completions) & glm-5.1.'
          : `Key format hint: ${cfg.keyPlaceholder} · Stored per-provider in Chrome session storage.`
    );

    const status = createEl(
      'span',
      testNote ? 'badge badge-pass' : 'badge badge-info',
      testNote || 'Ready for Test Connection in Settings (⚙)'
    );

    const sampleBox = createEl('pre', 'prompt-preview');
    sampleBox.textContent = JSON.stringify(
      {
        informationGainScore: 91,
        voiceAuthenticityScore: 94,
        verdict: 'Grounded Angular 22.2.4 debugging post; 0 hallucinated quotes.',
        aiSlopFlags: [{ quote: 'Effortless Excellence', issue: 'Brochure buzzword (verified verbatim on page)' }],
        socraticQuestions: ['What broke first in your retry UI before you unwrapped error.cause?'],
        droppedUnverifiedFlags: 0
      },
      null,
      2
    );

    out.append(header, endpoint, note, status, sampleBox);
  };

  for (const pid of providerIds) {
    const cfg = AI_PROVIDERS[pid];
    const btn = createEl('button', 'sandbox-btn', cfg.label.replace(' API', ''));
    btn.type = 'button';
    btn.setAttribute('aria-pressed', String(pid === activeId));
    btn.addEventListener('click', () => {
      activeId = pid;
      for (const b of toolbar.querySelectorAll('[data-provider]')) {
        b.setAttribute('aria-pressed', String(b === btn));
      }
      renderProvider();
    });
    btn.dataset.provider = pid;
    toolbar.appendChild(btn);
  }

  const testBtn = createEl('button', 'sandbox-btn', 'Simulate Test Connection');
  testBtn.type = 'button';
  testBtn.addEventListener('click', () => {
    const cfg = AI_PROVIDERS[activeId];
    renderProvider(`Preview OK · ${cfg.label} (${cfg.defaultModel}) · quote verifier active`);
  });
  toolbar.appendChild(testBtn);

  renderProvider();
  wrap.append(toolbar, out);
  return wrap;
}

function buildFeedScanDemo() {
  const wrap = createEl('div');
  const toolbar = createEl('div', 'sandbox-toolbar');
  const out = createEl('div', 'sandbox-output');

  let scenario = 'healthy';

  const render = () => {
    out.replaceChildren();
    if (scenario === 'healthy') {
      out.append(
        createEl('span', 'badge badge-pass', 'Healthy Cadence · /feed.xml (14 posts)'),
        createEl('div', 'kv-line', ''),
        createEl(
          'p',
          '',
          'Duplicate titles: 0 · Historical batch import (05:38:11Z) recognized as one-time CMS migration · Localized /privacy & /ar/privacy clean.'
        )
      );
      out.querySelector('.kv-line').append(
        createEl('strong', '', 'Source: /feed.xml + /sitemap.xml'),
        createEl('span', 'badge badge-info', '0 scaled-content alerts')
      );
    } else {
      out.append(
        createEl('span', 'badge badge-fail', 'Spike Alert · /sitemap.xml (84 URLs)'),
        createEl('p', '', 'Detected 14 posts published across distinct times on 2026-11-12 and 6 near-identical templated titles ("Best X for Y in 2026").')
      );
    }
  };

  const healthyBtn = createEl('button', 'sandbox-btn', 'Sample: Migration-Aware Blog');
  healthyBtn.type = 'button';
  healthyBtn.setAttribute('aria-pressed', 'true');

  const spikeBtn = createEl('button', 'sandbox-btn', 'Sample: Scaled Content Spike');
  spikeBtn.type = 'button';
  spikeBtn.setAttribute('aria-pressed', 'false');

  healthyBtn.addEventListener('click', () => {
    scenario = 'healthy';
    healthyBtn.setAttribute('aria-pressed', 'true');
    spikeBtn.setAttribute('aria-pressed', 'false');
    render();
  });

  spikeBtn.addEventListener('click', () => {
    scenario = 'spike';
    healthyBtn.setAttribute('aria-pressed', 'false');
    spikeBtn.setAttribute('aria-pressed', 'true');
    render();
  });

  render();
  toolbar.append(healthyBtn, spikeBtn);
  wrap.append(toolbar, out);
  return wrap;
}

function buildDeepAuditDemo() {
  const wrap = createEl('div');
  const toolbar = createEl('div', 'sandbox-toolbar');
  const out = createEl('div', 'sandbox-output');

  const POSTS = [
    { title: '/post/angulars-reactive-revolution', seo: 96, voice: 60, tier: 'Voice Slop', badge: 'badge-fail' },
    { title: '/post/httpresource-text-blob', seo: 91, voice: 95, tier: 'Missing Alt/Dims', badge: 'badge-warn' },
    { title: '/post/git-worktree-complete-guide', seo: 95, voice: 95, tier: 'Clean (Ref Mode)', badge: 'badge-pass' },
    { title: '/post/chain-angular-resources', seo: 96, voice: 97, tier: 'Authentic', badge: 'badge-pass' }
  ];

  let sortByVoice = true;

  const render = () => {
    out.replaceChildren();
    const sorted = [...POSTS].sort((a, b) => (sortByVoice ? a.voice - b.voice : a.seo - b.seo));
    const table = createEl('table', 'mini-table');
    const thead = document.createElement('thead');
    const hRow = document.createElement('tr');
    for (const label of ['Post Path', 'SEO', 'Voice', 'Status']) {
      hRow.appendChild(createEl('th', '', label));
    }
    thead.appendChild(hRow);
    const tbody = document.createElement('tbody');
    for (const rowData of sorted) {
      const tr = document.createElement('tr');
      tr.appendChild(createEl('td', '', rowData.title));
      tr.appendChild(createEl('td', '', `${rowData.seo}`));
      tr.appendChild(createEl('td', '', `${rowData.voice}`));
      const tdStatus = document.createElement('td');
      tdStatus.appendChild(createEl('span', `badge ${rowData.badge}`, rowData.tier));
      tr.appendChild(tdStatus);
      tbody.appendChild(tr);
    }
    table.append(thead, tbody);
    out.appendChild(table);
  };

  const sortVoiceBtn = createEl('button', 'sandbox-btn', 'Sort: Weakest Voice First');
  sortVoiceBtn.type = 'button';
  sortVoiceBtn.setAttribute('aria-pressed', 'true');

  const sortSeoBtn = createEl('button', 'sandbox-btn', 'Sort: Weakest SEO First');
  sortSeoBtn.type = 'button';
  sortSeoBtn.setAttribute('aria-pressed', 'false');

  sortVoiceBtn.addEventListener('click', () => {
    sortByVoice = true;
    sortVoiceBtn.setAttribute('aria-pressed', 'true');
    sortSeoBtn.setAttribute('aria-pressed', 'false');
    render();
  });

  sortSeoBtn.addEventListener('click', () => {
    sortByVoice = false;
    sortVoiceBtn.setAttribute('aria-pressed', 'false');
    sortSeoBtn.setAttribute('aria-pressed', 'true');
    render();
  });

  render();
  toolbar.append(sortVoiceBtn, sortSeoBtn);
  wrap.append(toolbar, out);
  return wrap;
}

function buildInternalLinksDemo() {
  const wrap = createEl('div');
  const toolbar = createEl('div', 'sandbox-toolbar');
  const out = createEl('div', 'sandbox-output');

  let viewMode = 'links';

  const render = () => {
    out.replaceChildren();
    if (viewMode === 'links') {
      out.append(
        createEl('span', 'badge badge-info', '2 Unlinked Related Posts Found'),
        createEl('div', '', 'From: "Chain Angular resources" → Suggest linking to "Angular httpResource: 4 patterns worth knowing" (shared tokens: angular, httpresource).'),
        createEl('div', '', 'From: "Angular Hydration" → Suggest linking to "Angular 22 Service Decorator" (0 cross-links between posts).')
      );
    } else {
      out.append(
        createEl('span', 'badge badge-warn', '52% Title Overlap · Cannibalization Warning'),
        createEl('div', '', '"Angular Signals Guide 2026" ↔ "Complete Guide to Angular Signals": differentiate beginner reference vs production debugging scope.')
      );
    }
  };

  const linksBtn = createEl('button', 'sandbox-btn', 'Missing Cross-Links');
  linksBtn.type = 'button';
  linksBtn.setAttribute('aria-pressed', 'true');

  const cannBtn = createEl('button', 'sandbox-btn', 'Cannibalization Alerts');
  cannBtn.type = 'button';
  cannBtn.setAttribute('aria-pressed', 'false');

  linksBtn.addEventListener('click', () => {
    viewMode = 'links';
    linksBtn.setAttribute('aria-pressed', 'true');
    cannBtn.setAttribute('aria-pressed', 'false');
    render();
  });

  cannBtn.addEventListener('click', () => {
    viewMode = 'cannibal';
    linksBtn.setAttribute('aria-pressed', 'false');
    cannBtn.setAttribute('aria-pressed', 'true');
    render();
  });

  render();
  toolbar.append(linksBtn, cannBtn);
  wrap.append(toolbar, out);
  return wrap;
}

function buildHistoryDemo() {
  const wrap = createEl('div');
  const out = createEl('div', 'sandbox-output');
  const row = createEl('div', 'range-row');
  const label = createEl('label', '', 'Edit Stage:');
  label.htmlFor = 'demo-history-stage';

  const slider = createEl('input');
  slider.type = 'range';
  slider.id = 'demo-history-stage';
  slider.min = '0';
  slider.max = '2';
  slider.step = '1';
  slider.value = '2';

  const statusText = createEl('span', 'badge badge-pass');
  const details = createEl('div');

  const STAGES = [
    {
      label: 'SEO 82 · Voice 60 (Baseline)',
      badge: 'badge-fail',
      note: 'Initial AI-assisted draft: 9 Roman-numeral headings, 3 brochure hype phrases, 196-char truncated meta description.'
    },
    {
      label: 'SEO 90 · Voice 86 (+8 SEO / +26 Voice)',
      badge: 'badge-warn',
      note: 'After Socratic [YOUR_TAKE] edit: textbook headings replaced and real .cause 404 trade-off added.'
    },
    {
      label: 'SEO 96 · Voice 97 (+6 SEO / +11 Voice)',
      badge: 'badge-pass',
      note: 'After Workbench check: meta description trimmed to <=920px and explicit <img> width/height copied.'
    }
  ];

  const update = () => {
    const st = STAGES[Number(slider.value)];
    statusText.className = `badge ${st.badge}`;
    statusText.textContent = st.label;
    details.textContent = st.note;
  };

  slider.addEventListener('input', update);
  update();

  row.append(label, slider, statusText);
  out.append(row, details);
  wrap.appendChild(out);
  return wrap;
}

function buildCwvDemo() {
  const wrap = createEl('div');
  const out = createEl('div', 'sandbox-output');

  const lcpSlider = createEl('input');
  lcpSlider.type = 'range';
  lcpSlider.id = 'demo-cwv-lcp';
  lcpSlider.min = '900';
  lcpSlider.max = '4500';
  lcpSlider.step = '100';
  lcpSlider.value = '1800';

  const inpSlider = createEl('input');
  inpSlider.type = 'range';
  inpSlider.id = 'demo-cwv-inp';
  inpSlider.min = '40';
  inpSlider.max = '520';
  inpSlider.step = '20';
  inpSlider.value = '96';

  const lcpOut = createEl('span', 'badge');
  const inpOut = createEl('span', 'badge');
  const verdict = createEl('div');

  const lcpRow = createEl('div', 'range-row');
  const lcpLbl = createEl('label', '', 'LCP:');
  lcpLbl.htmlFor = 'demo-cwv-lcp';
  lcpRow.append(lcpLbl, lcpSlider, lcpOut);

  const inpRow = createEl('div', 'range-row');
  const inpLbl = createEl('label', '', 'INP:');
  inpLbl.htmlFor = 'demo-cwv-inp';
  inpRow.append(inpLbl, inpSlider, inpOut);

  const update = () => {
    const lcp = Number(lcpSlider.value);
    const inp = Number(inpSlider.value);
    const lcpPass = lcp <= 2500;
    const inpPass = inp <= 200;

    lcpOut.className = `badge ${lcpPass ? 'badge-pass' : lcp <= 4000 ? 'badge-warn' : 'badge-fail'}`;
    lcpOut.textContent = `${(lcp / 1000).toFixed(1)}s`;

    inpOut.className = `badge ${inpPass ? 'badge-pass' : inp <= 500 ? 'badge-warn' : 'badge-fail'}`;
    inpOut.textContent = `${inp}ms`;

    verdict.textContent =
      lcpPass && inpPass
        ? 'Good Core Web Vitals: LCP <= 2.5s, INP <= 200ms, CLS <= 0.10, and NgOptimizedImage[fill] containers recognized cleanly.'
        : 'Action needed: use Spotlight ↗ to inspect slow hero images, main-thread blocking scripts, or missing non-fill <img> dimensions.';
  };

  lcpSlider.addEventListener('input', update);
  inpSlider.addEventListener('input', update);
  update();

  out.append(lcpRow, inpRow, verdict);
  wrap.appendChild(out);
  return wrap;
}

function buildExportDemo() {
  const wrap = createEl('div');
  const toolbar = createEl('div', 'sandbox-toolbar');
  const out = createEl('div', 'sandbox-output');

  let tab = 'md';

  const render = () => {
    out.replaceChildren();
    if (tab === 'md') {
      const pre = createEl('pre', 'prompt-preview');
      pre.textContent = [
        '# SEO Quality & Anti-Slop Audit Report (v1.1)',
        '- URL: https://example.com/post/chain-angular-resources-without-losing-the-real-error',
        '- Search SEO & Quality: 96/100 (Low Derank Risk)',
        '- Human Voice & Anti-Slop: 97/100 (Authentic Builder Voice)',
        '- Verified Findings: 1 polish item',
        '  - [WARN] Meta Description: 196 chars (trim <= 158 chars / ~920px in Workbench)'
      ].join('\n');
      out.appendChild(pre);
    } else if (tab === 'settings') {
      out.append(
        createEl('span', 'badge badge-info', 'Settings (⚙) & Voice Profiles'),
        createEl('div', '', '• Voice Calibration Profile: Auto-Detect, Direct Builder (Strict), or Reference Cheat-Sheet'),
        createEl('div', '', '• Quote-Verified AI Critic: Chrome Built-in AI (local, no key) + 6 BYO-key providers'),
        createEl('div', '', '• Auto-audit on tab switch + Theme switcher (Auto / Dark / High-Contrast Light)')
      );
    } else {
      out.append(
        createEl('span', 'badge badge-pass', '26 Verified Google Docs & Dec 2026 Core Update'),
        createEl('div', '', '• Live-verified against status.search.google.com (led by the Dec 2026 Core Update started Nov 24, 2026).'),
        createEl('div', '', '• Every check card links to its exact verbatim Search Central section and pans directly to its Mindmap node.')
      );
    }
  };

  for (const [id, label] of [
    ['md', 'Copy Dual-Score MD'],
    ['settings', 'Voice Profiles & Chrome AI'],
    ['docs', '26 Verified 2026 Docs']
  ]) {
    const btn = createEl('button', 'sandbox-btn', label);
    btn.type = 'button';
    btn.setAttribute('aria-pressed', String(id === tab));
    btn.addEventListener('click', () => {
      tab = id;
      for (const child of toolbar.querySelectorAll('.sandbox-btn')) {
        child.setAttribute('aria-pressed', String(child === btn));
      }
      render();
    });
    toolbar.appendChild(btn);
  }

  render();
  wrap.append(toolbar, out);
  return wrap;
}

export function buildDemo(demoType) {
  switch (demoType) {
    case 'scorecard':
      return buildScorecardDemo();
    case 'voice-detector':
      return buildVoiceDetectorDemo();
    case 'workbench':
      return buildWorkbenchDemo();
    case 'highlighter':
      return buildHighlighterDemo();
    case 'prompts':
      return buildPromptDemo();
    case 'providers':
      return buildProviderDemo();
    case 'feed-scan':
      return buildFeedScanDemo();
    case 'deep-audit':
      return buildDeepAuditDemo();
    case 'internal-links':
      return buildInternalLinksDemo();
    case 'history':
      return buildHistoryDemo();
    case 'cwv':
      return buildCwvDemo();
    default:
      return buildExportDemo();
  }
}

export function buildAgentSpecMarkdown() {
  const providerLines = Object.entries(AI_PROVIDERS).map(([id, cfg]) => {
    const mode = cfg.requiresApiKey === false ? 'Local on-device (0 API key, 0 network calls)' : `BYO API key (${cfg.endpoint})`;
    return `- \`${id}\`: **${cfg.label}** · default model: \`${cfg.defaultModel}\` · ${mode}`;
  });

  const featureSections = FEATURES.map((f) => {
    const stepsMd = f.steps.map((s, idx) => `${idx + 1}. ${s}`).join('\n');
    return [
      `### ${f.index}. ${f.title} (\`${f.id}\`)`,
      `- **Category:** ${f.categoryLabel}`,
      `- **UI Location:** ${f.where}`,
      `- **Summary:** ${f.tagline}`,
      `- **Workflow Steps:**`,
      stepsMd,
      `- **Pro Tip:** ${f.proTip}`
    ].join('\n');
  });

  return [
    '# SEO Quality & Anti-Slop Auditor: Agent & Power-User Specification (llms.txt)',
    '',
    '> Manifest V3 Chrome Side Panel extension (v1.1.0) · Built by AliDevHub · Zero telemetry · 100% local deterministic engines.',
    '',
    '## Architecture & Privacy Summary',
    '- **Dual Deterministic Engines (<5ms):** 16 Search SEO & Core Web Vitals checks (`shared/audit-engine.js`) + 6 Human Voice & Anti-Slop craft rules (`shared/voice-engine.js`).',
    '- **Voice Calibration Modes:** Auto-detects `builder-narrative`, `editorial` (neutral 3rd-person), `reference-guide` (code-heavy cheat-sheets), `profile`, `index`, and `non-english` (auto-pauses English prose heuristics).',
    '- **Least-Privilege MV3 Permissions:** `sidePanel`, `activeTab`, `scripting`, `storage`, `tabs`, plus single-origin `optional_host_permissions` (`https://*/*`, `http://*/*`) granted on demand only for Site Scan or Auto-Audit.',
    '- **Security Guardrails:** Session-only API key storage by default (`chrome.storage.session`), HTTPS/localhost endpoint validation, same-origin SSRF guard on site scanner, `<UNTRUSTED_PAGE_CONTENT>` prompt-injection fencing, and `verifyFlagsAgainstSnapshot()` verbatim quote verification.',
    `- **Official Reference Grounding:** ${Object.keys(GOOGLE_DOCS).length} live-verified Google Search Central documentation references.`,
    '',
    '## 4-Stage Human Workflow',
    '1. **Audit Dual Rings:** Open Side Panel → Click Audit → Compare Search SEO (0–100) vs Human Voice (0–100) + CWV telemetry.',
    '2. **Spotlight ↗ Issues:** Click any finding row → Scrolls and highlights exact DOM node with diagnostic badge (`NgOptimizedImage[fill]` & share badges excluded).',
    '3. **Cut Slop & Test SERP:** Strip brochure hype, fill `[YOUR_TAKE]` builder slots, check 600px/920px SERP pixel fit in `<5ms` Workbench, or run Quote-Verified AI Critic.',
    '4. **Scale & Track Site:** Scan RSS/Atom/Sitemap/robots.txt with 5-worker pool, spot link gaps & cannibalization, export Markdown/CSV/JSON backlog, and track `+SEO / +Voice` deltas locally.',
    '',
    '## Supported AI Critic Providers (Stage 2 Optional)',
    ...providerLines,
    '',
    '## All 12 Features: Exact Steps & Locations',
    '',
    ...featureSections
  ].join('\n');
}

export function buildAgentSpecJson() {
  return JSON.stringify(
    {
      name: 'SEO Quality & Anti-Slop Auditor',
      version: '1.1.0',
      manifestVersion: 3,
      builtBy: 'AliDevHub',
      permissions: ['sidePanel', 'activeTab', 'scripting', 'storage', 'tabs'],
      optionalHostPermissions: ['https://*/*', 'http://*/*'],
      verifiedGoogleDocsCount: Object.keys(GOOGLE_DOCS).length,
      aiProviders: Object.entries(AI_PROVIDERS).map(([id, cfg]) => ({
        id,
        label: cfg.label,
        defaultModel: cfg.defaultModel,
        requiresApiKey: cfg.requiresApiKey !== false,
        endpoint: cfg.endpoint || 'local://chrome-language-model'
      })),
      features: FEATURES.map(({ id, index, categoryLabel, where, title, tagline, steps, proTip }) => ({
        id,
        index,
        categoryLabel,
        where,
        title,
        tagline,
        steps,
        proTip
      }))
    },
    null,
    2
  );
}

const SVG_NS = 'http://www.w3.org/2000/svg';

function createSvgNode(tag, attrs = {}) {
  const el = document.createElementNS(SVG_NS, tag);
  for (const [k, v] of Object.entries(attrs)) {
    el.setAttribute(k, String(v));
  }
  return el;
}

function createStageRing(score, label, strokeColor) {
  const radius = 32;
  const circ = 2 * Math.PI * radius;
  const clamped = Math.max(0, Math.min(100, Number(score) || 0));
  const offset = circ * (1 - clamped / 100);

  const unit = createEl('div', 'stage-ring-unit');
  const wrap = createEl('div', 'stage-ring-wrap');
  const svg = createSvgNode('svg', { class: 'stage-ring-svg', viewBox: '0 0 80 80', 'aria-hidden': 'true' });
  const track = createSvgNode('circle', { class: 'stage-ring-track', cx: 40, cy: 40, r: radius });
  const arc = createSvgNode('circle', {
    class: 'stage-ring-arc',
    cx: 40,
    cy: 40,
    r: radius,
    'stroke-dasharray': circ.toFixed(2),
    'stroke-dashoffset': offset.toFixed(2),
    stroke: strokeColor
  });
  svg.append(track, arc);

  const num = createEl('span', 'stage-ring-num', String(clamped));
  num.style.color = strokeColor;
  wrap.append(svg, num);
  unit.append(wrap, createEl('span', 'stage-ring-lbl', label));
  return unit;
}

if (typeof document !== 'undefined') {
  const humanPlaygroundEl = document.getElementById('human-playground');
  const agentSpecViewEl = document.getElementById('agent-spec-view');
  const agentSpecPreEl = document.getElementById('agent-spec-pre');
  const btnModeHuman = document.getElementById('btn-mode-human');
  const btnModeAgent = document.getElementById('btn-mode-agent');
  const btnCopyAgentMd = document.getElementById('btn-copy-agent-md');
  const btnCopyAgentJson = document.getElementById('btn-copy-agent-json');
  const btnTour = document.getElementById('btn-tour');
  const btnTheme = document.getElementById('btn-theme');

  const stagePills = Array.from(document.querySelectorAll('.stage-pill[data-stage]'));
  const stageKickerEl = document.getElementById('stage-kicker');
  const stageHeadlineEl = document.getElementById('stage-headline');
  const stageActionChipsEl = document.getElementById('stage-action-chips');
  const simUrlEl = document.getElementById('sim-url');
  const simChromeControlsEl = document.getElementById('sim-chrome-controls');
  const simPageCanvasEl = document.getElementById('sim-page-canvas');
  const simSpStatusEl = document.getElementById('sim-sp-status');
  const simSpBodyEl = document.getElementById('sim-sp-body');
  const stageMicroCaptionEl = document.getElementById('stage-micro-caption');
  const btnStagePrev = document.getElementById('btn-stage-prev');
  const btnStageNext = document.getElementById('btn-stage-next');

  const quickTocEl = document.getElementById('quick-toc');
  const sandboxStageEl = document.getElementById('sandbox-stage');
  const resultsCountEl = document.getElementById('results-count');
  const emptyStateEl = document.getElementById('empty-state');
  const searchInput = document.getElementById('feature-search');
  const btnResetFilters = document.getElementById('btn-reset-filters');

  let activeMode = 'human';
  let activeStage = 0;
  let activeFeatureId = FEATURES[0].id;
  let searchQuery = '';
  let themeMode = 'auto';
  let tourTimer = null;

  // Per-stage interactive state
  let stage0Sample = 'brochure';
  let stage1SpotIndex = 0;
  let stage2CutDone = false;
  let stage2TitleLen = 58;
  let stage3SortBy = 'voice';

  function applyTheme(next) {
    themeMode = next;
    document.documentElement.dataset.theme = next;
    if (btnTheme) {
      btnTheme.textContent = `Theme: ${next[0].toUpperCase()}${next.slice(1)}`;
    }
  }

  function setAudienceMode(nextMode) {
    activeMode = nextMode === 'agent' ? 'agent' : 'human';
    const isAgent = activeMode === 'agent';
    if (isAgent) stopTour();
    if (humanPlaygroundEl) humanPlaygroundEl.hidden = isAgent;
    if (agentSpecViewEl) agentSpecViewEl.hidden = !isAgent;
    if (btnModeHuman) {
      btnModeHuman.classList.toggle('is-active', !isAgent);
      btnModeHuman.setAttribute('aria-pressed', String(!isAgent));
    }
    if (btnModeAgent) {
      btnModeAgent.classList.toggle('is-active', isAgent);
      btnModeAgent.setAttribute('aria-pressed', String(isAgent));
    }
  }

  function renderActionChips(steps) {
    stageActionChipsEl.replaceChildren();
    steps.forEach((stepLabel, idx) => {
      if (idx > 0) {
        stageActionChipsEl.appendChild(createEl('span', 'action-arrow', '→'));
      }
      stageActionChipsEl.appendChild(createEl('span', 'action-chip', stepLabel));
    });
  }

  function renderStage0() {
    stageKickerEl.textContent = 'STAGE 01 · AUDIT DUAL SCORECARDS';
    stageHeadlineEl.textContent = 'Passing SEO tags can still hide lifeless AI slop.';
    renderActionChips(['Open Side Panel', 'Click Audit', 'Compare 2 Rings']);
    simUrlEl.textContent = 'example.com/post/http-caching';
    stageMicroCaptionEl.textContent =
      'Toggle "AI Brochure" vs "Real Builder" in the browser bar to watch both rings react live.';

    simChromeControlsEl.replaceChildren();
    for (const [id, label] of [
      ['brochure', 'AI Brochure (96 / 54)'],
      ['builder', 'Real Builder (96 / 95)']
    ]) {
      const btn = createEl('button', 'sandbox-btn', label);
      btn.type = 'button';
      btn.setAttribute('aria-pressed', String(stage0Sample === id));
      btn.addEventListener('click', () => {
        stopTour();
        stage0Sample = id;
        renderStage0();
      });
      simChromeControlsEl.appendChild(btn);
    }

    const isBrochure = stage0Sample === 'brochure';
    simPageCanvasEl.replaceChildren();
    if (isBrochure) {
      simPageCanvasEl.append(
        createEl('span', 'badge badge-warn', 'Simulated Draft · Textbook AI Brochure'),
        createEl('h3', 'sim-article-h1', 'I. Introduction: A New Dawn for HTTP Caching'),
        createEl(
          'p',
          'sim-article-p',
          'In today\'s fast-paced digital world, organizations must delve into how this revolutionary caching powerhouse unlocks Effortless Excellence across modern enterprise ecosystems.'
        ),
        createEl(
          'pre',
          'sim-code',
          '<!-- Metadata & Schema Look Clean -->\n<title>HTTP Caching Guide (520px)</title>\n<script type="application/ld+json">\n  {"@type":"BlogPosting","author":{"@type":"Person"}}\n</script>'
        )
      );
      const strip = createEl('div', 'sim-meta-strip');
      strip.append(
        createEl('span', 'badge badge-pass', '✓ Title & H1'),
        createEl('span', 'badge badge-pass', '✓ Person JSON-LD'),
        createEl('span', 'badge badge-fail', '✕ 0 Friction Cues'),
        createEl('span', 'badge badge-fail', '✕ Roman Outline')
      );
      simPageCanvasEl.appendChild(strip);
    } else {
      simPageCanvasEl.append(
        createEl('span', 'badge badge-pass', 'Simulated Post · Authentic Builder Voice'),
        createEl('h3', 'sim-article-h1', 'Why Stale-While-Revalidate Broke Our Checkout Cart'),
        createEl(
          'p',
          'sim-article-p',
          'When we turned on stale-while-revalidate for /api/cart, Safari served 409 conflicts for 12 seconds after coupon edits. Scope SWR to GET catalog routes and bypass authenticated mutations.'
        ),
        createEl(
          'pre',
          'sim-code',
          'Cache-Control: private, no-store  # /api/cart mutations\nCache-Control: public, max-age=60, stale-while-revalidate=300 # /api/catalog'
        )
      );
      const strip = createEl('div', 'sim-meta-strip');
      strip.append(
        createEl('span', 'badge badge-pass', '✓ Title & H1'),
        createEl('span', 'badge badge-pass', '✓ Person JSON-LD'),
        createEl('span', 'badge badge-pass', '✓ Real 409 Trace'),
        createEl('span', 'badge badge-pass', '✓ Punchy Cadence')
      );
      simPageCanvasEl.appendChild(strip);
    }

    simSpStatusEl.className = `badge ${isBrochure ? 'badge-warn' : 'badge-pass'}`;
    simSpStatusEl.textContent = isBrochure ? 'Slop Gap Detected' : 'Authentic Builder';

    simSpBodyEl.replaceChildren();
    const ringsRow = createEl('div', 'stage-rings-row');
    ringsRow.append(
      createStageRing(96, 'Search SEO (16)', 'var(--cyber-primary)'),
      createStageRing(isBrochure ? 54 : 95, 'Human Voice (6)', isBrochure ? 'var(--cyber-danger)' : 'var(--cyber-success)')
    );
    simSpBodyEl.appendChild(ringsRow);

    const rows = isBrochure
      ? [
          ['Outline Scaffolding', 'badge-fail', 'Roman numerals + slogan H2'],
          ['Brochure vs Friction', 'badge-fail', '3 hype phrases · 0 trade-offs'],
          ['Search Metadata & Schema', 'badge-pass', '96/100 · @graph Person verified']
        ]
      : [
          ['Outline Scaffolding', 'badge-pass', 'Concrete problem heading'],
          ['Brochure vs Friction', 'badge-pass', 'Real Safari 409 debugging cue'],
          ['Search Metadata & Schema', 'badge-pass', '96/100 · @graph Person verified']
        ];
    for (const [k, cls, v] of rows) {
      const line = createEl('div', 'kv-line');
      line.append(createEl('strong', '', k), createEl('span', `badge ${cls}`, v));
      simSpBodyEl.appendChild(line);
    }

    const cwvStrip = createEl('div', 'sim-meta-strip');
    cwvStrip.append(
      createEl('span', 'badge badge-pass', 'LCP 1.4s'),
      createEl('span', 'badge badge-pass', 'INP 64ms'),
      createEl('span', 'badge badge-pass', 'CLS 0.004'),
      createEl('span', 'badge badge-info', 'TTFB 180ms')
    );
    simSpBodyEl.appendChild(cwvStrip);
  }

  function renderStage1() {
    stageKickerEl.textContent = 'STAGE 02 · SINGLE-ELEMENT SPOTLIGHT ↗';
    stageHeadlineEl.textContent = 'Click any finding and the exact DOM element glows on your live page.';
    renderActionChips(['Expand Finding', 'Click Spotlight ↗', 'Page Scrolls & Tags']);
    simUrlEl.textContent = 'example.com/post/signal-migration';
    stageMicroCaptionEl.textContent =
      'Click any Spotlight ↗ button in the Side Panel to highlight that exact heading, paragraph, or image.';

    const NODES = [
      {
        btnLabel: 'Outline Scaffolding · Roman H2',
        severity: 'fail',
        badge: 'Spotlight ↗ Outline Heading · Replace slogan with concrete problem',
        tag: 'h2',
        content: 'I. Introduction: A New Dawn for Reactive Signals'
      },
      {
        btnLabel: 'AI Brochure Hype · 3 Buzzwords',
        severity: 'warn',
        badge: 'Spotlight ↗ Brochure Hype · 0 lived trade-offs in paragraph',
        tag: 'p',
        content:
          'In today\'s fast-paced digital world, let\'s delve into how this seamless paradigm unlocks Effortless Excellence.'
      },
      {
        btnLabel: 'Placeholder alt="image" + Missing Dims',
        severity: 'fail',
        badge: 'Spotlight ↗ Image · Add width="1280" height="720" + descriptive alt',
        tag: 'code',
        content: '<img src="signal-graph.png" alt="image">  (natural 1280×720 · non-fill)'
      }
    ];

    simChromeControlsEl.replaceChildren();
    const clearBtn = createEl('button', 'sandbox-btn', 'Clear Spotlight');
    clearBtn.type = 'button';
    clearBtn.setAttribute('aria-pressed', String(stage1SpotIndex === -1));
    clearBtn.addEventListener('click', () => {
      stopTour();
      stage1SpotIndex = -1;
      renderStage1();
    });
    simChromeControlsEl.appendChild(clearBtn);

    simPageCanvasEl.replaceChildren();
    NODES.forEach((n, idx) => {
      const active = stage1SpotIndex === idx;
      const box = createEl('div', `sim-spot-node ${active ? (n.severity === 'fail' ? 'is-spot-fail' : 'is-spot-warn') : ''}`);
      if (active) {
        box.appendChild(createEl('span', `badge badge-${n.severity}`, n.badge));
      }
      if (n.tag === 'h2') {
        box.appendChild(createEl('h3', 'sim-article-h1', n.content));
      } else if (n.tag === 'code') {
        box.appendChild(createEl('pre', 'sim-code', n.content));
      } else {
        box.appendChild(createEl('p', 'sim-article-p', n.content));
      }
      simPageCanvasEl.appendChild(box);
    });

    const footerNote = createEl('div', 'sim-meta-strip');
    footerNote.append(
      createEl('span', 'badge badge-info', 'NgOptimizedImage[fill] auto-excluded'),
      createEl('span', 'badge badge-pass', 'Share badges ignored')
    );
    simPageCanvasEl.appendChild(footerNote);

    simSpStatusEl.className = 'badge badge-info';
    simSpStatusEl.textContent = stage1SpotIndex >= 0 ? `Spotlight #${stage1SpotIndex + 1} Active` : '3 Findings Ready';

    simSpBodyEl.replaceChildren();
    simSpBodyEl.appendChild(createEl('span', 'stage-ring-lbl', 'Click any finding to spotlight it on the left:'));
    NODES.forEach((n, idx) => {
      const btn = createEl('button', `sim-spot-btn ${stage1SpotIndex === idx ? 'is-active' : ''}`);
      btn.type = 'button';
      btn.append(createEl('span', '', n.btnLabel), createEl('span', `badge badge-${n.severity}`, 'Spotlight ↗'));
      btn.addEventListener('click', () => {
        stopTour();
        stage1SpotIndex = idx;
        renderStage1();
      });
      simSpBodyEl.appendChild(btn);
    });
  }

  function renderStage2() {
    stageKickerEl.textContent = 'STAGE 03 · LIVE WORKBENCH, SOCRATIC PROMPTS & AI CRITIC';
    stageHeadlineEl.textContent = 'Cut brochure fluff, check 600px SERP fit, and verify AI quotes.';
    renderActionChips(['Cut Fluff ✂️', 'Fill [YOUR_TAKE]', 'Check 600px SERP']);
    simUrlEl.textContent = 'Workbench · <5ms Live Re-Scorer';
    stageMicroCaptionEl.textContent =
      'Click "Cut Fluff ✂️" and drag the SERP Title slider to run real 600px proportional pixel math live.';

    simChromeControlsEl.replaceChildren();
    const cutBtn = createEl(
      'button',
      'sandbox-btn',
      stage2CutDone ? 'Restore Draft Slop ↺' : 'Cut Fluff & Add [YOUR_TAKE] ✂️'
    );
    cutBtn.type = 'button';
    cutBtn.setAttribute('aria-pressed', String(stage2CutDone));
    cutBtn.addEventListener('click', () => {
      stopTour();
      stage2CutDone = !stage2CutDone;
      renderStage2();
    });
    simChromeControlsEl.appendChild(cutBtn);

    simPageCanvasEl.replaceChildren();
    if (!stage2CutDone) {
      const draftP = createEl('p', 'sim-article-p');
      draftP.append(
        createEl('span', 'slop-strike', "In today's fast-paced digital world,"),
        document.createTextNode(' let\'s '),
        createEl('span', 'slop-strike', 'delve into'),
        document.createTextNode(' how Angular httpResource chains dependent requests with '),
        createEl('span', 'slop-strike', 'Effortless Excellence'),
        document.createTextNode('.')
      );
      simPageCanvasEl.append(createEl('span', 'badge badge-fail', 'Draft Prose · 3 Brochure Fluff Phrases'), draftP);
    } else {
      simPageCanvasEl.append(
        createEl('span', 'badge badge-pass', 'Fluff Cut · Socratic Slot Inserted (+35 Voice)'),
        createEl(
          'p',
          'sim-article-p',
          'Angular httpResource chains dependent requests cleanly. Unwrap error.cause so upstream 404s stay visible.'
        ),
        createEl(
          'div',
          'your-take-box',
          '[YOUR_TAKE: What broke first in your retry UI before you unwrapped error.cause, and when would you avoid chaining?]'
        )
      );
    }

    // Live SERP 600px Pixel Meter using real estimateSerpMetrics()
    const baseTitle = 'Chain Angular httpResource calls without losing 404 errors | Production Guide';
    const currentTitle = baseTitle.slice(0, stage2TitleLen).trim();
    const metrics = estimateSerpMetrics({
      title: currentTitle,
      metaDescription:
        'Recover real HTTP status codes when chaining Angular httpResource calls with error.cause and clear retry boundaries.',
      url: 'https://example.com/post/chain-errors'
    });

    const serpCard = createEl('div', 'sim-serp-card');
    const sliderRow = createEl('div', 'range-row');
    const sliderLbl = createEl('label', '', `SERP Title (${stage2TitleLen} chars):`);
    sliderLbl.htmlFor = 'stage2-serp-slider';
    const slider = createEl('input');
    slider.type = 'range';
    slider.id = 'stage2-serp-slider';
    slider.min = '36';
    slider.max = String(baseTitle.length);
    slider.value = String(stage2TitleLen);
    slider.addEventListener('input', () => {
      stopTour();
      stage2TitleLen = Number(slider.value);
      renderStage2();
    });
    const pxBadge = createEl(
      'span',
      `badge ${metrics.titlePx <= metrics.titleMaxPx ? 'badge-pass' : 'badge-warn'}`,
      `${metrics.titlePx}px / ${metrics.titleMaxPx}px`
    );
    sliderRow.append(sliderLbl, slider, pxBadge);

    const bar = createEl('div', 'sim-px-bar');
    const fill = createEl('div', 'sim-px-fill');
    const pct = Math.min(100, Math.round((metrics.titlePx / metrics.titleMaxPx) * 100));
    fill.style.width = `${pct}%`;
    fill.style.backgroundColor =
      metrics.titlePx <= metrics.titleMaxPx ? 'var(--cyber-success)' : 'var(--cyber-danger)';
    bar.appendChild(fill);

    serpCard.append(sliderRow, bar, createEl('div', 'sim-serp-title', metrics.titlePreview));
    simPageCanvasEl.appendChild(serpCard);

    simSpStatusEl.className = `badge ${stage2CutDone ? 'badge-pass' : 'badge-info'}`;
    simSpStatusEl.textContent = stage2CutDone ? 'Voice 54 → 89 (+35)' : '<5ms Live Re-Scorer';

    simSpBodyEl.replaceChildren();
    const ringsRow = createEl('div', 'stage-rings-row');
    ringsRow.append(
      createStageRing(metrics.titlePx <= metrics.titleMaxPx ? 96 : 90, 'Draft SEO', 'var(--cyber-primary)'),
      createStageRing(stage2CutDone ? 89 : 54, 'Draft Voice', stage2CutDone ? 'var(--cyber-success)' : 'var(--cyber-danger)')
    );
    simSpBodyEl.appendChild(ringsRow);

    const aiBox = createEl('div', 'sandbox-output');
    aiBox.append(
      createEl('span', 'badge badge-info', 'Stage 2 Optional · Chrome Built-in AI (0-Key Local)'),
      createEl('div', '', 'Also supports Gemini, OpenAI, DeepSeek, Z.ai (GLM), Claude & Opper.'),
      createEl('span', 'badge badge-pass', 'verifyFlagsAgainstSnapshot(): 0 hallucinated quotes')
    );
    simSpBodyEl.appendChild(aiBox);
  }

  function renderStage3() {
    stageKickerEl.textContent = 'STAGE 04 · SITE SCANNER, LINK GAPS & HISTORY';
    stageHeadlineEl.textContent = 'Audit your whole site weakest-first and track before/after gains.';
    renderActionChips(['Scan Feed/Sitemap', '5-Worker Deep Audit', 'Export MD · CSV · JSON']);
    simUrlEl.textContent = 'example.com/sitemap.xml · 5-Worker Pool';
    stageMicroCaptionEl.textContent =
      'Switch sort order to see how Voice + SEO site prioritization surfaces hidden editorial debt immediately.';

    simChromeControlsEl.replaceChildren();
    for (const [id, label] of [
      ['voice', 'Sort: Weakest Voice'],
      ['seo', 'Sort: Weakest SEO']
    ]) {
      const btn = createEl('button', 'sandbox-btn', label);
      btn.type = 'button';
      btn.setAttribute('aria-pressed', String(stage3SortBy === id));
      btn.addEventListener('click', () => {
        stopTour();
        stage3SortBy = id;
        renderStage3();
      });
      simChromeControlsEl.appendChild(btn);
    }

    const POSTS = [
      { path: '/post/reactive-revolution', seo: 96, voice: 54, tag: 'Voice Slop', cls: 'badge-fail' },
      { path: '/post/httpresource-blob', seo: 88, voice: 94, tag: 'Missing Alt', cls: 'badge-warn' },
      { path: '/post/git-worktree-guide', seo: 95, voice: 95, tag: 'Ref Mode', cls: 'badge-pass' },
      { path: '/post/chain-resources', seo: 96, voice: 97, tag: 'Authentic', cls: 'badge-pass' }
    ].sort((a, b) => (stage3SortBy === 'voice' ? a.voice - b.voice : a.seo - b.seo));

    simPageCanvasEl.replaceChildren();
    const table = createEl('table', 'mini-table');
    const thead = document.createElement('thead');
    const htr = document.createElement('tr');
    for (const h of ['URL Path', 'SEO', 'Voice', 'Priority']) htr.appendChild(createEl('th', '', h));
    thead.appendChild(htr);
    const tbody = document.createElement('tbody');
    for (const row of POSTS) {
      const tr = document.createElement('tr');
      tr.append(createEl('td', '', row.path), createEl('td', '', String(row.seo)), createEl('td', '', String(row.voice)));
      const td = document.createElement('td');
      td.appendChild(createEl('span', `badge ${row.cls}`, row.tag));
      tr.appendChild(td);
      tbody.appendChild(tr);
    }
    table.append(thead, tbody);
    simPageCanvasEl.appendChild(table);

    const chips = createEl('div', 'sim-meta-strip');
    chips.append(
      createEl('span', 'badge badge-info', 'Link Gap: /chain → /httpresource'),
      createEl('span', 'badge badge-pass', 'CMS Import 05:38:11Z Clean'),
      createEl('span', 'badge badge-pass', 'Same-Origin Guard')
    );
    simPageCanvasEl.appendChild(chips);

    simSpStatusEl.className = 'badge badge-pass';
    simSpStatusEl.textContent = '+14 SEO · +35 Voice';

    simSpBodyEl.replaceChildren();
    const histBox = createEl('div', 'sandbox-output');
    histBox.append(
      createEl('span', 'badge badge-info', 'Local URL History (10 Snapshots / URL)'),
      createEl('div', 'kv-line', ''),
      createEl('div', 'kv-line', ''),
      createEl('div', 'kv-line', '')
    );
    const kvLines = histBox.querySelectorAll('.kv-line');
    kvLines[0].append(createEl('strong', '', 'Baseline Draft'), createEl('span', 'badge badge-fail', 'SEO 82 · Voice 60'));
    kvLines[1].append(createEl('strong', '', 'After [YOUR_TAKE]'), createEl('span', 'badge badge-warn', 'SEO 90 · Voice 86'));
    kvLines[2].append(createEl('strong', '', 'After Workbench'), createEl('span', 'badge badge-pass', 'SEO 96 · Voice 95'));

    const exportStrip = createEl('div', 'sim-meta-strip');
    exportStrip.append(
      createEl('span', 'badge badge-info', 'Markdown Backlog'),
      createEl('span', 'badge badge-pass', 'CSV (Formula-Safe)'),
      createEl('span', 'badge badge-info', 'JSON Export')
    );
    simSpBodyEl.append(histBox, exportStrip);
  }

  function renderStage(idx) {
    activeStage = (idx + 4) % 4;
    for (const pill of stagePills) {
      const isActive = Number(pill.dataset.stage) === activeStage;
      if (isActive) {
        pill.setAttribute('aria-current', 'step');
      } else {
        pill.removeAttribute('aria-current');
      }
    }
    if (activeStage === 0) renderStage0();
    else if (activeStage === 1) renderStage1();
    else if (activeStage === 2) renderStage2();
    else renderStage3();
  }

  function getFilteredFeatures() {
    const q = searchQuery.trim().toLowerCase();
    return FEATURES.filter((item) => {
      if (!q) return true;
      const hay = `${item.title} ${item.tagline} ${item.where} ${item.categoryLabel} ${item.steps.join(' ')} ${item.proTip}`.toLowerCase();
      return hay.includes(q);
    });
  }

  function shortPillTitle(title) {
    return title.split(':')[0].split('(')[0].trim();
  }

  function renderFocusedExplorer() {
    const items = getFilteredFeatures();
    resultsCountEl.textContent = `${items.length} / ${FEATURES.length}`;
    emptyStateEl.hidden = items.length > 0;
    sandboxStageEl.hidden = items.length === 0;

    quickTocEl.replaceChildren();
    if (!items.length) return;

    if (!items.some((f) => f.id === activeFeatureId)) {
      activeFeatureId = items[0].id;
    }

    for (const item of items) {
      const pill = createEl('button', 'toc-pill', `${item.index}. ${shortPillTitle(item.title)}`);
      pill.type = 'button';
      pill.setAttribute('role', 'tab');
      pill.setAttribute('aria-selected', String(item.id === activeFeatureId));
      pill.addEventListener('click', () => {
        activeFeatureId = item.id;
        renderFocusedExplorer();
      });
      quickTocEl.appendChild(pill);
    }

    const activeItem = items.find((f) => f.id === activeFeatureId) || items[0];
    sandboxStageEl.replaceChildren();
    sandboxStageEl.dataset.featureId = activeItem.id;

    const cardWrap = createEl('div', '');
    cardWrap.id = activeItem.id;
    cardWrap.style.display = 'flex';
    cardWrap.style.flexDirection = 'column';
    cardWrap.style.gap = '12px';

    const head = createEl('div', 'feature-head');
    const headLeft = createEl('div');
    const metaRow = createEl('div', 'feature-meta-row');
    metaRow.append(
      createEl('span', 'feature-index', activeItem.index),
      createEl('span', 'feature-category', activeItem.categoryLabel),
      createEl('span', 'where-pill', activeItem.where)
    );
    headLeft.append(metaRow, createEl('h3', '', activeItem.title), createEl('p', 'feature-tagline', activeItem.tagline));

    const copyLinkBtn = createEl('button', 'btn-sm', 'Copy Link');
    copyLinkBtn.type = 'button';
    copyLinkBtn.addEventListener('click', async () => {
      const shareUrl = `${location.href.split('#')[0]}#${activeItem.id}`;
      await copyTextWithFeedback(shareUrl, copyLinkBtn, 'Copy Link');
    });
    head.append(headLeft, copyLinkBtn);

    const grid = createEl('div', 'focused-grid');
    const sandboxPane = createEl('div', 'sandbox-pane');
    sandboxPane.append(createEl('h4', '', 'Live Interactive Widget'), buildDemo(activeItem.demoType));

    const detailsDrawer = createEl('div', 'details-drawer');
    const quickChips = createEl('div', 'action-chips');
    activeItem.steps.slice(0, 3).forEach((st, idx) => {
      if (idx > 0) quickChips.appendChild(createEl('span', 'action-arrow', '→'));
      const shortStep = st.split(/[.,:\u2014]/)[0].slice(0, 34).trim();
      quickChips.appendChild(createEl('span', 'action-chip', `${idx + 1}. ${shortStep}`));
    });

    const accordion = createEl('details', 'details-accordion');
    accordion.appendChild(createEl('summary', '', `Exact Steps & Pro Tip (${activeItem.steps.length} steps)`));
    const ol = createEl('ol', 'howto-steps');
    for (const stepText of activeItem.steps) {
      ol.appendChild(createEl('li', '', stepText));
    }
    const tip = createEl('div', 'pro-tip');
    tip.append(createEl('strong', '', 'Pro Tip: '), document.createTextNode(activeItem.proTip));
    accordion.append(ol, tip);

    const openAgentBtn = createEl('button', 'btn-outline', 'View Full Written Spec (Agent Mode) →');
    openAgentBtn.type = 'button';
    openAgentBtn.addEventListener('click', () => {
      setAudienceMode('agent');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    });

    detailsDrawer.append(quickChips, accordion, openAgentBtn);
    grid.append(sandboxPane, detailsDrawer);
    cardWrap.append(head, grid);
    sandboxStageEl.appendChild(cardWrap);
  }

  function stopTour() {
    if (tourTimer) {
      window.clearInterval(tourTimer);
      tourTimer = null;
    }
    if (btnTour) {
      btnTour.classList.remove('is-touring');
      btnTour.textContent = 'Play Tour ▶';
    }
  }

  function startTour() {
    setAudienceMode('human');
    stopTour();
    btnTour.classList.add('is-touring');
    btnTour.textContent = 'Stop Tour ⏹';
    renderStage(0);
    tourTimer = window.setInterval(() => {
      renderStage(activeStage + 1);
    }, 4200);
  }

  // Event wiring
  btnModeHuman.addEventListener('click', () => setAudienceMode('human'));
  btnModeAgent.addEventListener('click', () => setAudienceMode('agent'));

  btnCopyAgentMd.addEventListener('click', async () => {
    await copyTextWithFeedback(buildAgentSpecMarkdown(), btnCopyAgentMd, 'Copy Markdown / llms.txt');
  });

  btnCopyAgentJson.addEventListener('click', async () => {
    await copyTextWithFeedback(buildAgentSpecJson(), btnCopyAgentJson, 'Copy JSON Spec');
  });

  for (const pill of stagePills) {
    pill.addEventListener('click', () => {
      stopTour();
      renderStage(Number(pill.dataset.stage || 0));
    });
  }

  btnStagePrev.addEventListener('click', () => {
    stopTour();
    renderStage(activeStage - 1);
  });

  btnStageNext.addEventListener('click', () => {
    stopTour();
    renderStage(activeStage + 1);
  });

  searchInput.addEventListener('input', () => {
    searchQuery = searchInput.value;
    renderFocusedExplorer();
  });

  btnResetFilters.addEventListener('click', () => {
    searchQuery = '';
    searchInput.value = '';
    renderFocusedExplorer();
  });

  btnTheme.addEventListener('click', () => {
    const order = ['auto', 'dark', 'light'];
    const next = order[(order.indexOf(themeMode) + 1) % order.length];
    applyTheme(next);
  });

  btnTour.addEventListener('click', () => {
    if (tourTimer) stopTour();
    else startTour();
  });

  // Populate Agent Spec pre once
  agentSpecPreEl.textContent = buildAgentSpecMarkdown();

  // Optional query params (?theme=dark&mode=agent&stage=1)
  const params = new URLSearchParams(location.search);
  const qTheme = params.get('theme');
  if (qTheme === 'dark' || qTheme === 'light' || qTheme === 'auto') {
    applyTheme(qTheme);
  }
  const qStage = Number(params.get('stage'));
  if (!Number.isNaN(qStage) && qStage >= 0 && qStage <= 3) {
    activeStage = qStage;
  }
  if (params.get('mode') === 'agent') {
    setAudienceMode('agent');
  }

  // Deep-link hash support (#human-voice-detector, etc.)
  if (location.hash) {
    let targetId = location.hash.slice(1);
    try {
      targetId = decodeURIComponent(targetId);
    } catch {
      // Keep raw hash on malformed %
    }
    if (FEATURES.some((f) => f.id === targetId)) {
      activeFeatureId = targetId;
    }
  }

  renderStage(activeStage);
  renderFocusedExplorer();

  if (location.hash && FEATURES.some((f) => f.id === activeFeatureId)) {
    const explorer = document.querySelector('.sandbox-explorer');
    if (explorer) explorer.scrollIntoView({ block: 'start' });
  }
}
