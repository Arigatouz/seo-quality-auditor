import { GOOGLE_DOCS } from '../shared/google-docs.js';
import { auditPageSnapshot, buildEnhancementPrompt } from '../shared/audit-engine.js';
import { buildSocraticHumanizerPrompt } from '../shared/voice-engine.js';
import { estimateSerpMetrics } from '../shared/workbench.js';

const SVG_NS = 'http://www.w3.org/2000/svg';
const STAGE_W = 1560;
const STAGE_H = 1040;

const PILLAR_COLORS = {
  root: 'var(--cyber-primary)',
  slop: 'var(--cyber-secondary)',
  voice: '#f472b6',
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
    x: 780,
    y: 520,
    category: 'Root Engine · v1.1',
    title: 'Dual SEO & Human Voice Engine',
    subtitle: '16 Search SEO + 6 Voice Craft rules',
    summary:
      'Pairs a 16-rule Search SEO & CWV scorecard (0–100) with a 6-rule Human Voice & Anti-Slop scorecard (0–100) so brochure or textbook AI drafts never hide behind clean metadata.',
    howItWorks: [
      'Search SEO & Quality (0–100): 4 Pillar sub-scores with deterministic vs heuristic confidence guardrails and structured { measured, expected, snippet, fix } findings.',
      'Human Voice & Anti-Slop (0–100): catches textbook Roman-numeral outlines, press-release hype, zero lived engineering friction, and flat cadence.',
      'Auto-adapts Voice mode across Direct Builder articles, code-dense Reference Cheat-Sheets, index listings, and ProfilePage portfolios.',
      'All 26 Google Search Central citations and 7 2026 rollout incidents (including the Dec 2026 Core Update started Nov 24, 2026) are verified verbatim.'
    ],
    badExample: 'Clean SEO tags + Roman-numeral textbook headings ("I. Introduction: A New Dawn") and zero lived trade-offs -> 96 SEO / 60 Voice (Brochure / AI Slop Alert).',
    goodExample: 'Grounded builder post with real error traces (.cause, 404), Person JSON-LD, verified metadata, and crisp cadence -> 96 SEO / 97 Voice.',
    docRef: GOOGLE_DOCS.CORE_UPDATES,
    simType: 'score-tester'
  },

  // Pillar 1: AI Slop & Effort (top-left)
  {
    id: 'pillar-slop',
    parentId: 'scorecard',
    role: 'pillar',
    pillar: 'slop',
    x: 455,
    y: 205,
    category: 'Pillar 1 · 35%',
    title: 'AI Slop & Scaled Effort',
    subtitle: 'SQRG §4.6.5 & §4.6.6',
    summary:
      'Separates substantive human-curated main content (prose + code blocks) from unedited synthetic filler, uniform cadence, and programmatic repetition.',
    howItWorks: [
      'Inspects <article> or <main> with 1-for-1 parity across live DOM and static HTML while preserving hero <header><h1> headings.',
      'Counts <pre> code blocks as real main content and excludes share badges, brand lockups, and reaction footer widgets.',
      'Checks cliché phrasing, mechanical antithesis, sentence-length burstiness, Information Gain proof, and repeated openers.'
    ],
    badExample: 'Mass-generated 200-word filler articles repeating identical paragraph templates and zero original code or benchmarks.',
    goodExample: 'Deep walkthroughs with original code, concrete benchmarks, and natural editorial cadence.',
    docRef: GOOGLE_DOCS.SQRG_LOW_EFFORT,
    simType: 'none'
  },
  {
    id: 'ai-cliche-density',
    parentId: 'pillar-slop',
    role: 'leaf',
    pillar: 'slop',
    x: 165,
    y: 95,
    category: 'AI Slop & Effort',
    title: 'AI Filler & Antithesis',
    subtitle: 'Spotlight ↗ + rate/1k words',
    summary: 'Scans main prose (excluding <pre> code blocks) for unedited LLM clichés, stacked "Moreover/Furthermore" transitions, and "Not only X, but Y" formulas.',
    howItWorks: [
      'Detects hollow phrases ("in today\'s fast-paced digital world", "ever-evolving landscape", "delve into", "tapestry", "unlock the power").',
      'Computes hits per 1,000 prose words and attaches DOM auditIds so Spotlight ↗ jumps straight to the exact paragraph.'
    ],
    badExample: '"In today\'s fast-paced digital world, let\'s delve into the ever-evolving landscape of Angular signals, a true game-changer."',
    goodExample: '"When I tested chained httpResource calls in Angular 22.2.4, an upstream 404 hid inside Dependency error. Unwrap .cause to surface it."',
    docRef: GOOGLE_DOCS.SQRG_LOW_EFFORT,
    simType: 'prose-tester'
  },
  {
    id: 'human-readability',
    parentId: 'pillar-slop',
    role: 'leaf',
    pillar: 'slop',
    x: 150,
    y: 205,
    category: 'AI Slop & Effort',
    title: 'Human Readability & Cadence',
    subtitle: 'Sentence burstiness & walls of text',
    summary: 'Measures sentence-length variation (std dev σ), flags dense >115-word paragraphs, and verifies H2/H3 section scannability.',
    howItWorks: [
      'Flags monotonous cadence (σ < 3.5 words) common in raw LLM output.',
      'Spotlights long walls of text (>115 words) directly on the webpage.',
      'Checks that long posts (>450 words) use descriptive H2/H3 headings.'
    ],
    badExample: 'Five consecutive 170-word paragraphs with uniform 20-word sentences and zero subheadings.',
    goodExample: 'Punchy 1–3 sentence paragraphs mixing 6-word takeaways with deeper technical explanations.',
    docRef: GOOGLE_DOCS.HELPFUL_PEOPLE_FIRST,
    simType: 'prose-tester'
  },
  {
    id: 'information-gain',
    parentId: 'pillar-slop',
    role: 'leaf',
    pillar: 'slop',
    x: 165,
    y: 315,
    category: 'AI Slop & Effort',
    title: 'Information Gain & Proof',
    subtitle: 'First-hand cues, code, tables, metrics',
    summary: 'Checks for original evidence that generic LLM rewrites lack: first-hand testing cues, concrete metrics, code blocks, tables, and primary citations.',
    howItWorks: [
      'Matches engineering & testing markers ("I tested", "in practice", "under the hood", "workaround", "gotcha").',
      'Credits <pre> code blocks, <table>, <figure>, <blockquote>, and quantitative units (ms, %, KB/MB).'
    ],
    badExample: 'Rewording documentation definitions with 0 examples, 0 numbers, and 0 real-world trade-offs.',
    goodExample: 'Reproducible benchmark metrics, real error logs debugged, and concrete architectural trade-offs.',
    docRef: GOOGLE_DOCS.HELPFUL_SELF_ASSESS,
    simType: 'none'
  },

  // Human Voice & Anti-Slop Engine (middle-left, NEW in v1.1)
  {
    id: 'pillar-voice',
    parentId: 'scorecard',
    role: 'pillar',
    pillar: 'voice',
    x: 435,
    y: 520,
    category: 'Human Voice · 6 Rules',
    title: 'Human Voice & Anti-Slop',
    subtitle: 'Craft, Friction & Reader Resonance',
    summary:
      'Dedicated 0–100 craft engine (shared/voice-engine.js) that catches lifeless brochure/textbook AI writing even when technical SEO tags are spotless.',
    howItWorks: [
      'Runs 6 deterministic checks: Cliché/Antithesis, Outline Scaffolding, Brochure vs Friction, Rhythm & Hooks, Reader Reflection, and Specificity.',
      'Auto-detects page voice mode: Direct Builder Voice on articles, relaxed narrative rules on Reference Cheat-Sheets (e.g. Git Worktree), Index, and ProfilePage.',
      'Pairs with Socratic [YOUR_TAKE] prompts so rewrites draw out your real opinion instead of inventing fake AI stories.'
    ],
    badExample: 'Encyclopedic comparison post with 15 numbered textbook headings, 3 hype adjectives, 0 "I/you" reflection, and 0 failure modes -> 60/100 Voice.',
    goodExample: 'Direct builder post opening with a sharp hook, showing what broke first, and telling readers when NOT to use the pattern -> 97/100 Voice.',
    docRef: GOOGLE_DOCS.HELPFUL_PEOPLE_FIRST,
    simType: 'voice-tester'
  },
  {
    id: 'voice-outline-scaffolding',
    parentId: 'pillar-voice',
    role: 'leaf',
    pillar: 'voice',
    x: 145,
    y: 435,
    category: 'Voice Rule · Structure',
    title: 'Outline & Throat-Clearing',
    subtitle: 'Flags Roman numerals & "A New Dawn"',
    summary: 'Catches LLM essay-outline headings ("I. Introduction", "II. Core Concepts", "Final Thoughts") and throat-clearing intros ("In this article, we will explore...").',
    howItWorks: [
      'Scans H1–H4 headings for Roman numerals, colon-slogan templates ("X: A New Dawn"), and generic "Conclusion / Final Thoughts" labels.',
      'Flags intro paragraphs that announce the outline instead of stating the concrete problem or takeaway in sentence one.'
    ],
    badExample: '<h2>I. Introduction: A New Dawn for Reactivity</h2> followed by "In this comprehensive guide, we will delve into..."',
    goodExample: '<h2>Case 1: the upstream fails, and the message lies</h2> followed immediately by the 404 symptom.',
    docRef: GOOGLE_DOCS.HELPFUL_AVOID_SEARCH_FIRST,
    simType: 'voice-tester'
  },
  {
    id: 'voice-brochure-vs-friction',
    parentId: 'pillar-voice',
    role: 'leaf',
    pillar: 'voice',
    x: 135,
    y: 545,
    category: 'Voice Rule · Honesty',
    title: 'Brochure Hype vs. Friction',
    subtitle: 'Press-release buzzwords vs real trade-offs',
    summary: 'Contrasts vendor-brochure buzzwords ("Effortless Excellence", "paradigm shift", "powerhouse") against lived engineering friction (bugs, caveats, edge cases).',
    howItWorks: [
      'Counts marketing hype terms ("seamlessly", "revolutionary", "unprecedented", "holistic", "unlock the full potential").',
      'Verifies real-world friction markers ("broke", "404", "caveat", "trade-off", "downside", "avoid when", "instead of").'
    ],
    badExample: '"This revolutionary powerhouse unlocks Effortless Excellence across enterprise ecosystems" (3 hype hits, 0 friction).',
    goodExample: '"Unwrapping .cause took 5 lines, but avoid chaining when two requests only need route params. Fire them in parallel instead."',
    docRef: GOOGLE_DOCS.HELPFUL_EXPERTISE,
    simType: 'voice-tester'
  },
  {
    id: 'voice-reader-reflection',
    parentId: 'pillar-voice',
    role: 'leaf',
    pillar: 'voice',
    x: 155,
    y: 655,
    category: 'Voice Rule · Resonance',
    title: 'Reader Reflection & Rhythm',
    subtitle: 'Ownership cues + Socratic [YOUR_TAKE]',
    summary: 'Checks that narrative posts carry a human point of view ("I/my/we/our"), speak directly to the reader ("you/your"), and vary paragraph openings.',
    howItWorks: [
      'Verifies author ownership and direct reader address on builder articles (auto-relaxed on reference cheat-sheets and portfolios).',
      'Catches repetitive mechanical transitions ("In component we do:" / "In service we do:") and generates 2–3 Socratic [YOUR_TAKE] questions.'
    ],
    badExample: '1,200 words of detached passive voice ("It can be observed that...") with zero personal judgment or reader guidance.',
    goodExample: 'Direct builder voice sharing what surprised you in testing and where a reader will hit a trap in production.',
    docRef: GOOGLE_DOCS.HELPFUL_SELF_ASSESS,
    simType: 'voice-tester'
  },

  // Pillar 2: E-E-A-T & Who/How/Why (bottom-left)
  {
    id: 'author-identity',
    parentId: 'scorecard',
    role: 'pillar',
    pillar: 'eeat',
    x: 455,
    y: 835,
    category: 'Pillar 2 · 25%',
    title: 'E-E-A-T & "Who, How, Why"',
    subtitle: '@graph Person/ProfilePage & Dates',
    summary: 'Verifies real human authorship, @id JSON-LD graph links, article#author-bp name purity, dateModified integrity, hreflang, and accountability links.',
    howItWorks: [
      'Resolves JSON-LD @graph and @id nodes (e.g. ProfilePage -> mainEntity -> #person) and checks author.name purity (no job titles stuffed in name).',
      'Verifies visible dates + JSON-LD datePublished/dateModified (flagging impossible dateModified < datePublished or future timestamps).',
      'Recognizes bilingual hreflang alternates (en, ar, x-default) and cross-domain portfolio/social trust links.'
    ],
    badExample: 'Anonymous post by "Admin", job title stuffed into author.name, or dateModified bumped without content changes.',
    goodExample: 'Clean Person @id node (author name + jobTitle + sameAs), accurate publish/update timestamps, and linked portfolio.',
    docRef: GOOGLE_DOCS.ARTICLE_AUTHOR_SCHEMA,
    simType: 'none'
  },

  // Pillar 3: Metadata & Fact-Check (top-right)
  {
    id: 'title-h1-alignment',
    parentId: 'scorecard',
    role: 'pillar',
    pillar: 'meta',
    x: 1105,
    y: 205,
    category: 'Pillar 3 · 25%',
    title: 'Metadata & AI Fact-Check',
    subtitle: 'Oct 1, 2026 Metadata & AI Overviews',
    summary: 'Enforces Google\'s Oct 1, 2026 update requiring manual verification of titles, meta descriptions, image alt text, JSON-LD, and AI Overviews snippet eligibility.',
    howItWorks: [
      'Checks <title> pixel/char fit, single visible <h1> (including <main><header><h1>), and meta description truncation (> ~158 chars).',
      'Catches empty alt="", Markdown/HackMD default alt="image" placeholders, and duplicate inline cover images.',
      'Validates canonical URLs, og:image Discover readiness, and warns if nosnippet / max-snippet blocks Google AI Overviews.'
    ],
    badExample: 'Markdown default alt="image" on SJIxfCwzfg.png, 196-char truncated meta description, or accidental data-nosnippet.',
    goodExample: 'Pixel-fit <title> & meta description, descriptive alt sentences, valid BlogPosting JSON-LD, and clean canonical.',
    docRef: GOOGLE_DOCS.GEN_AI_FOCUS,
    simType: 'none'
  },

  // Pillar 4: Core Web Vitals (middle-right)
  {
    id: 'cwv-page-experience',
    parentId: 'scorecard',
    role: 'pillar',
    pillar: 'cwv',
    x: 1135,
    y: 470,
    category: 'Pillar 4 · 15%',
    title: 'Core Web Vitals & UX',
    subtitle: 'LCP, INP, CLS, TTFB & NgOptimizedImage',
    summary: 'Reads live buffered LCP, INP, CLS, and TTFB from PerformanceObserver and checks content <img> dimensions without false-flagging responsive fill containers.',
    howItWorks: [
      'Evaluates LCP (<= 2.5s), INP (<= 200ms), CLS (<= 0.1), and TTFB (<= 800ms) from buffered browser entries.',
      'Recognizes Angular NgOptimizedImage[fill] / Next.js fill images so responsive cards never get told to add width/height (avoiding NG02954).',
      'Flags non-fill content images missing width/height, lazy-loaded above-the-fold heroes, white-on-white hidden text, and prompt-injection spam.'
    ],
    badExample: 'Medium-imported inline diagrams missing width/height or hero banner with loading="lazy".',
    goodExample: 'NgOptimizedImage[fill] on hero container + explicit naturalWidth/naturalHeight on inline diagrams + INP < 200ms.',
    docRef: GOOGLE_DOCS.CORE_WEB_VITALS,
    simType: 'cwv-sim'
  },

  // Pillar 5: Authoring Workbench & Site Suite (bottom-right)
  {
    id: 'pillar-tools',
    parentId: 'scorecard',
    role: 'pillar',
    pillar: 'tools',
    x: 1095,
    y: 775,
    category: 'Workflow · Workbench & AI',
    title: 'Workbench, Site & AI Suite',
    subtitle: 'Live Re-Scorer, Chrome AI & Backlog',
    summary: 'Turns audit findings into immediate fixes: <5ms live draft re-scoring, SERP pixel preview, copy-ready HTML/JSON-LD snippets, site backlog export, and quote-verified AI critique.',
    howItWorks: [
      'Workbench tab re-scores edited Title, H1, Meta Description, and Markdown body in <5ms with live SEO & Voice deltas.',
      'Generates exact <img width="..." height="..."> fixes from DOM naturalWidth × naturalHeight and clean BlogPosting/ProfilePage JSON-LD.',
      'Runs site-wide Deep Audit (10 / 25 / All posts) and zero-key Chrome Built-in AI or 6 BYO-key providers with verbatim quote verification.'
    ],
    badExample: 'Deploying blind metadata edits or trusting unverified LLM critiques that hallucinate quotes not on your page.',
    goodExample: 'Edit in Workbench -> verify +Voice/+SEO delta & SERP pixel fit -> copy exact HTML/JSON-LD -> verify in History.',
    docRef: GOOGLE_DOCS.GEN_AI_CONTEXT,
    simType: 'none'
  },
  {
    id: 'authoring-workbench',
    parentId: 'pillar-tools',
    role: 'leaf',
    pillar: 'tools',
    x: 1400,
    y: 625,
    category: 'Workbench Tab · Live',
    title: 'Authoring Workbench',
    subtitle: 'SERP Pixel Meter & <5ms Re-Scorer',
    summary: 'Test title/description pixel widths (600px / 920px), edit Markdown prose with instant Dual-Score deltas, and copy exact <img> & JSON-LD fixes.',
    howItWorks: [
      'Live Google SERP preview measures proportional character pixel widths rather than crude character counts.',
      'Paste or edit your draft body to watch Google SEO and Human Voice deltas update in under 5ms.',
      'Outputs copy-ready <img> tags using live naturalWidth × naturalHeight and non-fabricated JSON-LD with [AUTHOR_TODO] placeholders.'
    ],
    badExample: 'Guessing whether a 174-char meta description truncates on desktop Google Search.',
    goodExample: 'Trimming description to <=920px in Workbench and copying exact width="1280" height="720" image tags.',
    docRef: GOOGLE_DOCS.META_SNIPPET,
    simType: 'workbench-sim'
  },
  {
    id: 'copy-enhancement-prompt',
    parentId: 'pillar-tools',
    role: 'leaf',
    pillar: 'tools',
    x: 1410,
    y: 735,
    category: 'Prompts · Anti-Slop',
    title: 'Socratic [YOUR_TAKE] Prompts',
    subtitle: 'Cut fluff + builder reflection slots',
    summary: 'Copies either a Socratic [YOUR_TAKE] voice humanizer prompt or a targeted SEO issue prompt with verbatim Google quotes and [AUTHOR_TODO] guardrails.',
    howItWorks: [
      'Lists exact brochure/outline sentences to delete rather than rewriting them into fake-casual AI banter.',
      'Generates 2–3 Socratic questions ("What broke first?", "When should a reader NOT use this?") with [YOUR_TAKE: ...] slots.',
      'Preserves your natural short-sentence rhythm ("In component we do:" -> code) without smoothing it into textbook prose.'
    ],
    badExample: 'Asking an LLM to "make this sound more human and emotional", producing cringe fake anecdotes.',
    goodExample: 'Cutting 9 textbook headings and filling 2 [YOUR_TAKE] slots with your real production debugging note.',
    docRef: GOOGLE_DOCS.GEN_AI_CONTEXT,
    simType: 'prompt-sim'
  },
  {
    id: 'site-deep-audit',
    parentId: 'pillar-tools',
    role: 'leaf',
    pillar: 'tools',
    x: 1410,
    y: 845,
    category: 'Site & Links',
    title: 'Deep Audit & Backlog MD',
    subtitle: '10 / 25 / All posts + CMS filter',
    summary: 'Audits 10, 25, or All URLs from /feed.xml or /sitemap.xml with both SEO & Voice scores, distinguishes one-time CMS imports, and exports a Markdown backlog.',
    howItWorks: [
      'Recognizes identical-second timestamps (e.g. 05:38:11Z) from one-time Medium/HackMD migrations so historical imports never trigger false spam alerts.',
      'Ranks every post weakest-first with Dual SEO + Voice scores and surfaces internal link gaps & >=45% title cannibalization.',
      'Exports a prioritized Markdown fix checklist via "Copy Site Fix Backlog".'
    ],
    badExample: 'False-flagging a one-time blog migration or treating /privacy and /ar/privacy as duplicate-title spam.',
    goodExample: 'Scanning an entire RSS feed or multi-sitemap site and exporting a prioritized Markdown, CSV, or JSON backlog.',
    docRef: GOOGLE_DOCS.SPAM_SCALED_CONTENT,
    simType: 'none'
  },
  {
    id: 'history-ai-review',
    parentId: 'pillar-tools',
    role: 'leaf',
    pillar: 'tools',
    x: 1390,
    y: 955,
    category: 'Tracking & AI Critic',
    title: 'Chrome AI + 6 APIs & History',
    subtitle: 'Zero-key local AI & quote verification',
    summary: 'Tracks Dual SEO/Voice deltas per URL locally and runs semantic + voice critique via zero-key Chrome Built-in AI or 6 BYO-key cloud providers.',
    howItWorks: [
      'Supports Chrome Built-in AI (local LanguageModel API, zero key) plus Gemini, OpenAI, DeepSeek, Z.ai (GLM), Anthropic Claude, and Opper AI.',
      'Hard substring verifier (verifyFlagsAgainstSnapshot) drops any AI-flagged quote that does not appear verbatim on the page.',
      'Stores up to 10 snapshots per URL with Clear Audit and Clear & Re-audit controls.'
    ],
    badExample: 'Trusting hallucinated LLM review bullets that quote phrases nowhere in your article.',
    goodExample: 'Running local Chrome AI or DeepSeek/Gemini with 100% verbatim-verified slop quotes and tracking +35 Voice delta.',
    docRef: GOOGLE_DOCS.HELPFUL_EXPERTISE,
    simType: 'none'
  }
];

const NODE_BY_ID = new Map(NODES.map((n) => [n.id, n]));

// Alias individual check IDs that share a Mindmap leaf node
const HASH_ALIASES = {
  'voice-cliche-antithesis': 'ai-cliche-density',
  'voice-rhythm-hooks': 'voice-reader-reflection',
  'voice-specificity-grounding': 'pillar-voice'
};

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

function resolveHashId(rawHash) {
  let clean = (rawHash || '').replace(/^#/, '');
  try {
    clean = decodeURIComponent(clean);
  } catch {
    // Keep raw hash on malformed %
  }
  const mapped = HASH_ALIASES[clean] || clean;
  return NODE_BY_ID.has(mapped) ? mapped : 'scorecard';
}

let selectedId = resolveHashId(location.hash);

let themeMode = 'auto';
let motionRunning = !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
let tourTimer = null;
let tourIndex = 0;

const view = {
  x: 0,
  y: 0,
  scale: 0.85,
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
  const scaleX = (rect.width - 56) / STAGE_W;
  const scaleY = (rect.height - 92) / STAGE_H;
  view.scale = Math.max(0.34, Math.min(1.08, Math.min(scaleX, scaleY)));
  view.x = (rect.width - STAGE_W * view.scale) / 2;
  view.y = Math.max(12, (rect.height - 40 - STAGE_H * view.scale) / 2);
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

  if (feature.simType === 'voice-tester') {
    const label = document.createElement('label');
    label.htmlFor = 'sim-voice-input';
    label.textContent = 'Paste a heading + paragraph to run the 6-rule Human Voice & Anti-Slop detector:';
    const input = document.createElement('textarea');
    input.id = 'sim-voice-input';
    input.rows = 4;
    input.value =
      'I. Introduction: A New Dawn for Signals\nIn this comprehensive guide, we will delve into how this revolutionary powerhouse unlocks Effortless Excellence across modern web ecosystems.';

    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'btn-primary';
    btn.textContent = 'Score Human Voice';

    const out = document.createElement('div');
    out.className = 'sim-output';
    out.textContent = 'Click "Score Human Voice" to test outline/brochure slop vs authentic builder prose.';

    btn.addEventListener('click', () => {
      const lines = input.value.split('\n').map((l) => l.trim()).filter(Boolean);
      const headingText = lines.length > 1 ? lines[0] : 'Sample Section';
      const bodyText = lines.length > 1 ? lines.slice(1).join(' ') : lines[0] || '';
      const words = bodyText.split(/\s+/).filter(Boolean).length;
      const snap = {
        url: 'https://example.com/post/voice-demo',
        origin: 'https://example.com',
        pathname: '/post/voice-demo',
        title: 'Angular Signals Notes',
        metaDescription: 'Testing voice authenticity on technical drafts.',
        headings: [
          { tag: 'h1', auditId: 'h1', text: 'Angular Signals Notes' },
          { tag: 'h2', auditId: 'h2', text: headingText }
        ],
        allH1s: [{ auditId: 'h1', text: 'Angular Signals Notes' }],
        paragraphs: [{ auditId: 'p1', tag: 'p', text: bodyText, wordCount: Math.max(words, 260) }],
        images: [],
        jsonLdBlocks: [],
        canonicals: ['https://example.com/post/voice-demo'],
        robotsDirectives: [],
        externalMainLinks: [],
        trustLinks: [],
        authorElements: ['Alex Rivera'],
        timeElements: [],
        hiddenTextCandidates: [],
        mainContainerTag: 'article',
        mainProseWords: Math.max(words, 260),
        totalBodyWords: Math.max(words, 260),
        codeBlockCount: 0,
        tableCount: 0,
        blockquoteCount: 0,
        figureCount: 0
      };
      const audit = auditPageSnapshot(snap);
      const voiceChecks = audit.voice?.checks || [];
      const vCheck = voiceChecks.find((c) => c.id === feature.id);
      const summaryLine = vCheck
        ? `[${vCheck.status.toUpperCase()} · ${vCheck.score}/100] ${vCheck.summary}`
        : `Overall Human Voice: ${audit.voiceScore}/100 (${audit.voiceLabel})`;
      const socratic = (audit.voice?.socraticQuestions || [])[0] || 'No Socratic prompts needed. Voice sounds grounded!';
      out.textContent = `Voice Score: ${audit.voiceScore}/100 (${audit.voiceLabel})\n${summaryLine}\nSocratic Prompt: ${socratic}`;
    });

    box.append(label, input, btn, out);
    return box;
  }

  if (feature.simType === 'workbench-sim') {
    const label = document.createElement('label');
    label.htmlFor = 'sim-serp-desc';
    label.textContent = 'Test live SERP desktop pixel width (limit ~920px):';
    const input = document.createElement('textarea');
    input.id = 'sim-serp-desc';
    input.rows = 3;
    input.value =
      'Chain-dependent HTTP requests with Angular httpResource and chain(). See how loading and errors propagate, why a 404 shows up as Dependency error, and how to unwrap .cause cleanly.';

    const out = document.createElement('div');
    out.className = 'sim-output';

    const update = () => {
      const m = estimateSerpMetrics({
        title: 'Chain Angular resources without losing the real error',
        metaDescription: input.value,
        url: 'https://example.com/post/chain-errors'
      });
      out.textContent = `Desktop Width: ${m.descPx}px / ${m.descMaxPx}px (${input.value.length} chars) -> ${
        m.descTruncates ? '⚠ TRUNCATES IN GOOGLE SERP' : '✓ FITS CLEANLY'
      }\nPreview: "${m.descPreview}"`;
    };
    input.addEventListener('input', update);
    update();
    box.append(label, input, out);
    return box;
  }

  if (feature.simType === 'cwv-sim') {
    const controls = document.createElement('div');
    controls.className = 'sim-controls';
    const lcpLabel = document.createElement('label');
    lcpLabel.htmlFor = 'sim-lcp-range';
    lcpLabel.textContent = 'LCP: 1.9s · INP: 110ms';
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
      const verdict =
        ms <= 2500
          ? 'GOOD (Pass <= 2.5s · NgOptimizedImage[fill] recognized without false CLS warnings)'
          : ms <= 4000
            ? 'NEEDS IMPROVEMENT (2.5s–4.0s)'
            : 'POOR (> 4.0s, hurts page experience)';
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
    btn.textContent = 'Preview Socratic [YOUR_TAKE] Prompt';
    const out = document.createElement('div');
    out.className = 'sim-output';
    out.textContent = 'Click above to preview the Socratic anti-slop humanizer prompt.';
    btn.addEventListener('click', () => {
      const sampleSnap = {
        url: 'https://example.com/post/sample',
        origin: 'https://example.com',
        pathname: '/post/sample',
        title: 'Angular Signals Architecture Notes',
        metaDescription: 'Practical lessons from migrating state to Angular signals.',
        headings: [
          { tag: 'h1', auditId: 'h1', text: 'Angular Signals Architecture Notes' },
          { tag: 'h2', auditId: 'h2', text: 'I. Introduction: A New Dawn' }
        ],
        allH1s: [{ auditId: 'h1', text: 'Angular Signals Architecture Notes' }],
        paragraphs: [
          {
            auditId: 'p1',
            tag: 'p',
            text: "In today's fast-paced digital world, let's delve into this paradigm shift and Effortless Excellence.",
            wordCount: 260
          }
        ],
        images: [],
        jsonLdBlocks: [],
        canonicals: ['https://example.com/post/sample'],
        robotsDirectives: [],
        externalMainLinks: [],
        trustLinks: [],
        authorElements: ['Alex Rivera'],
        timeElements: [],
        hiddenTextCandidates: [],
        mainContainerTag: 'article',
        mainProseWords: 260,
        totalBodyWords: 260,
        codeBlockCount: 1,
        tableCount: 0,
        blockquoteCount: 0,
        figureCount: 0
      };
      const audit = auditPageSnapshot(sampleSnap);
      out.textContent = buildSocraticHumanizerPrompt(audit, sampleSnap);
    });
    box.append(btn, out);
    return box;
  }

  if (feature.simType === 'score-tester') {
    const out = document.createElement('div');
    out.className = 'sim-output';
    out.textContent = [
      'Dual Scorecard Thresholds (v1.1):',
      '• Google SEO (82–100 & 0 Risks)  => ✓ Low Derank Risk',
      '• Human Voice (85–100)           => ✓ Authentic Builder Voice',
      '• Human Voice (65–84)            => ⚠ Mixed / Mild Textbook Tone',
      '• Human Voice (<65)              => ✕ Heavy AI / Brochure Slop'
    ].join('\n');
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
  badTitle.textContent = '✕ Triggers Risk / Slop Alert';
  const badText = document.createElement('p');
  badText.textContent = f.badExample;
  bad.append(badTitle, badText);

  const good = document.createElement('div');
  good.className = 'compare-good';
  const goodTitle = document.createElement('strong');
  goodTitle.textContent = '✓ People-First & Authentic';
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
  const targetId = HASH_ALIASES[nodeId] || nodeId;
  if (!NODE_BY_ID.has(targetId)) return;
  selectedId = targetId;
  history.replaceState(null, '', `#${targetId}`);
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
    const nextScale = Math.max(0.42, Math.min(1.6, view.scale * factor));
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
  view.scale = Math.max(0.42, view.scale - 0.12);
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
  const id = resolveHashId(location.hash);
  selectNode(id);
  panToNode(id, true);
});

window.addEventListener('resize', () => fitBoard(false));

const qTheme = new URLSearchParams(location.search).get('theme');
if (qTheme === 'dark' || qTheme === 'light' || qTheme === 'auto') {
  themeMode = qTheme;
  document.documentElement.dataset.theme = themeMode;
  btnTheme.textContent = `Theme: ${themeMode[0].toUpperCase()}${themeMode.slice(1)}`;
}

renderMindmap();
renderInspector();
requestAnimationFrame(() => {
  fitBoard(false);
  if (location.hash && selectedId !== 'scorecard') {
    panToNode(selectedId, false);
  }
});
