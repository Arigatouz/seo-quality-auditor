import { GOOGLE_DOCS } from '../shared/google-docs.js';
import { auditPageSnapshot, buildEnhancementPrompt } from '../shared/audit-engine.js';

const SVG_NS = 'http://www.w3.org/2000/svg';

const PILLAR_COLORS = {
  root: 'var(--cyber-primary)',
  slop: 'var(--cyber-secondary)',
  eeat: 'var(--cyber-accent)',
  meta: 'var(--cyber-primary)',
  cwv: 'var(--cyber-success)',
  tools: 'var(--cyber-warning)'
};

const NODES = [
  {
    id: 'scorecard',
    parentId: null,
    role: 'root',
    pillar: 'root',
    x: 720,
    y: 470,
    category: 'Root Engine',
    title: 'Quality & Anti-Slop Engine',
    subtitle: '16 weighted Google-aligned checks',
    summary:
      'Combines 16 weighted signals across AI Slop, E-E-A-T, Metadata Fact-Checking, and Core Web Vitals into a 0–100 Quality Alignment Score and risk tier.',
    howItWorks: [
      'Low Derank Risk: score >= 82 and 0 failed checks.',
      'Needs Human Polish: score 62–81, 1–2 failed checks, or >= 4 warnings.',
      'High Derank Risk: score < 62 or >= 3 failed checks (capped at <= 61 when 3+ checks fail).',
      'Caveat: Google SpamBrain weights are proprietary; this measures documented compliance signals.'
    ],
    badExample: 'Unedited 120-word AI summary with no author, no meta description, and repeated clichés -> Score < 55 (High Derank Risk).',
    goodExample: 'Human-edited engineering post with Person schema, code blocks, benchmarks, and verified metadata -> Score ~94/100 (Low Derank Risk).',
    docRef: GOOGLE_DOCS.CORE_UPDATES,
    simType: 'score-tester'
  },

  // Pillar 1: AI Slop & Effort (top-left)
  {
    id: 'pillar-slop',
    parentId: 'scorecard',
    role: 'pillar',
    pillar: 'slop',
    x: 420,
    y: 230,
    category: 'Pillar 1 · 35%',
    title: 'AI Slop & Scaled Effort',
    subtitle: 'SQRG §4.6.5 & §4.6.6',
    summary:
      'Separates substantive human-curated main content (prose + code blocks) from unedited synthetic filler, uniform cadence, and programmatic repetition.',
    howItWorks: [
      'Inspects <article> or <main> separately from nav/header/footer chrome.',
      'Counts <pre> code blocks as real main content so technical tutorials are not misflagged as boilerplate.',
      'Checks cliché phrasing, sentence-length burstiness, first-hand cues, and repeated 3-word openers.'
    ],
    badExample: 'Mass-generated 200-word filler articles repeating identical paragraph templates.',
    goodExample: 'Deep walkthroughs with original code, concrete benchmarks, and natural editorial cadence.',
    docRef: GOOGLE_DOCS.SQRG_LOW_EFFORT,
    simType: 'none'
  },
  {
    id: 'ai-cliche-density',
    parentId: 'pillar-slop',
    role: 'leaf',
    pillar: 'slop',
    x: 155,
    y: 105,
    category: 'AI Slop & Effort',
    title: 'AI Filler & Cliché Detector',
    subtitle: 'Live page highlight + rate/1k words',
    summary: 'Scans main prose (excluding <pre> code blocks) for common unedited LLM cliché phrases and lets you highlight them directly on the page.',
    howItWorks: [
      'Detects hollow phrases ("in today\'s fast-paced digital world", "ever-evolving landscape", "delve into", "tapestry", "unlock the power").',
      'Computes hits per 1,000 prose words and returns DOM auditIds for live highlighting.'
    ],
    badExample: '"In today\'s fast-paced digital world, let\'s delve into the ever-evolving landscape of Angular signals—a true game-changer."',
    goodExample: '"In our Angular app, chaining httpResource calls hid the upstream 404 behind a dependency error. Here is how to surface the real HTTP status."',
    docRef: GOOGLE_DOCS.SQRG_LOW_EFFORT,
    simType: 'prose-tester'
  },
  {
    id: 'human-readability',
    parentId: 'pillar-slop',
    role: 'leaf',
    pillar: 'slop',
    x: 135,
    y: 230,
    category: 'AI Slop & Effort',
    title: 'Human Readability & Cadence',
    subtitle: 'Sentence burstiness & walls of text',
    summary: 'Measures sentence-length variation (std dev σ), flags dense >115-word paragraphs, and verifies H2/H3 section scannability.',
    howItWorks: [
      'Flags monotonous cadence (σ < 3.5 words) common in raw LLM output.',
      'Highlights long walls of text (>115 words) directly on the webpage.',
      'Checks that long posts (>450 words) use at least 2 descriptive H2/H3 headings.'
    ],
    badExample: 'Five consecutive 170-word paragraphs with uniform 20-word sentences and zero subheadings.',
    goodExample: '2–4 line paragraphs mixing crisp 7-word takeaways with deeper technical explanations.',
    docRef: GOOGLE_DOCS.HELPFUL_PEOPLE_FIRST,
    simType: 'prose-tester'
  },
  {
    id: 'information-gain',
    parentId: 'pillar-slop',
    role: 'leaf',
    pillar: 'slop',
    x: 165,
    y: 355,
    category: 'AI Slop & Effort',
    title: 'Information Gain & Proof',
    subtitle: 'First-hand cues, code, tables, metrics',
    summary: 'Checks for original evidence that generic LLM rewrites lack: first-hand testing cues, concrete metrics, code blocks, tables, and diagrams.',
    howItWorks: [
      'Matches engineering & testing markers ("I tested", "in practice", "under the hood", "workaround", "gotcha").',
      'Credits <pre> code blocks, <table>, <figure>, <blockquote>, and quantitative units (ms, %, KB/MB).'
    ],
    badExample: 'Rewording documentation definitions with 0 examples, 0 numbers, and 0 real-world trade-offs.',
    goodExample: 'Reproducible benchmark metrics, real error logs debugged, and concrete architectural trade-offs.',
    docRef: GOOGLE_DOCS.HELPFUL_SELF_ASSESS,
    simType: 'none'
  },

  // Pillar 2: E-E-A-T & Who/How/Why (bottom-left)
  {
    id: 'author-identity',
    parentId: 'scorecard',
    role: 'pillar',
    pillar: 'eeat',
    x: 410,
    y: 700,
    category: 'Pillar 2 · 25%',
    title: 'E-E-A-T & "Who, How, Why"',
    subtitle: 'Oct 5, 2026 Authorship & Trust',
    summary: 'Verifies real human authorship, publish/update transparency, primary source citations, and site accountability links.',
    howItWorks: [
      'Checks JSON-LD Person schema (name, url, jobTitle) plus visible author bylines.',
      'Flags generic authors ("Admin", "Staff") and cites Google\'s Oct 2026 rule against fabricated profiles.',
      'Checks visible dates + JSON-LD datePublished, outbound citations, and cross-subdomain/footer trust links.'
    ],
    badExample: 'Anonymous post by "Admin" with no date, no outbound primary links, and no About/Contact profile.',
    goodExample: 'Named author (Ali Gamal) with Person JSON-LD, visible header date, official doc citations, and linked portfolio/profiles.',
    docRef: GOOGLE_DOCS.HELPFUL_WHO_HOW_WHY,
    simType: 'none'
  },

  // Pillar 3: Metadata & Fact-Check (top-right)
  {
    id: 'title-h1-alignment',
    parentId: 'scorecard',
    role: 'pillar',
    pillar: 'meta',
    x: 1030,
    y: 230,
    category: 'Pillar 3 · 25%',
    title: 'Metadata & AI Fact-Check',
    subtitle: 'Oct 1, 2026 Metadata Rule',
    summary: 'Enforces Google\'s Oct 1, 2026 update requiring manual verification of titles, meta descriptions, image alt text, and JSON-LD schema.',
    howItWorks: [
      'Checks <title> length (20–65 ideal) and keyword alignment with the single visible <h1>.',
      'Verifies unique <meta name="description"> (50–165 chars), informative image alt text, and JSON-LD visible content match.',
      'Validates self-referencing rel="canonical" without URL fragments (#).'
    ],
    badExample: 'Empty alt="" on imported Medium images, truncated 196-char meta description, or mismatched schema headlines.',
    goodExample: 'Manually fact-checked <title>, concise meta description, descriptive image alt text, and matching BlogPosting JSON-LD.',
    docRef: GOOGLE_DOCS.GEN_AI_FOCUS,
    simType: 'none'
  },

  // Pillar 4: Core Web Vitals (middle-right)
  {
    id: 'cwv-page-experience',
    parentId: 'scorecard',
    role: 'pillar',
    pillar: 'cwv',
    x: 1060,
    y: 470,
    category: 'Pillar 4 · Technical',
    title: 'Core Web Vitals & UX',
    subtitle: 'Live LCP, CLS, TTFB & <img> dims',
    summary: 'Reads live buffered LCP, CLS, and TTFB from PerformanceObserver and highlights images missing width/height or misusing loading="lazy".',
    howItWorks: [
      'Evaluates LCP (good <= 2.5s), CLS (good <= 0.1), and TTFB (<= 800ms).',
      'Highlights <img> tags missing width/height or aspect-ratio that trigger layout shifts.',
      'Flags above-the-fold hero images with loading="lazy" and render-blocking <head> scripts.'
    ],
    badExample: '<img src="hero.png" loading="lazy"> without width/height above the fold.',
    goodExample: 'Explicit width/height on every image, fetchpriority="high" on hero, and deferred scripts.',
    docRef: GOOGLE_DOCS.CORE_WEB_VITALS,
    simType: 'cwv-sim'
  },

  // Pillar 5: Workflow & Site Tools (bottom-right)
  {
    id: 'pillar-tools',
    parentId: 'scorecard',
    role: 'pillar',
    pillar: 'tools',
    x: 1020,
    y: 700,
    category: 'Pillar 5 · Workflow',
    title: 'Enhancement & Site Suite',
    subtitle: 'Prompts, Deep Audit, History, AI',
    summary: 'Turns audit diagnostics into concrete editing workflows: per-issue rewrite prompts, 10-post site rankings, score deltas, and optional BYO-key AI review.',
    howItWorks: [
      'Exports targeted per-issue or all-issue LLM prompts with anti-fabrication [AUTHOR_TODO] guardrails.',
      'Audits feeds/sitemaps for scaled-content bursts, internal link gaps, and title overlap.',
      'Tracks before/after scores in chrome.storage.local and supports 6 AI providers.'
    ],
    badExample: 'Generic "rewrite for SEO" prompts that erase technical voice and invent fake examples.',
    goodExample: 'Audit -> Copy Issue Prompt -> Humanize -> Re-audit -> Verify +Score Delta in History.',
    docRef: GOOGLE_DOCS.GEN_AI_CONTEXT,
    simType: 'none'
  },
  {
    id: 'copy-enhancement-prompt',
    parentId: 'pillar-tools',
    role: 'leaf',
    pillar: 'tools',
    x: 1280,
    y: 600,
    category: 'Workflow Tools',
    title: 'Copy Prompt for Enhancement',
    subtitle: 'Per-issue & All-issues LLM prompt',
    summary: 'Copies a focused LLM prompt containing the exact flagged issue, page evidence, official Google quote/URL, and anti-fabrication guardrails.',
    howItWorks: [
      'Available on every Risk/Polish issue card ("Copy Prompt for Enhancement") and in the toolbar ("Copy All Prompt").',
      'Customizable in Settings (⚙) for target tone (Technical / Tutorial / General) and extracted content length.',
      'Requires [AUTHOR_TODO: ...] markers instead of invented benchmarks or stories.'
    ],
    badExample: 'Pasting raw articles into an LLM without issue context or Google quality constraints.',
    goodExample: 'Targeted prompt fixing the exact 2 flagged cliché paragraphs while keeping your code and voice intact.',
    docRef: GOOGLE_DOCS.GEN_AI_CONTEXT,
    simType: 'prompt-sim'
  },
  {
    id: 'site-deep-audit',
    parentId: 'pillar-tools',
    role: 'leaf',
    pillar: 'tools',
    x: 1290,
    y: 720,
    category: 'Site & Links',
    title: 'Deep Audit & Internal Links',
    subtitle: '10-post table & cannibalization',
    summary: 'Fetches /feed.xml or /sitemap.xml, audits up to 10 recent posts sorted weakest-first, and finds unlinked related posts or keyword overlap.',
    howItWorks: [
      'Flags daily publishing spikes (>=5 posts/day) and duplicate/templated titles.',
      'Ranks up to 10 live posts by score in a responsive table.',
      'Suggests unlinked internal posts sharing topic tokens and flags >=45% title overlap.'
    ],
    badExample: 'Siloed posts with overlapping titles and zero internal links connecting related guides.',
    goodExample: 'Clear topical differentiation and helpful cross-links across your Angular series.',
    docRef: GOOGLE_DOCS.SPAM_SCALED_CONTENT,
    simType: 'none'
  },
  {
    id: 'history-ai-review',
    parentId: 'pillar-tools',
    role: 'leaf',
    pillar: 'tools',
    x: 1270,
    y: 840,
    category: 'Tracking & AI',
    title: 'History & 6-Provider AI Review',
    subtitle: 'Gemini, OpenAI, DeepSeek, Z.ai, Claude, Opper',
    summary: 'Tracks before/after score deltas per URL locally and optionally runs semantic Information Gain review using your own API key.',
    howItWorks: [
      'Saves up to 10 score snapshots per URL in chrome.storage.local.',
      'Supports Gemini, OpenAI, DeepSeek, Z.ai (GLM), Anthropic Claude, and Opper AI with per-provider key storage and live Test Connection.'
    ],
    badExample: 'Guessing whether edits improved quality without tracking deltas or semantic depth.',
    goodExample: 'Verifying score jumps in History and running a fast DeepSeek/Claude/GLM semantic check before publishing.',
    docRef: GOOGLE_DOCS.HELPFUL_EXPERTISE,
    simType: 'none'
  }
];

const NODE_BY_ID = new Map(NODES.map((n) => [n.id, n]));

const boardViewport = document.getElementById('board-viewport');
const boardGrid = document.getElementById('board-grid');
const boardStage = document.getElementById('board-stage');
const edgesSvg = document.getElementById('mindmap-edges');
const boardNodesEl = document.getElementById('board-nodes');
const inspectorDrawer = document.getElementById('inspector-drawer');
const featureDetailEl = document.getElementById('feature-detail');

const nodeSearchInput = document.getElementById('node-search');
const btnTour = document.getElementById('btn-tour');
const btnMotion = document.getElementById('btn-motion');
const btnTheme = document.getElementById('btn-theme');
const btnToggleDrawer = document.getElementById('btn-toggle-drawer');
const btnZoomIn = document.getElementById('btn-zoom-in');
const btnZoomOut = document.getElementById('btn-zoom-out');
const btnFit = document.getElementById('btn-fit');
const zoomLabel = document.getElementById('zoom-label');

let selectedId = decodeURIComponent(location.hash.replace(/^#/, '')) || 'scorecard';
if (!NODE_BY_ID.has(selectedId)) selectedId = 'scorecard';

let themeMode = 'auto';
let motionRunning = !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
let tourTimer = null;
let tourIndex = 0;

const view = {
  x: 0,
  y: 0,
  scale: 0.9,
  panning: false,
  startX: 0,
  startY: 0,
  moved: false
};

document.documentElement.dataset.motion = motionRunning ? 'running' : 'paused';
btnMotion.textContent = motionRunning ? 'Pause Flow' : 'Play Flow';

function getAncestorChain(nodeId) {
  const chain = new Set();
  let cur = NODE_BY_ID.get(nodeId);
  while (cur) {
    chain.add(cur.id);
    cur = cur.parentId ? NODE_BY_ID.get(cur.parentId) : null;
  }
  return chain;
}

function buildCubicPath(parent, child) {
  const dx = child.x - parent.x;
  const c1x = parent.x + dx * 0.48;
  const c1y = parent.y;
  const c2x = child.x - dx * 0.42;
  const c2y = child.y;
  return `M ${parent.x} ${parent.y} C ${c1x} ${c1y}, ${c2x} ${c2y}, ${child.x} ${child.y}`;
}

function applyTransform(animate = false) {
  boardStage.classList.toggle('is-animating-pan', animate);
  boardStage.style.transform = `translate(${view.x}px, ${view.y}px) scale(${view.scale})`;
  boardGrid.style.backgroundPosition = `${view.x}px ${view.y}px`;
  zoomLabel.textContent = `${Math.round(view.scale * 100)}%`;
}

function fitBoard(animate = true) {
  const rect = boardViewport.getBoundingClientRect();
  if (!rect.width || !rect.height) return;
  const scaleX = (rect.width - 40) / 1440;
  const scaleY = (rect.height - 60) / 940;
  view.scale = Math.max(0.45, Math.min(1.1, Math.min(scaleX, scaleY)));
  view.x = (rect.width - 1440 * view.scale) / 2;
  view.y = (rect.height - 940 * view.scale) / 2;
  applyTransform(animate);
}

function panToNode(nodeId, animate = true) {
  const node = NODE_BY_ID.get(nodeId);
  const rect = boardViewport.getBoundingClientRect();
  if (!node || !rect.width) return;
  view.x = rect.width / 2 - node.x * view.scale;
  view.y = rect.height / 2 - node.y * view.scale;
  applyTransform(animate);
}

function renderMindmap() {
  edgesSvg.replaceChildren();
  boardNodesEl.replaceChildren();

  const query = nodeSearchInput.value.trim().toLowerCase();
  const activeChain = getAncestorChain(selectedId);

  // Render SVG Bézier edges
  for (const node of NODES) {
    if (!node.parentId) continue;
    const parent = NODE_BY_ID.get(node.parentId);
    if (!parent) continue;

    const d = buildCubicPath(parent, node);
    const color = PILLAR_COLORS[node.pillar] || PILLAR_COLORS.root;
    const isActiveEdge = activeChain.has(node.id) && activeChain.has(parent.id);
    const matchesQuery =
      !query ||
      node.title.toLowerCase().includes(query) ||
      node.category.toLowerCase().includes(query) ||
      node.summary.toLowerCase().includes(query);

    const g = document.createElementNS(SVG_NS, 'g');
    g.setAttribute('class', `edge-group ${isActiveEdge ? 'is-active' : ''} ${query && !matchesQuery ? 'is-dimmed' : ''}`);
    g.style.setProperty('--edge-color', color);

    const track = document.createElementNS(SVG_NS, 'path');
    track.setAttribute('class', 'edge-track');
    track.setAttribute('d', d);

    const flow = document.createElementNS(SVG_NS, 'path');
    flow.setAttribute('class', 'edge-flow');
    flow.setAttribute('d', d);

    const orb = document.createElementNS(SVG_NS, 'circle');
    orb.setAttribute('class', 'edge-orb');
    orb.style.offsetPath = `path("${d}")`;

    g.append(track, flow, orb);
    edgesSvg.appendChild(g);
  }

  // Render Interactive HTML Node Buttons
  for (const node of NODES) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = `mindmap-node is-${node.role}`;
    if (node.id === selectedId) btn.classList.add('is-selected');

    const matchesQuery =
      !query ||
      node.title.toLowerCase().includes(query) ||
      node.category.toLowerCase().includes(query) ||
      node.summary.toLowerCase().includes(query);
    if (query && !matchesQuery) btn.classList.add('is-dimmed');

    btn.style.left = `${node.x}px`;
    btn.style.top = `${node.y}px`;
    btn.style.setProperty('--node-color', PILLAR_COLORS[node.pillar] || PILLAR_COLORS.root);
    btn.setAttribute('aria-pressed', String(node.id === selectedId));

    const tag = document.createElement('span');
    tag.className = 'node-tag';
    tag.textContent = node.category;

    const title = document.createElement('span');
    title.className = 'node-title';
    title.textContent = node.title;

    const sub = document.createElement('span');
    sub.className = 'node-meta';
    sub.textContent = node.subtitle;

    btn.append(tag, title, sub);
    btn.addEventListener('click', () => {
      stopTour();
      selectNode(node.id, true);
    });
    boardNodesEl.appendChild(btn);
  }
}

function buildInteractiveSandbox(feature) {
  if (feature.simType === 'none') return null;

  const box = document.createElement('div');
  box.className = 'sandbox-box';
  const title = document.createElement('p');
  title.className = 'sandbox-title';
  title.textContent = 'Interactive Try-It Sandbox';
  box.appendChild(title);

  if (feature.simType === 'prose-tester') {
    const label = document.createElement('label');
    label.htmlFor = 'sim-prose-input';
    label.textContent = 'Test a paragraph live against the extension engine:';
    const input = document.createElement('textarea');
    input.id = 'sim-prose-input';
    input.rows = 3;
    input.value = "In today's fast-paced digital world, let's delve into how this game-changer works.";

    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'btn-primary';
    btn.textContent = 'Run Live Check';

    const out = document.createElement('div');
    out.className = 'sim-output';
    out.textContent = 'Click "Run Live Check" to evaluate your snippet.';

    btn.addEventListener('click', () => {
      const words = input.value.trim().split(/\s+/).filter(Boolean).length;
      const snap = {
        url: 'https://sandbox.local/post/demo',
        origin: 'https://sandbox.local',
        pathname: '/post/demo',
        title: 'Sandbox Demo Article',
        metaDescription: 'Sandbox preview description for testing.',
        headings: [{ tag: 'h1', auditId: 'h1', text: 'Sandbox Demo Article' }],
        allH1s: [{ auditId: 'h1', text: 'Sandbox Demo Article' }],
        paragraphs: [{ auditId: 'p1', tag: 'p', text: input.value, wordCount: words }],
        images: [],
        jsonLdBlocks: [],
        canonicals: ['https://sandbox.local/post/demo'],
        robotsDirectives: [],
        externalMainLinks: [],
        trustLinks: [],
        authorElements: [],
        timeElements: [],
        hiddenTextCandidates: [],
        mainContainerTag: 'article',
        mainProseWords: words,
        totalBodyWords: words,
        codeBlockCount: 0,
        tableCount: 0,
        blockquoteCount: 0,
        figureCount: 0
      };
      const audit = auditPageSnapshot(snap);
      const target = audit.checks.find((c) => c.id === feature.id) || audit.checks[1];
      out.textContent = `[${target.status.toUpperCase()} · ${target.score}/100] ${target.summary}\nEvidence: ${target.evidence.join(' | ')}`;
    });

    box.append(label, input, btn, out);
    return box;
  }

  if (feature.simType === 'cwv-sim') {
    const controls = document.createElement('div');
    controls.className = 'sim-controls';
    const lcpLabel = document.createElement('label');
    lcpLabel.htmlFor = 'sim-lcp-range';
    lcpLabel.textContent = 'LCP: 1.9s';
    const lcpInput = document.createElement('input');
    lcpInput.id = 'sim-lcp-range';
    lcpInput.type = 'range';
    lcpInput.min = '800';
    lcpInput.max = '5000';
    lcpInput.step = '100';
    lcpInput.value = '1900';
    const out = document.createElement('div');
    out.className = 'sim-output';

    const update = () => {
      const ms = Number(lcpInput.value);
      lcpLabel.textContent = `LCP: ${(ms / 1000).toFixed(1)}s`;
      const verdict = ms <= 2500 ? 'GOOD (Pass <= 2.5s)' : ms <= 4000 ? 'NEEDS IMPROVEMENT (2.5s–4.0s)' : 'POOR (> 4.0s — hurts page experience)';
      out.textContent = `Simulated LCP ${(ms / 1000).toFixed(1)}s -> ${verdict}`;
    };
    lcpInput.addEventListener('input', update);
    update();
    controls.append(lcpLabel, lcpInput);
    box.append(controls, out);
    return box;
  }

  if (feature.simType === 'prompt-sim') {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'btn-primary';
    btn.textContent = 'Preview Sample Issue Prompt';
    const out = document.createElement('div');
    out.className = 'sim-output';
    out.textContent = 'Click above to preview the exact prompt copied for an AI-cliché issue.';
    btn.addEventListener('click', () => {
      const sampleSnap = {
        url: 'https://blog.alidevhub.com/post/sample',
        origin: 'https://blog.alidevhub.com',
        pathname: '/post/sample',
        title: 'Angular Signals Architecture Notes',
        metaDescription: 'Practical lessons from migrating state to Angular signals.',
        headings: [{ tag: 'h1', auditId: 'h1', text: 'Angular Signals Architecture Notes' }],
        allH1s: [{ auditId: 'h1', text: 'Angular Signals Architecture Notes' }],
        paragraphs: [{ auditId: 'p1', tag: 'p', text: "In today's fast-paced digital world, let's delve into Angular signals.", wordCount: 11 }],
        images: [],
        jsonLdBlocks: [],
        canonicals: ['https://blog.alidevhub.com/post/sample'],
        robotsDirectives: [],
        externalMainLinks: [],
        trustLinks: [],
        authorElements: ['Ali Gamal'],
        timeElements: [],
        hiddenTextCandidates: [],
        mainContainerTag: 'article',
        mainProseWords: 11,
        totalBodyWords: 11,
        codeBlockCount: 1,
        tableCount: 0,
        blockquoteCount: 0,
        figureCount: 0
      };
      const audit = auditPageSnapshot(sampleSnap);
      out.textContent = buildEnhancementPrompt(audit, sampleSnap, {
        checkIds: ['ai-cliche-density'],
        includeContent: true,
        audienceTone: 'technical'
      });
    });
    box.append(btn, out);
    return box;
  }

  if (feature.simType === 'score-tester') {
    const out = document.createElement('div');
    out.className = 'sim-output';
    out.textContent = 'Scorecard Thresholds:\n• 82–100 & 0 Risks  => ✓ Low Derank Risk\n• 62–81 or 1–2 Risks => ⚠ Needs Human Polish\n• <62 or >=3 Risks   => ✕ High Derank Risk';
    box.appendChild(out);
    return box;
  }

  return null;
}

function renderInspector() {
  const f = NODE_BY_ID.get(selectedId) || NODES[0];
  featureDetailEl.replaceChildren();

  const header = document.createElement('div');
  header.className = 'stage-header';
  const h2 = document.createElement('h2');
  h2.textContent = f.title;
  const pill = document.createElement('span');
  pill.className = 'pill';
  pill.textContent = f.category;
  header.append(h2, pill);

  const summary = document.createElement('p');
  summary.textContent = f.summary;

  const h3 = document.createElement('h3');
  h3.textContent = 'How the extension evaluates this';
  const ul = document.createElement('ul');
  ul.className = 'inspector-list';
  for (const item of f.howItWorks) {
    const li = document.createElement('li');
    li.textContent = item;
    ul.appendChild(li);
  }

  const compare = document.createElement('div');
  compare.className = 'compare-grid';
  const bad = document.createElement('div');
  bad.className = 'compare-bad';
  const badTitle = document.createElement('strong');
  badTitle.textContent = '✕ Triggers Risk / Polish';
  const badText = document.createElement('p');
  badText.textContent = f.badExample;
  bad.append(badTitle, badText);

  const good = document.createElement('div');
  good.className = 'compare-good';
  const goodTitle = document.createElement('strong');
  goodTitle.textContent = '✓ People-First & Compliant';
  const goodText = document.createElement('p');
  goodText.textContent = f.goodExample;
  good.append(goodTitle, goodText);
  compare.append(bad, good);

  const docCard = document.createElement('div');
  docCard.className = 'doc-ref-card';
  const docLink = document.createElement('a');
  docLink.href = f.docRef.url;
  docLink.target = '_blank';
  docLink.rel = 'noopener noreferrer';
  docLink.textContent = `Official Google Doc: ${f.docRef.docTitle} → ${f.docRef.section} ↗`;
  const docQuote = document.createElement('p');
  docQuote.className = 'doc-quote';
  docQuote.textContent = `"${f.docRef.quote}"`;
  docCard.append(docLink, docQuote);

  featureDetailEl.append(header, summary, h3, ul, compare);
  const sandbox = buildInteractiveSandbox(f);
  if (sandbox) featureDetailEl.appendChild(sandbox);
  featureDetailEl.appendChild(docCard);
}

function selectNode(nodeId, openDrawer = false) {
  if (!NODE_BY_ID.has(nodeId)) return;
  selectedId = nodeId;
  history.replaceState(null, '', `#${nodeId}`);
  if (openDrawer && inspectorDrawer.hidden) {
    inspectorDrawer.hidden = false;
    btnToggleDrawer.setAttribute('aria-expanded', 'true');
    btnToggleDrawer.textContent = 'Hide Inspector';
  }
  renderMindmap();
  renderInspector();
}

function stopTour() {
  if (tourTimer) {
    clearInterval(tourTimer);
    tourTimer = null;
  }
  btnTour.textContent = 'Play Tour ▶';
  btnTour.classList.remove('is-touring');
}

function startTour() {
  if (tourTimer) {
    stopTour();
    return;
  }
  tourIndex = 0;
  btnTour.textContent = 'Stop Tour ■';
  btnTour.classList.add('is-touring');

  const step = () => {
    const node = NODES[tourIndex % NODES.length];
    selectNode(node.id, true);
    panToNode(node.id, true);
    tourIndex++;
  };
  step();
  tourTimer = setInterval(step, 3400);
}

// Pan & Zoom Handlers
boardViewport.addEventListener('pointerdown', (e) => {
  if (e.target.closest('button')) return;
  stopTour();
  view.panning = true;
  view.moved = false;
  view.startX = e.clientX - view.x;
  view.startY = e.clientY - view.y;
  boardViewport.classList.add('is-panning');
  boardViewport.setPointerCapture(e.pointerId);
});

boardViewport.addEventListener('pointermove', (e) => {
  if (!view.panning) return;
  view.moved = true;
  view.x = e.clientX - view.startX;
  view.y = e.clientY - view.startY;
  applyTransform(false);
});

boardViewport.addEventListener('pointerup', (e) => {
  if (!view.panning) return;
  view.panning = false;
  boardViewport.classList.remove('is-panning');
  try {
    boardViewport.releasePointerCapture(e.pointerId);
  } catch {
    // Ignore
  }
});

boardViewport.addEventListener(
  'wheel',
  (e) => {
    e.preventDefault();
    stopTour();
    const rect = boardViewport.getBoundingClientRect();
    const mx = e.clientX - rect.left;
    const my = e.clientY - rect.top;
    const factor = e.deltaY < 0 ? 1.08 : 0.92;
    const nextScale = Math.max(0.45, Math.min(1.6, view.scale * factor));
    view.x = mx - ((mx - view.x) / view.scale) * nextScale;
    view.y = my - ((my - view.y) / view.scale) * nextScale;
    view.scale = nextScale;
    applyTransform(false);
  },
  { passive: false }
);

btnZoomIn.addEventListener('click', () => {
  view.scale = Math.min(1.6, view.scale + 0.12);
  applyTransform(true);
});

btnZoomOut.addEventListener('click', () => {
  view.scale = Math.max(0.45, view.scale - 0.12);
  applyTransform(true);
});

btnFit.addEventListener('click', () => {
  stopTour();
  fitBoard(true);
});

btnTour.addEventListener('click', startTour);

btnMotion.addEventListener('click', () => {
  motionRunning = !motionRunning;
  document.documentElement.dataset.motion = motionRunning ? 'running' : 'paused';
  btnMotion.textContent = motionRunning ? 'Pause Flow' : 'Play Flow';
});

const THEME_ORDER = ['auto', 'dark', 'light'];
btnTheme.addEventListener('click', () => {
  themeMode = THEME_ORDER[(THEME_ORDER.indexOf(themeMode) + 1) % THEME_ORDER.length];
  document.documentElement.dataset.theme = themeMode;
  btnTheme.textContent = `Theme: ${themeMode[0].toUpperCase()}${themeMode.slice(1)}`;
});

btnToggleDrawer.addEventListener('click', () => {
  const hide = !inspectorDrawer.hidden;
  inspectorDrawer.hidden = hide;
  btnToggleDrawer.setAttribute('aria-expanded', String(!hide));
  btnToggleDrawer.textContent = hide ? 'Show Inspector' : 'Hide Inspector';
  requestAnimationFrame(() => fitBoard(true));
});

nodeSearchInput.addEventListener('input', () => {
  renderMindmap();
  const q = nodeSearchInput.value.trim().toLowerCase();
  if (q) {
    const match = NODES.find((n) => n.title.toLowerCase().includes(q) || n.category.toLowerCase().includes(q));
    if (match) selectNode(match.id);
  }
});

window.addEventListener('hashchange', () => {
  const next = decodeURIComponent(location.hash.replace(/^#/, ''));
  if (NODE_BY_ID.has(next)) {
    selectNode(next, true);
    panToNode(next, true);
  }
});

window.addEventListener('resize', () => fitBoard(false));

renderMindmap();
renderInspector();
fitBoard(false);
if (selectedId !== 'scorecard') {
  panToNode(selectedId, false);
}
