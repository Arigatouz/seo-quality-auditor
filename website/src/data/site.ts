export const SITE_META = {
  name: 'SEO Quality & Anti-Slop Auditor',
  shortName: 'SEO & Anti-Slop',
  version: '1.1.0',
  author: 'AliDevHub',
  repoOwner: 'Arigatouz',
  repoName: 'seo-quality-auditor',
  repoUrl: 'https://github.com/Arigatouz/seo-quality-auditor',
  actionsUrl: 'https://github.com/Arigatouz/seo-quality-auditor/actions/workflows/deploy-site.yml',
  releasesUrl: 'https://github.com/Arigatouz/seo-quality-auditor/releases',
  downloadZipFilename: 'seo-quality-anti-slop-auditor-latest.zip',
  downloadZipPath: 'downloads/seo-quality-anti-slop-auditor-latest.zip',
  downloadMetaPath: 'downloads/latest.json',
  authorUrl: 'https://alidevhub.com',
  basePath: '/seo-quality-auditor',
  siteUrl: 'https://arigatouz.github.io/seo-quality-auditor/'
} as const;

export function withBase(subpath: string): string {
  const clean = subpath.replace(/^\/+/, '');
  return `${SITE_META.basePath}/${clean}`;
}

export type VideoChapter = {
  readonly id: string;
  readonly timeLabel: string;
  readonly seconds: number;
  readonly title: string;
};

// Exact timestamps matching promo-video/src/voiceManifest.ts (startFrame / 30)
export const VIDEO_CHAPTERS: readonly VideoChapter[] = [
  { id: '01-intro', timeLabel: '00:00', seconds: 0, title: 'Intro: The Slop Gap' },
  { id: '02-install', timeLabel: '00:23', seconds: 23.37, title: 'Quick Start (3 Steps)' },
  { id: '03-f01-scorecards', timeLabel: '00:46', seconds: 45.8, title: '01. Dual Scorecards' },
  { id: '04-f02-voice', timeLabel: '01:11', seconds: 70.57, title: '02. 6-Rule Human Voice' },
  { id: '05-f03-workbench', timeLabel: '01:40', seconds: 100.17, title: '03. Authoring Workbench' },
  { id: '06-f04-spotlight', timeLabel: '02:09', seconds: 129.4, title: '04. Spotlight & Highlights' },
  { id: '07-f05-socratic', timeLabel: '02:33', seconds: 152.63, title: '05. Socratic [YOUR_TAKE]' },
  { id: '08-f06-ai-critic', timeLabel: '02:58', seconds: 178.23, title: '06. Quote-Verified AI Critic' },
  { id: '09-f07-site-scanner', timeLabel: '03:25', seconds: 205.1, title: '07. Feed & Sitemap Scanner' },
  { id: '10-f08-deep-audit', timeLabel: '03:52', seconds: 231.77, title: '08. Multi-Post Deep Audit' },
  { id: '11-f09-link-gaps', timeLabel: '04:22', seconds: 261.53, title: '09. Link Gaps & Overlap' },
  { id: '12-f10-history', timeLabel: '04:43', seconds: 283.03, title: '10. Dual Score History' },
  { id: '13-f11-cwv', timeLabel: '05:09', seconds: 308.53, title: '11. Core Web Vitals & UX' },
  { id: '14a-f12-themes-docs', timeLabel: '05:34', seconds: 333.93, title: '12A. Copy MD, Themes & Docs' },
  { id: '14b-f12-interactive-guide', timeLabel: '05:54', seconds: 354.0, title: '12B. Guide, Mindmap & Spec' },
  { id: '15-outro', timeLabel: '06:25', seconds: 385.27, title: 'Summary & Open Source' }
];

export type FeatureItem = {
  readonly num: string;
  readonly title: string;
  readonly where: string;
  readonly summary: string;
  readonly proof: string;
  readonly accent: 'cyan' | 'magenta' | 'mint' | 'yellow';
};

export type FeatureGroup = {
  readonly stage: string;
  readonly heading: string;
  readonly intro: string;
  readonly items: readonly FeatureItem[];
};

export const FEATURE_GROUPS: readonly FeatureGroup[] = [
  {
    stage: 'STAGE 01 · AUDIT & DETECT',
    heading: 'Separate passing tags from flat AI prose',
    intro:
      'Most SEO checkers only validate head tags and keyword counts. An AI brochure draft can score 96 on tags while failing human readers. We score both tracks independently.',
    items: [
      {
        num: '01',
        title: 'Dual Scorecards (16 SEO + 6 Voice)',
        where: 'Top Bar -> Audit',
        summary:
          'Side-by-side rings split 16 deterministic Search SEO checks and 4 Pillar bars from 6 Human Voice craft rules.',
        proof: 'Every check displays measured value vs official threshold.',
        accent: 'cyan'
      },
      {
        num: '02',
        title: '6-Rule Human Voice & Anti-Slop Detector',
        where: 'Voice Tab · Settings',
        summary:
          'Flags LLM clichés, Roman-numeral textbook headings, brochure hype, flat sentence cadence, and vague weasel claims.',
        proof: 'Auto-adapts across Builder, Editorial, Reference, and pauses English checks on non-English pages.',
        accent: 'magenta'
      },
      {
        num: '04',
        title: 'Single-Element Spotlight & Highlighter',
        where: 'Finding Row -> Spotlight',
        summary:
          'Click Spotlight on any finding to smoothly scroll the active webpage directly to that exact heading, paragraph, or image.',
        proof: 'Auto-ignores NgOptimizedImage[fill], brand logos, shields.io badges, and scroll-reveal opacity animations.',
        accent: 'cyan'
      },
      {
        num: '11',
        title: 'Core Web Vitals & Technical Guardrails',
        where: 'SEO Tab -> CWV',
        summary:
          'Reads live browser-buffered LCP, INP, CLS, and TTFB timings alongside HTTP X-Robots-Tag headers, viewport, and broken images.',
        proof: 'Spots 404 broken images and mixed-content http:// assets right on HTTPS pages.',
        accent: 'mint'
      }
    ]
  },
  {
    stage: 'STAGE 02 · FIX & HUMANIZE LIVE',
    heading: 'Edit snippets and cut fluff before publishing',
    intro:
      'Skip round-tripping through external web dashboards. Test title truncation, rewritten paragraphs, and quote-verified AI critiques inside the same Chrome Side Panel.',
    items: [
      {
        num: '03',
        title: 'Live Authoring Workbench (<5ms Re-Scorer)',
        where: 'Workbench Tab',
        summary:
          'Prefills your current title, H1, meta description, and prose so you can trim against exact 600px title and 920px description pixel limits.',
        proof: 'Copies auto-measured <img> width/height attributes and XSS-safe BlogPosting JSON-LD.',
        accent: 'yellow'
      },
      {
        num: '05',
        title: 'Fluff-Cut & Socratic [YOUR_TAKE] Prompts',
        where: 'Voice Tab -> Copy Prompt',
        summary:
          'Marks hollow opening throat-clearing for removal and generates two or three pointed reflection questions for your real experience.',
        proof: 'Never asks an LLM to invent fake personal stories or synthetic war stories.',
        accent: 'magenta'
      },
      {
        num: '06',
        title: 'Quote-Verified AI Critic (Local + 6 APIs)',
        where: 'Settings -> AI Review',
        summary:
          'Run deeper Information Gain reviews 100% locally via zero-key Chrome Built-in AI (Gemini Nano), or connect Gemini, OpenAI, DeepSeek, Z.ai, Claude, or Opper.',
        proof: 'Every quoted slop flag is checked verbatim against your page snapshot; invented quotes are dropped automatically.',
        accent: 'yellow'
      },
      {
        num: '10',
        title: 'Dual Score History & Clean Re-Audit',
        where: 'History Tab',
        summary:
          'Saves up to 10 local snapshots per URL inside chrome.storage.local and renders separate +SEO and +Voice delta pills after edits.',
        proof: 'Use Clear & Re-audit anytime to wipe older runs for that URL and start a fresh baseline.',
        accent: 'mint'
      }
    ]
  },
  {
    stage: 'STAGE 03 · SCALE & VERIFY',
    heading: 'Rank an entire blog backlog from one tab',
    intro:
      'Audit single drafts in seconds, then scan your entire domain feed or sitemap index to find your weakest articles, missing internal links, and overlapping titles.',
    items: [
      {
        num: '07',
        title: 'Migration-Aware Feed & Sitemap Scanner',
        where: 'Site & Links -> Scan Feed',
        summary:
          'Auto-discovers alternate RSS/Atom links, WordPress /feed, robots.txt sitemaps, and multi-child sitemap indexes under strict same-origin SSRF guards.',
        proof: 'Recognizes identical-second CMS batch imports without triggering false Scaled Content spam alerts.',
        accent: 'cyan'
      },
      {
        num: '08',
        title: 'Multi-Post Deep Audit & Backlog Exports',
        where: 'Site & Links -> Deep Audit',
        summary:
          'Runs a bounded 5-worker pool with 1-for-1 static HTML parity across 10, 25, or All posts and sorts every URL weakest-first.',
        proof: 'Exports prioritized backlogs as Markdown checklists, formula-safe CSV spreadsheets, or JSON.',
        accent: 'mint'
      },
      {
        num: '09',
        title: 'Internal Link Gaps & Cannibalization',
        where: 'Site & Links -> Link Graph',
        summary:
          'Surfaces related posts on your domain that share zero cross-links with your open article and flags 45%+ overlapping titles.',
        proof: 'Hydrates real titles automatically even on sitemap-only websites after Deep Audit.',
        accent: 'magenta'
      },
      {
        num: '12',
        title: 'Visual Tour, Mindmap & 26 Verified 2026 Docs',
        where: 'Guide ? · 2026 Docs Tab',
        summary:
          'Includes Dark/Light themes, 1-click Markdown reports, interactive pan-and-zoom SEO Mindmap, Mermaid Execution Pipeline, and Agent Spec (llms.txt).',
        proof: 'All 26 Google Search Central links, fragments, and verbatim quotes are checked by automated evals.',
        accent: 'cyan'
      }
    ]
  }
];

export const SCREENSHOTS = [
  {
    id: 'visual-tour',
    tabLabel: '01. Visual Tour & Dual Rings',
    title: 'Split-Browser Visual Tour & Agent Spec (llms.txt)',
    caption:
      'Compare clean technical tags against human voice scores interactively, explore 12 live sandboxes, or copy the full specification for AI coding agents.',
    src: withBase('images/screenshot-1-visual-tour.png'),
    alt: 'Visual Tour split-browser playground showing Dual Search SEO and Human Voice score rings inside SEO Quality and Anti-Slop Auditor'
  },
  {
    id: 'seo-mindmap',
    tabLabel: '02. Interactive SEO Mindmap',
    title: 'Pan-and-Zoom SEO & Voice Rules Mindmap',
    caption:
      'Click any of the 16 Search SEO checks or 6 Human Voice craft rules to inspect exact scoring thresholds and verbatim 2026 Google Search Central citations.',
    src: withBase('images/screenshot-2-seo-mindmap.png'),
    alt: 'Interactive Neon-Noir SEO and Human Voice architecture mindmap with inspector drawer showing official Google Search Central documentation quotes'
  },
  {
    id: 'pipeline',
    tabLabel: '03. Execution Pipeline',
    title: 'Step-by-Step Mermaid Execution Pipeline',
    caption:
      'Trace how every audit moves locally from active tab DOM extraction through dual deterministic engines, quote verification, Workbench, and Site Scanner.',
    src: withBase('images/screenshot-3-pipeline.png'),
    alt: 'Interactive 8-step Mermaid mindmap and execution pipeline showing local-first data flow inside Chrome Manifest V3'
  }
] as const;

export const PERMISSIONS = [
  {
    name: 'sidePanel',
    scope: 'Install-time',
    why: 'Displays the persistent SEO & Human Voice workbench next to the page you are reading or editing.'
  },
  {
    name: 'activeTab',
    scope: 'Install-time (least privilege)',
    why: 'Grants temporary, zero-warning access strictly to the current tab when you click the toolbar icon.'
  },
  {
    name: 'scripting',
    scope: 'Install-time',
    why: 'Injects content/page-extractor.js on demand to measure DOM signals and render Spotlight badges.'
  },
  {
    name: 'storage',
    scope: 'Install-time',
    why: 'Stores preferences, up to 10 local runs per URL, and optional API keys strictly on your device (with session-only option).'
  },
  {
    name: 'tabs',
    scope: 'Install-time',
    why: 'Detects tab switches so the Side Panel can show the current URL or open bundled offline guide tabs.'
  },
  {
    name: 'optional_host_permissions',
    scope: 'Runtime opt-in only',
    why: 'Requested strictly for the single origin you choose when scanning RSS/sitemaps or calling a cloud BYO-key AI API.'
  }
] as const;

export const FAQ_ITEMS = [
  {
    q: 'Does the extension send my browsing history or drafts to any server?',
    a: 'No. Deterministic audits, Workbench re-scoring, Spotlight highlights, score history, and Chrome Built-in AI (Gemini Nano) run 100% locally in your browser with zero developer analytics or backend servers. Network requests only happen when you explicitly click Scan Feed / Deep Audit (same-origin fetches with cookies omitted) or trigger Cloud AI Review with your own API key after an in-UI confirmation prompt.'
  },
  {
    q: 'Why separate Search SEO from Human Voice instead of one combined score?',
    a: 'When we benchmarked real engineering articles against synthetic AI brochure drafts, AI drafts routinely passed technical metadata, schema, canonical, and heading tags (scoring 85 to 96) while sounding hollow and robotic. Splitting Search SEO (16 checks) from Human Voice (6 craft rules) exposes that exact Slop Gap right away.'
  },
  {
    q: 'Will the Human Voice detector falsely punish neutral API docs or non-English articles?',
    a: 'No. The voice engine auto-detects page language from the document and pauses English prose heuristics cleanly on non-English pages (verified on Arabic /ar/ routes). For English documentation, portfolios, or command cheat-sheets, Auto-Detect relaxes storytelling expectations, or you can lock Neutral Editorial / Reference mode in Settings.'
  },
  {
    q: 'Which browsers work with this extension right now?',
    a: 'Google Chrome 116+, Brave, Microsoft Edge, Arc, Vivaldi, and Opera all support Manifest V3 Side Panel extensions directly. Chrome Built-in AI (zero-key local Gemini Nano) requires Chrome with the Prompt API enabled; all other features and the 6 cloud BYO-key providers work across every Chromium browser.'
  },
  {
    q: 'How does Quote-Verified AI Review stop LLM hallucinations?',
    a: 'Every quoted slop flag returned by a model passes through verifyFlagsAgainstSnapshot() before rendering. If a quoted phrase does not appear verbatim inside your extracted headings or prose, the extension discards it automatically and shows how many unverified flags were dropped.'
  },
  {
    q: 'When should I NOT use the optional Cloud AI Review?',
    a: 'Skip cloud BYO-key providers on confidential internal staging pages or unpublished embargoed posts. Use the deterministic 22-rule local engine (under 5ms, zero network) or zero-key on-device Chrome Built-in AI instead.'
  }
] as const;
