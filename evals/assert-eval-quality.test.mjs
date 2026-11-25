import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const REPORT_PATH = path.resolve(path.dirname(fileURLToPath(import.meta.url)), 'blog-eval-report.json');

test('blog.alidevhub.com eval report verifies real findings without false-positive floods', () => {
  const report = JSON.parse(fs.readFileSync(REPORT_PATH, 'utf8'));
  assert.equal(report.siteScan.sourceUrl, 'https://blog.alidevhub.com/feed.xml');
  assert.ok(report.results.length >= 14);

  const byUrl = new Map(report.results.map((r) => [r.url, r]));

  // 1. Homepage index should detect missing H1 (true positive), not misclassify as thin article
  const home = byUrl.get('https://blog.alidevhub.com/');
  assert.equal(home.pageType, 'index');
  assert.ok(home.flagged.some((f) => f.id === 'title-h1-alignment'));

  // 2. Posts with Medium-imported empty alt="" images should trigger image-alt-hygiene & CWV dimension warnings
  const resourcePatterns = byUrl.get('https://blog.alidevhub.com/post/angular-resource-patterns-worth-knowing');
  assert.ok(resourcePatterns.flagged.some((f) => f.id === 'image-alt-hygiene' && f.status === 'fail'));
  assert.ok(resourcePatterns.flagged.some((f) => f.id === 'cwv-page-experience' && f.status === 'warn'));

  // 3. Long meta description (196 chars) should be caught cleanly
  const chainErrors = byUrl.get('https://blog.alidevhub.com/post/chain-angular-resources-without-losing-the-real-error');
  assert.ok(chainErrors.flagged.some((f) => f.id === 'meta-description'));

  // 4. Strong human-edited posts should not suffer false-positive floods (max 2 warnings)
  const hackmd = byUrl.get('https://blog.alidevhub.com/post/turn-hackmd-notes-into-blog-drafts-with-signed-webhooks');
  assert.equal(hackmd.riskLabel, 'Low Derank Risk');
  assert.ok(hackmd.flaggedCount <= 1);
});
