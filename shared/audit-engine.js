/**
 * Pure, deterministic Google Search standards & anti-slop scoring engine.
 * Works both inside the Chrome Extension side panel AND under Node.js unit tests.
 */

import { GOOGLE_DOCS } from './google-docs.js';

const AI_CLICHE_PATTERNS = [
  { label: 'In today\'s fast-paced / digital world', regex: /\bin today['’]s (?:fast[- ]paced|ever[- ]changing|digital|modern) (?:world|landscape|era|age)\b/i },
  { label: 'Ever-evolving landscape', regex: /\bever[- ]evolving (?:landscape|world|ecosystem|field)\b/i },
  { label: 'Delve into', regex: /\bdelv(?:e|ing|ed) (?:deep(?:er)? )?into\b/i },
  { label: 'Tapestry / rich tapestry', regex: /\b(?:rich )?tapestry of\b/i },
  { label: 'Game-changer / revolutionize', regex: /\b(?:a true |ultimate )?game[- ]changer\b|\brevolutionize the way\b/i },
  { label: 'Unlock the power / full potential', regex: /\bunlock(?:ing)? the (?:power|full potential|secrets) of\b/i },
  { label: 'Without further ado', regex: /\bwithout further ado\b/i },
  { label: 'Let\'s dive in / deep dive', regex: /\blet['’]s dive (?:right )?in\b/i },
  { label: 'It is important to note / worth noting', regex: /\bit is (?:important|crucial|essential|worth) (?:to )?not(?:e|ing) that\b/i },
  { label: 'In conclusion / to summarize', regex: /\b(?:in conclusion|to sum up|all in all),?\s+(?:navigating|embracing|understanding|leveraging)\b/i },
  { label: 'Seamlessly / leverage / robust / cutting-edge cluster', regex: /\b(?:seamlessly|leverage|leveraging|harness(?:ing)? the power|cutting[- ]edge|robust solution|testament to|beacon of)\b/i },
  { label: 'Navigating the complexities', regex: /\bnavigating the complexities of\b/i }
];

const FIRST_HAND_EXPERIENCE_PATTERNS = [
  /\b(?:i|we) (?:tested|built|measured|benchmarked|ran|debugged|tried|noticed|found|deployed|switched|migrated|hit)\b/i,
  /\bin (?:my|our) (?:experience|testing|benchmarks?|production|setup|project)\b/i,
  /\bfor example\b|\be\.g\.,|\bhere['’]s what happened\b|\btrade-?offs?\b|\bpitfall\b/i,
  /\b(?:in practice|under the hood|notice (?:how|that)|let['’]s trace|gotcha|workaround|why this fails|real-world)\b/i
];

const GENERIC_FILENAME_REGEX = /^(?:img|image|photo|picture|pic|screenshot|screen[_ -]?shot|dsc|pxl|untitled|asset|file)[_-]?\d*\.(?:png|jpe?g|webp|gif|avif)$/i;

const STOP_WORDS = new Set([
  'the', 'and', 'for', 'that', 'this', 'with', 'you', 'your', 'from', 'are', 'was',
  'were', 'have', 'has', 'had', 'not', 'but', 'can', 'will', 'all', 'one', 'use',
  'using', 'used', 'how', 'what', 'when', 'where', 'why', 'which', 'who', 'into',
  'about', 'more', 'than', 'then', 'them', 'they', 'their', 'there', 'been', 'being',
  'also', 'just', 'like', 'some', 'such', 'only', 'over', 'very', 'each', 'make'
]);

function clamp(n, min = 0, max = 100) {
  return Math.max(min, Math.min(max, Math.round(n)));
}

function splitSentences(text) {
  return (text || '')
    .split(/(?<=[.!?])\s+(?=[A-Z0-9"'(])/)
    .map((s) => s.trim())
    .filter((s) => s.length >= 12);
}

function wordTokens(text) {
  return (text || '')
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, ' ')
    .split(/\s+/)
    .filter(Boolean);
}

function stdDev(values) {
  if (values.length < 2) return 0;
  const mean = values.reduce((a, b) => a + b, 0) / values.length;
  const variance = values.reduce((a, b) => a + (b - mean) ** 2, 0) / values.length;
  return Math.sqrt(variance);
}

function flattenJsonLd(blocks) {
  const items = [];
  for (const block of blocks || []) {
    if (!block.ok || !block.data) continue;
    const pushItem = (node) => {
      if (!node || typeof node !== 'object') return;
      if (Array.isArray(node)) {
        node.forEach(pushItem);
        return;
      }
      if (Array.isArray(node['@graph'])) {
        node['@graph'].forEach(pushItem);
      }
      if (node['@type']) {
        items.push(node);
      }
    };
    pushItem(block.data);
  }
  return items;
}

function inferPageType(snapshot) {
  const schemas = flattenJsonLd(snapshot.jsonLdBlocks);
  const articleTypes = new Set(['Article', 'BlogPosting', 'NewsArticle', 'TechArticle']);
  const hasArticleSchema = schemas.some((s) => {
    const types = Array.isArray(s['@type']) ? s['@type'] : [s['@type']];
    return types.some((t) => articleTypes.has(t));
  });
  const path = (snapshot.pathname || '/').replace(/\/+$/, '') || '/';
  const isRootOrIndex = path === '/' || /^\/(blog|posts|articles|category|tag|page\/\d+)$/i.test(path);
  if (isRootOrIndex && !hasArticleSchema) {
    return 'index';
  }
  if (hasArticleSchema || snapshot.mainContainerTag === 'article' || snapshot.mainProseWords >= 280) {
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

  let status = 'pass';
  let score = 95;
  let summary = `${prose} prose words detected inside <${snapshot.mainContainerTag}> (${mainShare}% main content share).`;

  if (pageType === 'index') {
    score = prose >= 40 ? 90 : 75;
    status = prose >= 40 ? 'pass' : 'warn';
    summary = `Detected listing/index page (${prose} words in <${snapshot.mainContainerTag}>). Depth rules mainly apply to individual posts.`;
  } else if (prose < 150) {
    status = 'fail';
    score = 35;
    summary = `Very thin main prose (${prose} words in <${snapshot.mainContainerTag}>).`;
  } else if (prose < 350 && snapshot.codeBlockCount < 4) {
    status = 'warn';
    score = 68;
    summary = `Light main prose (${prose} words). Helpful articles usually provide fuller context or examples.`;
  } else if (mainShare < 35 && body > 400 && prose < 500) {
    status = 'warn';
    score = 72;
    summary = `Main content is ${mainWords} words, making up only ${mainShare}% of page text (heavy nav/boilerplate ratio).`;
  }

  return {
    id: 'content-depth',
    pillar: 'AI Slop & Scaled Effort',
    title: 'Main Content Depth & Boilerplate Ratio',
    status,
    score,
    weight: 10,
    summary,
    evidence: [
      `Container inspected: <${snapshot.mainContainerTag}>`,
      `Prose words: ${prose} (+ ${codeWords} code words across ${snapshot.codeBlockCount} code blocks)`,
      `Total page words: ${snapshot.totalBodyWords} (Main content share: ${mainShare}%)`
    ],
    highlightIds: [],
    whyItMatters:
      'Google evaluates Main Content (MC) separately from navigation/chrome on Effort, Originality, and completeness. Thin pages or pages overwhelmed by boilerplate risk low-quality ratings under SQRG §4.6.6.',
    howToHumanize:
      prose < 350 && pageType !== 'index'
        ? 'Expand the post with concrete walkthrough steps, edge cases you encountered, or a comparison/trade-off section so a reader does not need to search again.'
        : 'Keep navigation/chrome lean and ensure the core <article> holds the clearest, most complete answer on the page.',
    docRef: GOOGLE_DOCS.HELPFUL_MAIN_CONTENT
  };
}

function checkAiClicheDensity(snapshot) {
  const hits = [];
  const hitIds = new Set();

  for (const p of snapshot.paragraphs || []) {
    const sentences = splitSentences(p.text);
    const units = sentences.length > 0 ? sentences : [p.text];
    for (const s of units) {
      const matchedLabels = [];
      for (const pat of AI_CLICHE_PATTERNS) {
        if (pat.regex.test(s)) matchedLabels.push(pat.label);
      }
      if (matchedLabels.length > 0) {
        hitIds.add(p.auditId);
        hits.push({
          auditId: p.auditId,
          labels: matchedLabels,
          excerpt: s.length > 160 ? `${s.slice(0, 157)}...` : s
        });
      }
    }
  }

  const prose = Math.max(100, snapshot.mainProseWords || 100);
  const hitsPer1000 = (hits.length / prose) * 1000;

  let status = 'pass';
  let score = 98;
  if (hits.length >= 4 || hitsPer1000 >= 6) {
    status = 'fail';
    score = 40;
  } else if (hits.length >= 1) {
    status = 'warn';
    score = clamp(92 - hits.length * 10);
  }

  const summary =
    hits.length === 0
      ? 'No generic AI filler clichés detected in main prose.'
      : `Found ${hits.length} sentence(s) with common unedited LLM cliché phrasing (~${hitsPer1000.toFixed(1)} per 1k words).`;

  return {
    id: 'ai-cliche-density',
    pillar: 'AI Slop & Scaled Effort',
    title: 'AI Filler & Unedited Cliché Phrasing',
    status,
    score,
    weight: 12,
    summary,
    evidence: hits.slice(0, 6).map((h) => `[${h.labels.join(', ')}] "${h.excerpt}"`),
    highlightIds: Array.from(hitIds),
    whyItMatters:
      'Google does not ban AI assistance, but unedited synthetic filler ("ever-evolving landscape", "delve into", "unlock the power") signals minimal human curation—matching SQRG §4.6.6 low-effort patterns.',
    howToHumanize:
      hits.length === 0
        ? 'Your phrasing reads cleanly without generic LLM filler. Keep concrete technical terms and plain verbs.'
        : 'Use "Highlight on page" to jump to the flagged sentences. Replace abstract filler with direct statements (what you built, what broke, exact numbers, or plain verbs).',
    docRef: GOOGLE_DOCS.SQRG_LOW_EFFORT
  };
}

function checkHumanReadability(snapshot, pageType) {
  const allSentences = [];
  const longParagraphIds = [];
  const longParagraphEvidence = [];

  for (const p of snapshot.paragraphs || []) {
    if (p.tag === 'p' && p.wordCount > 115) {
      longParagraphIds.push(p.auditId);
      longParagraphEvidence.push(`Long paragraph (${p.wordCount} words): "${p.text.slice(0, 110)}..."`);
    }
    for (const s of splitSentences(p.text)) {
      allSentences.push(wordTokens(s).length);
    }
  }

  const sentenceStdDev = stdDev(allSentences);
  const avgSentenceLen = allSentences.length
    ? allSentences.reduce((a, b) => a + b, 0) / allSentences.length
    : 0;
  const h2Count = (snapshot.headings || []).filter((h) => h.tag === 'h2' || h.tag === 'h3').length;

  let status = 'pass';
  let score = 95;
  const issues = [];

  if (pageType === 'article' && allSentences.length >= 8) {
    if (sentenceStdDev < 3.5) {
      issues.push(`Uniform sentence cadence (std dev ${sentenceStdDev.toFixed(1)} words) — reads slightly robotic.`);
      score -= 22;
    }
    if (avgSentenceLen > 26) {
      issues.push(`High average sentence length (${avgSentenceLen.toFixed(1)} words).`);
      score -= 15;
    }
  }
  if (longParagraphIds.length > 0) {
    issues.push(`${longParagraphIds.length} dense wall-of-text paragraph(s) (>115 words).`);
    score -= Math.min(25, longParagraphIds.length * 10);
  }
  if (pageType === 'article' && (snapshot.mainProseWords || 0) > 450 && h2Count < 2) {
    issues.push(`Only ${h2Count} H2/H3 subheading(s) for ${snapshot.mainProseWords} words.`);
    score -= 15;
  }

  score = clamp(score);
  if (score < 60) status = 'fail';
  else if (score < 85) status = 'warn';

  const summary =
    issues.length === 0
      ? `Strong human cadence (avg ${avgSentenceLen.toFixed(1)} words/sentence, std dev ${sentenceStdDev.toFixed(1)}, ${h2Count} subheadings).`
      : issues.join(' ');

  return {
    id: 'human-readability',
    pillar: 'AI Slop & Scaled Effort',
    title: 'Human Readability, Cadence & Scannability',
    status,
    score,
    weight: 10,
    summary,
    evidence: [
      `Sentences analyzed: ${allSentences.length} (avg ${avgSentenceLen.toFixed(1)} words, variation σ=${sentenceStdDev.toFixed(1)})`,
      `Section headings (H2/H3): ${h2Count}`,
      ...longParagraphEvidence.slice(0, 4)
    ],
    highlightIds: longParagraphIds,
    whyItMatters:
      'People-first content is easy to scan and reads naturally. AI drafts often produce uniform 18–22 word sentences or dense paragraphs that fatigue human readers.',
    howToHumanize:
      issues.length === 0
        ? 'Your rhythm and section breaks make the post easy to scan. Keep mixing short punchy takeaways with detailed explanations.'
        : 'Break long paragraphs into 2–4 line chunks, add descriptive H2/H3 questions or takeaways, and mix crisp 6–10 word sentences between longer technical explanations.',
    docRef: GOOGLE_DOCS.HELPFUL_PEOPLE_FIRST
  };
}

function checkInformationGain(snapshot, pageType) {
  const fullProse = (snapshot.paragraphs || []).map((p) => p.text).join(' ');
  const firstHandHits = [];
  for (const pat of FIRST_HAND_EXPERIENCE_PATTERNS) {
    const m = fullProse.match(pat);
    if (m) firstHandHits.push(m[0]);
  }

  const numericDataPoints = (fullProse.match(/\b\d+(?:\.\d+)?(?:%|ms|s|kb|mb|gb|x|\+)\b/gi) || []).length;
  const artifacts =
    (snapshot.codeBlockCount || 0) +
    (snapshot.tableCount || 0) +
    (snapshot.blockquoteCount || 0) +
    (snapshot.figureCount || 0);

  let points = 40;
  if (firstHandHits.length >= 2) points += 25;
  else if (firstHandHits.length === 1) points += 15;
  if (numericDataPoints >= 3) points += 18;
  else if (numericDataPoints >= 1) points += 10;
  if (artifacts >= 4) points += 30;
  else if (artifacts >= 2) points += 22;
  else if (artifacts === 1) points += 10;
  if ((snapshot.externalMainLinks?.length || 0) >= 3) points += 10;

  if (pageType === 'index') points = Math.max(points, 80);

  const score = clamp(points);
  const status = score >= 80 ? 'pass' : score >= 55 ? 'warn' : 'fail';

  const summary =
    status === 'pass'
      ? `Strong originality signals: ${firstHandHits.length} first-hand marker(s), ${artifacts} technical/visual artifact(s), ${numericDataPoints} concrete metric(s).`
      : `Low Information Gain signals (${firstHandHits.length} first-hand cues, ${artifacts} code/table/figure blocks).`;

  return {
    id: 'information-gain',
    pillar: 'AI Slop & Scaled Effort',
    title: 'Originality, First-Hand Experience & Evidence',
    status,
    score,
    weight: 10,
    summary,
    evidence: [
      `First-hand phrases matched: ${firstHandHits.length ? firstHandHits.join(', ') : 'None detected'}`,
      `Artifacts: ${snapshot.codeBlockCount} code blocks, ${snapshot.tableCount} tables, ${snapshot.figureCount} figures, ${snapshot.blockquoteCount} quotes`,
      `Concrete quantitative metrics (ms, %, sizes): ${numericDataPoints}`
    ],
    highlightIds: [],
    whyItMatters:
      'Google rewards content that adds original analysis, real-world testing, or insights you cannot get by merely rewriting existing search results.',
    howToHumanize:
      status === 'pass'
        ? 'Great—your page shows concrete artifacts and first-hand framing. Consider adding a quick "What surprised me / Gotchas" callout for even stronger experience signals.'
        : 'Add at least one piece of original proof: a benchmark table, real error output you debugged, a screenshot/diagram, or an explicit "In our production setup, we found..." section.',
    docRef: GOOGLE_DOCS.HELPFUL_SELF_ASSESS
  };
}

function checkTemplateRepetition(snapshot) {
  const paragraphs = snapshot.paragraphs || [];
  const openerCounts = new Map();
  const repetitiveIds = [];

  for (const p of paragraphs) {
    const words = wordTokens(p.text);
    if (words.length < 5) continue;
    const opener = words.slice(0, 3).join(' ');
    const list = openerCounts.get(opener) || [];
    list.push(p.auditId);
    openerCounts.set(opener, list);
  }

  const repeatedOpeners = [];
  for (const [opener, ids] of openerCounts.entries()) {
    if (ids.length >= 3) {
      repeatedOpeners.push(`"${opener}..." used ${ids.length} times`);
      ids.forEach((id) => repetitiveIds.push(id));
    }
  }

  const h2s = (snapshot.headings || []).filter((h) => h.tag === 'h2').map((h) => h.text.toLowerCase());
  const h2PrefixMap = new Map();
  for (const h of h2s) {
    const prefix = wordTokens(h).slice(0, 2).join(' ');
    if (prefix) h2PrefixMap.set(prefix, (h2PrefixMap.get(prefix) || 0) + 1);
  }
  const repeatedH2 = Array.from(h2PrefixMap.entries())
    .filter(([, count]) => count >= 4)
    .map(([prefix, count]) => `H2 starter "${prefix}..." repeated ${count} times`);

  const issues = [...repeatedOpeners, ...repeatedH2];
  const status = issues.length >= 2 ? 'fail' : issues.length === 1 ? 'warn' : 'pass';
  const score = issues.length === 0 ? 96 : issues.length === 1 ? 72 : 45;

  return {
    id: 'template-repetition',
    pillar: 'AI Slop & Scaled Effort',
    title: 'Repetitive / Programmatic Template Patterns',
    status,
    score,
    weight: 6,
    summary:
      issues.length === 0
        ? 'No repetitive paragraph or heading template patterns found.'
        : `Detected repetitive structural patterns: ${issues.join('; ')}.`,
    evidence: issues.length ? issues : ['Checked paragraph 3-word openers and H2 prefix variety.'],
    highlightIds: repetitiveIds,
    whyItMatters:
      'Mass-produced AI or programmatic pages often repeat identical paragraph starters or H2 formulas across sections, a classic telltale of scaled content abuse.',
    howToHumanize:
      issues.length === 0
        ? 'Structure varies naturally across sections.'
        : 'Vary how each section opens—start with a concrete symptom, a question, or a code outcome instead of repeating the same lead-in phrase.',
    docRef: GOOGLE_DOCS.SPAM_SCALED_CONTENT
  };
}

function checkAuthorIdentity(snapshot, pageType) {
  const schemas = flattenJsonLd(snapshot.jsonLdBlocks);
  const schemaAuthors = [];
  for (const s of schemas) {
    if (!s.author) continue;
    const list = Array.isArray(s.author) ? s.author : [s.author];
    for (const a of list) {
      if (typeof a === 'string') schemaAuthors.push({ name: a, url: '' });
      else if (a && typeof a === 'object') {
        schemaAuthors.push({ name: a.name || '', url: a.url || '', jobTitle: a.jobTitle || '' });
      }
    }
  }

  const domAuthors = snapshot.authorElements || [];
  const hasAnyAuthor = schemaAuthors.some((a) => a.name) || domAuthors.length > 0;
  const hasAuthorUrl = schemaAuthors.some((a) => a.url);
  const genericName = schemaAuthors.some((a) => /^(admin|staff|editor|team|guest|ai)$/i.test(a.name.trim()));

  let status = 'pass';
  let score = 95;
  let summary = '';

  if (pageType === 'index' && !hasAnyAuthor) {
    status = 'info';
    score = 85;
    summary = 'Index page has no single-post author byline (expected on listing pages).';
  } else if (!hasAnyAuthor) {
    status = 'fail';
    score = 35;
    summary = 'No visible author byline or structured-data author found.';
  } else if (genericName) {
    status = 'warn';
    score = 55;
    summary = 'Author name appears generic ("Admin" / "Staff" / "Team") instead of a verifiable person.';
  } else if (schemaAuthors.length > 0 && domAuthors.length === 0) {
    status = 'warn';
    score = 78;
    summary = `Author found in JSON-LD (${schemaAuthors.map((a) => a.name).join(', ')}), but no visible author element detected in the DOM.`;
  } else if (!hasAuthorUrl) {
    status = 'warn';
    score = 82;
    summary = `Author identified (${schemaAuthors[0]?.name || domAuthors[0]}), but lacks a linked author bio/profile URL.`;
  } else {
    summary = `Verified author attribution: ${schemaAuthors[0]?.name || domAuthors[0]}${schemaAuthors[0]?.jobTitle ? ` (${schemaAuthors[0].jobTitle})` : ''}.`;
  }

  return {
    id: 'author-identity',
    pillar: 'E-E-A-T & Who/How/Why',
    title: 'Author Attribution & Verifiable Identity ("Who")',
    status,
    score,
    weight: 10,
    summary,
    evidence: [
      `JSON-LD authors: ${schemaAuthors.length ? schemaAuthors.map((a) => `${a.name}${a.url ? ` (${a.url})` : ''}`).join(', ') : 'None'}`,
      `Visible DOM author elements: ${domAuthors.length ? domAuthors.slice(0, 3).join(' | ') : 'None detected'}`
    ],
    highlightIds: [],
    whyItMatters:
      'Google\'s "Who" guidance and Oct 2026 update emphasize transparent, real human authorship—while explicitly flagging fabricated or generic profiles as low-quality signals.',
    howToHumanize:
      status === 'pass'
        ? 'Author metadata is strong. Make sure the author name and role are also clearly visible to human readers near the top or bottom of the article.'
        : 'Add a visible byline showing who wrote/reviewed the post, link it to a real bio page (`author.url`), and include `Person` schema with `name`, `url`, and `jobTitle`.',
    docRef: GOOGLE_DOCS.HELPFUL_WHO_HOW_WHY
  };
}

function checkDatesTransparency(snapshot, pageType) {
  const schemas = flattenJsonLd(snapshot.jsonLdBlocks);
  let datePublished = '';
  let dateModified = '';
  for (const s of schemas) {
    if (s.datePublished && !datePublished) datePublished = String(s.datePublished);
    if (s.dateModified && !dateModified) dateModified = String(s.dateModified);
  }
  const timeEls = snapshot.timeElements || [];
  const visibleDates = snapshot.visibleHeaderDates || [];
  const hasVisibleDate = timeEls.length > 0 || visibleDates.length > 0;

  let status = 'pass';
  let score = 95;
  let summary = '';

  if (pageType === 'index' && !datePublished && !hasVisibleDate) {
    status = 'info';
    score = 85;
    summary = 'Listing page without single-article date metadata.';
  } else if (!datePublished && !hasVisibleDate) {
    status = 'warn';
    score = 60;
    summary = 'Missing both visible publish date and JSON-LD datePublished.';
  } else if (datePublished && !hasVisibleDate) {
    status = 'warn';
    score = 78;
    summary = `JSON-LD datePublished (${datePublished.slice(0, 10)}) is set, but no visible date was found in HTML.`;
  } else if (datePublished && timeEls.length === 0 && visibleDates.length > 0) {
    status = 'pass';
    score = 90;
    summary = `Visible date (${visibleDates[0]}) & JSON-LD datePublished (${datePublished.slice(0, 10)}) present (tip: wrap visible date in <time>).`;
  } else {
    summary = `Dates present: published ${datePublished ? datePublished.slice(0, 10) : timeEls[0]?.text}${dateModified ? `, modified ${dateModified.slice(0, 10)}` : ''}.`;
  }

  return {
    id: 'dates-transparency',
    pillar: 'E-E-A-T & Who/How/Why',
    title: 'Publication & Update Date Transparency',
    status,
    score,
    weight: 5,
    summary,
    evidence: [
      `JSON-LD datePublished: ${datePublished || 'None'}`,
      `JSON-LD dateModified: ${dateModified || 'None'}`,
      `Visible <time> elements: ${timeEls.length ? timeEls.map((t) => t.datetime || t.text).join(', ') : 'None'}`
    ],
    highlightIds: [],
    whyItMatters:
      'Readers and quality raters rely on accurate publish/update dates to judge freshness—and Google warns against hiding dates or faking updated timestamps without real edits.',
    howToHumanize:
      status === 'pass'
        ? 'Ensure dateModified only updates when you make meaningful technical or factual revisions.'
        : 'Display a clear <time datetime="..."> publish/updated date near the article header matching your JSON-LD dates.',
    docRef: GOOGLE_DOCS.HELPFUL_EXPERTISE
  };
}

function checkSourceCitations(snapshot, pageType) {
  const ext = snapshot.externalMainLinks || [];
  const uniqueHosts = Array.from(new Set(ext.map((l) => l.host)));
  const prose = snapshot.mainProseWords || 0;

  let status = 'pass';
  let score = 95;
  let summary = '';

  if (pageType === 'index') {
    status = 'info';
    score = 88;
    summary = `Index page (${ext.length} outbound links). Citation checks focus on full articles.`;
  } else if (prose >= 300 && ext.length === 0) {
    status = 'warn';
    score = 62;
    summary = 'Article has 0 outbound citations to external docs, specs, or primary sources.';
  } else if (ext.length <= 1 && prose >= 600) {
    status = 'warn';
    score = 76;
    summary = `Only ${ext.length} outbound reference link for a ${prose}-word article.`;
  } else {
    summary = `Links out to ${ext.length} external reference(s) across ${uniqueHosts.length} domain(s).`;
  }

  return {
    id: 'source-citations',
    pillar: 'E-E-A-T & Who/How/Why',
    title: 'Primary Sources & Outbound Citations',
    status,
    score,
    weight: 6,
    summary,
    evidence: uniqueHosts.length
      ? [`External domains cited: ${uniqueHosts.slice(0, 8).join(', ')}`]
      : ['No outbound external links found inside main content.'],
    highlightIds: [],
    whyItMatters:
      'Google\'s E-E-A-T and "How" questions look for clear sourcing and evidence. Uncited claims look like generic LLM regurgitation rather than researched writing.',
    howToHumanize:
      status === 'pass'
        ? 'Good sourcing. Prefer official docs, RFCs, benchmarks, or GitHub repos over secondary roundups.'
        : 'Link key technical claims, APIs, or statistics directly to primary documentation (official docs, changelogs, or reproducible benchmarks).',
    docRef: GOOGLE_DOCS.HELPFUL_EXPERTISE
  };
}

function checkTrustPages(snapshot) {
  const trust = snapshot.trustLinks || [];
  const uniquePaths = Array.from(new Set(trust.map((t) => `${t.text || 'Link'} (${t.href})`)));
  const status = trust.length >= 2 ? 'pass' : trust.length === 1 ? 'warn' : 'warn';
  const score = trust.length >= 2 ? 95 : trust.length === 1 ? 78 : 58;

  return {
    id: 'site-trust-pages',
    pillar: 'E-E-A-T & Who/How/Why',
    title: 'Site Accountability & Trust Links',
    status,
    score,
    weight: 4,
    summary:
      trust.length >= 2
        ? `Found ${trust.length} site trust/accountability links (About, Contact, Privacy, etc.).`
        : 'Few or no visible About / Contact / Editorial policy links found on this page.',
    evidence: uniquePaths.length ? uniquePaths.slice(0, 6) : ['No About, Contact, Author, or Privacy links detected.'],
    highlightIds: [],
    whyItMatters:
      'Search Quality Raters look for who is responsible for a website (SQRG §3.4 / §4.5). Sites lacking About/Contact/Editorial info lose Trust signals.',
    howToHumanize:
      trust.length >= 2
        ? 'Keep your About/Contact links visible in the header or footer across all posts.'
        : 'Add clear footer/header links to an About page (explaining your background and how you review AI-assisted drafts) and a Contact page.',
    docRef: GOOGLE_DOCS.GEN_AI_CONTEXT
  };
}

function checkTitleAndH1(snapshot) {
  const title = snapshot.title || '';
  const h1s = snapshot.allH1s || [];
  const issues = [];
  const highlightIds = [];
  let score = 96;

  if (!title) {
    issues.push('Missing <title> element.');
    score -= 40;
  } else {
    if (title.length < 20) {
      issues.push(`<title> is very short (${title.length} chars).`);
      score -= 15;
    } else if (title.length > 70) {
      issues.push(`<title> may truncate in SERPs (${title.length} chars; ideal ≤ 65).`);
      score -= 10;
    }
    if (/^(home|untitled|post|blog|article)$/i.test(title.trim())) {
      issues.push(`Generic <title> ("${title}").`);
      score -= 25;
    }
  }

  if (h1s.length === 0) {
    issues.push('No visible <h1> heading found.');
    score -= 25;
  } else if (h1s.length > 1) {
    issues.push(`Multiple <h1> elements (${h1s.length}) can obscure the main topic.`);
    score -= 12;
    h1s.forEach((h) => highlightIds.push(h.auditId));
  }

  if (title && h1s.length >= 1) {
    const tTokens = new Set(wordTokens(title).filter((w) => !STOP_WORDS.has(w)));
    const hTokens = wordTokens(h1s[0].text).filter((w) => !STOP_WORDS.has(w));
    const overlap = hTokens.filter((w) => tTokens.has(w)).length;
    if (hTokens.length >= 3 && overlap === 0) {
      issues.push('<title> and <h1> share almost no keywords—verify they describe the same topic.');
      score -= 15;
      highlightIds.push(h1s[0].auditId);
    }
  }

  score = clamp(score);
  const status = score >= 85 ? 'pass' : score >= 60 ? 'warn' : 'fail';

  return {
    id: 'title-h1-alignment',
    pillar: 'Metadata & AI Fact-Check',
    title: '<title> & <h1> Alignment and Fact-Check',
    status,
    score,
    weight: 7,
    summary: issues.length === 0 ? `<title> (${title.length} chars) aligns cleanly with single <h1>.` : issues.join(' '),
    evidence: [
      `<title>: ${title || '(missing)'}`,
      `<h1> count: ${h1s.length}${h1s[0] ? ` — "${h1s[0].text}"` : ''}`
    ],
    highlightIds,
    whyItMatters:
      'Google\'s Oct 2026 generative AI update explicitly requires manually reviewing AI-generated <title> elements, and Title Link guidance warns against vague, repetitive, or mismatched titles/H1s.',
    howToHumanize:
      issues.length === 0
        ? 'Title and H1 match cleanly. Double-check that any numbers, versions, or claims in the title are factually verified in the body.'
        : 'Write a clear, specific <title> under 65 characters that matches your single visible <h1> and avoids clickbait or keyword lists.',
    docRef: GOOGLE_DOCS.TITLE_LINK
  };
}

function checkMetaDescription(snapshot) {
  const desc = snapshot.metaDescription || '';
  const h1 = snapshot.allH1s?.[0]?.text || '';
  let status = 'pass';
  let score = 95;
  let summary = '';

  if (!desc) {
    status = 'fail';
    score = 45;
    summary = 'Missing <meta name="description"> tag.';
  } else if (desc.length < 50) {
    status = 'warn';
    score = 70;
    summary = `Meta description is very short (${desc.length} chars).`;
  } else if (desc.length > 170) {
    status = 'warn';
    score = 80;
    summary = `Meta description is ${desc.length} chars and likely to truncate (~155–160 ideal).`;
  } else if (h1 && desc.toLowerCase() === h1.toLowerCase()) {
    status = 'warn';
    score = 72;
    summary = 'Meta description just duplicates the <h1> verbatim.';
  } else {
    summary = `Unique meta description present (${desc.length} chars).`;
  }

  return {
    id: 'meta-description',
    pillar: 'Metadata & AI Fact-Check',
    title: 'Meta Description Quality & Accuracy',
    status,
    score,
    weight: 5,
    summary,
    evidence: [desc ? `"${desc}"` : 'No meta description tag found.'],
    highlightIds: [],
    whyItMatters:
      'Google requires unique, accurate meta descriptions per page and updated its Oct 2026 AI guidance to warn that unreviewed AI-generated descriptions can hallucinate facts.',
    howToHumanize:
      status === 'pass'
        ? 'Confirm every claim or metric in your meta description actually appears in the visible article.'
        : 'Summarize the specific problem solved and concrete outcome in 120–155 characters of natural prose (not a keyword list).',
    docRef: GOOGLE_DOCS.META_SNIPPET
  };
}

function checkImageAltHygiene(snapshot) {
  const imgs = (snapshot.images || []).filter((img) => !img.decorative);
  const missingAlt = [];
  const genericNames = [];
  const stuffedAlt = [];
  const highlightIds = [];

  for (const img of imgs) {
    if (!img.hasAlt || img.alt === '') {
      missingAlt.push(img.filename || img.src.slice(0, 50) || '(image)');
      highlightIds.push(img.auditId);
    } else {
      const tokens = wordTokens(img.alt);
      if (tokens.length > 18) {
        stuffedAlt.push(`Long alt (${tokens.length} words) on ${img.filename}`);
        highlightIds.push(img.auditId);
      }
    }
    if (img.filename && GENERIC_FILENAME_REGEX.test(img.filename)) {
      genericNames.push(img.filename);
    }
  }

  let status = 'pass';
  let score = 96;
  const issues = [];

  if (imgs.length === 0) {
    status = 'info';
    score = 88;
    return {
      id: 'image-alt-hygiene',
      pillar: 'Metadata & AI Fact-Check',
      title: 'Image Alt Text & Descriptive Filenames',
      status,
      score,
      weight: 5,
      summary: 'No informative <img> elements inside main content (adding an original diagram or screenshot can boost Experience signals).',
      evidence: ['0 non-decorative <img> elements in main container.'],
      highlightIds: [],
      whyItMatters:
        'Google Image SEO and Oct 2026 AI rules require descriptive, fact-checked alt text and meaningful filenames—and original screenshots/diagrams strengthen E-E-A-T.',
      howToHumanize:
        'Consider adding an original architecture diagram, annotated screenshot, or chart with descriptive filename and accurate alt text.',
      docRef: GOOGLE_DOCS.IMAGE_ALT
    };
  }

  if (missingAlt.length > 0) {
    issues.push(`${missingAlt.length} image(s) missing descriptive alt text`);
    score -= Math.min(40, missingAlt.length * 15);
  }
  if (stuffedAlt.length > 0) {
    issues.push(`${stuffedAlt.length} overly long/stuffed alt attribute(s)`);
    score -= 15;
  }
  if (genericNames.length > 0) {
    issues.push(`${genericNames.length} generic filename(s) (${genericNames.slice(0, 3).join(', ')})`);
    score -= 10;
  }

  score = clamp(score);
  if (score < 60) status = 'fail';
  else if (score < 88) status = 'warn';

  return {
    id: 'image-alt-hygiene',
    pillar: 'Metadata & AI Fact-Check',
    title: 'Image Alt Text & Descriptive Filenames',
    status,
    score,
    weight: 5,
    summary:
      issues.length === 0
        ? `All ${imgs.length} content image(s) have descriptive alt text and clean filenames.`
        : issues.join('; '),
    evidence: [
      `Content images inspected: ${imgs.length}`,
      ...(missingAlt.length ? [`Missing alt: ${missingAlt.slice(0, 5).join(', ')}`] : []),
      ...(genericNames.length ? [`Generic filenames: ${genericNames.slice(0, 5).join(', ')}`] : []),
      ...stuffedAlt.slice(0, 3)
    ],
    highlightIds,
    whyItMatters:
      'Google explicitly warns against missing alt attributes, generic camera filenames, and keyword-stuffed or unverified AI-generated alt text.',
    howToHumanize:
      issues.length === 0
        ? 'Alt attributes look clean—just confirm any AI-generated alt text accurately describes what the image shows.'
        : 'Click "Highlight on page" to locate affected images, then describe what each image literally depicts in context (1 short sentence).',
    docRef: GOOGLE_DOCS.IMAGE_ALT
  };
}

function checkStructuredDataMatch(snapshot, pageType) {
  const blocks = snapshot.jsonLdBlocks || [];
  const parseErrors = blocks.filter((b) => !b.ok);
  const items = flattenJsonLd(blocks);

  if (blocks.length === 0) {
    const status = pageType === 'article' ? 'warn' : 'info';
    return {
      id: 'structured-data-match',
      pillar: 'Metadata & AI Fact-Check',
      title: 'JSON-LD Structured Data & Visible Content Match',
      status,
      score: pageType === 'article' ? 68 : 85,
      weight: 6,
      summary: 'No JSON-LD structured data detected on this page.',
      evidence: ['No <script type="application/ld+json"> blocks found.'],
      highlightIds: [],
      whyItMatters:
        'JSON-LD helps Google unambiguously identify article headlines, authors, and dates—provided every marked-up field matches visible page content.',
      howToHumanize:
        'Add BlogPosting/Article JSON-LD containing headline, datePublished, dateModified, and author (Person), ensuring every value is visibly reflected on the page.',
      docRef: GOOGLE_DOCS.STRUCTURED_DATA_POLICIES
    };
  }

  if (parseErrors.length > 0) {
    return {
      id: 'structured-data-match',
      pillar: 'Metadata & AI Fact-Check',
      title: 'JSON-LD Structured Data & Visible Content Match',
      status: 'fail',
      score: 35,
      weight: 6,
      summary: `Found ${parseErrors.length} invalid JSON-LD block(s) with syntax errors.`,
      evidence: parseErrors.map((e) => `JSON parse error: ${e.error}`),
      highlightIds: [],
      whyItMatters: 'Malformed JSON-LD prevents Google from parsing your article, author, or date metadata.',
      howToHumanize: 'Fix the JSON syntax error and validate your page in Google\'s Rich Results Test.',
      docRef: GOOGLE_DOCS.STRUCTURED_DATA_POLICIES
    };
  }

  const visibleText = [
    snapshot.title,
    ...(snapshot.allH1s || []).map((h) => h.text),
    ...(snapshot.paragraphs || []).slice(0, 5).map((p) => p.text),
    ...(snapshot.authorElements || [])
  ]
    .join(' ')
    .toLowerCase();

  const mismatches = [];
  const schemaTypes = [];
  for (const item of items) {
    const t = Array.isArray(item['@type']) ? item['@type'].join(', ') : item['@type'];
    schemaTypes.push(t);
    if (item.headline) {
      const words = wordTokens(String(item.headline)).filter((w) => !STOP_WORDS.has(w));
      const matched = words.filter((w) => visibleText.includes(w)).length;
      if (words.length >= 3 && matched === 0) {
        mismatches.push(`Schema headline ("${String(item.headline).slice(0, 60)}") not matched in visible heading/title.`);
      }
    }
  }

  const status = mismatches.length > 0 ? 'warn' : 'pass';
  const score = mismatches.length > 0 ? 70 : 96;

  return {
    id: 'structured-data-match',
    pillar: 'Metadata & AI Fact-Check',
    title: 'JSON-LD Structured Data & Visible Content Match',
    status,
    score,
    weight: 6,
    summary:
      mismatches.length === 0
        ? `Valid JSON-LD (${schemaTypes.join(', ')}) consistent with visible page content.`
        : mismatches.join(' '),
    evidence: [`Detected schema types: ${schemaTypes.join(', ')}`, ...mismatches],
    highlightIds: [],
    whyItMatters:
      'Google\'s General Structured Data Guidelines forbid marking up hidden or contradictory claims—and Oct 2026 rules require fact-checking AI-generated schema.',
    howToHumanize:
      mismatches.length === 0
        ? 'Your structured data parses cleanly and matches visible content.'
        : 'Ensure your JSON-LD headline, author name, and dates match what a human visitor actually sees on the page.',
    docRef: GOOGLE_DOCS.STRUCTURED_DATA_POLICIES
  };
}

function checkCanonicalAndIndexability(snapshot) {
  const canonicals = snapshot.canonicals || [];
  const robots = snapshot.robotsDirectives || [];
  const hasNoindex = robots.some((r) => /\bnoindex\b/i.test(r.content));
  const issues = [];
  let score = 98;

  if (hasNoindex) {
    issues.push('Page has a "noindex" robots directive—Google will exclude it from Search.');
    score -= 40;
  }
  if (canonicals.length === 0) {
    issues.push('Missing <link rel="canonical"> tag.');
    score -= 18;
  } else if (canonicals.length > 1) {
    issues.push(`Multiple canonical tags (${canonicals.length}) detected—can send conflicting signals.`);
    score -= 22;
  } else {
    const c = canonicals[0];
    if (c.includes('#')) {
      issues.push('Canonical URL contains a "#" fragment (not supported by Google).');
      score -= 20;
    }
    try {
      const cu = new URL(c, snapshot.url);
      const cur = new URL(snapshot.url);
      if (cu.origin !== cur.origin || cu.pathname.replace(/\/+$/, '') !== cur.pathname.replace(/\/+$/, '')) {
        issues.push(`Canonical points to a different URL (${cu.href}). Confirm this duplicate consolidation is intentional.`);
        score -= 10;
      }
    } catch {
      issues.push(`Canonical URL appears malformed: "${c}".`);
      score -= 20;
    }
  }

  score = clamp(score);
  const status = score >= 85 ? 'pass' : score >= 60 ? 'warn' : 'fail';

  return {
    id: 'canonical-indexability',
    pillar: 'Technical & Anti-Spam',
    title: 'Canonical URL & Indexability Signals',
    status,
    score,
    weight: 6,
    summary: issues.length === 0 ? `Clean self-referencing canonical (${canonicals[0]}) and indexable status.` : issues.join(' '),
    evidence: [
      `Canonical(s): ${canonicals.length ? canonicals.join(', ') : 'None'}`,
      `Robots meta: ${robots.length ? robots.map((r) => `${r.name}: ${r.content}`).join(' | ') : 'Default (index, follow)'}`
    ],
    highlightIds: [],
    whyItMatters:
      'Without a clean self-referencing rel="canonical", duplicate URLs (parameters, trailing slashes, syndication) dilute ranking signals.',
    howToHumanize:
      issues.length === 0
        ? 'Canonical and robots signals look solid.'
        : 'Use a single clean HTTPS self-referencing <link rel="canonical"> without URL fragments, and verify no accidental noindex tag is left from staging.',
    docRef: GOOGLE_DOCS.CANONICAL_URLS
  };
}

function checkKeywordAndHiddenSpam(snapshot) {
  const fullProse = (snapshot.paragraphs || []).map((p) => p.text).join(' ');
  const tokens = wordTokens(fullProse).filter((w) => w.length >= 4 && !STOP_WORDS.has(w));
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

  const issues = [];
  const highlightIds = hidden.map((h) => h.auditId);
  let score = 98;

  if (hidden.length > 0) {
    issues.push(`${hidden.length} suspicious hidden-text element(s) in main content`);
    score -= 45;
  }
  if (topDensity > 6.5 && topCount >= 12) {
    issues.push(`Potential keyword stuffing: "${topWord}" accounts for ${topDensity.toFixed(1)}% of non-stop prose words (${topCount}×)`);
    score -= 30;
  }

  score = clamp(score);
  const status = score >= 85 ? 'pass' : score >= 60 ? 'warn' : 'fail';

  return {
    id: 'keyword-hidden-spam',
    pillar: 'Technical & Anti-Spam',
    title: 'Keyword Stuffing & Hidden Text Check',
    status,
    score,
    weight: 7,
    summary:
      issues.length === 0
        ? `No hidden text or unnatural keyword stuffing detected (max keyword share: ${topWord ? `"${topWord}" at ${topDensity.toFixed(1)}%` : 'n/a'}).`
        : issues.join('; '),
    evidence: [
      topWord ? `Most frequent content word: "${topWord}" (${topCount} occurrences, ${topDensity.toFixed(1)}% of content words)` : 'Too little prose for density check',
      ...hidden.map((h) => `Hidden text (${h.reason}): "${h.preview}..."`)
    ],
    highlightIds,
    whyItMatters:
      'Google\'s Spam Policies strictly prohibit repeating target keywords unnaturally or hiding text from human visitors to manipulate rankings.',
    howToHumanize:
      issues.length === 0
        ? 'Keyword usage feels natural—keep writing for humans rather than targeting exact-match keyword percentages.'
        : 'Replace repetitive keyword mentions with natural pronouns/synonyms, and remove any non-accessible hidden text blocks.',
    docRef: hidden.length > 0 ? GOOGLE_DOCS.SPAM_HIDDEN_TEXT : GOOGLE_DOCS.SPAM_KEYWORD_STUFFING
  };
}

function checkCoreWebVitalsAndExperience(snapshot) {
  const perf = snapshot.perfMetrics || null;
  const imgs = snapshot.images || [];
  const blockingScripts = snapshot.blockingHeadScripts || [];

  const noDimImgs = imgs.filter((img) => img.hasDimensions === false || (img.hasDimensions === undefined && !img.width && !img.height));
  const lazyHeroImgs = imgs.filter((img) => img.aboveFold && img.loading === 'lazy');
  const highlightIds = Array.from(
    new Set([...noDimImgs.map((i) => i.auditId), ...lazyHeroImgs.map((i) => i.auditId)].filter(Boolean))
  );

  const issues = [];
  let score = 96;

  if (perf?.lcpMs !== null && perf?.lcpMs !== undefined) {
    if (perf.lcpMs > 4000) {
      issues.push(`Slow observed LCP (${(perf.lcpMs / 1000).toFixed(2)}s; good ≤ 2.5s)`);
      score -= 28;
    } else if (perf.lcpMs > 2500) {
      issues.push(`LCP needs improvement (${(perf.lcpMs / 1000).toFixed(2)}s; good ≤ 2.5s)`);
      score -= 14;
    }
  }

  if (perf?.cls !== null && perf?.cls !== undefined) {
    if (perf.cls > 0.25) {
      issues.push(`High observed CLS (${perf.cls}; good ≤ 0.1)`);
      score -= 28;
    } else if (perf.cls > 0.1) {
      issues.push(`CLS needs improvement (${perf.cls}; good ≤ 0.1)`);
      score -= 14;
    }
  }

  if (perf?.ttfbMs !== null && perf?.ttfbMs !== undefined && perf.ttfbMs > 800) {
    issues.push(`High TTFB (${perf.ttfbMs}ms; aim ≤ 800ms)`);
    score -= 10;
  }

  if (noDimImgs.length > 0) {
    issues.push(`${noDimImgs.length} image(s) missing width/height or aspect-ratio (CLS risk)`);
    score -= Math.min(18, noDimImgs.length * 6);
  }
  if (lazyHeroImgs.length > 0) {
    issues.push(`${lazyHeroImgs.length} above-the-fold image(s) use loading="lazy" (delays LCP)`);
    score -= 12;
  }
  if (blockingScripts.length > 0) {
    issues.push(`${blockingScripts.length} render-blocking <script> in <head> without async/defer`);
    score -= Math.min(15, blockingScripts.length * 5);
  }

  score = clamp(score);
  const status = score >= 85 ? 'pass' : score >= 62 ? 'warn' : 'fail';

  const evidence = [];
  if (perf) {
    evidence.push(
      `Observed LCP: ${perf.lcpMs !== null && perf.lcpMs !== undefined ? `${(perf.lcpMs / 1000).toFixed(2)}s` : 'not reported'} · CLS: ${perf.cls ?? 'n/a'} · TTFB: ${perf.ttfbMs !== null && perf.ttfbMs !== undefined ? `${perf.ttfbMs}ms` : 'n/a'}`
    );
  } else {
    evidence.push('Static HTML mode (live LCP/CLS unavailable outside browser tab)');
  }
  if (noDimImgs.length > 0) {
    evidence.push(`Missing dimensions: ${noDimImgs.slice(0, 4).map((i) => i.filename || 'image').join(', ')}`);
  }
  if (lazyHeroImgs.length > 0) {
    evidence.push(`Lazy-loaded hero images: ${lazyHeroImgs.slice(0, 3).map((i) => i.filename || 'image').join(', ')}`);
  }
  if (blockingScripts.length > 0) {
    evidence.push(`Blocking head scripts: ${blockingScripts.slice(0, 3).join(', ')}`);
  }

  return {
    id: 'cwv-page-experience',
    pillar: 'Technical & Anti-Spam',
    title: 'Core Web Vitals & Page Experience',
    status,
    score,
    weight: perf ? 8 : 4,
    summary:
      issues.length === 0
        ? `Page experience looks healthy${perf?.lcpMs ? ` (LCP ${(perf.lcpMs / 1000).toFixed(2)}s, CLS ${perf.cls})` : ''}.`
        : issues.join('; '),
    evidence,
    highlightIds,
    whyItMatters:
      'Google evaluates Core Web Vitals (LCP ≤ 2.5s, INP ≤ 200ms, CLS ≤ 0.1) as part of Page Experience—slow hero images or layout shifts hurt both user satisfaction and search competitiveness.',
    howToHumanize:
      issues.length === 0
        ? 'No layout-shift or blocking-script risks detected in the DOM.'
        : 'Add explicit width/height (or CSS aspect-ratio) to every <img>, remove loading="lazy" from above-the-fold hero images (use fetchpriority="high" instead), and defer non-critical <head> scripts.',
    docRef: GOOGLE_DOCS.CORE_WEB_VITALS
  };
}

export function auditPageSnapshot(snapshot) {
  const pageType = inferPageType(snapshot);

  const checks = [
    checkContentDepth(snapshot, pageType),
    checkAiClicheDensity(snapshot),
    checkHumanReadability(snapshot, pageType),
    checkInformationGain(snapshot, pageType),
    checkTemplateRepetition(snapshot),
    checkAuthorIdentity(snapshot, pageType),
    checkDatesTransparency(snapshot, pageType),
    checkSourceCitations(snapshot, pageType),
    checkTrustPages(snapshot),
    checkTitleAndH1(snapshot),
    checkMetaDescription(snapshot),
    checkImageAltHygiene(snapshot),
    checkStructuredDataMatch(snapshot, pageType),
    checkCanonicalAndIndexability(snapshot),
    checkKeywordAndHiddenSpam(snapshot),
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
  const warnCount = checks.filter((c) => c.status === 'warn').length;
  const passCount = checks.filter((c) => c.status === 'pass').length;

  // Prevent misleadingly high numeric scores when multiple core checks fail simultaneously
  if (failCount >= 5) overallScore = Math.min(overallScore, 52);
  else if (failCount >= 4) overallScore = Math.min(overallScore, 58);
  else if (failCount >= 3) overallScore = Math.min(overallScore, 61);

  let riskLevel = 'low';
  let riskLabel = 'Low Derank Risk';
  let riskSummary =
    'Page aligns well with Google\'s people-first, E-E-A-T, and metadata standards. Keep human verification in place.';

  if (overallScore < 62 || failCount >= 3) {
    riskLevel = 'high';
    riskLabel = 'High Derank Risk';
    riskSummary =
      'Multiple signals align with Google\'s low-effort, AI-slop, or metadata spam flags. Address failed checks before expecting stable rankings.';
  } else if (overallScore < 82 || failCount >= 1 || warnCount >= 4) {
    riskLevel = 'medium';
    riskLabel = 'Needs Human Polish';
    riskSummary =
      'Solid base, but several quality, E-E-A-T, or human-readability signals can be strengthened to avoid core/spam update volatility.';
  }

  return {
    url: snapshot.url,
    origin: snapshot.origin,
    pageType,
    overallScore,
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
      cls: snapshot.perfMetrics?.cls ?? null,
      ttfbMs: snapshot.perfMetrics?.ttfbMs ?? null
    },
    checks,
    capturedAt: snapshot.capturedAt
  };
}

const TONE_INSTRUCTIONS = {
  technical: 'Target audience: software engineers / senior developers. Be direct, concrete, and code-grounded.',
  tutorial: 'Target audience: learners following step-by-step guidance. Keep explanations crisp, sequential, and practical.',
  general: 'Target audience: general web readers. Keep jargon light, define terms clearly, and lead with key takeaways.'
};

/**
 * Builds a structured, copy-ready LLM prompt targeting specific flagged issues
 * from the audit so a writer can generate a humanized, Google-compliant revision.
 */
export function buildEnhancementPrompt(audit, snapshot = null, options = {}) {
  const {
    checkIds = null,
    includeContent = true,
    maxContentChars = 6000,
    audienceTone = 'technical'
  } = options;

  let targetChecks = (audit?.checks || []).filter((c) => {
    if (Array.isArray(checkIds) && checkIds.length > 0) {
      return checkIds.includes(c.id);
    }
    return c.status === 'fail' || c.status === 'warn';
  });

  const order = { fail: 0, warn: 1, info: 2, pass: 3 };
  targetChecks = [...targetChecks].sort((a, b) => (order[a.status] ?? 9) - (order[b.status] ?? 9));

  const toneNote = TONE_INSTRUCTIONS[audienceTone] || TONE_INSTRUCTIONS.technical;

  const lines = [
    'You are an expert technical editor and SEO quality reviewer.',
    'Help me revise and improve the webpage below so it is clearly human-readable, people-first, and aligned with Google Search Central & Search Quality Rater Guidelines (including the Oct–Nov 2026 updates on AI content, metadata accuracy, and E-E-A-T).',
    toneNote,
    '',
    '## Page Overview',
    `- URL: ${audit.url}`,
    `- Page Type: ${audit.pageType}`,
    `- Current Quality Alignment Score: ${audit.overallScore}/100 (${audit.riskLabel})`,
    snapshot?.title ? `- Current <title>: ${snapshot.title}` : null,
    snapshot?.metaDescription ? `- Current Meta Description: ${snapshot.metaDescription}` : null,
    '',
    '## Non-Negotiable Editing Rules (Google Guidelines)',
    '1. Do NOT invent fake personal experiences, benchmarks, citations, or author credentials. Wherever first-hand proof, metrics, or bio details are missing, insert an explicit `[AUTHOR_TODO: ...]` placeholder for me to fill in with real facts.',
    '2. Preserve technical accuracy, code meaning, and my original voice—do not pad word count or add generic LLM transitions ("in today\'s fast-paced world", "delve into", "unlock the power", "tapestry").',
    '3. Keep paragraphs scannable (2–4 lines), vary sentence length naturally, and align <title>, <h1>, meta description, alt text, and JSON-LD strictly with visible facts.',
    ''
  ].filter((line) => line !== null);

  if (targetChecks.length === 0) {
    lines.push('## Flagged Issues');
    lines.push('No fail or warn issues were detected on this page. Perform a light editorial polish to sharpen clarity, tighten intros, and confirm every fact and metadata field is verified.');
    lines.push('');
  } else {
    lines.push(`## Dedicated Issues to Fix (${targetChecks.length})`);
    targetChecks.forEach((check, idx) => {
      const statusLabel = (check.status || 'info').toUpperCase();
      const scoreLabel = check.score ?? '--';
      const fixText = check.howToHumanize || check.recommendation || '';
      lines.push('');
      lines.push(`### ${idx + 1}. [${statusLabel}] ${check.title} (${scoreLabel}/100)`);
      lines.push(`- Problem detected: ${check.summary}`);
      if (check.evidence?.length) {
        lines.push('- Specific evidence from the page:');
        for (const ev of check.evidence) {
          lines.push(`  - ${ev}`);
        }
      }
      if (fixText) {
        lines.push(`- Required improvement: ${fixText}`);
      }
      if (check.docRef) {
        lines.push(`- Google rule (${check.docRef.docTitle} — ${check.docRef.section}): "${check.docRef.quote}"`);
        lines.push(`- Official reference: ${check.docRef.url}`);
      }
    });
    lines.push('');
  }

  if (includeContent && snapshot) {
    const headingsText = (snapshot.headings || [])
      .map((h) => `${h.tag.toUpperCase()}: ${h.text}`)
      .join('\n');
    const proseText = (snapshot.paragraphs || [])
      .map((p) => p.text)
      .join('\n\n');

    let combined = '';
    if (headingsText) combined += `Headings:\n${headingsText}\n\n`;
    if (proseText) combined += `Main Prose:\n${proseText}`;
    combined = combined.trim();

    if (combined) {
      const truncated = combined.length > maxContentChars;
      const bodySlice = truncated ? `${combined.slice(0, maxContentChars)}\n\n[...truncated for prompt length...]` : combined;
      lines.push('## Extracted Page Content');
      lines.push('```text');
      lines.push(bodySlice);
      lines.push('```');
      lines.push('');
    }
  }

  lines.push('## Requested Output');
  lines.push('1. Provide concrete, drop-in rewrites for every flagged paragraph, heading, <title>, meta description, or image alt text.');
  lines.push('2. List `[AUTHOR_TODO]` items where only I can supply genuine first-hand experience, screenshots, or primary citations.');
  lines.push('3. Briefly explain how each change improves human readability and resolves the corresponding Google Search guideline.');

  return lines.join('\n');
}

/**
 * Computes before/after diff between a prior saved audit entry and the latest audit.
 */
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
  return {
    previousScore: previousEntry.overallScore,
    currentScore: currentAudit.overallScore,
    scoreDelta: currentAudit.overallScore - previousEntry.overallScore,
    previousAt: previousEntry.capturedAt,
    resolvedTitles: resolvedIds.map((id) => titleById.get(id) || id),
    newIssueTitles: newIssueIds.map((id) => titleById.get(id) || id)
  };
}
