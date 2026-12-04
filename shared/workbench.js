/**
 * Blog & Website Improvement Workbench.
 *
 * Pure, deterministic helpers for:
 *  1. Live Google SERP pixel-width estimation & truncation preview
 *  2. Instant (<5ms) Draft Overrides & Markdown/Prose Re-Scoring (SEO + Human Voice)
 *  3. Auto-measured <img width="..." height="..." alt="..."> fix snippets (skipping fill images)
 *  4. Validated HTML <head> & BlogPosting / ProfilePage JSON-LD generator (zero hallucination)
 */

import { auditPageSnapshot, inferPageType, resolveJsonLdGraph } from './audit-engine.js';
import { escapeHtmlAttr, escapeJsonForHtmlScript } from './url-safety.js';

const NARROW_CHARS = new Set(['i', 'l', 'j', 'I', '1', '.', ',', ':', ';', '|', '!', "'", '’', '`', ' ']);
const WIDE_CHARS = new Set(['M', 'W', '@', '#', '%', '&', '\u2014', '\u2013', 'm', 'w']);

/**
 * Estimates 19px Google SERP title pixel width (limit ~600px) and
 * 14px Google SERP snippet pixel width (limit ~920px across ~2 lines).
 */
export function estimatePixelWidth(text, fontScale = 1) {
  let px = 0;
  for (const ch of text || '') {
    if (NARROW_CHARS.has(ch)) px += 4.3 * fontScale;
    else if (WIDE_CHARS.has(ch)) px += 12.8 * fontScale;
    else if (ch >= 'A' && ch <= 'Z') px += 10.4 * fontScale;
    else px += 8.6 * fontScale;
  }
  return Math.round(px);
}

function truncateToPixels(text, maxPx, fontScale = 1) {
  const clean = (text || '').trim();
  if (!clean) return '';
  if (estimatePixelWidth(clean, fontScale) <= maxPx) return clean;

  let out = '';
  for (const word of clean.split(/\s+/)) {
    const next = out ? `${out} ${word}` : word;
    if (estimatePixelWidth(`${next}...`, fontScale) > maxPx) break;
    out = next;
  }
  return out ? `${out}...` : `${clean.slice(0, 42)}...`;
}

export function estimateSerpMetrics({ title = '', metaDescription = '', url = 'https://example.com/' } = {}) {
  const cleanTitle = title.trim();
  const cleanDesc = metaDescription.trim();

  const titlePx = estimatePixelWidth(cleanTitle, 1);
  const descPx = estimatePixelWidth(cleanDesc, 0.74);

  const TITLE_MAX_PX = 600;
  const DESC_MAX_PX = 920;

  let breadcrumb = url;
  try {
    const u = new URL(url);
    const parts = u.pathname.split('/').filter(Boolean);
    breadcrumb = parts.length ? `${u.hostname} › ${parts.join(' › ')}` : u.hostname;
  } catch {
    // Keep raw URL
  }

  let titleStatus = 'pass';
  if (!cleanTitle || cleanTitle.length < 18) titleStatus = 'warn';
  else if (titlePx > TITLE_MAX_PX || cleanTitle.length > 70) titleStatus = 'warn';

  let descStatus = 'pass';
  if (!cleanDesc) descStatus = 'fail';
  else if (cleanDesc.length < 50 || descPx > DESC_MAX_PX || cleanDesc.length > 165) descStatus = 'warn';

  return {
    breadcrumb,
    titleChars: cleanTitle.length,
    titlePx,
    titleMaxPx: TITLE_MAX_PX,
    titleTruncates: titlePx > TITLE_MAX_PX,
    titlePreview: truncateToPixels(cleanTitle || '(Untitled page)', TITLE_MAX_PX, 1),
    titleStatus,
    descChars: cleanDesc.length,
    descPx,
    descMaxPx: DESC_MAX_PX,
    descTruncates: descPx > DESC_MAX_PX || cleanDesc.length > 165,
    descPreview: truncateToPixels(
      cleanDesc || 'No meta description set. Google will synthesize a snippet from body text.',
      DESC_MAX_PX,
      0.74
    ),
    descStatus
  };
}

/**
 * Parses Markdown or plain prose pasted into the Workbench Draft Editor into
 * snapshot-compatible headings, paragraphs, code blocks, tables, and links.
 */
export function parseDraftMarkdown(markdownText, originUrl = 'https://example.com/post/draft') {
  const raw = (markdownText || '').replace(/\r\n/g, '\n');
  let codeBlockCount = 0;
  let mainCodeWords = 0;

  const withoutFences = raw.replace(/```[^\n]*\n([\s\S]*?)```/g, (_, code) => {
    codeBlockCount += 1;
    const wc = code.trim() ? code.trim().split(/\s+/).filter(Boolean).length : 0;
    mainCodeWords += wc;
    return '\n__CODE_FENCE_SENTINEL__\n';
  });

  let originHost = 'example.com';
  try {
    originHost = new URL(originUrl).hostname;
  } catch {
    // Keep default host
  }

  const externalMainLinks = [];
  let internalMainLinks = 0;
  for (const m of withoutFences.matchAll(/(?<!!)\[([^\]]+)\]\((https?:\/\/[^)\s]+)\)/g)) {
    try {
      const u = new URL(m[2]);
      if (u.hostname === originHost) internalMainLinks += 1;
      else externalMainLinks.push({ host: u.hostname, href: u.href, text: m[1].slice(0, 80), rel: '' });
    } catch {
      // Ignore invalid link
    }
  }

  const lines = withoutFences.split('\n');
  const headings = [];
  const allH1s = [];
  const paragraphs = [];
  let tableCount = 0;
  let inTable = false;
  let idx = 1;
  let paraBuffer = [];

  const flushPara = (precedesCode = false) => {
    if (!paraBuffer.length) return;
    const text = paraBuffer
      .join(' ')
      .replace(/!\[[^\]]*\]\([^)]+\)/g, '')
      .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
      .replace(/[*_`~]/g, '')
      .replace(/\s+/g, ' ')
      .trim();
    paraBuffer = [];
    const wc = text ? text.split(/\s+/).filter(Boolean).length : 0;
    if (wc >= 4) {
      paragraphs.push({
        auditId: `draft-p-${idx++}`,
        tag: 'p',
        text,
        wordCount: wc,
        precedesCode
      });
    }
  };

  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line) {
      flushPara(false);
      inTable = false;
      continue;
    }
    if (line === '__CODE_FENCE_SENTINEL__') {
      flushPara(true);
      inTable = false;
      continue;
    }
    if (line.startsWith('|') && line.endsWith('|')) {
      flushPara(false);
      if (!inTable) {
        tableCount += 1;
        inTable = true;
      }
      continue;
    }
    inTable = false;

    const hMatch = line.match(/^(#{1,4})\s+(.+)$/);
    if (hMatch) {
      flushPara(false);
      const level = hMatch[1].length;
      const text = hMatch[2].replace(/[*_`]/g, '').trim();
      const tag = `h${level}`;
      const id = `draft-h-${idx++}`;
      headings.push({ tag, auditId: id, text });
      if (level === 1) allH1s.push({ auditId: id, text });
      continue;
    }

    const bulletMatch = line.match(/^(?:[-*+]|\d+\.)\s+(.+)$/);
    if (bulletMatch) {
      flushPara(false);
      const text = bulletMatch[1]
        .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
        .replace(/[*_`]/g, '')
        .trim();
      const wc = text ? text.split(/\s+/).filter(Boolean).length : 0;
      if (wc >= 4) {
        paragraphs.push({ auditId: `draft-li-${idx++}`, tag: 'li', text, wordCount: wc, precedesCode: false });
      }
      continue;
    }

    paraBuffer.push(line);
  }
  flushPara(false);

  const mainProseWords = paragraphs.reduce((acc, p) => acc + p.wordCount, 0);
  return {
    allH1s,
    headings,
    paragraphs,
    codeBlockCount,
    mainCodeWords,
    tableCount,
    externalMainLinks,
    internalMainLinks,
    mainProseWords
  };
}

/**
 * Applies live Workbench edits (title, meta description, H1, canonical, and optional
 * Markdown/prose draft) over the current page snapshot and re-scores in <5ms.
 */
export function reScoreDraft(baseSnapshot, overrides = {}, auditOptions = {}) {
  const base = baseSnapshot || {
    url: 'https://example.com/post/draft',
    origin: 'https://example.com',
    pathname: '/post/draft',
    lang: 'en',
    title: '',
    metaDescription: '',
    authorMeta: '',
    viewportMeta: 'width=device-width, initial-scale=1',
    openGraph: {},
    robotsDirectives: [],
    canonicals: ['https://example.com/post/draft'],
    hreflangLinks: [],
    feedLinks: [],
    jsonLdBlocks: [],
    mainContainerTag: 'article',
    allH1s: [],
    headings: [],
    paragraphs: [],
    codeBlockCount: 0,
    mainCodeWords: 0,
    tableCount: 0,
    blockquoteCount: 0,
    figureCount: 0,
    images: [],
    internalMainLinks: 0,
    internalMainLinkUrls: [],
    externalMainLinks: [],
    trustLinks: [
      { href: 'https://example.com/about', text: 'About' },
      { href: 'https://example.com/privacy', text: 'Privacy' }
    ],
    linkSpamFindings: [],
    authorElements: [],
    timeElements: [],
    visibleHeaderDates: [],
    hiddenTextCandidates: [],
    promptInjectionHits: [],
    blockingHeadScripts: [],
    mixedContentUrls: [],
    httpHeaders: null,
    perfMetrics: null,
    totalBodyWords: 0,
    mainProseWords: 0,
    capturedAt: new Date().toISOString()
  };

  const baselineAudit = baseSnapshot ? auditPageSnapshot(baseSnapshot, auditOptions) : null;

  const next = structuredClone(base);
  if (typeof overrides.title === 'string') next.title = overrides.title.trim();
  if (typeof overrides.metaDescription === 'string') next.metaDescription = overrides.metaDescription.trim();
  if (typeof overrides.canonical === 'string' && overrides.canonical.trim()) {
    next.canonicals = [overrides.canonical.trim()];
  }

  if (typeof overrides.draftBody === 'string' && overrides.draftBody.trim()) {
    const parsed = parseDraftMarkdown(overrides.draftBody, next.url);
    next.paragraphs = parsed.paragraphs;
    next.mainProseWords = parsed.mainProseWords;
    next.totalBodyWords = Math.max(parsed.mainProseWords + parsed.mainCodeWords, parsed.mainProseWords);
    next.codeBlockCount = parsed.codeBlockCount;
    next.mainCodeWords = parsed.mainCodeWords;
    next.tableCount = parsed.tableCount;
    if (parsed.headings.length > 0) next.headings = parsed.headings;
    if (parsed.allH1s.length > 0) next.allH1s = parsed.allH1s;
    if (parsed.externalMainLinks.length > 0) next.externalMainLinks = parsed.externalMainLinks;
    if (parsed.internalMainLinks > 0) next.internalMainLinks = parsed.internalMainLinks;
  }

  if (typeof overrides.h1 === 'string' && overrides.h1.trim()) {
    const h1Val = overrides.h1.trim();
    next.allH1s = [{ auditId: 'draft-h1-override', text: h1Val }];
    const nonH1 = (next.headings || []).filter((h) => h.tag !== 'h1');
    next.headings = [{ tag: 'h1', auditId: 'draft-h1-override', text: h1Val }, ...nonH1];
  }

  // Keep JSON-LD headline synced (including inside @graph) when testing headline/title changes
  if (next.jsonLdBlocks?.length && (overrides.h1 || overrides.title)) {
    const targetHeadline = (overrides.h1 || overrides.title || '').trim();
    const syncHeadline = (node) => {
      if (!node || typeof node !== 'object') return;
      if (Array.isArray(node)) {
        node.forEach(syncHeadline);
        return;
      }
      if ('headline' in node && targetHeadline) {
        node.headline = targetHeadline;
      }
      if (Array.isArray(node['@graph'])) {
        node['@graph'].forEach(syncHeadline);
      }
    };
    for (const block of next.jsonLdBlocks) {
      if (block.ok && block.data) syncHeadline(block.data);
    }
  }

  const draftAudit = auditPageSnapshot(next, auditOptions);
  const serp = estimateSerpMetrics({
    title: next.title,
    metaDescription: next.metaDescription,
    url: next.canonicals?.[0] || next.url
  });

  return {
    audit: draftAudit,
    serp,
    seoDelta: baselineAudit ? draftAudit.overallScore - baselineAudit.overallScore : 0,
    voiceDelta: baselineAudit ? draftAudit.voiceScore - baselineAudit.voiceScore : 0
  };
}

/**
 * Generates copy-ready <img> tags for content images missing descriptive alt text
 * or missing width/height dimensions (never adding width/height to fill-mode images).
 */
export function buildImageFixSnippets(snapshot) {
  const imgs = (snapshot?.images || []).filter((img) => !img.decorative);
  const fixes = [];

  for (const img of imgs) {
    const missingAlt = !img.hasAlt || !img.alt || img.altPlaceholder;
    const missingDims = !img.isFillMode && !img.hasDimensions;
    if (!missingAlt && !missingDims) continue;

    const w = img.naturalWidth || img.width || 0;
    const h = img.naturalHeight || img.height || 0;
    const cleanAlt = missingAlt ? '[AUTHOR_TODO: describe what this diagram/screenshot shows]' : img.alt;

    const attrs = [`src="${escapeHtmlAttr(img.src)}"`];
    attrs.push(`alt="${escapeHtmlAttr(cleanAlt)}"`);
    if (img.isFillMode) {
      attrs.push('fill');
    } else if (w > 0 && h > 0) {
      attrs.push(`width="${w}"`, `height="${h}"`);
    } else {
      attrs.push('width="[TODO_W]"', 'height="[TODO_H]"');
    }
    if (!img.aboveFold) {
      attrs.push('loading="lazy"', 'decoding="async"');
    } else {
      attrs.push('fetchpriority="high"');
    }

    const reasons = [];
    if (!img.hasAlt || !img.alt) reasons.push('Empty alt=""');
    else if (img.altPlaceholder) reasons.push(`Placeholder alt="${img.alt}"`);
    if (missingDims) reasons.push(w && h ? `Missing dims (measured ${w}×${h})` : 'Missing width/height');

    fixes.push({
      auditId: img.auditId,
      filename: img.filename || img.src.slice(0, 48),
      reasons,
      measuredDims: w > 0 && h > 0 ? `${w}×${h}` : img.isFillMode ? 'fill' : 'unknown',
      snippetHtml: `<img ${attrs.join(' ')}>`
    });
  }

  return fixes;
}

/**
 * Generates validated HTML <head> tags + BlogPosting / ProfilePage JSON-LD
 * strictly from verified page fields (inserting [AUTHOR_TODO] where missing).
 */
export function generateCleanHeadAndSchema(snapshot, overrides = {}) {
  const pageType = inferPageType(snapshot);
  const cleanUrl = (overrides.canonical || snapshot?.canonicals?.[0] || snapshot?.url || 'https://example.com/')
    .split('#')[0]
    .trim();
  const title = (overrides.title ?? snapshot?.title ?? '').trim() || '[AUTHOR_TODO: Descriptive page title <= 65 chars]';
  const desc =
    (overrides.metaDescription ?? snapshot?.metaDescription ?? '').trim() ||
    '[AUTHOR_TODO: Unique 110–158 char summary of the problem & concrete outcome]';
  const h1 = (overrides.h1 ?? snapshot?.allH1s?.[0]?.text ?? title).trim();
  const ogImage =
    snapshot?.openGraph?.image ||
    snapshot?.images?.[0]?.src ||
    '[AUTHOR_TODO: https://yourdomain.com/og-1200x630.png]';

  const { items, deref } = resolveJsonLdGraph(snapshot?.jsonLdBlocks || []);
  let authorName = snapshot?.authorMeta || snapshot?.authorElements?.[0] || '';
  let authorUrl = '';
  let authorJobTitle = '';
  let datePublished = snapshot?.timeElements?.[0]?.datetime || '';
  let dateModified = '';

  for (const s of items) {
    if (s.datePublished && !datePublished) datePublished = String(s.datePublished);
    if (s.dateModified && !dateModified) dateModified = String(s.dateModified);
    const a = deref(Array.isArray(s.author) ? s.author[0] : s.author || s.mainEntity);
    if (a && typeof a === 'object') {
      if (a.name && !authorName) authorName = String(a.name);
      if (a.url && !authorUrl) authorUrl = String(a.url);
      if (a.jobTitle && !authorJobTitle) authorJobTitle = String(a.jobTitle);
    }
  }

  const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');

  const headLines = [
    `<title>${esc(title)}</title>`,
    `<meta name="description" content="${esc(desc)}">`,
    `<meta name="robots" content="index, follow, max-image-preview:large">`,
    `<link rel="canonical" href="${esc(cleanUrl)}">`,
    `<meta property="og:type" content="${pageType === 'article' ? 'article' : 'website'}">`,
    `<meta property="og:title" content="${esc(h1)}">`,
    `<meta property="og:description" content="${esc(desc)}">`,
    `<meta property="og:url" content="${esc(cleanUrl)}">`,
    `<meta property="og:image" content="${esc(ogImage)}">`,
    `<meta name="twitter:card" content="summary_large_image">`
  ];

  let schemaObj;
  if (pageType === 'profile') {
    schemaObj = {
      '@context': 'https://schema.org',
      '@type': 'ProfilePage',
      url: cleanUrl,
      name: title,
      mainEntity: {
        '@type': 'Person',
        name: authorName || '[AUTHOR_TODO: Full Name]',
        jobTitle: authorJobTitle || '[AUTHOR_TODO: Role / Specialty]',
        url: authorUrl || cleanUrl
      }
    };
  } else if (pageType === 'index') {
    schemaObj = {
      '@context': 'https://schema.org',
      '@type': 'WebSite',
      name: title,
      url: cleanUrl,
      description: desc
    };
  } else {
    schemaObj = {
      '@context': 'https://schema.org',
      '@type': 'BlogPosting',
      headline: h1.slice(0, 110),
      description: desc,
      url: cleanUrl,
      image: ogImage,
      datePublished: datePublished || '[AUTHOR_TODO: YYYY-MM-DDTHH:mm:ssZ]',
      dateModified: dateModified || datePublished || '[AUTHOR_TODO: YYYY-MM-DDTHH:mm:ssZ]',
      author: {
        '@type': 'Person',
        name: authorName || '[AUTHOR_TODO: Author Name only]',
        ...(authorJobTitle ? { jobTitle: authorJobTitle } : {}),
        url: authorUrl || '[AUTHOR_TODO: https://yourdomain.com/about]'
      }
    };
  }

  const jsonLdScript = `<script type="application/ld+json">\n${escapeJsonForHtmlScript(JSON.stringify(schemaObj, null, 2))}\n</script>`;

  return {
    headHtml: headLines.join('\n'),
    jsonLdScript,
    combinedSnippet: `${headLines.join('\n')}\n${jsonLdScript}`
  };
}
