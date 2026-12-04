/**
 * Deterministic Google Search Central & Anti-Slop Scoring Engine.
 *
 * Emits Dual Scorecards:
 *  1. Google SEO & Quality Score (0–100) across 16 source-verified checks & 4 Pillars
 *  2. Human Voice & Anti-Slop Score (0–100) across 6 writing-craft & reader-resonance checks
 *
 * Every flagged check carries strict `{ measured, expected, snippet, fix }` findings and
 * a `confidence` level ('deterministic' vs 'heuristic') so heuristic style signals never
 * falsely flip a technically sound page to High Derank Risk.
 */

import { GOOGLE_DOCS } from './google-docs.js';
import { buildSafeCodeFence } from './url-safety.js';
import {
  evaluateVoiceAndSlop,
  buildSocraticHumanizerPrompt,
  cleanWordTokens,
  splitVoiceSentences
} from './voice-engine.js';

const FIRST_HAND_EXPERIENCE_PATTERNS = [
  /\b(?:i|we) (?:tested|checked|built|measured|benchmarked|ran|debugged|tried|noticed|found|deployed|switched|migrated|hit|verified|wrote)\b/i,
  /\bin (?:my|our) (?:experience|testing|benchmarks?|production|setup|project|app|blog)\b/i,
  /\bfor example\b|\be\.g\.,|\bhere['’]s what happened\b|\btrade-?offs?\b|\bpitfall\b/i,
  /\b(?:in practice|under the hood|notice (?:how|that)|let['’]s trace|gotcha|workaround|why (?:this|it) (?:fails|says)|real-world)\b/i
];

const GENERIC_FILENAME_REGEX = /^(?:img|image|photo|picture|pic|screenshot|screen[_ -]?shot|dsc|pxl|untitled|asset|file)[_-]?\d*\.(?:png|jpe?g|webp|gif|avif)$/i;
const AUTHOR_ROLE_STUFFING_RE = /\b(?:phd|ph\.d\.|mba|ceo|cto|tech lead|editor|staff writer|by\s+|https?:\/\/)\b|(?:,\s*|\s+)m\.?d\.?$/i;
const CLICKBAIT_TITLE_RE = /\b(?:you won['’]t believe|shocking|doctors hate|mind[- ]blowing|secret trick)\b|[!?]{2,}/i;

const STOP_WORDS = new Set([
  'the', 'and', 'for', 'that', 'this', 'with', 'you', 'your', 'from', 'are', 'was',
  'were', 'have', 'has', 'had', 'not', 'but', 'can', 'will', 'all', 'one', 'use',
  'using', 'used', 'how', 'what', 'when', 'where', 'why', 'which', 'who', 'into',
  'about', 'more', 'than', 'then', 'them', 'they', 'their', 'there', 'been', 'being',
  'also', 'just', 'like', 'some', 'such', 'only', 'over', 'very', 'each', 'make'
]);

const PILLAR_DEFS = [
  { id: 'content', title: 'Content & Originality', nameMatch: 'AI Slop & Scaled Effort' },
  { id: 'eeat', title: 'E-E-A-T & Provenance', nameMatch: 'E-E-A-T & Who/How/Why' },
  { id: 'metadata', title: 'Metadata, Schema & Discover', nameMatch: 'Metadata & AI Fact-Check' },
  { id: 'technical', title: 'Technical, AI Features & CWV', nameMatch: 'Technical & Anti-Spam' }
];

function clamp(n, min = 0, max = 100) {
  return Math.max(min, Math.min(max, Math.round(n)));
}

function stdDev(values) {
  if (values.length < 2) return 0;
  const mean = values.reduce((a, b) => a + b, 0) / values.length;
  const variance = values.reduce((a, b) => a + (b - mean) ** 2, 0) / values.length;
  return Math.sqrt(variance);
}

/**
 * Flattens JSON-LD blocks AND builds an `@id` lookup map so `@graph` references
 * (e.g. `author: { "@id": "https://alidevhub.com/#person" }` or `mainEntity`) resolve cleanly.
 */
export function resolveJsonLdGraph(blocks) {
  const items = [];
  const byId = new Map();

  for (const block of blocks || []) {
    if (!block.ok || !block.data) continue;
    const visit = (node) => {
      if (!node || typeof node !== 'object') return;
      if (Array.isArray(node)) {
        node.forEach(visit);
        return;
      }
      if (Array.isArray(node['@graph'])) {
        node['@graph'].forEach(visit);
      }
      if (typeof node['@id'] === 'string' && node['@type']) {
        byId.set(node['@id'], node);
      }
      if (node['@type']) {
        items.push(node);
      }
    };
    visit(block.data);
  }

  const deref = (ref) => {
    if (!ref) return null;
    if (typeof ref === 'string') return byId.get(ref) || { name: ref };
    if (typeof ref === 'object' && !ref.name && typeof ref['@id'] === 'string') {
      return byId.get(ref['@id']) || ref;
    }
    return ref;
  };

  return { items, byId, deref };
}

function hasSchemaType(items, targetSet) {
  return items.some((s) => {
    const types = Array.isArray(s['@type']) ? s['@type'] : [s['@type']];
    return types.some((t) => targetSet.has(t));
  });
}

export function inferPageType(snapshot) {
  const { items } = resolveJsonLdGraph(snapshot.jsonLdBlocks);
  const articleTypes = new Set(['Article', 'BlogPosting', 'NewsArticle', 'TechArticle']);
  const profileTypes = new Set(['ProfilePage']);

  if (hasSchemaType(items, profileTypes)) {
    return 'profile';
  }
  const hasArticleSchema = hasSchemaType(items, articleTypes);
  let rawPath = snapshot.pathname || '';
  if (!rawPath && snapshot.url) {
    try {
      rawPath = new URL(snapshot.url).pathname;
    } catch {
      rawPath = '/';
    }
  }
  const path = (rawPath || '/').replace(/\/+$/, '') || '/';
  const isRootOrLocaleRoot = path === '/' || /^\/[a-z]{2}(?:-[a-z]{2})?$/i.test(path);
  const isListingPath = /^\/(?:[a-z]{2}\/)?(?:blog|posts|articles|category|tag|page\/\d+)$/i.test(path);
  const isUtilityOrLegalPath = /^\/(?:[a-z]{2}\/)?(?:privacy|privacy-policy|terms|legal|cookies?|contact|about)$/i.test(path);
  const isPostSlugPath = /^\/(?:[a-z]{2}\/)?(?:post|posts|blog|articles)\/[^/]+/i.test(path);

  if ((isRootOrLocaleRoot || isListingPath) && !hasArticleSchema) {
    return 'index';
  }
  if (isUtilityOrLegalPath && !hasArticleSchema) {
    return 'page';
  }
  if (hasArticleSchema || isPostSlugPath || snapshot.mainContainerTag === 'article' || (snapshot.mainProseWords || 0) >= 280) {
    return 'article';
  }
  return 'page';
}

function checkContentDepth(snapshot, pageType) {
  const prose = snapshot.mainProseWords || 0;
  const codeWords = snapshot.mainCodeWords || 0;
  const mainWords = prose + codeWords;
  const body = Math.max(1, snapshot.totalBodyWords || mainWords || 1);
  const mainShare = Math.min(100, Math.round((mainWords / body) * 100));
  const findings = [];

  let status = 'pass';
  let score = 95;
  let summary = `${prose} prose words + ${codeWords} code words inside <${snapshot.mainContainerTag}> (${mainShare}% main content share).`;

  if (pageType === 'index' || pageType === 'profile' || pageType === 'page') {
    const minWords = pageType === 'page' ? 80 : 40;
    score = prose >= minWords ? 94 : 78;
    status = prose >= minWords ? 'pass' : 'warn';
    summary = `Detected ${pageType} layout (${prose} prose words in <${snapshot.mainContainerTag}>). Long-form article thresholds adapted.`;
  } else if (prose < 150 && (snapshot.codeBlockCount || 0) < 2) {
    status = 'fail';
    score = 35;
    summary = `Thin main prose (${prose} words in <${snapshot.mainContainerTag}>).`;
    findings.push({
      auditId: null,
      measured: `${prose} prose words`,
      expected: '>= 250 prose words (or concrete code/examples)',
      snippet: `<${snapshot.mainContainerTag}> (${prose} words)`,
      fix: 'Add concrete setup steps, edge cases, or real examples so the page answers the query completely.'
    });
  } else if (prose < 300 && (snapshot.codeBlockCount || 0) < 3) {
    status = 'warn';
    score = 72;
    summary = `Light main prose (${prose} words, ${snapshot.codeBlockCount || 0} code blocks).`;
    findings.push({
      auditId: null,
      measured: `${prose} prose words, ${snapshot.codeBlockCount || 0} code blocks`,
      expected: '>= 300 prose words or >= 3 code blocks',
      snippet: `<${snapshot.mainContainerTag}>`,
      fix: 'Add one concrete example, failure mode, or trade-off section.'
    });
  } else if (mainShare < 30 && body > 500 && prose < 450) {
    status = 'warn';
    score = 74;
    summary = `Main content (${mainWords} words) is only ${mainShare}% of total page text (${body} words).`;
    findings.push({
      auditId: null,
      measured: `${mainShare}% main-to-body share`,
      expected: '>= 35% main content share',
      snippet: `${mainWords} main words vs ${body} body words`,
      fix: 'Trim repetitive sidebar/footer boilerplate so Main Content dominates the document.'
    });
  }

  return {
    id: 'content-depth',
    pillar: 'AI Slop & Scaled Effort',
    pillarId: 'content',
    confidence: 'deterministic',
    title: 'Main Content Depth & Boilerplate Share',
    status,
    score,
    weight: 9,
    summary,
    evidence: [
      `Container: <${snapshot.mainContainerTag}> (${pageType})`,
      `Main words: ${prose} prose + ${codeWords} code (${snapshot.codeBlockCount || 0} <pre> blocks)`,
      `Main content share: ${mainShare}% of ${body} total words`
    ],
    findings,
    highlightIds: [],
    whyItMatters:
      'Google evaluates Main Content on Effort, Originality, and completeness (SQRG §4.6.6). Thin pages overwhelmed by site chrome risk low-quality classification.',
    howToHumanize:
      findings[0]?.fix || 'Main content depth and code-to-prose balance look healthy.',
    docRef: GOOGLE_DOCS.HELPFUL_MAIN_CONTENT
  };
}

function checkAiClicheDensity(snapshot, voiceResult) {
  const voiceCliche = voiceResult.checks.find((c) => c.id === 'voice-cliche-antithesis');
  return {
    id: 'ai-cliche-density',
    pillar: 'AI Slop & Scaled Effort',
    pillarId: 'content',
    confidence: 'heuristic',
    title: 'AI Filler, Clichés & Rhetorical Antithesis',
    status: voiceCliche.status,
    score: voiceCliche.score,
    weight: 10,
    summary: voiceCliche.summary,
    evidence: voiceCliche.evidence,
    findings: voiceCliche.findings,
    highlightIds: voiceCliche.highlightIds,
    whyItMatters: voiceCliche.whyItMatters,
    howToHumanize: voiceCliche.howToHumanize,
    docRef: GOOGLE_DOCS.SQRG_LOW_EFFORT
  };
}

function checkHumanReadability(snapshot, pageType, voiceMode = 'builder-narrative') {
  const allSentences = [];
  const longParagraphIds = [];
  const findings = [];
  const nonEnglish = voiceMode === 'non-english';

  for (const p of snapshot.paragraphs || []) {
    if (p.tag === 'p' && p.wordCount > 115) {
      longParagraphIds.push(p.auditId);
      findings.push({
        auditId: p.auditId,
        measured: `${p.wordCount}-word paragraph`,
        expected: '<= 115 words per paragraph',
        snippet: `${p.text.slice(0, 115)}...`,
        fix: 'Split this dense paragraph into 2–3 focused paragraphs.'
      });
    }
    if (!nonEnglish) {
      for (const s of splitVoiceSentences(p.text)) {
        allSentences.push(cleanWordTokens(s).length);
      }
    }
  }

  // Check heading hierarchy skips (e.g. h1 -> h4 skipping h2/h3)
  const headingLevels = (snapshot.headings || []).map((h) => ({
    level: Number(h.tag.slice(1)),
    text: h.text,
    auditId: h.auditId
  }));
  const skippedHeadings = [];
  for (let i = 1; i < headingLevels.length; i++) {
    if (headingLevels[i].level - headingLevels[i - 1].level > 1) {
      skippedHeadings.push(headingLevels[i]);
    }
  }

  const sentenceStdDev = stdDev(allSentences);
  const avgSentenceLen = allSentences.length
    ? allSentences.reduce((a, b) => a + b, 0) / allSentences.length
    : 0;
  const h2h3Count = (snapshot.headings || []).filter((h) => h.tag === 'h2' || h.tag === 'h3').length;

  let score = 95;
  if (pageType === 'article' && allSentences.length >= 8) {
    if (sentenceStdDev < 3.4) {
      score -= 18;
      findings.push({
        auditId: null,
        measured: `Sentence σ = ${sentenceStdDev.toFixed(1)} words`,
        expected: 'σ >= 3.5 words',
        snippet: `${allSentences.length} sentences analyzed`,
        fix: 'Mix crisp 6–9 word sentences between longer explanations.'
      });
    }
    if (avgSentenceLen > 27) {
      score -= 14;
      findings.push({
        auditId: null,
        measured: `Avg sentence = ${avgSentenceLen.toFixed(1)} words`,
        expected: '<= 25 words average',
        snippet: `High average sentence length`,
        fix: 'Break multi-clause run-on sentences into two crisp statements.'
      });
    }
  }
  if (longParagraphIds.length > 0) {
    score -= Math.min(25, longParagraphIds.length * 10);
  }
  if (pageType === 'article' && (snapshot.mainProseWords || 0) > 450 && h2h3Count < 2) {
    score -= 15;
    findings.push({
      auditId: null,
      measured: `${h2h3Count} H2/H3 subheadings for ${snapshot.mainProseWords} words`,
      expected: '>= 2 descriptive H2/H3 subheadings',
      snippet: `${snapshot.mainProseWords} prose words`,
      fix: 'Break long prose into logical H2/H3 sections.'
    });
  }
  if (skippedHeadings.length > 0) {
    score -= 8;
    findings.push({
      auditId: skippedHeadings[0].auditId,
      measured: `Heading level jump to <h${skippedHeadings[0].level}>`,
      expected: 'Sequential H1 -> H2 -> H3 hierarchy',
      snippet: skippedHeadings[0].text.slice(0, 90),
      fix: `Change <h${skippedHeadings[0].level}> to follow the parent heading level sequentially.`
    });
  }

  score = clamp(score);
  const status = score >= 85 ? 'pass' : score >= 60 ? 'warn' : 'fail';
  const highlightIds = [...longParagraphIds, ...skippedHeadings.map((s) => s.auditId)].filter(Boolean);

  return {
    id: 'human-readability',
    pillar: 'AI Slop & Scaled Effort',
    pillarId: 'content',
    confidence: longParagraphIds.length > 0 || skippedHeadings.length > 0 ? 'deterministic' : 'heuristic',
    title: 'Scannability, Cadence & Heading Hierarchy',
    status,
    score,
    weight: 8,
    summary:
      findings.length === 0
        ? `Clean scannability (avg ${avgSentenceLen.toFixed(1)}w/sentence, σ=${sentenceStdDev.toFixed(1)}, ${h2h3Count} H2/H3s, 0 heading skips).`
        : findings.map((f) => f.measured).join('; '),
    evidence: [
      `Sentences: ${allSentences.length} (avg ${avgSentenceLen.toFixed(1)}w, σ=${sentenceStdDev.toFixed(1)}) · H2/H3 count: ${h2h3Count}`,
      ...findings.slice(0, 4).map((f) => `${f.measured}: "${f.snippet}"`)
    ],
    findings,
    highlightIds,
    whyItMatters:
      'People-first pages scan effortlessly with sequential headings, 2–4 line paragraphs, and varied sentence rhythm.',
    howToHumanize:
      findings[0]?.fix || 'Paragraph lengths, sentence variation, and heading hierarchy are clean.',
    docRef: GOOGLE_DOCS.HELPFUL_PEOPLE_FIRST
  };
}

function checkInformationGain(snapshot, pageType, voiceResult) {
  const fullProse = (snapshot.paragraphs || []).map((p) => p.text).join(' ');
  const firstHandHits = [];
  for (const pat of FIRST_HAND_EXPERIENCE_PATTERNS) {
    const m = fullProse.match(pat);
    if (m) firstHandHits.push(m[0]);
  }

  const numericDataPoints = (fullProse.match(/\b\d+(?:\.\d+)?(?:%|ms|s|kb|mb|gb|x|\+)\b/gi) || []).length;
  const versionPoints = (fullProse.match(/\bv?\d+\.\d+(?:\.\d+)?\b/g) || []).length;
  const artifacts =
    (snapshot.codeBlockCount || 0) +
    (snapshot.tableCount || 0) +
    (snapshot.blockquoteCount || 0) +
    (snapshot.figureCount || 0);

  const weaselCheck = voiceResult.checks.find((c) => c.id === 'voice-specificity-grounding');
  const weaselFindings = weaselCheck?.findings || [];

  let points = 42;
  if (firstHandHits.length >= 2) points += 25;
  else if (firstHandHits.length === 1) points += 15;
  if (numericDataPoints + versionPoints >= 3) points += 18;
  else if (numericDataPoints + versionPoints >= 1) points += 10;
  if (artifacts >= 4) points += 30;
  else if (artifacts >= 2) points += 22;
  else if (artifacts === 1) points += 10;
  if ((snapshot.externalMainLinks?.length || 0) >= 2) points += 10;
  points -= weaselFindings.length * 14;

  if (pageType === 'index' || pageType === 'profile' || pageType === 'page' || voiceResult?.voiceMode === 'non-english') {
    points = Math.max(points, 88);
  }

  const score = clamp(points);
  const status = score >= 80 && weaselFindings.length === 0 ? 'pass' : score >= 55 ? 'warn' : 'fail';
  const findings = [...weaselFindings];

  if (status !== 'pass' && weaselFindings.length === 0) {
    findings.push({
      auditId: null,
      measured: `${firstHandHits.length} first-hand cue(s), ${artifacts} code/table/figure artifact(s)`,
      expected: '>= 2 first-hand testing cues or concrete artifacts/metrics',
      snippet: (snapshot.paragraphs?.[0]?.text || '').slice(0, 120),
      fix: 'Add reproducible proof: exact version tested, benchmark table, real error message, or architecture diagram.'
    });
  }

  return {
    id: 'information-gain',
    pillar: 'AI Slop & Scaled Effort',
    pillarId: 'content',
    confidence: 'heuristic',
    title: 'Information Gain, First-Hand Proof & Specificity',
    status,
    score,
    weight: 10,
    summary:
      status === 'pass'
        ? `Strong originality: ${firstHandHits.length} first-hand marker(s), ${artifacts} artifact(s), ${numericDataPoints + versionPoints} metric/version ref(s).`
        : findings.map((f) => f.measured).join('; '),
    evidence: [
      `First-hand cues: ${firstHandHits.length ? firstHandHits.join(', ') : 'None'}`,
      `Artifacts: ${snapshot.codeBlockCount || 0} code, ${snapshot.tableCount || 0} tables, ${snapshot.figureCount || 0} figures`,
      `Concrete metrics/versions: ${numericDataPoints + versionPoints}`
    ],
    findings,
    highlightIds: weaselCheck?.highlightIds || [],
    whyItMatters:
      'Google\'s Helpful Content questions ask whether the page provides original research, reporting, or analysis beyond rewriting existing search results.',
    howToHumanize:
      findings[0]?.fix || 'Strong original artifacts and concrete technical grounding.',
    docRef: GOOGLE_DOCS.HELPFUL_SELF_ASSESS
  };
}

function checkTemplateRepetition(snapshot, pageType) {
  if (pageType === 'index' || pageType === 'profile') {
    return {
      id: 'template-repetition',
      pillar: 'AI Slop & Scaled Effort',
      pillarId: 'content',
      confidence: 'deterministic',
      title: 'Programmatic / Scaled Template Repetition',
      status: 'pass',
      score: 96,
      weight: 5,
      summary: `Structured ${pageType} layout; template repetition rule adapted.`,
      evidence: [`Page type: ${pageType}`],
      findings: [],
      highlightIds: [],
      whyItMatters: 'Scaled-content template checks apply to bulk prose rather than portfolio/index cards.',
      howToHumanize: 'No repetitive prose templates detected.',
      docRef: GOOGLE_DOCS.SPAM_SCALED_CONTENT
    };
  }

  const openerCounts = new Map();
  const repetitiveIds = [];
  const findings = [];

  for (const p of snapshot.paragraphs || []) {
    if (p.tag !== 'p') continue; // Skip structured <li> items (e.g. comparison bullets / CV items)
    if (p.precedesCode && p.wordCount <= 9) continue; // Skip short code-intro lines ("In HTML then we do:")
    if (p.wordCount < 10) continue;

    // Skip capitalized proper-noun entity definitions ("Qwen Code (Alibaba)...")
    if (/^[A-Z][A-Za-z0-9.+-]+\s+[A-Z(]/.test(p.text.trim())) continue;

    const words = cleanWordTokens(p.text);
    if (words.length < 6) continue;
    const opener = words.slice(0, 4).join(' ');
    const list = openerCounts.get(opener) || [];
    list.push(p.auditId);
    openerCounts.set(opener, list);
  }

  for (const [opener, ids] of openerCounts.entries()) {
    if (ids.length >= 3) {
      ids.forEach((id) => repetitiveIds.push(id));
      findings.push({
        auditId: ids[0],
        measured: `4-word opener "${opener}..." repeated ${ids.length}×`,
        expected: '< 3 identical 4-word paragraph starters',
        snippet: `"${opener}..."`,
        fix: 'Vary paragraph openings. Lead directly with the specific symptom, API, or result.'
      });
    }
  }

  const h2s = (snapshot.headings || []).filter((h) => h.tag === 'h2').map((h) => h.text);
  const h2PrefixMap = new Map();
  for (const h of h2s) {
    const prefix = cleanWordTokens(h).slice(0, 3).join(' ');
    if (prefix.split(' ').length >= 3) {
      h2PrefixMap.set(prefix, (h2PrefixMap.get(prefix) || 0) + 1);
    }
  }
  for (const [prefix, count] of h2PrefixMap.entries()) {
    if (count >= 4) {
      findings.push({
        auditId: null,
        measured: `H2 prefix "${prefix}..." repeated ${count}×`,
        expected: 'Varied section H2 phrasing',
        snippet: `"${prefix}..."`,
        fix: 'Rewrite templated H2s to state each section\'s unique takeaway.'
      });
    }
  }

  const status = findings.length >= 2 ? 'fail' : findings.length === 1 ? 'warn' : 'pass';
  const score = findings.length === 0 ? 96 : findings.length === 1 ? 74 : 46;

  return {
    id: 'template-repetition',
    pillar: 'AI Slop & Scaled Effort',
    pillarId: 'content',
    confidence: 'deterministic',
    title: 'Programmatic / Scaled Template Repetition',
    status,
    score,
    weight: 6,
    summary:
      findings.length === 0
        ? 'No programmatic paragraph or H2 template repetition detected.'
        : findings.map((f) => f.measured).join('; '),
    evidence: findings.length
      ? findings.map((f) => f.measured)
      : ['Checked 4-word prose openers (excluding short <pre> lead-ins and structured lists) and H2 prefixes.'],
    findings,
    highlightIds: repetitiveIds,
    whyItMatters:
      'Mass-generated programmatic pages repeat identical 4-word paragraph starters or H2 formulas, a primary signal under Google\'s Scaled Content Abuse policy.',
    howToHumanize: findings[0]?.fix || 'Section and paragraph openings vary naturally.',
    docRef: GOOGLE_DOCS.SPAM_SCALED_CONTENT
  };
}

function checkAuthorIdentity(snapshot, pageType) {
  const { items, deref } = resolveJsonLdGraph(snapshot.jsonLdBlocks);
  const schemaAuthors = [];

  for (const s of items) {
    const types = Array.isArray(s['@type']) ? s['@type'] : [s['@type']];
    if (types.includes('Person') && s.name) {
      schemaAuthors.push({
        name: String(s.name),
        url: String(s.url || ''),
        jobTitle: String(s.jobTitle || ''),
        sameAs: Array.isArray(s.sameAs) ? s.sameAs : s.sameAs ? [s.sameAs] : [],
        isOrg: false
      });
    }
    for (const key of ['author', 'mainEntity']) {
      if (!s[key]) continue;
      const rawList = Array.isArray(s[key]) ? s[key] : [s[key]];
      for (const raw of rawList) {
        const a = deref(raw);
        if (!a) continue;
        if (typeof a === 'string') {
          schemaAuthors.push({ name: a, url: '', jobTitle: '', sameAs: [], isOrg: false });
        } else if (typeof a === 'object' && a.name) {
          const aTypes = Array.isArray(a['@type']) ? a['@type'] : [a['@type']];
          schemaAuthors.push({
            name: String(a.name),
            url: String(a.url || ''),
            jobTitle: String(a.jobTitle || ''),
            sameAs: Array.isArray(a.sameAs) ? a.sameAs : a.sameAs ? [a.sameAs] : [],
            isOrg: aTypes.includes('Organization')
          });
        }
      }
    }
  }

  // Deduplicate schema authors by name
  const uniqueAuthors = [];
  const seenNames = new Set();
  for (const a of schemaAuthors) {
    const key = a.name.trim().toLowerCase();
    if (!key || seenNames.has(key)) continue;
    seenNames.add(key);
    uniqueAuthors.push(a);
  }

  const domAuthors = snapshot.authorElements || [];
  const hasAnyAuthor = uniqueAuthors.length > 0 || domAuthors.length > 0;
  const hasAuthorUrlOrSameAs = uniqueAuthors.some((a) => Boolean(a.url) || a.sameAs.length > 0);
  const genericName = uniqueAuthors.some(
    (a) => !a.isOrg && /^(?:admin|staff|editor|editorial team|team|guest|ai|author)$/i.test(a.name.trim())
  );
  const roleStuffedInName = uniqueAuthors.find(
    (a) => !a.isOrg && (AUTHOR_ROLE_STUFFING_RE.test(a.name) || a.name.includes(','))
  );

  const findings = [];
  let status = 'pass';
  let score = 96;
  let summary = '';

  if (pageType === 'index' && !hasAnyAuthor) {
    status = 'info';
    score = 90;
    summary = 'Index listing page without single-article author byline (expected).';
  } else if (!hasAnyAuthor) {
    status = 'fail';
    score = 35;
    summary = 'No author attribution found in visible DOM, <meta name="author">, or JSON-LD.';
    findings.push({
      auditId: null,
      measured: '0 author signals',
      expected: 'Visible byline + JSON-LD Person (name + url/sameAs)',
      snippet: snapshot.url,
      fix: 'Add a visible author byline and Person JSON-LD with author.name and author.url.'
    });
  } else if (genericName) {
    status = 'warn';
    score = 55;
    summary = `Generic author label ("${uniqueAuthors[0]?.name}") instead of a verifiable person.`;
    findings.push({
      auditId: null,
      measured: `author.name = "${uniqueAuthors[0]?.name}"`,
      expected: 'Named human author or transparent Organization',
      snippet: uniqueAuthors[0]?.name || '',
      fix: 'Replace "Admin / Staff" with the real author\'s name and profile link.'
    });
  } else if (roleStuffedInName) {
    status = 'warn';
    score = 74;
    summary = `author.name ("${roleStuffedInName.name}") mixes titles/prefixes or multiple names (violates article#author-bp).`;
    findings.push({
      auditId: null,
      measured: `author.name = "${roleStuffedInName.name}"`,
      expected: 'Only the person\'s name in author.name (move role to jobTitle)',
      snippet: roleStuffedInName.name,
      fix: 'Keep only the clean name in author.name and place credentials in author.jobTitle.'
    });
  } else if (uniqueAuthors.length > 0 && domAuthors.length === 0 && pageType === 'article') {
    status = 'warn';
    score = 80;
    summary = `Author in JSON-LD (${uniqueAuthors[0].name}), but no visible DOM author/meta element detected.`;
    findings.push({
      auditId: null,
      measured: 'JSON-LD author only (missing visible byline)',
      expected: 'Visible author name matching JSON-LD',
      snippet: uniqueAuthors[0].name,
      fix: 'Render a visible author byline on the page matching JSON-LD author.name.'
    });
  } else if (!hasAuthorUrlOrSameAs && pageType === 'article') {
    status = 'warn';
    score = 82;
    summary = `Author "${uniqueAuthors[0]?.name || domAuthors[0]}" lacks author.url or sameAs profile link.`;
    findings.push({
      auditId: null,
      measured: 'Missing author.url / sameAs',
      expected: 'Valid URL in author.url or author.sameAs',
      snippet: uniqueAuthors[0]?.name || domAuthors[0],
      fix: 'Add author.url (e.g. your ProfilePage or About URL) and sameAs links in Person JSON-LD.'
    });
  } else {
    const primary = uniqueAuthors[0];
    summary = `Verified author: ${primary?.name || domAuthors[0]}${primary?.jobTitle ? ` (${primary.jobTitle})` : ''}${primary?.sameAs?.length ? ` · ${primary.sameAs.length} sameAs link(s)` : ''}.`;
  }

  return {
    id: 'author-identity',
    pillar: 'E-E-A-T & Who/How/Why',
    pillarId: 'eeat',
    confidence: 'deterministic',
    title: 'Author Attribution, ProfilePage & Schema Purity ("Who")',
    status,
    score,
    weight: 10,
    summary,
    evidence: [
      `Resolved JSON-LD Person(s): ${uniqueAuthors.length ? uniqueAuthors.map((a) => `${a.name}${a.url ? ` (${a.url})` : ''}`).join(', ') : 'None'}`,
      `DOM / meta author signals: ${domAuthors.length ? domAuthors.slice(0, 3).join(' | ') : 'None'}`
    ],
    findings,
    highlightIds: [],
    whyItMatters:
      'Google\'s Oct 2026 "Who" guidance flags fabricated/generic profiles as deception, and Article Author Best Practices require clean author.name + url/sameAs.',
    howToHumanize:
      findings[0]?.fix || 'Author identity, schema purity, and profile links are verified.',
    docRef: pageType === 'profile' ? GOOGLE_DOCS.PROFILE_PAGE_SCHEMA : GOOGLE_DOCS.ARTICLE_AUTHOR_SCHEMA
  };
}

function checkDatesTransparency(snapshot, pageType) {
  const { items } = resolveJsonLdGraph(snapshot.jsonLdBlocks);
  let datePublished = '';
  let dateModified = '';
  for (const s of items) {
    if (s.datePublished && !datePublished) datePublished = String(s.datePublished);
    if (s.dateModified && !dateModified) dateModified = String(s.dateModified);
  }

  const timeEls = snapshot.timeElements || [];
  const visibleDates = snapshot.visibleHeaderDates || [];
  const hasVisibleDate = timeEls.length > 0 || visibleDates.length > 0;
  const findings = [];

  let status = 'pass';
  let score = 95;
  let summary = '';

  const pubMs = datePublished ? Date.parse(datePublished) : NaN;
  const modMs = dateModified ? Date.parse(dateModified) : NaN;
  const nowMaxMs = Date.now() + 48 * 3600 * 1000;
  const sameCalendarDateWithTzOffset =
    /^\d{4}-\d{2}-\d{2}$/.test(datePublished.trim()) &&
    dateModified.trim().startsWith(datePublished.trim());

  if (!Number.isNaN(pubMs) && !Number.isNaN(modMs) && modMs < pubMs && !sameCalendarDateWithTzOffset) {
    status = 'fail';
    score = 45;
    summary = `Contradictory JSON-LD dates: dateModified (${dateModified.slice(0, 10)}) is earlier than datePublished (${datePublished.slice(0, 10)}).`;
    findings.push({
      auditId: null,
      measured: `dateModified (${dateModified.slice(0, 10)}) < datePublished (${datePublished.slice(0, 10)})`,
      expected: 'dateModified >= datePublished',
      snippet: `datePublished: ${datePublished} | dateModified: ${dateModified}`,
      fix: 'Fix JSON-LD dateModified so it is equal to or later than datePublished.'
    });
  } else if ((!Number.isNaN(pubMs) && pubMs > nowMaxMs) || (!Number.isNaN(modMs) && modMs > nowMaxMs)) {
    status = 'warn';
    score = 62;
    summary = 'Future timestamp detected in JSON-LD datePublished/dateModified.';
    findings.push({
      auditId: null,
      measured: dateModified || datePublished,
      expected: 'Past or current ISO-8601 date',
      snippet: dateModified || datePublished,
      fix: 'Ensure publish/modified timestamps are not set in the future.'
    });
  } else if (pageType === 'profile') {
    score = dateModified ? 96 : 90;
    summary = dateModified
      ? `ProfilePage schema includes dateModified (${dateModified.slice(0, 10)}).`
      : 'ProfilePage layout (single-post publish date not required).';
  } else if (pageType === 'index' && !datePublished && !hasVisibleDate) {
    status = 'info';
    score = 90;
    summary = 'Index listing page without single-article publish date.';
  } else if (!datePublished && !hasVisibleDate) {
    status = 'warn';
    score = 60;
    summary = 'Missing both visible publish date and JSON-LD datePublished.';
    findings.push({
      auditId: null,
      measured: 'No visible <time> or JSON-LD datePublished',
      expected: 'Visible <time datetime="..."> + JSON-LD datePublished',
      snippet: snapshot.url,
      fix: 'Render a visible <time datetime="YYYY-MM-DD"> near the article title and include datePublished in JSON-LD.'
    });
  } else if (datePublished && !hasVisibleDate && pageType === 'article') {
    status = 'warn';
    score = 78;
    summary = `JSON-LD datePublished (${datePublished.slice(0, 10)}) set, but no visible date found on page.`;
    findings.push({
      auditId: null,
      measured: `Hidden-only date (${datePublished.slice(0, 10)})`,
      expected: 'Visible date matching JSON-LD',
      snippet: datePublished,
      fix: 'Show the publish/update date visibly in the article header.'
    });
  } else {
    summary = `Verified dates: published ${(datePublished || timeEls[0]?.datetime || timeEls[0]?.text || visibleDates[0] || '').slice(0, 10)}${dateModified ? `, modified ${dateModified.slice(0, 10)}` : ''}.`;
  }

  return {
    id: 'dates-transparency',
    pillar: 'E-E-A-T & Who/How/Why',
    pillarId: 'eeat',
    confidence: 'deterministic',
    title: 'Date Transparency & Freshness Integrity',
    status,
    score,
    weight: 5,
    summary,
    evidence: [
      `JSON-LD datePublished: ${datePublished || 'None'} · dateModified: ${dateModified || 'None'}`,
      `Visible <time> / header dates: ${timeEls.length ? timeEls.map((t) => t.datetime || t.text).join(', ') : visibleDates[0] || 'None'}`
    ],
    findings,
    highlightIds: [],
    whyItMatters:
      'Google warns against faking freshness dates without substantive updates and requires structured data dates to match visible dates.',
    howToHumanize:
      findings[0]?.fix || 'Dates are consistent. Only bump dateModified when making substantive technical edits.',
    docRef: GOOGLE_DOCS.HELPFUL_AVOID_SEARCH_FIRST
  };
}

function checkSourceCitationsAndLinks(snapshot, pageType) {
  const ext = snapshot.externalMainLinks || [];
  const uniqueHosts = Array.from(new Set(ext.map((l) => l.host)));
  const prose = snapshot.mainProseWords || 0;
  const linkIssues = (snapshot.linkSpamFindings || []).filter((f) => f.kind !== 'one-char-hidden-link');
  const unqualifiedAff = linkIssues.filter((f) => f.kind === 'unqualified-affiliate');
  const genericAnchors = linkIssues.filter((f) => f.kind === 'generic-anchor');

  const findings = [];
  const highlightIds = linkIssues.map((f) => f.auditId).filter(Boolean);
  let score = 95;

  if (unqualifiedAff.length > 0) {
    score -= Math.min(35, unqualifiedAff.length * 18);
    findings.push({
      auditId: unqualifiedAff[0].auditId,
      measured: `${unqualifiedAff.length} affiliate link(s) missing rel="sponsored"/"nofollow"`,
      expected: 'rel="sponsored" or rel="nofollow" on paid/affiliate links',
      snippet: unqualifiedAff[0].href.slice(0, 90),
      fix: 'Add rel="sponsored noopener" to every affiliate or compensated link (spam-policies#link-spam).'
    });
  }

  if (genericAnchors.length >= 2) {
    score -= 10;
    findings.push({
      auditId: genericAnchors[0].auditId,
      measured: `${genericAnchors.length} generic "${genericAnchors[0].anchor}" link anchor(s)`,
      expected: 'Descriptive anchor text naming the destination',
      snippet: `"${genericAnchors[0].anchor}" -> ${genericAnchors[0].href.slice(0, 70)}`,
      fix: 'Replace "click here / read more" with descriptive topic anchor text.'
    });
  }

  if (pageType === 'article') {
    if (prose >= 320 && ext.length === 0) {
      score -= 25;
      findings.push({
        auditId: null,
        measured: `0 outbound citations across ${prose} prose words`,
        expected: '>= 1 primary spec, official doc, or repo link',
        snippet: `${prose} words with 0 external links`,
        fix: 'Link key APIs, specs, or claims directly to official documentation or GitHub sources.'
      });
    } else if (prose >= 700 && ext.length === 1) {
      score -= 12;
      findings.push({
        auditId: null,
        measured: `1 outbound link across ${prose} prose words`,
        expected: '>= 2 primary references on long-form posts',
        snippet: uniqueHosts[0] || '',
        fix: 'Add primary links for referenced tools, RFCs, or changelogs.'
      });
    }
  }

  score = clamp(score);
  let status = score >= 85 ? 'pass' : score >= 60 ? 'warn' : 'fail';
  if (pageType === 'index' && findings.length === 0) {
    status = 'info';
    score = 90;
  }

  return {
    id: 'source-citations',
    pillar: 'E-E-A-T & Who/How/Why',
    pillarId: 'eeat',
    confidence: 'deterministic',
    title: 'Primary Citations, Anchor Clarity & Affiliate rel Hygiene',
    status,
    score,
    weight: 6,
    summary:
      findings.length === 0
        ? pageType === 'index'
          ? `Index page (${ext.length} external links, 0 link-spam issues).`
          : `${ext.length} outbound reference(s) across ${uniqueHosts.length} domain(s), 0 unqualified affiliate links.`
        : findings.map((f) => f.measured).join('; '),
    evidence: [
      uniqueHosts.length ? `Cited domains: ${uniqueHosts.slice(0, 7).join(', ')}` : '0 external links in main container.',
      ...findings.map((f) => `${f.measured}: ${f.snippet}`)
    ],
    findings,
    highlightIds,
    whyItMatters:
      'Google\'s E-E-A-T guidelines reward primary sourcing, while Link Spam policy requires qualifying affiliate/paid links with rel="sponsored" or rel="nofollow".',
    howToHumanize:
      findings[0]?.fix || 'Outbound sourcing and link rel attributes are clean.',
    docRef: unqualifiedAff.length > 0 ? GOOGLE_DOCS.SPAM_LINK_SPAM : GOOGLE_DOCS.HELPFUL_EXPERTISE
  };
}

function checkTrustPages(snapshot) {
  const trust = snapshot.trustLinks || [];
  const uniquePaths = Array.from(new Set(trust.map((t) => `${t.text || 'Link'} (${t.href})`)));
  const status = trust.length >= 2 ? 'pass' : 'warn';
  const score = trust.length >= 2 ? 96 : trust.length === 1 ? 78 : 58;
  const findings =
    trust.length >= 2
      ? []
      : [
          {
            auditId: null,
            measured: `${trust.length} accountability/profile link(s)`,
            expected: '>= 2 visible About / Contact / Privacy / Profile links',
            snippet: uniquePaths[0] || 'None found',
            fix: 'Expose clear About, Privacy/Contact, or verified author social/portfolio links in header/footer.'
          }
        ];

  return {
    id: 'site-trust-pages',
    pillar: 'E-E-A-T & Who/How/Why',
    pillarId: 'eeat',
    confidence: 'deterministic',
    title: 'Site Accountability, Trust & Context Links',
    status,
    score,
    weight: 4,
    summary:
      trust.length >= 2
        ? `${trust.length} accountability/profile trust links verified.`
        : `Only ${trust.length} accountability link(s) detected on page.`,
    evidence: uniquePaths.length ? uniquePaths.slice(0, 6) : ['No About, Contact, Privacy, or verified profile links found.'],
    findings,
    highlightIds: [],
    whyItMatters:
      'Quality raters verify who is responsible for a site (SQRG §3.4) and Google encourages giving readers context on editorial/automation workflows.',
    howToHumanize: findings[0]?.fix || 'Accountability and profile links are clearly reachable.',
    docRef: GOOGLE_DOCS.GEN_AI_CONTEXT
  };
}

function checkTitleAndH1(snapshot, pageType) {
  const title = snapshot.title || '';
  const h1s = snapshot.allH1s || [];
  const findings = [];
  const highlightIds = [];
  let score = 96;

  if (!title) {
    score -= 42;
    findings.push({
      auditId: null,
      measured: 'Missing <title>',
      expected: 'Unique descriptive <title> (25–65 chars)',
      snippet: '(empty <title>)',
      fix: 'Add a concise, descriptive <title> element in <head>.'
    });
  } else {
    if (title.length < 18) {
      score -= 15;
      findings.push({
        auditId: null,
        measured: `<title> is ${title.length} chars`,
        expected: '20–65 chars',
        snippet: title,
        fix: 'Expand <title> to clearly name the topic and specific angle.'
      });
    } else if (title.length > 70) {
      score -= 10;
      findings.push({
        auditId: null,
        measured: `<title> is ${title.length} chars`,
        expected: '<= 65 chars (~600px SERP width)',
        snippet: title,
        fix: 'Trim <title> under ~65 characters so Google SERPs do not truncate the key term.'
      });
    }
    if (/^(?:home|untitled|post|blog|article|profile)$/i.test(title.trim())) {
      score -= 25;
      findings.push({
        auditId: null,
        measured: `Generic <title> "${title}"`,
        expected: 'Specific page/topic title',
        snippet: title,
        fix: 'Replace vague one-word title ("Home" / "Profile") with specific topic + site name.'
      });
    }
    if (CLICKBAIT_TITLE_RE.test(title)) {
      score -= 18;
      findings.push({
        auditId: null,
        measured: 'Sensational / clickbait punctuation in <title>',
        expected: 'Accurate, non-exaggerated headline (Discover policy)',
        snippet: title,
        fix: 'Remove sensational phrasing or repeated "!!/??" punctuation.'
      });
    }
  }

  if (h1s.length === 0) {
    score -= 25;
    findings.push({
      auditId: null,
      measured: '0 visible <h1> elements',
      expected: '1 primary <h1> heading',
      snippet: title || snapshot.url,
      fix: 'Render one clear visible <h1> heading summarizing the page.'
    });
  } else if (h1s.length > 1) {
    score -= 12;
    h1s.forEach((h) => highlightIds.push(h.auditId));
    findings.push({
      auditId: h1s[1].auditId,
      measured: `${h1s.length} <h1> elements on page`,
      expected: 'Single primary <h1>',
      snippet: h1s.map((h) => `"${h.text}"`).join(' | '),
      fix: 'Keep one primary <h1> and demote secondary banners/titles to <h2>.'
    });
  }

  // Only enforce strict keyword overlap between <title> and <h1> on articles (index/profile hero H1s like "Writing about the web." are valid)
  if (pageType === 'article' && title && h1s.length >= 1) {
    const tTokens = new Set(cleanWordTokens(title).filter((w) => !STOP_WORDS.has(w)));
    const hTokens = cleanWordTokens(h1s[0].text).filter((w) => !STOP_WORDS.has(w));
    const overlap = hTokens.filter((w) => tTokens.has(w)).length;
    if (hTokens.length >= 3 && overlap === 0) {
      score -= 15;
      highlightIds.push(h1s[0].auditId);
      findings.push({
        auditId: h1s[0].auditId,
        measured: '0 shared keywords between <title> and <h1>',
        expected: 'Aligned topic intent across <title> and <h1>',
        snippet: `<title> "${title}" vs <h1> "${h1s[0].text}"`,
        fix: 'Align <title> and <h1> so searchers see the headline they clicked.'
      });
    }
  }

  score = clamp(score);
  const status = score >= 85 ? 'pass' : score >= 60 ? 'warn' : 'fail';

  return {
    id: 'title-h1-alignment',
    pillar: 'Metadata & AI Fact-Check',
    pillarId: 'metadata',
    confidence: 'deterministic',
    title: '<title>, <h1> Alignment & Clickbait Check',
    status,
    score,
    weight: 7,
    summary:
      findings.length === 0
        ? `<title> (${title.length} chars) and single <h1> ("${h1s[0]?.text}") verified.`
        : findings.map((f) => f.measured).join('; '),
    evidence: [
      `<title> (${title.length} chars): ${title || '(missing)'}`,
      `<h1> (${h1s.length}): ${h1s[0] ? `"${h1s[0].text}"` : '(none)'}`
    ],
    findings,
    highlightIds,
    whyItMatters:
      'Google\'s Title Link, Discover, and Oct 2026 Gen-AI rules require concise, non-clickbait, manually fact-checked titles aligned with visible headings.',
    howToHumanize: findings[0]?.fix || 'Title and H1 are concise, aligned, and clickbait-free.',
    docRef: GOOGLE_DOCS.TITLE_LINK
  };
}

function checkMetaDescription(snapshot) {
  const desc = snapshot.metaDescription || '';
  const h1 = snapshot.allH1s?.[0]?.text || '';
  const findings = [];
  let status = 'pass';
  let score = 96;

  if (!desc) {
    status = 'fail';
    score = 45;
    findings.push({
      auditId: null,
      measured: 'Missing <meta name="description">',
      expected: 'Unique summary (70–160 chars)',
      snippet: '(missing)',
      fix: 'Add a unique 110–158 char <meta name="description"> summarizing the concrete takeaway.'
    });
  } else if (desc.length < 50) {
    status = 'warn';
    score = 70;
    findings.push({
      auditId: null,
      measured: `${desc.length} chars`,
      expected: '70–160 chars',
      snippet: desc,
      fix: 'Expand meta description to state both the problem and concrete solution.'
    });
  } else if (desc.length > 165) {
    status = 'warn';
    score = 80;
    findings.push({
      auditId: null,
      measured: `${desc.length} chars (SERP truncation > ~158 chars)`,
      expected: '70–160 chars (~920px desktop limit)',
      snippet: desc,
      fix: `Trim ${desc.length - 156} character(s) in Workbench so the core outcome isn't cut off in SERPs.`
    });
  } else if (h1 && desc.toLowerCase() === h1.toLowerCase()) {
    status = 'warn';
    score = 72;
    findings.push({
      auditId: null,
      measured: 'Duplicates <h1> verbatim',
      expected: 'Complementary summary adding concrete detail beyond H1',
      snippet: desc,
      fix: 'Summarize the specific answer/outcome rather than repeating H1.'
    });
  }

  return {
    id: 'meta-description',
    pillar: 'Metadata & AI Fact-Check',
    pillarId: 'metadata',
    confidence: 'deterministic',
    title: 'Meta Description Length & Accuracy',
    status,
    score,
    weight: 5,
    summary:
      findings.length === 0
        ? `Clean meta description (${desc.length} chars).`
        : `Meta description issue: ${findings[0].measured}.`,
    evidence: [desc ? `(${desc.length} chars) "${desc}"` : 'No <meta name="description"> found.'],
    findings,
    highlightIds: [],
    whyItMatters:
      'Google uses accurate meta descriptions for search snippets and mandates manual fact-checking of AI-drafted descriptions (Oct 1, 2026 update).',
    howToHumanize: findings[0]?.fix || 'Meta description length and uniqueness look sharp.',
    docRef: GOOGLE_DOCS.META_SNIPPET
  };
}

function checkImageAltHygiene(snapshot) {
  const imgs = (snapshot.images || []).filter((img) => !img.decorative);
  const findings = [];
  const highlightIds = [];

  if (imgs.length === 0) {
    return {
      id: 'image-alt-hygiene',
      pillar: 'Metadata & AI Fact-Check',
      pillarId: 'metadata',
      confidence: 'deterministic',
      title: 'Content Image Alt Text & Filename Hygiene',
      status: 'info',
      score: 90,
      weight: 5,
      summary: '0 non-decorative content <img> elements in main container (UI badges/logos excluded).',
      evidence: ['Excluded brand logos & share badges; 0 content diagrams/screenshots present.'],
      findings: [],
      highlightIds: [],
      whyItMatters:
        'Descriptive alt text and filenames help Google Images & accessibility, and original architecture diagrams boost Experience signals.',
      howToHumanize: 'Optional: add an annotated diagram or screenshot when illustrating multi-step flows.',
      docRef: GOOGLE_DOCS.IMAGE_ALT
    };
  }

  let score = 96;
  const srcCounts = new Map();

  for (const img of imgs) {
    if (img.src) srcCounts.set(img.src, (srcCounts.get(img.src) || 0) + 1);
    const label = img.filename || img.src.slice(0, 48) || '(image)';

    if (img.broken) {
      score -= 12;
      highlightIds.push(img.auditId);
      findings.push({
        auditId: img.auditId,
        measured: `Broken image (naturalWidth = 0) on ${label}`,
        expected: 'Valid image returning HTTP 200',
        snippet: `<img src="${img.src.slice(0, 70)}">`,
        fix: `Fix the broken image URL for ${label} so it loads cleanly.`
      });
    }

    if (!img.hasAlt || img.alt === '') {
      score -= 15;
      highlightIds.push(img.auditId);
      findings.push({
        auditId: img.auditId,
        measured: `Empty/missing alt on ${label}`,
        expected: '1 concise descriptive sentence in alt="..."',
        snippet: `<img src="${img.src.slice(0, 70)}" alt="">`,
        fix: `Add descriptive alt text explaining what ${label} shows (or role="presentation" if purely decorative).`
      });
    } else if (img.altPlaceholder) {
      score -= 14;
      highlightIds.push(img.auditId);
      findings.push({
        auditId: img.auditId,
        measured: `Placeholder alt="${img.alt}" on ${label}`,
        expected: 'Specific description (not "image" / "screenshot" / filename)',
        snippet: `<img src="${img.src.slice(0, 70)}" alt="${img.alt}">`,
        fix: `Replace placeholder alt="${img.alt}" with what the diagram/screenshot actually depicts.`
      });
    } else if (cleanWordTokens(img.alt).length > 20) {
      score -= 10;
      highlightIds.push(img.auditId);
      findings.push({
        auditId: img.auditId,
        measured: `Stuffed/verbose alt (${cleanWordTokens(img.alt).length} words) on ${label}`,
        expected: '<= 18 words describing the image cleanly',
        snippet: img.alt.slice(0, 100),
        fix: 'Trim alt attribute to one clear, keyword-natural sentence.'
      });
    }

    if (img.filename && GENERIC_FILENAME_REGEX.test(img.filename)) {
      score -= 6;
      findings.push({
        auditId: img.auditId,
        measured: `Generic filename "${img.filename}"`,
        expected: 'Descriptive kebab-case filename (e.g. resource-error-flow.png)',
        snippet: img.filename,
        fix: 'Use descriptive kebab-case image filenames when uploading new assets.'
      });
    }
  }

  for (const [src, count] of srcCounts.entries()) {
    if (count >= 2) {
      score -= 6;
      const shortName = src.split('/').pop()?.slice(0, 40) || src.slice(0, 40);
      findings.push({
        auditId: imgs.find((i) => i.src === src)?.auditId || null,
        measured: `Duplicate image rendered ${count}× (${shortName})`,
        expected: 'Avoid repeating cover image inline inside <article>',
        snippet: src.slice(0, 80),
        fix: 'Remove duplicate inline cover image if the hero template already renders the cover.'
      });
    }
  }

  score = clamp(score);
  const status = score >= 86 ? 'pass' : score >= 60 ? 'warn' : 'fail';

  return {
    id: 'image-alt-hygiene',
    pillar: 'Metadata & AI Fact-Check',
    pillarId: 'metadata',
    confidence: 'deterministic',
    title: 'Content Image Alt Text & Filename Hygiene',
    status,
    score,
    weight: 5,
    summary:
      findings.length === 0
        ? `All ${imgs.length} content image(s) have descriptive alt text and clean filenames.`
        : findings.slice(0, 3).map((f) => f.measured).join('; '),
    evidence: [
      `Content images inspected: ${imgs.length} (UI logos/badges excluded)`,
      ...findings.slice(0, 5).map((f) => `${f.measured}`)
    ],
    findings,
    highlightIds: Array.from(new Set(highlightIds)),
    whyItMatters:
      'Google Image SEO and Oct 2026 Gen-AI rules require verified, descriptive alt text, never empty alt="" or HackMD/Markdown default alt="image" placeholders.',
    howToHumanize:
      findings[0]?.fix || 'Image alt attributes and filenames are clean.',
    docRef: GOOGLE_DOCS.IMAGE_ALT
  };
}

function checkStructuredDataAndDiscover(snapshot, pageType) {
  const blocks = snapshot.jsonLdBlocks || [];
  const parseErrors = blocks.filter((b) => !b.ok);
  const { items } = resolveJsonLdGraph(blocks);
  const og = snapshot.openGraph || {};
  const robotsText = (snapshot.robotsDirectives || []).map((r) => r.content).join(' ');
  const findings = [];

  if (parseErrors.length > 0) {
    return {
      id: 'structured-data-match',
      pillar: 'Metadata & AI Fact-Check',
      pillarId: 'metadata',
      confidence: 'deterministic',
      title: 'JSON-LD Schema, Visible Match & Discover Preview',
      status: 'fail',
      score: 35,
      weight: 6,
      summary: `${parseErrors.length} malformed JSON-LD script block(s) failed JSON.parse.`,
      evidence: parseErrors.map((e) => `Syntax error: ${e.error}`),
      findings: parseErrors.map((e) => ({
        auditId: null,
        measured: `Invalid JSON-LD (${e.error})`,
        expected: 'Valid application/ld+json syntax',
        snippet: e.rawPreview || '',
        fix: 'Fix JSON syntax error or copy clean JSON-LD from the Workbench tab.'
      })),
      highlightIds: [],
      whyItMatters: 'Syntax errors prevent Google from reading Article, ProfilePage, or Author structured data.',
      howToHumanize: 'Fix the JSON-LD syntax error and validate in Rich Results Test.',
      docRef: GOOGLE_DOCS.STRUCTURED_DATA_POLICIES
    };
  }

  let score = 96;
  const schemaTypes = items.map((i) => (Array.isArray(i['@type']) ? i['@type'].join(', ') : i['@type']));

  if (blocks.length === 0) {
    score -= pageType === 'article' ? 26 : 12;
    findings.push({
      auditId: null,
      measured: '0 JSON-LD blocks',
      expected: pageType === 'article' ? 'BlogPosting / Article JSON-LD' : 'WebSite / ProfilePage JSON-LD',
      snippet: '(none)',
      fix: 'Generate and paste validated JSON-LD from the Workbench tab.'
    });
  } else {
    const visibleText = [
      snapshot.title,
      ...(snapshot.allH1s || []).map((h) => h.text),
      ...(snapshot.paragraphs || []).slice(0, 4).map((p) => p.text)
    ]
      .join(' ')
      .toLowerCase();

    for (const item of items) {
      if (item.headline) {
        const words = cleanWordTokens(String(item.headline)).filter((w) => !STOP_WORDS.has(w));
        const matched = words.filter((w) => visibleText.includes(w)).length;
        if (words.length >= 3 && matched === 0) {
          score -= 20;
          findings.push({
            auditId: null,
            measured: 'JSON-LD headline mismatch vs visible title/H1',
            expected: 'Schema headline matching visible page title/H1',
            snippet: String(item.headline).slice(0, 80),
            fix: 'Sync JSON-LD headline with your visible <h1> / <title>.'
          });
        }
      }
    }
  }

  // OpenGraph & Discover preview readiness
  if (pageType === 'article' || pageType === 'profile') {
    if (!og.image && !items.some((i) => Boolean(i.image))) {
      score -= 10;
      findings.push({
        auditId: null,
        measured: 'Missing og:image / schema image',
        expected: 'High-res >=1200px og:image for Google Discover & social cards',
        snippet: '<meta property="og:image">',
        fix: 'Add a >=1200px wide og:image and max-image-preview:large robots directive for Discover.'
      });
    }
    if (/\bmax-image-preview\s*:\s*(?:none|standard)\b/i.test(robotsText)) {
      score -= 10;
      findings.push({
        auditId: null,
        measured: 'Restrictive max-image-preview robots directive',
        expected: 'max-image-preview:large',
        snippet: robotsText,
        fix: 'Use <meta name="robots" content="index, follow, max-image-preview:large"> to allow large Discover cards.'
      });
    }
  }

  score = clamp(score);
  const status = score >= 85 ? 'pass' : score >= 60 ? 'warn' : 'fail';

  return {
    id: 'structured-data-match',
    pillar: 'Metadata & AI Fact-Check',
    pillarId: 'metadata',
    confidence: 'deterministic',
    title: 'JSON-LD Schema, Visible Match & Discover Readiness',
    status,
    score,
    weight: 6,
    summary:
      findings.length === 0
        ? `Valid JSON-LD (${schemaTypes.join(', ')}) + social/Discover preview image verified.`
        : findings.map((f) => f.measured).join('; '),
    evidence: [
      `JSON-LD types: ${schemaTypes.length ? schemaTypes.join(', ') : 'None'}`,
      `OpenGraph image: ${og.image ? og.image.slice(0, 75) : 'Not set'}`
    ],
    findings,
    highlightIds: [],
    whyItMatters:
      'Google\'s Structured Data & Discover guidelines require schema to match visible content and recommend >=1200px preview images without clickbait.',
    howToHumanize: findings[0]?.fix || 'Structured data and preview metadata match visible page facts.',
    docRef: og.image ? GOOGLE_DOCS.STRUCTURED_DATA_POLICIES : GOOGLE_DOCS.DISCOVER_REQUIREMENTS
  };
}

function checkCanonicalIndexabilityAndAiFeatures(snapshot) {
  const canonicals = snapshot.canonicals || [];
  const robots = snapshot.robotsDirectives || [];
  const hreflangs = snapshot.hreflangLinks || [];
  const xRobotsTag = String(snapshot.httpHeaders?.xRobotsTag || '').trim();
  const combinedRobots = [...robots.map((r) => r.content), ...(xRobotsTag ? [`X-Robots-Tag: ${xRobotsTag}`] : [])]
    .filter(Boolean)
    .join(', ');

  const hasNoindex = /\bnoindex\b/i.test(combinedRobots);
  const hasNosnippet = /\bnosnippet\b/i.test(combinedRobots) || /\bmax-snippet\s*:\s*0\b/i.test(combinedRobots);
  const nosnippetShare =
    (snapshot.mainProseWords || 0) > 80
      ? Math.round(((snapshot.dataNosnippetWords || 0) / snapshot.mainProseWords) * 100)
      : 0;

  const findings = [];
  let score = 98;

  if (hasNoindex) {
    score -= 45;
    findings.push({
      auditId: null,
      measured: 'noindex directive active',
      expected: 'index, follow',
      snippet: combinedRobots,
      fix: 'Remove noindex if this page should rank in Google Search and AI Overviews.'
    });
  }

  if (hasNosnippet) {
    score -= 28;
    findings.push({
      auditId: null,
      measured: 'nosnippet / max-snippet:0 active',
      expected: 'Snippet-eligible for Search & AI Overviews / AI Mode',
      snippet: combinedRobots,
      fix: 'Remove nosnippet / max-snippet:0 so the page is eligible to appear in AI Overviews and AI Mode (ai-features).'
    });
  } else if (nosnippetShare >= 50) {
    score -= 16;
    findings.push({
      auditId: null,
      measured: `${nosnippetShare}% of main prose wrapped in data-nosnippet`,
      expected: 'data-nosnippet reserved only for non-editorial UI chrome',
      snippet: `${snapshot.dataNosnippetWords} words inside [data-nosnippet]`,
      fix: 'Unwrap main article prose from data-nosnippet so Google can generate snippets and AI Overview citations.'
    });
  }

  if (canonicals.length === 0) {
    score -= 18;
    findings.push({
      auditId: null,
      measured: 'Missing <link rel="canonical">',
      expected: 'Single HTTPS self-referencing canonical URL',
      snippet: '(none)',
      fix: `Add <link rel="canonical" href="${snapshot.url.split('?')[0].split('#')[0]}">.`
    });
  } else if (canonicals.length > 1) {
    score -= 22;
    findings.push({
      auditId: null,
      measured: `${canonicals.length} conflicting canonical tags`,
      expected: 'Exactly 1 <link rel="canonical">',
      snippet: canonicals.join(' | '),
      fix: 'Remove duplicate <link rel="canonical"> elements from <head>.'
    });
  } else {
    const c = canonicals[0];
    if (c.includes('#')) {
      score -= 20;
      findings.push({
        auditId: null,
        measured: 'Canonical contains #fragment',
        expected: 'Fragment-free canonical URL',
        snippet: c,
        fix: 'Strip the #fragment from <link rel="canonical"> (fragments are unsupported by Google).'
      });
    }
    try {
      const cu = new URL(c, snapshot.url);
      const cur = new URL(snapshot.url);
      if (cu.origin !== cur.origin || cu.pathname.replace(/\/+$/, '') !== cur.pathname.replace(/\/+$/, '')) {
        score -= 10;
        findings.push({
          auditId: null,
          measured: `Cross-URL canonical -> ${cu.href}`,
          expected: 'Self-referencing canonical (unless intentionally syndicating)',
          snippet: cu.href,
          fix: 'Confirm cross-URL canonicalization is intentional; otherwise point canonical to this page.'
        });
      }
    } catch {
      score -= 20;
      findings.push({
        auditId: null,
        measured: `Malformed canonical "${c}"`,
        expected: 'Valid absolute HTTPS URL',
        snippet: c,
        fix: 'Use a valid absolute https:// URL in <link rel="canonical">.'
      });
    }
  }

  // Validate hreflang cluster self-reference when hreflang alternates are declared
  if (hreflangs.length > 0) {
    const curNorm = snapshot.origin + (snapshot.pathname || '').replace(/\/+$/, '');
    const hasSelf = hreflangs.some((h) => {
      try {
        const u = new URL(h.href, snapshot.url);
        return u.origin + u.pathname.replace(/\/+$/, '') === curNorm;
      } catch {
        return false;
      }
    });
    if (!hasSelf) {
      score -= 10;
      findings.push({
        auditId: null,
        measured: 'hreflang cluster missing self-referencing alternate link',
        expected: 'Include current locale URL + x-default in hreflang set',
        snippet: hreflangs.map((h) => `${h.hreflang}:${h.href}`).join(', '),
        fix: 'Ensure every localized page includes a self-referencing <link rel="alternate" hreflang="...">.'
      });
    }
  }

  score = clamp(score);
  const status = score >= 85 ? 'pass' : score >= 60 ? 'warn' : 'fail';

  return {
    id: 'canonical-indexability',
    pillar: 'Technical & Anti-Spam',
    pillarId: 'technical',
    confidence: 'deterministic',
    title: 'Canonical, Indexability, Hreflang & AI Overviews Eligibility',
    status,
    score,
    weight: 6,
    summary:
      findings.length === 0
        ? `Indexable, snippet/AI-Overviews eligible, clean canonical${hreflangs.length ? `, and ${hreflangs.length} valid hreflang link(s)` : ''}.`
        : findings.map((f) => f.measured).join('; '),
    evidence: [
      `Canonical: ${canonicals.length ? canonicals.join(', ') : 'None'}`,
      `Robots: ${combinedRobots || 'Default (index, follow, snippet-eligible)'}`,
      ...(hreflangs.length ? [`Hreflang alternates: ${hreflangs.map((h) => h.hreflang).join(', ')}`] : [])
    ],
    findings,
    highlightIds: [],
    whyItMatters:
      'Appearing in Google Search, AI Overviews, and AI Mode requires clean canonicalization plus index & snippet eligibility (no accidental noindex/nosnippet).',
    howToHumanize: findings[0]?.fix || 'Canonical, robots, hreflang, and AI Overviews snippet eligibility are clean.',
    docRef: hasNosnippet || nosnippetShare >= 50 ? GOOGLE_DOCS.AI_FEATURES : GOOGLE_DOCS.CANONICAL_URLS
  };
}

function checkKeywordHiddenAndPromptSpam(snapshot, voiceMode = 'builder-narrative') {
  const fullProse = (snapshot.paragraphs || []).map((p) => p.text).join(' ');
  const tokens =
    voiceMode === 'non-english'
      ? []
      : cleanWordTokens(fullProse).filter((w) => w.length >= 4 && !STOP_WORDS.has(w));
  const counts = new Map();
  for (const t of tokens) {
    counts.set(t, (counts.get(t) || 0) + 1);
  }

  let topWord = '';
  let topCount = 0;
  for (const [w, c] of counts.entries()) {
    if (c > topCount) {
      topWord = w;
      topCount = c;
    }
  }
  const topDensity = tokens.length >= 80 ? (topCount / tokens.length) * 100 : 0;
  const hidden = snapshot.hiddenTextCandidates || [];
  const promptInj = snapshot.promptInjectionHits || [];
  const oneCharLinks = (snapshot.linkSpamFindings || []).filter((f) => f.kind === 'one-char-hidden-link');

  const findings = [];
  const highlightIds = [
    ...hidden.map((h) => h.auditId),
    ...promptInj.map((p) => p.auditId),
    ...oneCharLinks.map((l) => l.auditId)
  ].filter(Boolean);

  let score = 98;

  if (promptInj.length > 0) {
    score -= 55;
    findings.push({
      auditId: promptInj[0].auditId,
      measured: `${promptInj.length} generative-AI prompt-injection phrase(s)`,
      expected: '0 prompt-injection manipulation strings (Nov 2026 Spam Policy)',
      snippet: promptInj[0].preview,
      fix: 'Remove prompt-injection instructions immediately: direct violation of Google\'s Nov 23, 2026 Spam Policy.'
    });
  }

  if (hidden.length > 0) {
    score -= 45;
    findings.push({
      auditId: hidden[0].auditId,
      measured: `${hidden.length} hidden-text element(s) (${hidden[0].reason})`,
      expected: '0 hidden/zero-contrast text blocks',
      snippet: hidden[0].preview,
      fix: 'Remove CSS-hidden or identical foreground/background text.'
    });
  }

  if (oneCharLinks.length > 0) {
    score -= 35;
    findings.push({
      auditId: oneCharLinks[0].auditId,
      measured: `${oneCharLinks.length} single-character hidden link(s) ("${oneCharLinks[0].anchor}")`,
      expected: 'Visible multi-word anchor text',
      snippet: `"${oneCharLinks[0].anchor}" -> ${oneCharLinks[0].href}`,
      fix: 'Remove hidden 1-character punctuation links (explicitly banned under Hidden Text and Link Abuse).'
    });
  }

  if (topDensity > 6.5 && topCount >= 12) {
    score -= 30;
    findings.push({
      auditId: null,
      measured: `"${topWord}" = ${topDensity.toFixed(1)}% of content words (${topCount}×)`,
      expected: '<= 6.5% single-keyword share',
      snippet: `"${topWord}" repeated ${topCount} times`,
      fix: 'Replace unnatural exact-match keyword repetition with natural terms or pronouns.'
    });
  }

  score = clamp(score);
  const status = score >= 85 ? 'pass' : score >= 60 ? 'warn' : 'fail';

  return {
    id: 'keyword-hidden-spam',
    pillar: 'Technical & Anti-Spam',
    pillarId: 'technical',
    confidence: 'deterministic',
    title: 'Keyword Stuffing, Hidden Text & Gen-AI Manipulation Guard',
    status,
    score,
    weight: 7,
    summary:
      findings.length === 0
        ? `0 hidden text/links, 0 prompt-injection strings, natural keyword share (${topWord ? `"${topWord}" ${topDensity.toFixed(1)}%` : 'n/a'}).`
        : findings.map((f) => f.measured).join('; '),
    evidence: [
      topWord ? `Top content token: "${topWord}" (${topCount}×, ${topDensity.toFixed(1)}%)` : 'Short prose sample',
      ...findings.map((f) => `${f.measured}: "${f.snippet}"`)
    ],
    findings,
    highlightIds: Array.from(new Set(highlightIds)),
    whyItMatters:
      'Google\'s Nov 23, 2026 Spam Policies prohibit keyword stuffing, white-on-white/hidden text, 1-char links, and attempts to manipulate generative AI responses.',
    howToHumanize: findings[0]?.fix || 'Zero spam or deceptive manipulation signals detected.',
    docRef:
      promptInj.length > 0
        ? GOOGLE_DOCS.SPAM_GEN_AI_MANIPULATION
        : hidden.length > 0 || oneCharLinks.length > 0
          ? GOOGLE_DOCS.SPAM_HIDDEN_TEXT
          : GOOGLE_DOCS.SPAM_KEYWORD_STUFFING
  };
}

function checkCoreWebVitalsAndExperience(snapshot) {
  const perf = snapshot.perfMetrics || null;
  const imgs = snapshot.images || [];
  const blockingScripts = snapshot.blockingHeadScripts || [];

  // Respect Angular NgOptimizedImage[fill] / Next.js fill images (`isFillMode === true` -> `hasDimensions === true`)
  const noDimImgs = imgs.filter(
    (img) => !img.isFillMode && (img.hasDimensions === false || (img.hasDimensions === undefined && !img.width && !img.height))
  );
  const lazyHeroImgs = imgs.filter((img) => img.aboveFold && img.loading === 'lazy');
  const highlightIds = Array.from(
    new Set([...noDimImgs.map((i) => i.auditId), ...lazyHeroImgs.map((i) => i.auditId)].filter(Boolean))
  );

  const findings = [];
  let score = 96;

  if (perf?.lcpMs !== null && perf?.lcpMs !== undefined) {
    if (perf.lcpMs > 4000) {
      score -= 28;
      findings.push({
        auditId: null,
        measured: `LCP = ${(perf.lcpMs / 1000).toFixed(2)}s`,
        expected: '<= 2.50s',
        snippet: 'Largest Contentful Paint',
        fix: 'Preload hero image with fetchpriority="high" and trim render-blocking resources.'
      });
    } else if (perf.lcpMs > 2500) {
      score -= 14;
      findings.push({
        auditId: null,
        measured: `LCP = ${(perf.lcpMs / 1000).toFixed(2)}s`,
        expected: '<= 2.50s',
        snippet: 'Largest Contentful Paint',
        fix: 'Optimize hero asset compression and server TTFB to bring LCP <= 2.5s.'
      });
    }
  }

  if (perf?.inpMs !== null && perf?.inpMs !== undefined) {
    if (perf.inpMs > 500) {
      score -= 24;
      findings.push({
        auditId: null,
        measured: `INP = ${perf.inpMs}ms`,
        expected: '<= 200ms',
        snippet: 'Interaction to Next Paint',
        fix: 'Break up long main-thread tasks (>50ms) inside click/input handlers using scheduler.yield().'
      });
    } else if (perf.inpMs > 200) {
      score -= 12;
      findings.push({
        auditId: null,
        measured: `INP = ${perf.inpMs}ms`,
        expected: '<= 200ms',
        snippet: 'Interaction to Next Paint',
        fix: 'Defer heavy synchronous DOM or hydration work during user interactions.'
      });
    }
  }

  if (perf?.cls !== null && perf?.cls !== undefined) {
    if (perf.cls > 0.25) {
      score -= 28;
      findings.push({
        auditId: null,
        measured: `CLS = ${perf.cls}`,
        expected: '<= 0.10',
        snippet: 'Cumulative Layout Shift',
        fix: 'Reserve explicit width/height or aspect-ratio on images, embeds, and late-loading banners.'
      });
    } else if (perf.cls > 0.1) {
      score -= 14;
      findings.push({
        auditId: null,
        measured: `CLS = ${perf.cls}`,
        expected: '<= 0.10',
        snippet: 'Cumulative Layout Shift',
        fix: 'Check layout-shifting fonts or un-sized media containers.'
      });
    }
  }

  if (perf?.ttfbMs !== null && perf?.ttfbMs !== undefined && perf.ttfbMs > 800) {
    score -= 10;
    findings.push({
      auditId: null,
      measured: `TTFB = ${perf.ttfbMs}ms`,
      expected: '<= 800ms',
      snippet: 'Time to First Byte',
      fix: 'Enable CDN edge caching or SSR response caching.'
    });
  }

  if (noDimImgs.length > 0) {
    score -= Math.min(18, noDimImgs.length * 6);
    findings.push({
      auditId: noDimImgs[0].auditId,
      measured: `${noDimImgs.length} non-fill <img> missing width/height`,
      expected: 'Explicit width & height (or NgOptimizedImage fill / CSS aspect-ratio)',
      snippet: noDimImgs.slice(0, 3).map((i) => i.filename || i.src.slice(0, 40)).join(', '),
      fix: 'Copy the auto-measured <img width="..." height="..."> tags from the Workbench tab.'
    });
  }

  if (lazyHeroImgs.length > 0) {
    score -= 12;
    findings.push({
      auditId: lazyHeroImgs[0].auditId,
      measured: `${lazyHeroImgs.length} above-the-fold <img> with loading="lazy"`,
      expected: 'Eager hero image with fetchpriority="high"',
      snippet: lazyHeroImgs[0].filename || lazyHeroImgs[0].src.slice(0, 50),
      fix: 'Remove loading="lazy" and add fetchpriority="high" on the hero image.'
    });
  }

  if (blockingScripts.length > 0) {
    score -= Math.min(15, blockingScripts.length * 5);
    findings.push({
      auditId: null,
      measured: `${blockingScripts.length} synchronous <head> script(s)`,
      expected: 'defer, async, or type="module"',
      snippet: blockingScripts.slice(0, 2).join(', '),
      fix: 'Add defer or async to non-critical scripts in <head>.'
    });
  }

  if (Object.hasOwn(snapshot, 'viewportMeta')) {
    const vp = String(snapshot.viewportMeta || '').trim();
    if (!vp) {
      score -= 8;
      findings.push({
        auditId: null,
        measured: 'Missing <meta name="viewport">',
        expected: 'width=device-width, initial-scale=1',
        snippet: '<meta name="viewport" content="width=device-width, initial-scale=1">',
        fix: 'Add <meta name="viewport" content="width=device-width, initial-scale=1"> for mobile-first indexing.'
      });
    } else if (/user-scalable\s*=\s*(?:no|0)/i.test(vp) || /maximum-scale\s*=\s*1(?:\.0+)?(?:\b|,|\s|$)/i.test(vp)) {
      score -= 8;
      findings.push({
        auditId: null,
        measured: `Viewport blocks pinch-to-zoom (${vp})`,
        expected: 'Allow user zooming (omit user-scalable=no / maximum-scale=1)',
        snippet: vp,
        fix: 'Remove user-scalable=no and maximum-scale=1 so mobile visitors can zoom.'
      });
    }
  }

  const mixedContent = snapshot.mixedContentUrls || [];
  if (mixedContent.length > 0) {
    score -= 12;
    findings.push({
      auditId: null,
      measured: `${mixedContent.length} mixed-content http:// asset(s) on HTTPS page`,
      expected: 'All images, scripts, and iframes served over HTTPS',
      snippet: mixedContent.slice(0, 2).join(', '),
      fix: 'Upgrade http:// asset URLs to https:// to avoid browser mixed-content warnings/blocks.'
    });
  }

  score = clamp(score);
  const status = score >= 85 ? 'pass' : score >= 62 ? 'warn' : 'fail';
  const fillCount = imgs.filter((i) => i.isFillMode).length;

  const evidence = [];
  if (perf) {
    evidence.push(
      `LCP: ${perf.lcpMs != null ? `${(perf.lcpMs / 1000).toFixed(2)}s` : 'n/a'} · INP: ${perf.inpMs != null ? `${perf.inpMs}ms` : 'n/a'} · CLS: ${perf.cls ?? 'n/a'} · TTFB: ${perf.ttfbMs != null ? `${perf.ttfbMs}ms` : 'n/a'}`
    );
  } else {
    evidence.push(`Static HTML mode (${imgs.length} content images inspected${fillCount ? `, ${fillCount} layout-safe fill image(s)` : ''})`);
  }
  for (const f of findings.slice(0, 4)) {
    evidence.push(`${f.measured}: ${f.snippet}`);
  }

  return {
    id: 'cwv-page-experience',
    pillar: 'Technical & Anti-Spam',
    pillarId: 'technical',
    confidence: 'deterministic',
    title: 'Core Web Vitals (LCP, INP, CLS) & Page Experience',
    status,
    score,
    weight: perf ? 8 : 5,
    summary:
      findings.length === 0
        ? `Healthy page experience${perf?.lcpMs != null ? ` (LCP ${(perf.lcpMs / 1000).toFixed(2)}s, CLS ${perf.cls})` : ''}${fillCount ? ` · ${fillCount} fill image(s) verified` : ''}.`
        : findings.map((f) => f.measured).join('; '),
    evidence,
    findings,
    highlightIds,
    whyItMatters:
      'Google recommends LCP <= 2.5s, INP <= 200ms, and CLS <= 0.1 for strong Page Experience.',
    howToHumanize:
      findings[0]?.fix || 'Core Web Vitals, image sizing, and script loading look clean.',
    docRef: GOOGLE_DOCS.CORE_WEB_VITALS
  };
}

function computePillars(checks) {
  return PILLAR_DEFS.map((def) => {
    const group = checks.filter((c) => c.pillarId === def.id);
    let wSum = 0;
    let wTotal = 0;
    for (const c of group) {
      wSum += c.score * c.weight;
      wTotal += c.weight;
    }
    return {
      id: def.id,
      title: def.title,
      score: wTotal > 0 ? clamp(wSum / wTotal) : 100,
      passCount: group.filter((c) => c.status === 'pass' || c.status === 'info').length,
      issueCount: group.filter((c) => c.status === 'warn' || c.status === 'fail').length
    };
  });
}

export function auditPageSnapshot(snapshot, options = {}) {
  const pageType = inferPageType(snapshot);
  const voice = evaluateVoiceAndSlop(snapshot, {
    pageType,
    voiceProfile: options.voiceProfile || 'auto'
  });

  const checks = [
    checkContentDepth(snapshot, pageType),
    checkAiClicheDensity(snapshot, voice),
    checkHumanReadability(snapshot, pageType, voice.voiceMode),
    checkInformationGain(snapshot, pageType, voice),
    checkTemplateRepetition(snapshot, pageType),
    checkAuthorIdentity(snapshot, pageType),
    checkDatesTransparency(snapshot, pageType),
    checkSourceCitationsAndLinks(snapshot, pageType),
    checkTrustPages(snapshot),
    checkTitleAndH1(snapshot, pageType),
    checkMetaDescription(snapshot),
    checkImageAltHygiene(snapshot),
    checkStructuredDataAndDiscover(snapshot, pageType),
    checkCanonicalIndexabilityAndAiFeatures(snapshot),
    checkKeywordHiddenAndPromptSpam(snapshot, voice.voiceMode),
    checkCoreWebVitalsAndExperience(snapshot)
  ];

  let weightedSum = 0;
  let totalWeight = 0;
  for (const c of checks) {
    weightedSum += c.score * c.weight;
    totalWeight += c.weight;
  }

  let overallScore = totalWeight > 0 ? clamp(weightedSum / totalWeight) : 0;
  const failCount = checks.filter((c) => c.status === 'fail').length;
  const deterministicFailCount = checks.filter((c) => c.status === 'fail' && c.confidence === 'deterministic').length;
  const warnCount = checks.filter((c) => c.status === 'warn').length;
  const passCount = checks.filter((c) => c.status === 'pass').length;

  // Cap score on multiple deterministic failures; never cap into High Derank Risk from heuristic prose signals alone
  if (deterministicFailCount >= 5) overallScore = Math.min(overallScore, 52);
  else if (deterministicFailCount >= 4) overallScore = Math.min(overallScore, 58);
  else if (deterministicFailCount >= 3) overallScore = Math.min(overallScore, 61);

  let riskLevel = 'low';
  let riskLabel = 'Low Derank Risk';
  let riskSummary =
    'Meets Google Search Central people-first, E-E-A-T, metadata, and technical standards.';

  if (overallScore < 62 || deterministicFailCount >= 3 || (failCount >= 3 && deterministicFailCount >= 1)) {
    riskLevel = 'high';
    riskLabel = 'High Derank Risk';
    riskSummary =
      'Multiple deterministic Search Central, metadata, or spam policy failures detected. Fix Risk items first.';
  } else if (overallScore < 82 || failCount >= 1 || warnCount >= 4) {
    riskLevel = 'medium';
    riskLabel = 'Needs Human Polish';
    riskSummary =
      'Core foundation is indexable, with specific metadata, E-E-A-T, or technical polish items flagged below.';
  }

  const pillars = computePillars(checks);

  return {
    url: snapshot.url,
    origin: snapshot.origin,
    pageType,
    overallScore,
    voiceScore: voice.voiceScore,
    voiceTier: voice.voiceTier,
    voiceLabel: voice.voiceLabel,
    voiceSummary: voice.voiceSummary,
    voice,
    pillars,
    riskLevel,
    riskLabel,
    riskSummary,
    counts: { pass: passCount, warn: warnCount, fail: failCount },
    metrics: {
      proseWords: snapshot.mainProseWords,
      codeBlocks: snapshot.codeBlockCount,
      images: snapshot.images?.length || 0,
      externalLinks: snapshot.externalMainLinks?.length || 0,
      lcpMs: snapshot.perfMetrics?.lcpMs ?? null,
      inpMs: snapshot.perfMetrics?.inpMs ?? null,
      cls: snapshot.perfMetrics?.cls ?? null,
      ttfbMs: snapshot.perfMetrics?.ttfbMs ?? null
    },
    checks,
    capturedAt: snapshot.capturedAt
  };
}

const TONE_INSTRUCTIONS = {
  technical: 'Target audience: senior software engineers. Short sentences, plain verbs, concrete APIs/versions, zero marketing hype.',
  tutorial: 'Target audience: builders following step-by-step commands. Crisp, sequential, practical.',
  general: 'Target audience: general web readers. Clear plain language, concrete takeaways first.'
};

export function buildEnhancementPrompt(audit, snapshot = null, options = {}) {
  const {
    checkIds = null,
    includeContent = true,
    maxContentChars = 6000,
    audienceTone = 'technical',
    mode = 'all'
  } = options;

  if (mode === 'voice' && audit?.voice) {
    return buildSocraticHumanizerPrompt(audit.voice, snapshot);
  }

  const allPool = [...(audit?.checks || []), ...(audit?.voice?.checks || [])];
  let targetChecks = allPool.filter((c) => {
    if (Array.isArray(checkIds) && checkIds.length > 0) {
      return checkIds.includes(c.id);
    }
    return c.status === 'fail' || c.status === 'warn';
  });

  // Deduplicate overlapping AI-cliché check when copying All Issues
  const seenTitles = new Set();
  targetChecks = targetChecks.filter((c) => {
    if (c.id === 'voice-cliche-antithesis' && targetChecks.some((x) => x.id === 'ai-cliche-density')) return false;
    if (seenTitles.has(c.id)) return false;
    seenTitles.add(c.id);
    return true;
  });

  const order = { fail: 0, warn: 1, info: 2, pass: 3 };
  targetChecks.sort((a, b) => (order[a.status] ?? 9) - (order[b.status] ?? 9));

  const toneNote = TONE_INSTRUCTIONS[audienceTone] || TONE_INSTRUCTIONS.technical;
  const lines = [
    'You are a ruthless, human-first technical editor and Google Search Central specialist.',
    'Help me fix the verified SEO and Human Voice issues below without turning my prose into fake-casual AI slop.',
    toneNote,
    '',
    '## Page Overview',
    `- URL: ${audit.url}`,
    `- Page Type: ${audit.pageType}`,
    `- Google SEO & Quality Score: ${audit.overallScore}/100 (${audit.riskLabel})`,
    audit.voiceScore !== undefined ? `- Human Voice & Anti-Slop Score: ${audit.voiceScore}/100 (${audit.voiceLabel})` : null,
    snapshot?.title ? `- Current <title>: ${snapshot.title}` : null,
    snapshot?.metaDescription ? `- Current Meta Description: ${snapshot.metaDescription}` : null,
    '',
    '## Non-Negotiable Editing Rules',
    '1. NEVER fabricate personal war stories, fake emotions, fake benchmarks, or author credentials. Insert `[AUTHOR_TODO: ...]` for missing facts and `[YOUR_TAKE: <pointed question>]` where personal judgment or lived friction belongs.',
    '2. Cut brochure hype ("paradigm shift", "comprehensive understanding", "delve into", "not just X, it\'s Y") and textbook headings ("I. Introduction", "Executive Summary") down to direct statements.',
    '3. Keep paragraphs 2–4 lines, mix crisp <=10-word anchor sentences between explanations, and align <title>, <h1>, meta description, image alt text, and JSON-LD strictly with visible page facts.',
    ''
  ].filter((line) => line !== null);

  if (audit?.voice?.fluffCuts?.length && !checkIds) {
    lines.push('## Immediate Fluff to Cut');
    for (const cut of audit.voice.fluffCuts) lines.push(`- ${cut}`);
    lines.push('');
  }

  if (audit?.voice?.socraticQuestions?.length && !checkIds) {
    lines.push('## Socratic Reflection Prompts (`[YOUR_TAKE]` Slots)');
    audit.voice.socraticQuestions.forEach((q, i) => lines.push(`${i + 1}. ${q}`));
    lines.push('');
  }

  if (targetChecks.length === 0) {
    lines.push('## Flagged Issues', 'No fail or warn issues detected. Perform a tight editorial pass trimming redundant words only.', '');
  } else {
    lines.push(`## Dedicated Issues to Fix (${targetChecks.length})`);
    targetChecks.forEach((check, idx) => {
      const statusLabel = (check.status || 'info').toUpperCase();
      const fixText = check.howToHumanize || '';
      lines.push('');
      lines.push(`### ${idx + 1}. [${statusLabel}] ${check.title} (${check.score ?? '--'}/100)`);
      lines.push(`- Problem detected: ${check.summary}`);
      if (check.findings?.length) {
        for (const f of check.findings.slice(0, 4)) {
          lines.push(`  - Measured: ${f.measured} (Expected: ${f.expected}) | Snippet: ${f.snippet}`);
          lines.push(`  - Fix: ${f.fix}`);
        }
      } else if (check.evidence?.length) {
        for (const ev of check.evidence.slice(0, 4)) lines.push(`  - ${ev}`);
      }
      if (fixText) lines.push(`- Action: ${fixText}`);
      if (check.docRef) {
        lines.push(`- Google rule (${check.docRef.docTitle}: ${check.docRef.section}): "${check.docRef.quote}"`);
        lines.push(`- Official reference: ${check.docRef.url}`);
      }
    });
    lines.push('');
  }

  if (includeContent && snapshot) {
    const headingsText = (snapshot.headings || []).map((h) => `${h.tag.toUpperCase()}: ${h.text}`).join('\n');
    const proseText = (snapshot.paragraphs || []).map((p) => p.text).join('\n\n');
    let combined = '';
    if (headingsText) combined += `Headings:\n${headingsText}\n\n`;
    if (proseText) combined += `Main Prose:\n${proseText}`;
    combined = combined.trim();

    if (combined) {
      const truncated = combined.length > maxContentChars;
      const bodySlice = truncated ? `${combined.slice(0, maxContentChars)}\n\n[...truncated...]` : combined;
      const fence = buildSafeCodeFence(bodySlice, 'text');
      lines.push('## Extracted Page Content', fence.open, bodySlice, fence.close, '');
    }
  }

  lines.push(
    '## Requested Output',
    '1. Drop-in replacements for every flagged heading, paragraph, <title>, meta description, or image alt attribute.',
    '2. `[YOUR_TAKE: ...]` and `[AUTHOR_TODO: ...]` slots where my real engineering experience or metrics belong.'
  );

  return lines.join('\n');
}

export function buildAuditDiff(previousEntry, currentAudit) {
  if (!previousEntry || !currentAudit) return null;
  const prevIssues = new Set(previousEntry.issueIds || []);
  const curIssues = new Set(
    (currentAudit.checks || [])
      .filter((c) => c.status === 'fail' || c.status === 'warn')
      .map((c) => c.id)
  );

  const resolvedIds = Array.from(prevIssues).filter((id) => !curIssues.has(id));
  const newIssueIds = Array.from(curIssues).filter((id) => !prevIssues.has(id));
  const titleById = new Map((currentAudit.checks || []).map((c) => [c.id, c.title]));

  const voiceDelta =
    typeof previousEntry.voiceScore === 'number' && typeof currentAudit.voiceScore === 'number'
      ? currentAudit.voiceScore - previousEntry.voiceScore
      : null;

  return {
    previousScore: previousEntry.overallScore,
    currentScore: currentAudit.overallScore,
    scoreDelta: currentAudit.overallScore - previousEntry.overallScore,
    previousVoiceScore: previousEntry.voiceScore ?? null,
    currentVoiceScore: currentAudit.voiceScore ?? null,
    voiceDelta,
    previousAt: previousEntry.capturedAt,
    resolvedTitles: resolvedIds.map((id) => titleById.get(id) || id),
    newIssueTitles: newIssueIds.map((id) => titleById.get(id) || id)
  };
}
