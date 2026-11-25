import { AI_PROVIDERS } from '../shared/ai-reviewer.js';
import { buildEnhancementPrompt } from '../shared/audit-engine.js';
import { GOOGLE_DOCS } from '../shared/google-docs.js';

export const FEATURES = [
  {
    id: 'page-audit',
    index: '01',
    category: 'audit',
    categoryLabel: 'Page Audit & UX',
    where: 'Top Bar → Audit · All Checks / Issues tabs',
    title: '16-Rule Page Audit & Scorecard',
    tagline: 'Instant 0–100 Quality Alignment Score, risk tier badge, and filtered rule breakdown on any live tab.',
    steps: [
      'Navigate to any blog post, documentation page, or landing page in Chrome.',
      'Open the Side Panel and click the Audit button in the top-right header (or enable Auto-audit in Settings).',
      'Review the top Scorecard ring: Low Derank Risk (≥82, 0 fails), Needs Human Polish (62–81), or High Derank Risk (<62 or ≥3 fails).',
      'Switch between All Checks and Issues (N) to focus only on Risk/Polish items, or use Expand all / Collapse all.'
    ],
    proTip: 'Main content detection separates <article>/<main> from nav/footer chrome and credits <pre> code blocks so engineering tutorials are never misflagged as thin content.',
    demoType: 'scorecard'
  },
  {
    id: 'on-page-highlighter',
    index: '02',
    category: 'audit',
    categoryLabel: 'Page Audit & UX',
    where: 'Check Card → Highlight on page · Toolbar → Clear highlights',
    title: 'Live On-Page DOM Highlighter',
    tagline: 'Spot exact AI clichés, walls of text, and broken image tags directly on the webpage.',
    steps: [
      'Expand any check card that carries DOM matches (such as AI Filler Clichés, Human Readability, or Images & Alt Quality).',
      'Click Highlight on page inside the check card.',
      'The extension scrolls smoothly to the first flagged element and outlines matching paragraphs or images right inside your tab.',
      'Click Clear highlights in the Side Panel toolbar whenever you want to restore a clean page view.'
    ],
    proTip: 'Highlighter annotations run strictly inside an isolated visual overlay on the active tab and leave zero permanent DOM edits behind.',
    demoType: 'highlighter'
  },
  {
    id: 'enhancement-prompts',
    index: '03',
    category: 'prompts-ai',
    categoryLabel: 'Prompts & AI',
    where: 'Check Card → Copy Prompt for Enhancement · Toolbar → Copy All Prompt',
    title: 'Targeted Enhancement Prompts',
    tagline: 'Copy ready-to-paste LLM fix prompts with exact page evidence, Google citations, and anti-fabrication guardrails.',
    steps: [
      'Open Settings (⚙) to pick your Target Audience / Tone (Technical, Tutorial, or General) and Max Extracted Content Length (3k / 6k / 12k chars).',
      'Click Copy Prompt for Enhancement inside any Risk or Polish card to fix one specific issue—or click Copy All Prompt in the toolbar to combine every flagged item.',
      'Paste into your favorite editor or AI chat; the prompt instructs the model to insert [AUTHOR_TODO: ...] markers instead of inventing fake benchmarks or personal stories.'
    ],
    proTip: 'Keeping "Include extracted page text & headings" checked gives the LLM your actual structure so your technical voice stays intact.',
    demoType: 'prompts'
  },
  {
    id: 'ai-semantic-reviewer',
    index: '04',
    category: 'prompts-ai',
    categoryLabel: 'Prompts & AI',
    where: 'Settings (⚙) → Optional AI Semantic Reviewer · Toolbar → AI Review',
    title: '6-Provider BYO-Key AI Semantic Reviewer',
    tagline: 'Evaluate real Information Gain & E-E-A-T depth using Gemini, OpenAI, DeepSeek, Z.ai (GLM), Claude, or Opper AI.',
    steps: [
      'Click Settings (⚙) and choose your Provider: Google Gemini, OpenAI, DeepSeek, Z.ai (GLM), Anthropic Claude, or Opper AI.',
      'Enter your API key (saved per provider locally inside chrome.storage.local) and optionally set a Model ID or Custom Endpoint URL.',
      'Click Test Connection to verify credentials and measure live response latency before saving.',
      'After running Audit on a page, click AI Review in the toolbar to get Information Gain scoring, E-E-A-T strengths, and rewrite suggestions.'
    ],
    proTip: 'Z.ai Coding Plan subscribers can paste https://api.z.ai/api/coding/paas/v4/chat/completions into Custom Endpoint URL and use models like glm-5.3 or glm-4.7.',
    demoType: 'providers'
  },
  {
    id: 'site-feed-scanner',
    index: '05',
    category: 'site-history',
    categoryLabel: 'Site & History',
    where: 'Tab → Site & Links → Scan Feed',
    title: 'Site-Wide Feed & Sitemap Scanner',
    tagline: 'Scan /feed.xml, /rss.xml, or /sitemap.xml to catch scaled-content publishing spikes and duplicate titles.',
    steps: [
      'Open any page on your domain and switch to the Site & Links tab.',
      'Click Scan Feed to inspect your origin\'s RSS, Atom, or XML sitemap automatically.',
      'Review detected posts per day, duplicate or templated title clusters, and scaled-content burst warnings (≥5 posts/day) mapped to Google\'s Scaled Content Abuse policy.'
    ],
    proTip: 'Run Scan Feed after bulk imports or CMS migrations to make sure no programmatic template accidentally published duplicate titles.',
    demoType: 'feed-scan'
  },
  {
    id: 'deep-audit-posts',
    index: '06',
    category: 'site-history',
    categoryLabel: 'Site & History',
    where: 'Tab → Site & Links → Deep Audit (10 Posts)',
    title: '10-Post Deep Audit Ranking',
    tagline: 'Automatically fetch and score up to 10 recent posts in a table sorted weakest-first.',
    steps: [
      'Open the Site & Links tab on your blog or website.',
      'Click Deep Audit (10 Posts) to fetch up to 10 URLs from your feed/sitemap and run the deterministic audit engine on each.',
      'Inspect the ranked table starting from the lowest-scoring post upward so you immediately know which old article to refresh first.'
    ],
    proTip: 'Great for showing clients or editors a concrete priority queue of which posts drag site quality down.',
    demoType: 'deep-audit'
  },
  {
    id: 'internal-links',
    index: '07',
    category: 'site-history',
    categoryLabel: 'Site & History',
    where: 'Tab → Site & Links (auto-runs with Deep Audit)',
    title: 'Internal Link Gaps & Cannibalization',
    tagline: 'Discover related posts you forgot to cross-link and spot overlapping titles competing for the same query.',
    steps: [
      'Run Deep Audit (10 Posts) from the Site & Links tab.',
      'Scroll to the Internal Linking & Cannibalization cards rendered right below the 10-post score table.',
      'Add suggested internal links between topically related articles and merge or differentiate pairs flagged with ≥45% title overlap.'
    ],
    proTip: 'Linking older deep-dive guides from newer release posts lifts crawl discovery and reader session depth without adding filler.',
    demoType: 'internal-links'
  },
  {
    id: 'score-history',
    index: '08',
    category: 'site-history',
    categoryLabel: 'Site & History',
    where: 'Tab → History · Scorecard Delta Pill',
    title: 'Before / After Score History & Deltas',
    tagline: 'Track up to 10 local snapshots per URL and see exact +pts score improvements after editing.',
    steps: [
      'Audit a draft or live post once to record its baseline snapshot in chrome.storage.local.',
      'Apply improvements (trim clichés, add benchmarks, fix alt text or metadata) and click Audit again.',
      'Check the Score Delta badge (e.g. +18 pts) beside the Scorecard ring and open the History tab to compare timestamps or clear stored logs.'
    ],
    proTip: 'All history stays on your device only—making it easy to prove before/after editorial progress in a screen share.',
    demoType: 'history'
  },
  {
    id: 'cwv-inspector',
    index: '09',
    category: 'audit',
    categoryLabel: 'Page Audit & UX',
    where: 'All Checks → Core Web Vitals & Page Experience',
    title: 'Core Web Vitals & Technical UX Check',
    tagline: 'Reads live buffered LCP, CLS, and TTFB telemetry and flags missing <img> dimensions or lazy hero images.',
    steps: [
      'Load your page normally and wait a moment for Largest Contentful Paint to settle, then click Audit.',
      'Expand Core Web Vitals & Page Experience in the check list to see measured LCP, CLS, and TTFB badges.',
      'If images cause layout shifts or a hero banner has loading="lazy", click Highlight on page to inspect those exact elements.'
    ],
    proTip: 'Explicit width and height attributes on every <img> plus fetchpriority="high" (without loading="lazy") on the hero image prevent most blog CLS/LCP regressions.',
    demoType: 'cwv'
  },
  {
    id: 'export-automation',
    index: '10',
    category: 'setup-docs',
    categoryLabel: 'Export & Settings',
    where: 'Toolbar → Copy MD Report / Theme / Guide ? · Tabs → 2026 Docs',
    title: 'Markdown Export, Auto-Audit, Themes & Docs',
    tagline: 'Share full Markdown reports, toggle Auto / Dark / Light themes, and browse verified 2026 Google docs + Mindmap.',
    steps: [
      'Click Copy MD Report in the toolbar to copy a clean Markdown scorecard + failing checks list for PRs, Notion, or Jira tickets.',
      'Use Theme: Auto in the toolbar (or Settings ⚙) to switch between Auto, AliDevHub Dark cyberpunk, and High-Contrast Light.',
      'Enable Auto-audit when switching or loading tabs in Settings (⚙) for hands-free checking while browsing.',
      'Open Guide ? for the animated SEO Rules Mindmap or visit the 2026 Docs tab for direct official Google links.'
    ],
    proTip: 'Every check card includes its own Visual Guide ↗ deep link that jumps straight to that rule node on the Mindmap board.',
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
      id: 'low',
      label: 'Low Risk (94)',
      score: 94,
      badgeClass: 'badge badge-pass',
      badgeText: 'Low Derank Risk',
      summary: 'Strong Information Gain, verified Person schema, and clean CWV metrics.',
      checks: [
        { name: 'AI Filler & Clichés', status: 'pass', note: '0 clichés per 1,000 prose words' },
        { name: 'E-E-A-T Authorship', status: 'pass', note: 'Named author + Person JSON-LD verified' }
      ]
    },
    {
      id: 'polish',
      label: 'Polish (74)',
      score: 74,
      badgeClass: 'badge badge-warn',
      badgeText: 'Needs Human Polish',
      summary: 'Readable structure, but 2 clichés and missing image dimensions lowered the score.',
      checks: [
        { name: 'AI Filler & Clichés', status: 'warn', note: '2 cliché phrases flagged in intro' },
        { name: 'Images & Alt Quality', status: 'fail', note: '1 hero diagram missing width/height' }
      ]
    },
    {
      id: 'high',
      label: 'High Risk (48)',
      score: 48,
      badgeClass: 'badge badge-fail',
      badgeText: 'High Derank Risk',
      summary: '3+ failed checks detected: thin generic prose, no author identity, and empty meta description.',
      checks: [
        { name: 'Author Identity', status: 'fail', note: 'Generic "Admin" byline with no date' },
        { name: 'Metadata Fact-Check', status: 'fail', note: 'Missing meta description & canonical mismatch' }
      ]
    }
  ];

  let activePreset = PRESETS[0];
  let issuesOnly = false;

  const render = () => {
    out.replaceChildren();
    const row = createEl('div', 'demo-score-row');
    const ring = createEl('div', 'demo-ring', String(activePreset.score));
    const right = createEl('div');
    const badge = createEl('span', activePreset.badgeClass, activePreset.badgeText);
    const p = createEl('p', '', activePreset.summary);
    p.style.margin = '4px 0 0';
    right.append(badge, p);
    row.append(ring, right);
    out.appendChild(row);

    const visibleChecks = issuesOnly
      ? activePreset.checks.filter((c) => c.status !== 'pass')
      : activePreset.checks;

    if (!visibleChecks.length) {
      out.appendChild(createEl('span', 'badge badge-pass', 'Issues (0) — Clean page!'));
    } else {
      for (const item of visibleChecks) {
        const line = createEl('div', 'kv-line');
        line.append(
          createEl('strong', '', item.name),
          createEl('span', `badge badge-${item.status}`, item.note)
        );
        out.appendChild(line);
      }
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

  const filterBtn = createEl('button', 'sandbox-btn', 'Filter: Issues Only');
  filterBtn.type = 'button';
  filterBtn.setAttribute('aria-pressed', 'false');
  filterBtn.addEventListener('click', () => {
    issuesOnly = !issuesOnly;
    filterBtn.setAttribute('aria-pressed', String(issuesOnly));
    render();
  });
  toolbar.appendChild(filterBtn);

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
    '"In today\'s fast-paced digital world, let\'s delve into the ever-evolving landscape of Angular signals—a true game-changer."'
  );
  const p2 = createEl(
    'p',
    'hl-wall',
    'Dense 140-word unbroken paragraph with uniform sentence lengths and zero subheadings—hard to scan on mobile screens and lacks real benchmarks or error traces.'
  );
  const imgBox = createEl('div', 'mock-img-box', '<img src="screenshot-1.png" alt="">  ← missing width/height & generic alt');
  const legend = createEl('div', 'kv-line');
  legend.append(
    createEl('span', 'badge badge-warn', 'Cliché Match'),
    createEl('span', 'badge badge-fail', 'Wall of Text (>115w)'),
    createEl('span', 'badge badge-info', 'Missing <img> dims')
  );

  out.append(p1, p2, imgBox, legend);

  const btnHighlight = createEl('button', 'sandbox-btn', 'Highlight on page');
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

  let tone = 'technical';
  let maxChars = 6000;

  const sampleCheck = {
    id: 'ai-cliche-density',
    status: 'warn',
    score: 68,
    title: 'AI Filler & Cliché Phrasing',
    summary: '2 common AI filler clichés detected in opening paragraphs.',
    howToHumanize: 'Replace generic transitions with the specific problem, command, or metric observed.',
    evidence: ['Matched "delve into" & "ever-evolving landscape" in <article> intro.'],
    docRef: GOOGLE_DOCS.SQRG_LOW_EFFORT
  };

  const sampleAudit = {
    url: 'https://blog.alidevhub.com/post/angular-httpresource-errors',
    pageType: 'article',
    title: 'Handling HTTP Errors in Angular httpResource',
    overallScore: 76,
    riskLabel: 'Needs Human Polish',
    checks: [sampleCheck]
  };

  const sampleSnapshot = {
    title: 'Handling HTTP Errors in Angular httpResource',
    h1Text: 'Handling HTTP Errors in Angular httpResource',
    headings: [{ tag: 'H2', text: 'Why error() hides 404 details' }],
    paragraphs: [
      { text: 'In today\'s fast-paced digital world, let\'s delve into handling httpResource errors in Angular 21.' },
      { text: 'When chaining resources, checking statusCode() directly exposes the real upstream HTTP failure.' }
    ]
  };

  const renderPrompt = () => {
    const promptText = buildEnhancementPrompt(sampleAudit, sampleSnapshot, {
      audienceTone: tone,
      includeContent: true,
      maxContentChars: maxChars,
      checkIds: ['ai-cliche-density']
    });
    pre.textContent = promptText;
  };

  const toneSelect = createEl('select');
  toneSelect.setAttribute('aria-label', 'Target tone');
  for (const [val, label] of [
    ['technical', 'Tone: Technical'],
    ['tutorial', 'Tone: Tutorial'],
    ['general', 'Tone: General']
  ]) {
    const opt = createEl('option', '', label);
    opt.value = val;
    toneSelect.appendChild(opt);
  }
  toneSelect.addEventListener('change', () => {
    tone = toneSelect.value;
    renderPrompt();
  });

  const lenSelect = createEl('select');
  lenSelect.setAttribute('aria-label', 'Max extracted length');
  for (const [val, label] of [
    ['3000', 'Length: 3,000 chars'],
    ['6000', 'Length: 6,000 chars'],
    ['12000', 'Length: 12,000 chars']
  ]) {
    const opt = createEl('option', '', label);
    opt.value = val;
    if (val === '6000') opt.selected = true;
    lenSelect.appendChild(opt);
  }
  lenSelect.addEventListener('change', () => {
    maxChars = Number(lenSelect.value);
    renderPrompt();
  });

  const copyBtn = createEl('button', 'sandbox-btn', 'Copy Sample Prompt');
  copyBtn.type = 'button';
  copyBtn.addEventListener('click', async () => {
    await copyTextWithFeedback(pre.textContent, copyBtn, 'Copy Sample Prompt');
  });

  renderPrompt();
  out.appendChild(pre);
  toolbar.append(toneSelect, lenSelect, copyBtn);
  wrap.append(toolbar, out);
  return wrap;
}

function buildProviderDemo() {
  const wrap = createEl('div');
  const toolbar = createEl('div', 'sandbox-toolbar');
  const out = createEl('div', 'sandbox-output');

  const providerIds = Object.keys(AI_PROVIDERS);
  let activeId = 'deepseek';

  const renderProvider = (testNote = '') => {
    out.replaceChildren();
    const cfg = AI_PROVIDERS[activeId];

    const header = createEl('div', 'kv-line');
    header.append(
      createEl('strong', '', cfg.label),
      createEl('span', 'badge badge-info', `Default: ${cfg.defaultModel}`)
    );

    const endpoint = createEl('div', '', `Endpoint: ${cfg.endpoint}`);
    endpoint.style.fontFamily = 'var(--font-mono)';
    endpoint.style.fontSize = '11.5px';
    endpoint.style.wordBreak = 'break-all';

    const note = createEl(
      'div',
      '',
      activeId === 'zai'
        ? 'Tip: Supports optional Coding Plan endpoint override (https://api.z.ai/api/coding/paas/v4/chat/completions) & glm-5.3.'
        : `Key format hint: ${cfg.keyPlaceholder} · Stored per-provider locally in Chrome.`
    );

    const status = createEl(
      'span',
      testNote ? 'badge badge-pass' : 'badge badge-info',
      testNote || 'Ready for Test Connection in Settings (⚙)'
    );

    const sampleBox = createEl('pre', 'prompt-preview');
    sampleBox.textContent = JSON.stringify(
      {
        informationGainScore: 89,
        verdict: 'Concrete production Angular workaround with reproducible code; minimal filler.',
        eeatStrengths: ['First-hand debugging notes', 'Verified benchmark numbers'],
        aiSlopFlags: ['Consider replacing "seamless" in paragraph 1']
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
    renderProvider(`Preview OK · ${cfg.label} (${cfg.defaultModel}) · simulated check`);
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
        createEl('span', 'badge badge-pass', 'Healthy Cadence · /feed.xml (22 posts)'),
        createEl('div', 'kv-line', ''),
        createEl('p', '', 'Max daily publishing rate: 1 post/day · Duplicate titles: 0 · Scaled-content spike risk: None.')
      );
      out.querySelector('.kv-line').append(
        createEl('strong', '', 'Source Detected: /feed.xml'),
        createEl('span', 'badge badge-info', '0 template clusters')
      );
    } else {
      out.append(
        createEl('span', 'badge badge-fail', 'Spike Alert · /sitemap.xml (84 URLs)'),
        createEl('p', '', 'Detected 14 posts published on 2026-11-12 and 6 near-identical templated titles ("Best X for Y in 2026").')
      );
    }
  };

  const healthyBtn = createEl('button', 'sandbox-btn', 'Sample: Healthy Blog Feed');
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
    { title: '/post/legacy-rxjs-tips', score: 61, tier: 'High Risk', badge: 'badge-fail' },
    { title: '/post/ssr-hydration-notes', score: 77, tier: 'Polish', badge: 'badge-warn' },
    { title: '/post/angular-httpresource-errors', score: 94, tier: 'Low Risk', badge: 'badge-pass' },
    { title: '/post/standalone-testing-guide', score: 96, tier: 'Low Risk', badge: 'badge-pass' }
  ];

  let weakestFirst = true;

  const render = () => {
    out.replaceChildren();
    const sorted = [...POSTS].sort((a, b) => (weakestFirst ? a.score - b.score : b.score - a.score));
    const table = createEl('table', 'mini-table');
    const thead = document.createElement('thead');
    const hRow = document.createElement('tr');
    for (const label of ['Post Path', 'Score', 'Status']) {
      hRow.appendChild(createEl('th', '', label));
    }
    thead.appendChild(hRow);
    const tbody = document.createElement('tbody');
    for (const rowData of sorted) {
      const tr = document.createElement('tr');
      tr.appendChild(createEl('td', '', rowData.title));
      tr.appendChild(createEl('td', '', `${rowData.score}/100`));
      const tdStatus = document.createElement('td');
      tdStatus.appendChild(createEl('span', `badge ${rowData.badge}`, rowData.tier));
      tr.appendChild(tdStatus);
      tbody.appendChild(tr);
    }
    table.append(thead, tbody);
    out.appendChild(table);
  };

  const sortWeakBtn = createEl('button', 'sandbox-btn', 'Sort: Weakest First');
  sortWeakBtn.type = 'button';
  sortWeakBtn.setAttribute('aria-pressed', 'true');

  const sortBestBtn = createEl('button', 'sandbox-btn', 'Sort: Strongest First');
  sortBestBtn.type = 'button';
  sortBestBtn.setAttribute('aria-pressed', 'false');

  sortWeakBtn.addEventListener('click', () => {
    weakestFirst = true;
    sortWeakBtn.setAttribute('aria-pressed', 'true');
    sortBestBtn.setAttribute('aria-pressed', 'false');
    render();
  });

  sortBestBtn.addEventListener('click', () => {
    weakestFirst = false;
    sortWeakBtn.setAttribute('aria-pressed', 'false');
    sortBestBtn.setAttribute('aria-pressed', 'true');
    render();
  });

  render();
  toolbar.append(sortWeakBtn, sortBestBtn);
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
        createEl('div', '', 'From: "Angular Signal Forms Deep Dive" → Suggest linking to "Validating Async Controls in Angular" (shared topic tokens: angular, forms, validation).'),
        createEl('div', '', 'From: "Zoneless Change Detection" → Suggest linking to "Migrating OnPush Components" (0 outbound links between them).')
      );
    } else {
      out.append(
        createEl('span', 'badge badge-warn', '52% Title Overlap · Cannibalization Warning'),
        createEl('div', '', '"Angular Signals Guide 2026" ↔ "Complete Guide to Angular Signals" — consider canonicalizing or separating beginner intro vs advanced benchmark scope.')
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
    { score: 58, delta: 'Baseline', tier: 'High Risk', badge: 'badge-fail', note: 'Initial draft: 4 AI clichés, missing author schema, missing hero dimensions.' },
    { score: 79, delta: '+21 pts', tier: 'Needs Polish', badge: 'badge-warn', note: 'Re-audit after Copy Prompt rewrite: clichés removed and code benchmark added.' },
    { score: 94, delta: '+15 pts', tier: 'Low Risk', badge: 'badge-pass', note: 'Final publish check: added explicit <img> width/height, Person JSON-LD, and verified description.' }
  ];

  const update = () => {
    const st = STAGES[Number(slider.value)];
    statusText.className = `badge ${st.badge}`;
    statusText.textContent = `${st.score}/100 (${st.delta})`;
    details.textContent = `${st.tier} — ${st.note}`;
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

  const clsSlider = createEl('input');
  clsSlider.type = 'range';
  clsSlider.id = 'demo-cwv-cls';
  clsSlider.min = '0';
  clsSlider.max = '0.35';
  clsSlider.step = '0.01';
  clsSlider.value = '0.03';

  const lcpOut = createEl('span', 'badge');
  const clsOut = createEl('span', 'badge');
  const verdict = createEl('div');

  const lcpRow = createEl('div', 'range-row');
  const lcpLbl = createEl('label', '', 'LCP:');
  lcpLbl.htmlFor = 'demo-cwv-lcp';
  lcpRow.append(lcpLbl, lcpSlider, lcpOut);

  const clsRow = createEl('div', 'range-row');
  const clsLbl = createEl('label', '', 'CLS:');
  clsLbl.htmlFor = 'demo-cwv-cls';
  clsRow.append(clsLbl, clsSlider, clsOut);

  const update = () => {
    const lcp = Number(lcpSlider.value);
    const cls = Number(clsSlider.value);
    const lcpPass = lcp <= 2500;
    const clsPass = cls <= 0.1;

    lcpOut.className = `badge ${lcpPass ? 'badge-pass' : lcp <= 4000 ? 'badge-warn' : 'badge-fail'}`;
    lcpOut.textContent = `${(lcp / 1000).toFixed(1)}s`;

    clsOut.className = `badge ${clsPass ? 'badge-pass' : cls <= 0.25 ? 'badge-warn' : 'badge-fail'}`;
    clsOut.textContent = cls.toFixed(2);

    verdict.textContent = lcpPass && clsPass
      ? 'Good Core Web Vitals: hero image preloaded and explicit image dimensions keep layout shifts near zero.'
      : 'Action needed: check Highlight on page for loading="lazy" hero images or <img> tags missing width/height.';
  };

  lcpSlider.addEventListener('input', update);
  clsSlider.addEventListener('input', update);
  update();

  out.append(lcpRow, clsRow, verdict);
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
        '# Google Quality & Anti-Slop Audit Report',
        '- URL: https://blog.alidevhub.com/post/demo',
        '- Score: 92/100 (Low Derank Risk)',
        '- Checks Flagged: 1 polish warning',
        '  - [WARN] Meta Description: 169 chars (trim <= 160)'
      ].join('\n');
      out.appendChild(pre);
    } else if (tab === 'settings') {
      out.append(
        createEl('span', 'badge badge-info', 'Settings (⚙) Automation'),
        createEl('div', '', '• Auto-audit when switching or loading tabs (hands-free review)'),
        createEl('div', '', '• Theme switcher: Auto (System), AliDevHub Dark, or High-Contrast Light'),
        createEl('div', '', '• Prompt defaults: Tone + Max Extracted Content (3k / 6k / 12k)')
      );
    } else {
      out.append(
        createEl('span', 'badge badge-pass', 'Official 2026 Docs & Visual Mindmap'),
        createEl('div', '', '• 2026 Docs tab lists October–November 2026 Google Search Central updates with direct links.'),
        createEl('div', '', '• Guide ? opens the interactive SVG Mindmap Drawing Board (`docs/guide.html`).')
      );
    }
  };

  for (const [id, label] of [
    ['md', 'Copy MD Report'],
    ['settings', 'Auto-Audit & Themes'],
    ['docs', '2026 Docs & Mindmap']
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

if (typeof document !== 'undefined') {
  const quickTocEl = document.getElementById('quick-toc');
  const featuresListEl = document.getElementById('features-list');
  const resultsCountEl = document.getElementById('results-count');
  const emptyStateEl = document.getElementById('empty-state');
  const searchInput = document.getElementById('feature-search');
  const btnTheme = document.getElementById('btn-theme');
  const btnTour = document.getElementById('btn-tour');
  const btnResetFilters = document.getElementById('btn-reset-filters');
  const filterChips = Array.from(document.querySelectorAll('.filter-chip'));

  let activeCategory = 'all';
  let searchQuery = '';
  let themeMode = 'auto';
  let tourTimer = null;
  let tourIndex = 0;

  function applyTheme(next) {
    themeMode = next;
    document.documentElement.dataset.theme = next;
    btnTheme.textContent = `Theme: ${next[0].toUpperCase()}${next.slice(1)}`;
  }

  function getFilteredFeatures() {
    const q = searchQuery.trim().toLowerCase();
    return FEATURES.filter((item) => {
      const matchesCat = activeCategory === 'all' || item.category === activeCategory;
      if (!matchesCat) return false;
      if (!q) return true;
      const hay = `${item.title} ${item.tagline} ${item.where} ${item.steps.join(' ')} ${item.proTip}`.toLowerCase();
      return hay.includes(q);
    });
  }

  function renderQuickToc(items) {
    quickTocEl.replaceChildren();
    for (const item of items) {
      const a = createEl('a', 'toc-pill', `${item.index}. ${item.title}`);
      a.href = `#${item.id}`;
      a.addEventListener('click', () => {
        for (const c of document.querySelectorAll('.feature-card.is-tour-active')) {
          c.classList.remove('is-tour-active');
        }
        const target = document.getElementById(item.id);
        if (target) {
          target.classList.add('is-tour-active');
        }
      });
      quickTocEl.appendChild(a);
    }
  }

  function renderFeatures() {
    const items = getFilteredFeatures();
    resultsCountEl.textContent = `Showing ${items.length} of ${FEATURES.length} features`;
    renderQuickToc(items);

    featuresListEl.replaceChildren();
    emptyStateEl.hidden = items.length > 0;

    for (const item of items) {
      const card = createEl('article', 'feature-card');
      card.id = item.id;
      card.setAttribute('aria-labelledby', `title-${item.id}`);

      const head = createEl('div', 'feature-head');
      const headLeft = createEl('div');
      const metaRow = createEl('div', 'feature-meta-row');
      metaRow.append(
        createEl('span', 'feature-index', item.index),
        createEl('span', 'feature-category', item.categoryLabel),
        createEl('span', 'where-pill', item.where)
      );

      const h3 = createEl('h3', '', item.title);
      h3.id = `title-${item.id}`;
      const tagline = createEl('p', 'feature-tagline', item.tagline);
      headLeft.append(metaRow, h3, tagline);

      const copyLinkBtn = createEl('button', 'btn-sm', 'Copy Link');
      copyLinkBtn.type = 'button';
      copyLinkBtn.addEventListener('click', async () => {
        const shareUrl = `${location.href.split('#')[0]}#${item.id}`;
        await copyTextWithFeedback(shareUrl, copyLinkBtn, 'Copy Link');
      });

      head.append(headLeft, copyLinkBtn);

      const grid = createEl('div', 'feature-grid');

      const howtoPane = createEl('div', 'howto-pane');
      howtoPane.appendChild(createEl('h4', '', 'How to Use It'));
      const ol = createEl('ol', 'howto-steps');
      for (const stepText of item.steps) {
        ol.appendChild(createEl('li', '', stepText));
      }
      const tip = createEl('div', 'pro-tip');
      tip.append(createEl('strong', '', 'Pro Tip: '), document.createTextNode(item.proTip));
      howtoPane.append(ol, tip);

      const sandboxPane = createEl('div', 'sandbox-pane');
      sandboxPane.appendChild(createEl('h4', '', 'Interactive Preview'));
      sandboxPane.appendChild(buildDemo(item.demoType));

      grid.append(howtoPane, sandboxPane);
      card.append(head, grid);
      featuresListEl.appendChild(card);
    }
  }

  function stopTour() {
    if (tourTimer) {
      window.clearInterval(tourTimer);
      tourTimer = null;
    }
    btnTour.classList.remove('is-touring');
    btnTour.textContent = 'Step Tour ▶';
    for (const card of document.querySelectorAll('.feature-card.is-tour-active')) {
      card.classList.remove('is-tour-active');
    }
  }

  function highlightTourCard(cards, idx) {
    for (const c of cards) c.classList.remove('is-tour-active');
    const target = cards[idx];
    if (!target) return;
    target.classList.add('is-tour-active');
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    target.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'center' });
  }

  function startTour() {
    const cards = Array.from(document.querySelectorAll('.feature-card'));
    if (!cards.length) return;
    stopTour();
    btnTour.classList.add('is-touring');
    btnTour.textContent = 'Stop Tour ⏹';
    tourIndex = 0;
    highlightTourCard(cards, tourIndex);

    tourTimer = window.setInterval(() => {
      const liveCards = Array.from(document.querySelectorAll('.feature-card'));
      if (!liveCards.length) {
        stopTour();
        return;
      }
      tourIndex = (tourIndex + 1) % liveCards.length;
      highlightTourCard(liveCards, tourIndex);
    }, 4500);
  }

  for (const chip of filterChips) {
    chip.addEventListener('click', () => {
      stopTour();
      activeCategory = chip.dataset.category || 'all';
      for (const c of filterChips) {
        c.setAttribute('aria-pressed', String(c === chip));
      }
      renderFeatures();
    });
  }

  searchInput.addEventListener('input', () => {
    stopTour();
    searchQuery = searchInput.value;
    renderFeatures();
  });

  btnResetFilters.addEventListener('click', () => {
    stopTour();
    activeCategory = 'all';
    searchQuery = '';
    searchInput.value = '';
    for (const c of filterChips) {
      c.setAttribute('aria-pressed', String(c.dataset.category === 'all'));
    }
    renderFeatures();
  });

  btnTheme.addEventListener('click', () => {
    const order = ['auto', 'dark', 'light'];
    const next = order[(order.indexOf(themeMode) + 1) % order.length];
    applyTheme(next);
  });

  btnTour.addEventListener('click', () => {
    if (tourTimer) {
      stopTour();
    } else {
      startTour();
    }
  });

  renderFeatures();

  if (location.hash) {
    const targetId = decodeURIComponent(location.hash.slice(1));
    const targetEl = document.getElementById(targetId);
    if (targetEl) {
      targetEl.scrollIntoView({ block: 'start' });
    }
  }
}
