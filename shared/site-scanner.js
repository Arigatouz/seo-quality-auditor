/**
 * Site-wide feed & sitemap analyzer, deep multi-post HTML auditor, and
 * internal link / keyword cannibalization analyzer.
 * Pure parsing logic runs in both Chrome extension and Node.js tests.
 */

import { GOOGLE_DOCS } from './google-docs.js';
import { auditPageSnapshot } from './audit-engine.js';

const LINK_STOP_WORDS = new Set([
  'the', 'and', 'for', 'with', 'that', 'this', 'from', 'your', 'into', 'how',
  'what', 'why', 'when', 'guide', 'complete', 'using', 'without', '2025', '2026',
  'blog', 'post', 'part', 'deep', 'dive', 'best', 'practices', 'tips'
]);

function decodeEntities(str) {
  return (str || '')
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&nbsp;/g, ' ')
    .trim();
}

function stripTags(html) {
  return decodeEntities((html || '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' '));
}

function extractTagValue(block, tagName) {
  const re = new RegExp(`<${tagName}[^>]*>([\\s\\S]*?)<\\/${tagName}>`, 'i');
  const m = block.match(re);
  return m ? decodeEntities(m[1]) : '';
}

function topicTokens(text) {
  return Array.from(
    new Set(
      (text || '')
        .toLowerCase()
        .replace(/[^a-z0-9\s-]/g, ' ')
        .split(/\s+/)
        .filter((w) => w.length >= 3 && !LINK_STOP_WORDS.has(w))
    )
  );
}

export function parseFeedOrSitemap(xmlText, sourceUrl) {
  const items = [];

  const rssItems = xmlText.match(/<item\b[\s\S]*?<\/item>/gi) || [];
  for (const raw of rssItems) {
    items.push({
      title: extractTagValue(raw, 'title'),
      link: extractTagValue(raw, 'link'),
      pubDate: extractTagValue(raw, 'pubDate') || extractTagValue(raw, 'dc:date')
    });
  }

  if (items.length === 0) {
    const atomEntries = xmlText.match(/<entry\b[\s\S]*?<\/entry>/gi) || [];
    for (const raw of atomEntries) {
      const linkMatch = raw.match(/<link[^>]*href=["']([^"']+)["'][^>]*>/i);
      items.push({
        title: extractTagValue(raw, 'title'),
        link: linkMatch ? decodeEntities(linkMatch[1]) : extractTagValue(raw, 'id'),
        pubDate: extractTagValue(raw, 'updated') || extractTagValue(raw, 'published')
      });
    }
  }

  if (items.length === 0) {
    const urlNodes = xmlText.match(/<url\b[\s\S]*?<\/url>/gi) || [];
    for (const raw of urlNodes) {
      const loc = extractTagValue(raw, 'loc');
      const lastmod = extractTagValue(raw, 'lastmod');
      if (loc) {
        let slugTitle = '';
        try {
          const path = new URL(loc).pathname.replace(/\/+$/, '');
          slugTitle = (path.split('/').pop() || '').replace(/[-_]+/g, ' ');
        } catch {
          slugTitle = loc;
        }
        items.push({ title: slugTitle, link: loc, pubDate: lastmod });
      }
    }
  }

  return analyzeSiteEntries(items, sourceUrl);
}

export function analyzeSiteEntries(items, sourceUrl) {
  const sample = items.slice(0, 40);
  const titleCounts = new Map();
  const prefixCounts = new Map();
  const dayCounts = new Map();

  for (const item of sample) {
    const cleanTitle = (item.title || '').trim().toLowerCase();
    if (cleanTitle) {
      titleCounts.set(cleanTitle, (titleCounts.get(cleanTitle) || 0) + 1);
      const prefix = cleanTitle.split(/\s+/).slice(0, 3).join(' ');
      if (prefix.length >= 6) {
        prefixCounts.set(prefix, (prefixCounts.get(prefix) || 0) + 1);
      }
    }
    if (item.pubDate) {
      const d = new Date(item.pubDate);
      if (!Number.isNaN(d.getTime())) {
        const day = d.toISOString().slice(0, 10);
        dayCounts.set(day, (dayCounts.get(day) || 0) + 1);
      }
    }
  }

  const duplicateTitles = Array.from(titleCounts.entries())
    .filter(([, count]) => count > 1)
    .map(([title, count]) => `"${title}" (${count}×)`);

  const templatedPrefixes = Array.from(prefixCounts.entries())
    .filter(([, count]) => count >= 4)
    .map(([prefix, count]) => `"${prefix}..." (${count} posts)`);

  const burstDays = Array.from(dayCounts.entries())
    .filter(([, count]) => count >= 5)
    .map(([day, count]) => `${day}: ${count} posts`);

  const warnings = [];
  if (duplicateTitles.length > 0) warnings.push(`Duplicate titles: ${duplicateTitles.join(', ')}`);
  if (templatedPrefixes.length > 0) warnings.push(`Repetitive title templates: ${templatedPrefixes.join(', ')}`);
  if (burstDays.length > 0) warnings.push(`High daily publishing spikes: ${burstDays.join(', ')}`);

  let status = 'pass';
  if (warnings.length >= 2) status = 'fail';
  else if (warnings.length === 1) status = 'warn';

  return {
    sourceUrl,
    totalDiscovered: items.length,
    sampledCount: sample.length,
    status,
    warnings,
    recentPosts: sample.slice(0, 20),
    docRef: GOOGLE_DOCS.SPAM_SCALED_CONTENT
  };
}

/**
 * Parses raw HTML (fetched from a feed/sitemap post) into an auditPageSnapshot-compatible
 * object without requiring a live browser tab.
 */
export function parseHtmlToSnapshot(html, url) {
  const parsedUrl = new URL(url);
  const titleMatch = html.match(/<title[^>]*>([\s\S]*?)<\/title>/i);
  const title = titleMatch ? stripTags(titleMatch[1]) : '';

  const metaDescMatch =
    html.match(/<meta[^>]*name=["']description["'][^>]*content=["']([\s\S]*?)["'][^>]*>/i) ||
    html.match(/<meta[^>]*content=["']([\s\S]*?)["'][^>]*name=["']description["'][^>]*>/i);
  const metaDescription = metaDescMatch ? decodeEntities(metaDescMatch[1]) : '';

  const canonicals = [];
  for (const m of html.matchAll(/<link[^>]*rel=["']canonical["'][^>]*href=["']([^"']+)["'][^>]*>/gi)) {
    canonicals.push(decodeEntities(m[1]));
  }

  const robotsDirectives = [];
  for (const m of html.matchAll(/<meta[^>]*name=["'](robots|googlebot)["'][^>]*content=["']([^"']*)["'][^>]*>/gi)) {
    robotsDirectives.push({ name: m[1].toLowerCase(), content: decodeEntities(m[2]) });
  }

  const jsonLdBlocks = [];
  for (const m of html.matchAll(/<script[^>]*type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi)) {
    const raw = m[1].trim();
    try {
      jsonLdBlocks.push({ ok: true, data: JSON.parse(raw) });
    } catch (err) {
      jsonLdBlocks.push({ ok: false, error: err.message, rawPreview: raw.slice(0, 140) });
    }
  }

  const articleMatches = html.match(/<article\b[\s\S]*?<\/article>/gi) || [];
  const mainMatch = html.match(/<main\b[\s\S]*?<\/main>/i);
  const firstArticleWords = articleMatches[0] ? stripTags(articleMatches[0]).split(/\s+/).filter(Boolean).length : 0;
  const useArticle = articleMatches.length === 1 || firstArticleWords > 120;
  const mainContainerTag = useArticle ? 'article' : mainMatch ? 'main' : 'body';
  let mainHtml = ((useArticle ? articleMatches[0] : mainMatch?.[0]) || html)
    .replace(/<(?:script|style|nav|header|footer|aside)\b[\s\S]*?<\/(?:script|style|nav|header|footer|aside)>/gi, ' ');

  const codeBlocks = mainHtml.match(/<pre\b[\s\S]*?<\/pre>/gi) || [];
  const codeBlockCount = codeBlocks.length;
  const mainCodeWords = codeBlocks.reduce((acc, block) => {
    const t = stripTags(block);
    return acc + (t ? t.split(/\s+/).filter(Boolean).length : 0);
  }, 0);
  const tableCount = (mainHtml.match(/<table\b/gi) || []).length;
  const blockquoteCount = (mainHtml.match(/<blockquote\b/gi) || []).length;
  const figureCount = (mainHtml.match(/<figure\b/gi) || []).length;

  const mainNoPre = mainHtml.replace(/<pre\b[\s\S]*?<\/pre>/gi, ' ');

  const headings = [];
  const allH1s = [];
  let idx = 1;
  for (const m of mainNoPre.matchAll(/<(h[1-4])\b[^>]*>([\s\S]*?)<\/\1>/gi)) {
    const tag = m[1].toLowerCase();
    const text = stripTags(m[2]);
    if (!text) continue;
    const item = { tag, auditId: `html-${idx++}`, text };
    headings.push(item);
    if (tag === 'h1') allH1s.push({ auditId: item.auditId, text });
  }

  const paragraphs = [];
  for (const m of mainNoPre.matchAll(/<(p|li|blockquote)\b[^>]*>([\s\S]*?)<\/\1>/gi)) {
    const text = stripTags(m[2]);
    const wordCount = text ? text.split(/\s+/).length : 0;
    if (wordCount < 4) continue;
    paragraphs.push({ auditId: `html-${idx++}`, tag: m[1].toLowerCase(), text, wordCount });
  }

  const images = [];
  for (const m of mainNoPre.matchAll(/<img\b([^>]*)>/gi)) {
    const attrs = m[1];
    const srcMatch = attrs.match(/\bsrc=["']([^"']+)["']/i);
    const altMatch = attrs.match(/\balt=["']([^"']*)["']/i);
    const src = srcMatch ? srcMatch[1] : '';
    const filename = src.split('?')[0].split('#')[0].split('/').pop() || '';
    const hasDimensions = /\bwidth=/i.test(attrs) && /\bheight=/i.test(attrs);
    images.push({
      auditId: `html-${idx++}`,
      src,
      filename,
      hasAlt: Boolean(altMatch),
      alt: altMatch ? decodeEntities(altMatch[1]) : '',
      decorative: false,
      hasDimensions,
      loading: (attrs.match(/\bloading=["']([^"']+)["']/i)?.[1] || '').toLowerCase(),
      aboveFold: false
    });
  }

  const externalMainLinks = [];
  const internalMainLinkUrls = [];
  for (const m of mainNoPre.matchAll(/<a\b[^>]*href=["']([^"']+)["'][^>]*>([\s\S]*?)<\/a>/gi)) {
    const href = m[1];
    if (!href || href.startsWith('#') || href.startsWith('javascript:')) continue;
    try {
      const resolved = new URL(href, parsedUrl.href);
      if (resolved.hostname === parsedUrl.hostname) {
        internalMainLinkUrls.push(resolved.origin + resolved.pathname.replace(/\/+$/, ''));
      } else if (resolved.protocol.startsWith('http')) {
        externalMainLinks.push({ host: resolved.hostname, href: resolved.href, text: stripTags(m[2]).slice(0, 80) });
      }
    } catch {
      // Ignore malformed link
    }
  }

  const trustLinks = [];
  const rootDomain = parsedUrl.hostname.split('.').slice(-2).join('.');
  const footerHtml = (html.match(/<footer\b[\s\S]*?<\/footer>/i)?.[0] || '');
  for (const m of html.matchAll(/<a\b[^>]*href=["']([^"']+)["'][^>]*>([\s\S]*?)<\/a>/gi)) {
    const href = m[1];
    const text = stripTags(m[2]);
    try {
      const resolved = new URL(href, parsedUrl.href);
      const sameSiteOrRoot =
        resolved.hostname === parsedUrl.hostname ||
        resolved.hostname === rootDomain ||
        resolved.hostname.endsWith(`.${rootDomain}`);
      const isProfileSocial =
        footerHtml.includes(href) &&
        /\b(github\.com|linkedin\.com|bsky\.app|x\.com|twitter\.com|youtube\.com|mastodon)\b/i.test(resolved.hostname);
      if (
        (sameSiteOrRoot && (/\b(about|contact|author|team|editorial|privacy|terms)\b/i.test(`${href} ${text}`) || (footerHtml.includes(href) && resolved.hostname === rootDomain && resolved.hostname !== parsedUrl.hostname))) ||
        isProfileSocial
      ) {
        trustLinks.push({ href: resolved.href, text: text || resolved.hostname });
      }
    } catch {
      // Ignore
    }
  }

  const timeElements = [];
  for (const m of html.matchAll(/<time\b([^>]*)>([\s\S]*?)<\/time>/gi)) {
    const dt = m[1].match(/\bdatetime=["']([^"']+)["']/i)?.[1] || '';
    timeElements.push({ datetime: dt, text: stripTags(m[2]) });
  }

  const visibleHeaderDates = stripTags(mainNoPre.slice(0, 1800))
    .match(/\b(?:\d{1,2}\s+(?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*\s+\d{4}|(?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*\s+\d{1,2},?\s+\d{4}|\d{4}-\d{2}-\d{2})\b/gi) || [];

  const authorElements = [];
  for (const m of html.matchAll(/<[^>]+(?:rel=["']author["']|itemprop=["']author["']|class=["'][^"']*author[^"']*["'])[^>]*>([\s\S]*?)<\/[^>]+>/gi)) {
    const txt = stripTags(m[1]);
    if (txt && txt.length < 120) authorElements.push(txt);
  }

  const mainProseWords = paragraphs.reduce((acc, p) => acc + p.wordCount, 0);
  const totalBodyWords = Math.max(mainProseWords, stripTags(html.replace(/<(?:script|style)\b[\s\S]*?<\/(?:script|style)>/gi, ' ')).split(/\s+/).filter(Boolean).length);

  return {
    url: parsedUrl.href,
    origin: parsedUrl.origin,
    pathname: parsedUrl.pathname,
    lang: (html.match(/<html[^>]*\blang=["']([^"']+)["']/i)?.[1] || '').trim(),
    title,
    metaDescription,
    robotsDirectives,
    canonicals,
    jsonLdBlocks,
    mainContainerTag,
    allH1s,
    headings,
    paragraphs,
    codeBlockCount,
    mainCodeWords,
    tableCount,
    blockquoteCount,
    figureCount,
    images,
    internalMainLinks: internalMainLinkUrls.length,
    internalMainLinkUrls: Array.from(new Set(internalMainLinkUrls)),
    externalMainLinks,
    trustLinks,
    authorElements,
    timeElements,
    visibleHeaderDates,
    hiddenTextCandidates: [],
    blockingHeadScripts: [],
    perfMetrics: null,
    totalBodyWords,
    mainProseWords,
    capturedAt: new Date().toISOString()
  };
}

export async function deepAuditPosts(posts, limit = 10) {
  const targets = (posts || []).filter((p) => /^https?:\/\//i.test(p.link || '')).slice(0, limit);
  const settled = await Promise.allSettled(
    targets.map(async (post) => {
      const res = await fetch(post.link);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const html = await res.text();
      const snapshot = parseHtmlToSnapshot(html, post.link);
      const audit = auditPageSnapshot(snapshot);
      return {
        title: post.title || snapshot.title || post.link,
        url: post.link,
        pubDate: post.pubDate || '',
        overallScore: audit.overallScore,
        riskLevel: audit.riskLevel,
        riskLabel: audit.riskLabel,
        failCount: audit.counts.fail,
        warnCount: audit.counts.warn,
        proseWords: audit.metrics.proseWords,
        topIssues: audit.checks
          .filter((c) => c.status === 'fail' || c.status === 'warn')
          .slice(0, 3)
          .map((c) => c.title)
      };
    })
  );

  const audited = [];
  const errors = [];
  settled.forEach((r, idx) => {
    if (r.status === 'fulfilled') audited.push(r.value);
    else errors.push(`${targets[idx].link}: ${r.reason?.message || 'fetch failed'}`);
  });

  // Sort weakest posts first so improvement priorities appear at the top
  audited.sort((a, b) => a.overallScore - b.overallScore);
  return { audited, errors };
}

/**
 * Compares the active page against discovered site posts to surface
 * unlinked internal link candidates and potential keyword cannibalization.
 */
export function analyzeInternalLinksAndCannibalization(currentSnapshot, sitePosts) {
  if (!currentSnapshot || !Array.isArray(sitePosts) || sitePosts.length === 0) {
    return { suggestions: [], cannibalizationRisks: [] };
  }

  const currentNorm = currentSnapshot.origin + (currentSnapshot.pathname || '').replace(/\/+$/, '');
  const alreadyLinked = new Set(currentSnapshot.internalMainLinkUrls || []);
  const currentTitleTokens = topicTokens(`${currentSnapshot.title} ${(currentSnapshot.allH1s || []).map((h) => h.text).join(' ')}`);
  const currentBodyTokens = new Set([
    ...currentTitleTokens,
    ...topicTokens((currentSnapshot.headings || []).map((h) => h.text).join(' '))
  ]);

  const suggestions = [];
  const cannibalizationRisks = [];

  for (const post of sitePosts) {
    if (!post.link) continue;
    let postNorm = post.link;
    try {
      const pu = new URL(post.link);
      postNorm = pu.origin + pu.pathname.replace(/\/+$/, '');
    } catch {
      continue;
    }

    if (postNorm === currentNorm) continue;

    const otherTokens = topicTokens(post.title || '');
    if (otherTokens.length === 0) continue;

    const titleShared = otherTokens.filter((t) => currentTitleTokens.includes(t));
    const titleUnion = new Set([...currentTitleTokens, ...otherTokens]);
    const titleJaccard = titleUnion.size ? titleShared.length / titleUnion.size : 0;

    if (titleJaccard >= 0.45 && titleShared.length >= 2) {
      cannibalizationRisks.push({
        title: post.title,
        url: post.link,
        overlapPct: Math.round(titleJaccard * 100),
        sharedTerms: titleShared
      });
    }

    if (!alreadyLinked.has(postNorm)) {
      const bodyShared = otherTokens.filter((t) => currentBodyTokens.has(t));
      if (bodyShared.length >= 1) {
        suggestions.push({
          title: post.title,
          url: post.link,
          sharedTerms: bodyShared,
          relevanceScore: bodyShared.length
        });
      }
    }
  }

  suggestions.sort((a, b) => b.relevanceScore - a.relevanceScore);
  cannibalizationRisks.sort((a, b) => b.overlapPct - a.overlapPct);

  return {
    suggestions: suggestions.slice(0, 6),
    cannibalizationRisks: cannibalizationRisks.slice(0, 5)
  };
}

export async function scanSiteOrigin(origin) {
  const candidates = ['/feed.xml', '/rss.xml', '/atom.xml', '/sitemap.xml'];
  for (const path of candidates) {
    const target = `${origin}${path}`;
    try {
      const res = await fetch(target, { headers: { Accept: 'application/xml, text/xml, application/rss+xml' } });
      if (!res.ok) continue;
      const text = await res.text();
      if (!/<(?:rss|feed|urlset|sitemapindex)\b/i.test(text)) continue;

      if (/<sitemapindex\b/i.test(text)) {
        const firstLoc = extractTagValue(text, 'loc');
        if (firstLoc) {
          const childRes = await fetch(firstLoc);
          if (childRes.ok) {
            const childText = await childRes.text();
            return parseFeedOrSitemap(childText, firstLoc);
          }
        }
      }

      const parsed = parseFeedOrSitemap(text, target);
      if (parsed.totalDiscovered > 0) return parsed;
    } catch {
      // Try next candidate
    }
  }
  return {
    sourceUrl: origin,
    totalDiscovered: 0,
    sampledCount: 0,
    status: 'info',
    warnings: ['No public /feed.xml, /rss.xml, /atom.xml, or /sitemap.xml was found on this origin.'],
    recentPosts: [],
    docRef: GOOGLE_DOCS.SPAM_SCALED_CONTENT
  };
}
