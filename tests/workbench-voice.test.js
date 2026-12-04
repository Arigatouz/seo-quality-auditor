import test from 'node:test';
import assert from 'node:assert/strict';

import {
  estimateSerpMetrics,
  reScoreDraft,
  buildImageFixSnippets,
  generateCleanHeadAndSchema
} from '../shared/workbench.js';
import {
  verifyFlagsAgainstSnapshot,
  runSemanticReview
} from '../shared/ai-reviewer.js';

test('estimateSerpMetrics flags pixel truncation accurately', () => {
  const clean = estimateSerpMetrics({
    title: 'Chain Angular resources without losing the real error',
    metaDescription: 'Chain-dependent HTTP requests with Angular httpResource and chain(). Recover the upstream HTTP status code cleanly.',
    url: 'https://blog.alidevhub.com/post/chain-errors'
  });
  assert.equal(clean.titleTruncates, false);
  assert.equal(clean.descTruncates, false);
  assert.match(clean.breadcrumb, /blog\.alidevhub\.com › post › chain-errors/);

  const longDesc = estimateSerpMetrics({
    title: 'A'.repeat(80),
    metaDescription: 'Chain-dependent HTTP requests with Angular httpResource and chain(). See how loading and errors propagate, why a 404 can show up as Dependency error, and how to recover the original HTTP error cleanly in production.',
    url: 'https://blog.alidevhub.com/post/chain-errors'
  });
  assert.equal(longDesc.titleTruncates, true);
  assert.equal(longDesc.descTruncates, true);
});

test('reScoreDraft computes live positive SEO & Human Voice deltas when replacing slop draft', () => {
  const slopBase = {
    url: 'https://blog.alidevhub.com/post/demo',
    origin: 'https://blog.alidevhub.com',
    pathname: '/post/demo',
    title: 'Home',
    metaDescription: '',
    canonicals: ['https://blog.alidevhub.com/post/demo'],
    robotsDirectives: [],
    hreflangLinks: [],
    openGraph: { image: 'https://blog.alidevhub.com/og.png' },
    jsonLdBlocks: [
      {
        ok: true,
        data: {
          '@context': 'https://schema.org',
          '@type': 'BlogPosting',
          headline: 'Home',
          datePublished: '2026-11-20',
          author: { '@type': 'Person', name: 'Ali Gamal', url: 'https://alidevhub.com' }
        }
      }
    ],
    mainContainerTag: 'article',
    allH1s: [{ auditId: 'h1', text: 'Home' }],
    headings: [
      { tag: 'h1', auditId: 'h1', text: 'Home' },
      { tag: 'h2', auditId: 'h2', text: 'I. Introduction: A New Dawn' },
      { tag: 'h2', auditId: 'h3', text: 'II. Core Architecture Overview' },
      { tag: 'h2', auditId: 'h4', text: 'III. Final Thoughts' }
    ],
    paragraphs: [
      {
        auditId: 'p1',
        tag: 'p',
        text: "In today's fast-paced digital world, let's delve into this paradigm shift and unlock the full potential of signals. Moreover, this revolutionary architecture seamlessly streamlines state management across modern enterprise ecosystems without compromise. Furthermore, organizations must leverage holistic reactive primitives to stay ahead in an ever-evolving landscape where scalability and synergy define success.",
        wordCount: 52
      },
      {
        auditId: 'p2',
        tag: 'p',
        text: 'Additionally, it is important to note that modern web applications require robust, cutting-edge solutions that empower developers to achieve Effortless Excellence. Consequently, adopting these game-changing patterns ensures seamless integration across diverse workflows while fostering innovation and operational efficiency throughout the entire software delivery lifecycle.',
        wordCount: 44
      },
      {
        auditId: 'p3',
        tag: 'p',
        text: 'Not only does this transformative approach elevate performance, it also redefines developer productivity across every layer of the stack. Moreover, teams that embrace this comprehensive framework unlock unprecedented agility, ensuring future-proof resilience in every deployment pipeline and user journey.',
        wordCount: 39
      },
      {
        auditId: 'p4',
        tag: 'p',
        text: 'Furthermore, let us explore how these foundational pillars work harmoniously to deliver next-generation experiences. In conclusion, it is clear that harnessing this powerhouse ecosystem represents a pivotal milestone for forward-thinking engineering organizations worldwide, paving the way for limitless possibilities and sustained excellence across modern cloud-native web platforms.',
        wordCount: 47
      },
      {
        auditId: 'p5',
        tag: 'p',
        text: 'Ultimately, by aligning strategic vision with seamless execution, engineering leaders can navigate complexity with confidence, transforming everyday challenges into catalysts for continuous growth, seamless collaboration, and enduring architectural harmony across the digital frontier for years to come.',
        wordCount: 37
      },
      {
        auditId: 'p6',
        tag: 'p',
        text: 'Moreover, every facet of this holistic paradigm underscores the vital importance of embracing modern best practices, empowering teams to unlock scalable outcomes, elevate user satisfaction, and chart a transformative path toward sustainable technical leadership.',
        wordCount: 34
      }
    ],
    codeBlockCount: 0,
    mainCodeWords: 0,
    tableCount: 0,
    blockquoteCount: 0,
    figureCount: 0,
    images: [],
    internalMainLinks: 1,
    internalMainLinkUrls: [],
    externalMainLinks: [{ host: 'angular.dev', href: 'https://angular.dev', text: 'Angular Docs' }],
    trustLinks: [{ href: 'https://alidevhub.com', text: 'About' }, { href: 'https://alidevhub.com/privacy', text: 'Privacy' }],
    linkSpamFindings: [],
    authorElements: ['Ali Gamal'],
    timeElements: [{ datetime: '2026-11-20', text: 'Nov 20, 2026' }],
    visibleHeaderDates: [],
    hiddenTextCandidates: [],
    promptInjectionHits: [],
    blockingHeadScripts: [],
    perfMetrics: null,
    totalBodyWords: 270,
    mainProseWords: 253
  };

  const improved = reScoreDraft(slopBase, {
    title: 'Unwrap Angular ResourceDependencyError Causes Cleanly',
    h1: 'Unwrap Angular ResourceDependencyError Causes Cleanly',
    metaDescription: 'When chained httpResource calls fail in Angular 22.2.4, unwrap error.cause inside a computed signal so 404s stay visible.',
    draftBody: [
      '# Unwrap Angular ResourceDependencyError Causes Cleanly',
      '',
      'A downstream resource that fails should still tell you why.',
      '',
      '## Why the error message lies',
      '',
      'When I tested chained httpResource calls in Angular 22.2.4, an upstream 404 turned into a generic Dependency error. Don\'t bind error()?.message directly in your template; unwrap .cause first using the [Angular Signals guide](https://angular.dev/guide/signals).',
      '',
      '```ts',
      'const cause = computed(() => resource.error()?.cause ?? resource.error());',
      '```',
      '',
      '## Trade-offs in production',
      '',
      'In our app, unwrapping took 5 lines of TypeScript and kept retry banners accurate across 401, 404, and 503 responses. Avoid chaining when two requests can run in parallel.'
    ].join('\n')
  });

  assert.ok(improved.seoDelta > 10, `Expected positive SEO delta > 10, got ${improved.seoDelta}`);
  assert.ok(improved.voiceDelta > 20, `Expected positive Voice delta > 20, got ${improved.voiceDelta}`);
  assert.ok(improved.audit.voiceScore >= 85);
});

test('buildImageFixSnippets uses naturalWidth/naturalHeight and skips NgOptimizedImage[fill]', () => {
  const snap = {
    images: [
      {
        auditId: 'img-fill',
        src: '/images/hero.webp',
        filename: 'hero.webp',
        hasAlt: true,
        alt: 'Hero dashboard',
        isFillMode: true,
        hasDimensions: true,
        decorative: false
      },
      {
        auditId: 'img-broken',
        src: 'https://hackmd.io/_uploads/SJIxfCwzfg.png',
        filename: 'SJIxfCwzfg.png',
        hasAlt: true,
        alt: 'image',
        altPlaceholder: true,
        isFillMode: false,
        hasDimensions: false,
        naturalWidth: 1280,
        naturalHeight: 720,
        decorative: false
      }
    ]
  };

  const fixes = buildImageFixSnippets(snap);
  assert.equal(fixes.length, 1, 'Fill image with descriptive alt should not be flagged');
  assert.match(fixes[0].snippetHtml, /width="1280" height="720"/);
  assert.match(fixes[0].snippetHtml, /\[AUTHOR_TODO:/);
});

test('generateCleanHeadAndSchema emits valid BlogPosting JSON-LD without fabricating missing fields', () => {
  const out = generateCleanHeadAndSchema({
    url: 'https://blog.alidevhub.com/post/new-post',
    title: 'Testing Signals in Angular',
    metaDescription: 'How to test signal effects deterministically in Angular.',
    allH1s: [{ text: 'Testing Signals in Angular' }]
  });
  assert.match(out.combinedSnippet, /"@type": "BlogPosting"/);
  assert.match(out.combinedSnippet, /\[AUTHOR_TODO:/);
});

test('AI Reviewer drops hallucinated non-verbatim slop flags and supports Chrome Built-in AI', async () => {
  const snapshot = {
    title: 'Angular Signals Notes',
    headings: [{ tag: 'h2', text: 'I. Introduction: A New Dawn' }],
    paragraphs: [
      { text: 'When I tested chained resources in Angular 22.2.4, the upstream 404 hid inside .cause.' }
    ]
  };

  const check = verifyFlagsAgainstSnapshot(
    [
      { quote: 'I. Introduction: A New Dawn', issue: 'Textbook outline heading' },
      { quote: 'In today\'s fast-paced digital world of synergy', issue: 'Hallucinated quote not on page' },
      'Fabricated claim not in the article at all'
    ],
    snapshot
  );
  assert.equal(check.verifiedFlags.length, 1);
  assert.equal(check.droppedCount, 2);
  assert.match(check.verifiedFlags[0], /I\. Introduction: A New Dawn/);

  // Test Chrome Built-in AI (LanguageModel API) mock
  const prevLm = globalThis.LanguageModel;
  globalThis.LanguageModel = {
    async availability() {
      return 'available';
    },
    async create() {
      return {
        async prompt() {
          return JSON.stringify({
            informationGainScore: 91,
            voiceAuthenticityScore: 89,
            verdict: 'Direct builder voice with concrete version testing.',
            eeatStrengths: ['Tested against Angular 22.2.4'],
            aiSlopFlags: [
              { quote: 'I. Introduction: A New Dawn', issue: 'Replace Roman-numeral heading' },
              { quote: 'Fake sentence invented by model', issue: 'Should be dropped' }
            ],
            socraticQuestions: ['What happened when both resources reloaded simultaneously?'],
            rewriteSuggestions: []
          });
        },
        destroy() {}
      };
    }
  };

  try {
    const review = await runSemanticReview({
      provider: 'chrome-ai',
      apiKey: '',
      audit: { url: 'https://blog.alidevhub.com/post/test', overallScore: 92, voiceScore: 84 },
      snapshot
    });
    assert.equal(review.provider, 'chrome-ai');
    assert.equal(review.informationGainScore, 91);
    assert.equal(review.voiceAuthenticityScore, 89);
    assert.equal(review.aiSlopFlags.length, 1);
    assert.equal(review.droppedUnverifiedFlags, 1);
  } finally {
    globalThis.LanguageModel = prevLm;
  }
});
