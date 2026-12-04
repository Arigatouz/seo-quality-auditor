import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const REPORT_PATH = path.resolve(path.dirname(fileURLToPath(import.meta.url)), 'blog-eval-report.json');

test('Dual-site eval report (alidevhub.com + blog.alidevhub.com) passes strict zero-slop & raw-HTML proof checks', () => {
  const report = JSON.parse(fs.readFileSync(REPORT_PATH, 'utf8'));
  assert.equal(report.siteScan.sourceUrl, 'https://blog.alidevhub.com/feed.xml');
  assert.equal(report.websiteScan.sourceUrl, 'https://alidevhub.com/sitemap.xml');
  assert.ok(report.results.length >= 18, `Expected >= 18 evaluated URLs across both sites, got ${report.results.length}`);

  // 0. Every single emitted finding across all live URLs must pass raw-HTML proof verification
  for (const r of report.results) {
    assert.ok(!r.error, `Unexpected fetch error on ${r.url}: ${r.error}`);
    assert.deepEqual(
      r.unverifiedProofErrors,
      [],
      `Unverified finding(s) on ${r.url}: ${(r.unverifiedProofErrors || []).join('; ')}`
    );
  }

  // 1. RSS entity decoding must decode &apos; cleanly
  assert.ok(
    !report.siteScan.recentPosts.some((p) => p.title.includes('&apos;')),
    'RSS titles must decode &apos; instead of leaking raw XML entities'
  );

  // 2. Sitemap scan on alidevhub.com must NOT falsely flag /privacy and /ar/privacy as duplicate title spam
  assert.deepEqual(
    report.websiteScan.warnings,
    [],
    `alidevhub.com bilingual sitemap should have 0 false spam warnings, got: ${report.websiteScan.warnings.join('; ')}`
  );

  const byUrl = new Map(report.results.map((r) => [r.url, r]));

  // 3. alidevhub.com/ portfolio uses @graph ProfilePage + Angular NgOptimizedImage[fill] -> 0 false CWV missing-dim warnings
  const mainSite = byUrl.get('https://alidevhub.com/');
  assert.ok(mainSite, 'alidevhub.com/ must be evaluated');
  assert.equal(mainSite.pageType, 'profile');
  assert.ok(
    !mainSite.flagged.some((f) => f.id === 'cwv-page-experience'),
    'Angular NgOptimizedImage[fill] on alidevhub.com/ must NOT trigger missing width/height warning'
  );

  // 4. blog.alidevhub.com/ homepage preserves <main><header><h1>Writing about the web.</h1> (no false missing-H1!)
  const blogHome = byUrl.get('https://blog.alidevhub.com/');
  assert.equal(blogHome.pageType, 'index');
  assert.ok(
    !blogHome.flagged.some((f) => f.id === 'title-h1-alignment'),
    'blog.alidevhub.com/ has <h1>Writing about the web.</h1> and must not be misflagged for missing H1'
  );

  // 5. Authentic builder-written articles score high on BOTH Google SEO (>=90) AND Human Voice (>=86)
  for (const slug of [
    'https://blog.alidevhub.com/post/chain-angular-resources-without-losing-the-real-error',
    'https://blog.alidevhub.com/post/turn-hackmd-notes-into-blog-drafts-with-signed-webhooks'
  ]) {
    const post = byUrl.get(slug);
    assert.equal(post.riskLabel, 'Low Derank Risk');
    assert.ok(post.overallScore >= 90, `${slug} expected SEO >= 90, got ${post.overallScore}`);
    assert.ok(post.voiceScore >= 86, `${slug} expected Voice >= 86, got ${post.voiceScore}`);
  }

  // 6. Code-dense command reference (Git Worktree) auto-adapts to reference-guide mode without false voice penalties
  const worktree = byUrl.get('https://blog.alidevhub.com/post/git-worktree-complete-guide');
  assert.equal(worktree.voiceMode, 'reference-guide');
  assert.ok(worktree.voiceScore >= 85, `Git Worktree expected Voice >= 85, got ${worktree.voiceScore}`);

  // 7. Older AI-outline / brochure posts keep high technical SEO while Human Voice accurately catches outline/brochure slop
  const aiComparison = byUrl.get('https://blog.alidevhub.com/post/ai-model-comparison-2026-claude-chatgpt-gemini-grok-nemotron-super-and-sonar');
  assert.ok(aiComparison.overallScore >= 88, 'Technical SEO metadata on AI Model Comparison is valid');
  assert.ok(aiComparison.voiceScore < 70, `AI Model Comparison prose should be caught by Voice engine (<70), got ${aiComparison.voiceScore}`);
  assert.ok(aiComparison.voiceFlagged.some((c) => c.id === 'voice-outline-scaffolding' || c.id === 'voice-brochure-vs-friction'));

  const reactiveRev = byUrl.get('https://blog.alidevhub.com/post/angulars-reactive-revolution-signals-and-the-new-resource-paradigm');
  assert.ok(reactiveRev.voiceScore < 75, `Angular Reactive Revolution textbook/brochure prose should score <75 Voice, got ${reactiveRev.voiceScore}`);
  assert.ok(reactiveRev.voiceFlagged.some((c) => c.id === 'voice-outline-scaffolding'));

  // 8. Real technical blog defects are caught point-blank without shields.io badge noise
  const rxResource = byUrl.get('https://blog.alidevhub.com/post/angular-rxresource-patterns-worth-knowing');
  const rxImgFlag = rxResource.flagged.find((f) => f.id === 'image-alt-hygiene');
  assert.ok(rxImgFlag, 'rxResource post should flag empty/placeholder alt on SJIxfCwzfg.png');
  assert.ok(rxImgFlag.findings.some((f) => f.measured.includes('Placeholder alt="image"')));
  assert.equal(rxResource.images, 2, 'Should count only the 2 SJIxfCwzfg.png images, excluding 4 shields.io badges and 4 brand SVGs');

  const chainErrors = byUrl.get('https://blog.alidevhub.com/post/chain-angular-resources-without-losing-the-real-error');
  assert.ok(chainErrors.flagged.some((f) => f.id === 'meta-description' && f.summary.includes('196 chars')));
});
