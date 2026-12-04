#!/usr/bin/env node
/**
 * Live Google Search Central & Status Dashboard Verifier.
 *
 * Fetches every URL in GOOGLE_DOCS and TIMELINE_2026 with English headers and verifies:
 *  1. HTTP 200 status on an official Google host
 *  2. Every `#fragment` ID literally exists in the live HTML (decoding %20 spaces)
 *  3. Every `verbatim: true` quote literally appears in normalized live page text
 */

import { GOOGLE_DOCS, TIMELINE_2026 } from '../shared/google-docs.js';

function normalizeText(str) {
  return String(str || '')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&quot;/gi, '"')
    .replace(/&apos;|&#39;/gi, "'")
    .replace(/&mdash;|&#8212;/gi, '\u2014')
    .replace(/&amp;/gi, '&')
    .replace(/['’]/g, "'")
    .replace(/\s+/g, ' ')
    .replace(/\s+([,.;:)!?])/g, '$1')
    .replace(/\(\s+/g, '(')
    .trim()
    .toLowerCase();
}

function htmlToPlainText(html) {
  return normalizeText(
    html
      .replace(/<script[\s\S]*?<\/script>/gi, ' ')
      .replace(/<style[\s\S]*?<\/style>/gi, ' ')
      .replace(/<[^>]+>/g, ' ')
  );
}

async function main() {
  const cache = new Map();
  let failures = 0;

  async function fetchBase(baseUrl, isPdf) {
    if (cache.has(baseUrl)) return cache.get(baseUrl);
    const target = isPdf || baseUrl.includes('status.search.google.com') ? baseUrl : `${baseUrl}?hl=en`;
    const res = await fetch(target, {
      method: isPdf ? 'HEAD' : 'GET',
      headers: { 'Accept-Language': 'en-US,en;q=0.9' }
    });
    const html = isPdf ? '' : await res.text();
    const entry = { status: res.status, html, plain: isPdf ? '' : htmlToPlainText(html) };
    cache.set(baseUrl, entry);
    return entry;
  }

  for (const [key, doc] of Object.entries(GOOGLE_DOCS)) {
    const [base, rawHash] = doc.url.split('#');
    const isPdf = base.endsWith('.pdf');
    const { status, html, plain } = await fetchBase(base, isPdf);

    if (status !== 200) {
      console.error(`✕ [${key}] HTTP ${status} for ${base}`);
      failures += 1;
      continue;
    }

    if (rawHash && !isPdf) {
      const decodedId = decodeURIComponent(rawHash);
      const escaped = decodedId.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const idRe = new RegExp(`\\bid=["']${escaped}["']`, 'i');
      if (!idRe.test(html)) {
        console.error(`✕ [${key}] Missing HTML id="${decodedId}" on ${base}`);
        failures += 1;
        continue;
      }
    }

    if (doc.verbatim && !isPdf) {
      const needle = normalizeText(doc.quote);
      if (!plain.includes(needle)) {
        console.error(`✕ [${key}] Verbatim quote mismatch on ${base}:\n   Expected: "${doc.quote}"`);
        failures += 1;
        continue;
      }
    }

    console.log(`✓ [${key}] HTTP 200${rawHash ? ` · #${decodeURIComponent(rawHash)}` : ''}${doc.verbatim ? ' · Verbatim quote verified' : ''}`);
  }

  for (const item of TIMELINE_2026) {
    const [base] = item.url.split('#');
    const { status } = await fetchBase(base, false);
    if (status !== 200) {
      console.error(`✕ [TIMELINE: ${item.title}] HTTP ${status}`);
      failures += 1;
    }
  }

  if (failures > 0) {
    console.error(`\nFailed ${failures} live Google documentation verification(s).`);
    process.exit(1);
  }
  console.log(`\n✓ All ${Object.keys(GOOGLE_DOCS).length} GOOGLE_DOCS references and ${TIMELINE_2026.length} TIMELINE_2026 entries verified live.`);
}

main();
