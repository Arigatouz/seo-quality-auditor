import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { auditPageSnapshot } from '../shared/audit-engine.js';
import {
  scanSiteOrigin,
  parseHtmlToSnapshot,
  analyzeInternalLinksAndCannibalization
} from '../shared/site-scanner.js';

const ORIGIN = 'https://blog.alidevhub.com';
const OUT_PATH = path.resolve(path.dirname(fileURLToPath(import.meta.url)), 'blog-eval-report.json');

async function fetchHtml(url) {
  const res = await fetch(url, { headers: { 'User-Agent': 'SEO-Quality-Auditor-Eval/1.0' } });
  if (!res.ok) throw new Error(`HTTP ${res.status} for ${url}`);
  return res.text();
}

async function main() {
  console.log(`Scanning ${ORIGIN}...`);
  const siteScan = await scanSiteOrigin(ORIGIN);
  console.log(`Feed: ${siteScan.sourceUrl} | Total: ${siteScan.totalDiscovered} | Status: ${siteScan.status}`);
  console.log('Site warnings:', siteScan.warnings);

  const targets = [
    { title: 'Homepage (Index)', link: `${ORIGIN}/` },
    ...siteScan.recentPosts
  ];

  const results = [];
  for (const item of targets) {
    try {
      const html = await fetchHtml(item.link);
      const snapshot = parseHtmlToSnapshot(html, item.link);
      const audit = auditPageSnapshot(snapshot);
      const links = analyzeInternalLinksAndCannibalization(snapshot, siteScan.recentPosts);

      const flagged = audit.checks
        .filter((c) => c.status === 'fail' || c.status === 'warn')
        .map((c) => ({
          id: c.id,
          status: c.status,
          score: c.score,
          title: c.title,
          summary: c.summary,
          evidence: c.evidence
        }));

      results.push({
        url: item.link,
        title: snapshot.title || item.title,
        pageType: audit.pageType,
        mainContainerTag: snapshot.mainContainerTag,
        overallScore: audit.overallScore,
        riskLabel: audit.riskLabel,
        proseWords: audit.metrics.proseWords,
        codeBlocks: audit.metrics.codeBlocks,
        images: audit.metrics.images,
        externalLinks: audit.metrics.externalLinks,
        internalMainLinks: snapshot.internalMainLinks,
        flaggedCount: flagged.length,
        flagged,
        cannibalizationRisks: links.cannibalizationRisks,
        linkSuggestionsCount: links.suggestions.length
      });
    } catch (err) {
      results.push({ url: item.link, error: err.message });
    }
  }

  fs.writeFileSync(OUT_PATH, JSON.stringify({ siteScan, results }, null, 2));
  console.log(`\nWrote full eval JSON to ${OUT_PATH}\n`);

  // Print concise eval table
  const checkFreq = new Map();
  for (const r of results) {
    if (r.error) {
      console.log(`ERR | ${r.url} | ${r.error}`);
      continue;
    }
    console.log(
      `${String(r.overallScore).padStart(3)} | ${r.riskLabel.padEnd(18)} | ${String(r.proseWords).padStart(4)}w ${String(r.codeBlocks).padStart(2)}c ${String(r.images).padStart(2)}img ${String(r.externalLinks).padStart(2)}ext | ${r.url}`
    );
    for (const f of r.flagged) {
      console.log(`      [${f.status.toUpperCase()}] ${f.id} (${f.score}): ${f.summary}`);
      checkFreq.set(f.id, (checkFreq.get(f.id) || 0) + 1);
    }
  }

  console.log('\n=== Flagged Check Frequency Across All Audited Pages ===');
  for (const [id, count] of [...checkFreq.entries()].sort((a, b) => b[1] - a[1])) {
    console.log(`  ${id}: ${count}/${results.length} pages`);
  }
}

main();
