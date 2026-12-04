import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { auditPageSnapshot, buildEnhancementPrompt, buildAuditDiff } from '../shared/audit-engine.js';
import { GOOGLE_DOCS, TIMELINE_2026 } from '../shared/google-docs.js';
import {
  parseFeedOrSitemap,
  parseHtmlToSnapshot,
  analyzeInternalLinksAndCannibalization
} from '../shared/site-scanner.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

test('manifest.json is valid MV3 with least-privilege permissions, trademark-safe name, and all referenced files/icons exist', () => {
  const manifest = JSON.parse(fs.readFileSync(path.join(ROOT, 'manifest.json'), 'utf8'));
  assert.equal(manifest.manifest_version, 3);
  assert.ok(!/^(?:google|chrome)\b/i.test(manifest.name), `Extension name must not lead with Google/Chrome trademark: ${manifest.name}`);
  assert.ok(manifest.minimum_chrome_version, 'manifest.minimum_chrome_version must be set');
  assert.ok(manifest.permissions.includes('sidePanel'));
  assert.ok(manifest.permissions.includes('activeTab'));
  assert.ok(manifest.permissions.includes('tabs'));
  assert.ok(manifest.permissions.includes('scripting'));
  assert.ok(!(manifest.host_permissions || []).includes('<all_urls>'), 'Must not request static <all_urls>');
  assert.ok((manifest.optional_host_permissions || []).includes('https://*/*'));
  assert.ok(manifest.background?.service_worker);
  assert.ok(fs.existsSync(path.join(ROOT, manifest.background.service_worker)));
  assert.ok(fs.existsSync(path.join(ROOT, manifest.side_panel.default_path)));
  assert.ok(fs.existsSync(path.join(ROOT, 'shared/url-safety.js')));
  assert.ok(fs.existsSync(path.join(ROOT, 'docs/guide.html')));
  assert.ok(fs.existsSync(path.join(ROOT, 'shared/alidevhub-tokens.css')));
  assert.ok(fs.existsSync(path.join(ROOT, 'LICENSE')));

  for (const iconPath of Object.values(manifest.icons || {})) {
    const abs = path.join(ROOT, iconPath);
    assert.ok(fs.existsSync(abs), `Missing icon: ${iconPath}`);
    const buf = fs.readFileSync(abs);
    // Verify PNG signature
    assert.deepEqual(buf.subarray(0, 4), Buffer.from([0x89, 0x50, 0x4e, 0x47]));
  }
});

test('all Google documentation references use verified HTTPS Google URLs', () => {
  const allowedHosts = new Set([
    'developers.google.com',
    'static.googleusercontent.com',
    'status.search.google.com',
    'services.google.com'
  ]);

  for (const doc of Object.values(GOOGLE_DOCS)) {
    const u = new URL(doc.url);
    assert.equal(u.protocol, 'https:');
    assert.ok(allowedHosts.has(u.hostname), `Unexpected host: ${u.hostname}`);
    assert.ok(doc.quote.length > 20);
  }

  for (const entry of TIMELINE_2026) {
    const u = new URL(entry.url);
    assert.equal(u.protocol, 'https:');
    assert.ok(allowedHosts.has(u.hostname));
  }
});

test('high-quality human-edited technical article scores Low Derank Risk', () => {
  const snapshot = {
    url: 'https://blog.alidevhub.com/post/chain-angular-resources-without-losing-the-real-error',
    origin: 'https://blog.alidevhub.com',
    pathname: '/post/chain-angular-resources-without-losing-the-real-error',
    lang: 'en',
    title: 'Chain Angular resources without losing the real error',
    metaDescription:
      'Chain-dependent HTTP requests with Angular httpResource and chain(). See how loading and errors propagate and how to recover the original HTTP error.',
    robotsDirectives: [],
    canonicals: ['https://blog.alidevhub.com/post/chain-angular-resources-without-losing-the-real-error'],
    jsonLdBlocks: [
      {
        ok: true,
        data: {
          '@context': 'https://schema.org',
          '@type': 'BlogPosting',
          headline: 'Chain Angular resources without losing the real error',
          datePublished: '2026-11-19T00:12:26.076Z',
          dateModified: '2026-11-19T00:12:26.076Z',
          author: {
            '@type': 'Person',
            name: 'Ali Gamal',
            jobTitle: 'Tech Lead',
            url: 'https://alidevhub.com'
          }
        }
      }
    ],
    mainContainerTag: 'article',
    allH1s: [{ auditId: 'seo-1', text: 'Chain Angular resources without losing the real error' }],
    headings: [
      { tag: 'h1', auditId: 'seo-1', text: 'Chain Angular resources without losing the real error' },
      { tag: 'h2', auditId: 'seo-2', text: 'Why chaining hides HTTP status codes' },
      { tag: 'h2', auditId: 'seo-3', text: 'Recovering the upstream error cleanly' }
    ],
    paragraphs: [
      {
        auditId: 'seo-4',
        tag: 'p',
        text: 'When I tested chained httpResource calls in our Angular app, a 404 from the profile endpoint surfaced as a generic dependency error. Here is why that happens and how to preserve the original status code.',
        wordCount: 34
      },
      {
        auditId: 'seo-5',
        tag: 'p',
        text: 'First, check the resource status signal. Wait for the parent request to settle. In our benchmark across 50 requests, wrapping the error boundary added less than 2ms overhead while restoring accurate retry UX for users.',
        wordCount: 36
      },
      {
        auditId: 'seo-6',
        tag: 'p',
        text: 'Keep error mapping deterministic and test the 404, 401, and timeout branches explicitly in unit tests before shipping to production. You can inspect the Angular docs for full signal semantics.',
        wordCount: 31
      }
    ].concat(
      Array.from({ length: 10 }, (_, idx) => ({
        auditId: `seo-extra-${idx}`,
        tag: 'p',
        text: `Step ${idx + 1} explains a specific edge case we debugged in production, with a concrete trade-off between eager cancellation and stale fallback data during fast route transitions.`,
        wordCount: 28
      }))
    ),
    codeBlockCount: 3,
    tableCount: 1,
    blockquoteCount: 0,
    figureCount: 1,
    images: [
      {
        auditId: 'seo-img-1',
        src: 'https://blog.alidevhub.com/images/resource-error-flow.png',
        filename: 'resource-error-flow.png',
        hasAlt: true,
        alt: 'Sequence diagram showing error propagation across chained Angular resources',
        decorative: false
      }
    ],
    internalMainLinks: 2,
    externalMainLinks: [
      { host: 'angular.dev', href: 'https://angular.dev/guide/signals', text: 'Angular Signals Guide' },
      { host: 'github.com', href: 'https://github.com/angular/angular', text: 'Angular Repo' }
    ],
    trustLinks: [
      { href: 'https://blog.alidevhub.com/about', text: 'About' },
      { href: 'https://blog.alidevhub.com/contact', text: 'Contact' }
    ],
    authorElements: ['Ali Gamal'],
    timeElements: [{ datetime: '2026-11-19', text: 'Nov 19, 2026' }],
    hiddenTextCandidates: [],
    totalBodyWords: 450,
    mainProseWords: 381,
    capturedAt: '2026-11-24T18:00:00Z'
  };

  const result = auditPageSnapshot(snapshot);
  assert.equal(result.riskLevel, 'low');
  assert.ok(result.overallScore >= 85, `Expected score >= 85, got ${result.overallScore}`);
  assert.equal(result.counts.fail, 0);
});

test('AI slop page triggers High Derank Risk with highlightIds and official doc links', () => {
  const snapshot = {
    url: 'https://slop-example.test/post/ai-tips',
    origin: 'https://slop-example.test',
    pathname: '/post/ai-tips',
    lang: 'en',
    title: 'Home',
    metaDescription: '',
    robotsDirectives: [],
    canonicals: [],
    jsonLdBlocks: [],
    mainContainerTag: 'body',
    allH1s: [],
    headings: [],
    paragraphs: [
      {
        auditId: 'slop-1',
        tag: 'p',
        text: "In today's fast-paced digital world, let's dive in and delve into the ever-evolving landscape of SEO tools. Unlock the power of this game-changer without further ado.",
        wordCount: 28
      },
      {
        auditId: 'slop-2',
        tag: 'p',
        text: 'It is important to note that navigating the complexities of modern marketing requires seamlessly leveraging robust solutions. In conclusion, embracing this tapestry is a testament to success.',
        wordCount: 28
      },
      {
        auditId: 'slop-3',
        tag: 'p',
        text: 'Optimization optimization optimization optimization optimization optimization optimization optimization optimization optimization optimization optimization optimization optimization.',
        wordCount: 14
      }
    ],
    codeBlockCount: 0,
    tableCount: 0,
    blockquoteCount: 0,
    figureCount: 0,
    images: [
      {
        auditId: 'slop-img-1',
        src: 'https://slop-example.test/IMG_0012.jpg',
        filename: 'IMG_0012.jpg',
        hasAlt: false,
        alt: '',
        decorative: false
      }
    ],
    internalMainLinks: 0,
    externalMainLinks: [],
    trustLinks: [],
    authorElements: [],
    timeElements: [],
    hiddenTextCandidates: [],
    totalBodyWords: 120,
    mainProseWords: 70,
    capturedAt: '2026-11-24T18:00:00Z'
  };

  const result = auditPageSnapshot(snapshot);
  assert.equal(result.riskLevel, 'high');
  assert.ok(result.overallScore < 62);
  const clicheCheck = result.checks.find((c) => c.id === 'ai-cliche-density');
  assert.equal(clicheCheck.status, 'fail');
  assert.deepEqual(clicheCheck.highlightIds, ['slop-1', 'slop-2']);
  assert.ok(clicheCheck.docRef.url.startsWith('https://'));
});

test('parseFeedOrSitemap detects scaled content spikes and duplicate titles', () => {
  const spamFeed = `<?xml version="1.0"?>
  <rss version="2.0"><channel>
    <item><title>Best widget guide 2026</title><link>https://x.test/1</link><pubDate>2026-11-20T10:00:00Z</pubDate></item>
    <item><title>Best widget guide 2026</title><link>https://x.test/2</link><pubDate>2026-11-20T10:05:00Z</pubDate></item>
    <item><title>Best widget guide tips</title><link>https://x.test/3</link><pubDate>2026-11-20T10:10:00Z</pubDate></item>
    <item><title>Best widget guide tricks</title><link>https://x.test/4</link><pubDate>2026-11-20T10:15:00Z</pubDate></item>
    <item><title>Best widget guide overview</title><link>https://x.test/5</link><pubDate>2026-11-20T10:20:00Z</pubDate></item>
  </channel></rss>`;

  const res = parseFeedOrSitemap(spamFeed, 'https://x.test/feed.xml');
  assert.equal(res.totalDiscovered, 5);
  assert.equal(res.status, 'fail');
  assert.ok(res.warnings.some((w) => w.includes('Duplicate titles')));
  assert.ok(res.warnings.some((w) => w.includes('High daily publishing spikes')));
});

test('buildEnhancementPrompt builds dedicated issue prompt with evidence, Google doc link, and page text', () => {
  const snapshot = {
    url: 'https://blog.alidevhub.com/post/demo',
    origin: 'https://blog.alidevhub.com',
    pathname: '/post/demo',
    title: 'Demo Post',
    metaDescription: 'A short demo.',
    headings: [{ tag: 'h1', auditId: 'h1-1', text: 'Demo Post' }],
    paragraphs: [
      {
        auditId: 'p-1',
        tag: 'p',
        text: "In today's fast-paced digital world, let's delve into how this works.",
        wordCount: 12
      }
    ],
    codeBlockCount: 0,
    tableCount: 0,
    blockquoteCount: 0,
    figureCount: 0,
    images: [],
    internalMainLinks: 0,
    externalMainLinks: [],
    trustLinks: [],
    authorElements: [],
    timeElements: [],
    hiddenTextCandidates: [],
    jsonLdBlocks: [],
    canonicals: [],
    robotsDirectives: [],
    allH1s: [{ auditId: 'h1-1', text: 'Demo Post' }],
    mainContainerTag: 'article',
    totalBodyWords: 12,
    mainProseWords: 12,
    capturedAt: '2026-11-24T18:00:00Z'
  };

  const audit = auditPageSnapshot(snapshot);
  const prompt = buildEnhancementPrompt(audit, snapshot, { checkIds: ['ai-cliche-density'], includeContent: true });

  assert.ok(prompt.includes('## Dedicated Issues to Fix (1)'));
  assert.ok(prompt.includes('AI Filler, Clichés & Rhetorical Antithesis'));
  assert.ok(prompt.includes('[AUTHOR_TODO:'));
  assert.ok(prompt.includes('https://static.googleusercontent.com/media/guidelines.raterhub.com/en//searchqualityevaluatorguidelines.pdf'));
  assert.ok(prompt.includes("In today's fast-paced digital world"));
  assert.ok(!prompt.includes('Canonical URL & Indexability Signals'));
});

test('cwv-page-experience flags slow LCP, high CLS, un-dimensioned images, and lazy hero images', () => {
  const snapshot = {
    url: 'https://example.test/post/cwv',
    origin: 'https://example.test',
    pathname: '/post/cwv',
    title: 'CWV Test Page Title That Is Long Enough',
    metaDescription: 'A valid meta description summarizing the page cleanly and accurately.',
    headings: [{ tag: 'h1', auditId: 'h1', text: 'CWV Test Page Title That Is Long Enough' }],
    allH1s: [{ auditId: 'h1', text: 'CWV Test Page Title That Is Long Enough' }],
    paragraphs: Array.from({ length: 10 }, (_, i) => ({
      auditId: `p-${i}`,
      tag: 'p',
      text: `Paragraph ${i} discusses real performance measurements in production with 120ms latency.`,
      wordCount: 14
    })),
    images: [
      {
        auditId: 'hero-img',
        src: 'https://example.test/hero.png',
        filename: 'hero.png',
        hasAlt: true,
        alt: 'Performance chart',
        decorative: false,
        hasDimensions: false,
        loading: 'lazy',
        aboveFold: true
      }
    ],
    blockingHeadScripts: ['/legacy-sync.js'],
    perfMetrics: { lcpMs: 4200, cls: 0.28, ttfbMs: 950 },
    jsonLdBlocks: [],
    canonicals: ['https://example.test/post/cwv'],
    robotsDirectives: [],
    externalMainLinks: [{ host: 'web.dev', href: 'https://web.dev/cwv', text: 'web.dev' }],
    trustLinks: [{ href: 'https://example.test/about', text: 'About' }],
    authorElements: ['Ali'],
    timeElements: [{ datetime: '2026-11-24', text: 'Nov 24, 2026' }],
    hiddenTextCandidates: [],
    mainContainerTag: 'article',
    mainProseWords: 140,
    totalBodyWords: 160,
    codeBlockCount: 1,
    tableCount: 0,
    blockquoteCount: 0,
    figureCount: 1,
    capturedAt: '2026-11-24T18:00:00Z'
  };

  const audit = auditPageSnapshot(snapshot);
  const cwv = audit.checks.find((c) => c.id === 'cwv-page-experience');
  assert.equal(cwv.status, 'fail');
  assert.deepEqual(cwv.highlightIds, ['hero-img']);
  assert.equal(cwv.docRef.url, GOOGLE_DOCS.CORE_WEB_VITALS.url);
});

test('parseHtmlToSnapshot & analyzeInternalLinksAndCannibalization work together', () => {
  const html = `<!doctype html><html lang="en"><head>
    <title>Angular Resource Error Chaining Guide</title>
    <meta name="description" content="How to chain Angular httpResource calls without losing upstream HTTP error codes.">
    <link rel="canonical" href="https://blog.alidevhub.com/post/chain-errors">
  </head><body><article>
    <h1>Angular Resource Error Chaining Guide</h1>
    <time datetime="2026-11-20">Nov 20, 2026</time>
    <p>When I tested chained httpResource calls in production, 404 responses collapsed into generic errors. Here is how to recover them cleanly.</p>
    <pre><code>chain(() => httpResource('/api/user'))</code></pre>
    <a href="https://angular.dev/guide/signals">Angular Docs</a>
  </article></body></html>`;

  const snap = parseHtmlToSnapshot(html, 'https://blog.alidevhub.com/post/chain-errors');
  assert.equal(snap.title, 'Angular Resource Error Chaining Guide');
  assert.equal(snap.codeBlockCount, 1);
  assert.equal(snap.externalMainLinks.length, 1);

  const linkReport = analyzeInternalLinksAndCannibalization(snap, [
    { title: 'Angular Signals and Resource Paradigm', link: 'https://blog.alidevhub.com/post/angular-signals' },
    { title: 'Angular Resource Error Chaining Tips', link: 'https://blog.alidevhub.com/post/chain-tips' }
  ]);
  assert.ok(linkReport.suggestions.length >= 1);
  assert.ok(linkReport.cannibalizationRisks.length >= 1);
});

test('buildAuditDiff reports score delta and resolved issues', () => {
  const prev = { overallScore: 64, issueIds: ['ai-cliche-density', 'meta-description'], capturedAt: '2026-11-23T10:00:00Z' };
  const cur = {
    overallScore: 86,
    checks: [
      { id: 'ai-cliche-density', title: 'AI Filler & Unedited Cliché Phrasing', status: 'pass' },
      { id: 'meta-description', title: 'Meta Description Quality & Accuracy', status: 'warn' }
    ]
  };
  const diff = buildAuditDiff(prev, cur);
  assert.equal(diff.scoreDelta, 22);
  assert.deepEqual(diff.resolvedTitles, ['AI Filler & Unedited Cliché Phrasing']);
  assert.deepEqual(diff.newIssueTitles, []);
});
