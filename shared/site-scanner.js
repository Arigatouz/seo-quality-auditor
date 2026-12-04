/**
 * Site-wide feed & sitemap analyzer, static-HTML snapshot parser (1-for-1 parity
 * with content/page-extractor.js), multi-post ranker, and Markdown backlog exporter.
 */

import { GOOGLE_DOCS } from './google-docs.js';
import { auditPageSnapshot } from './audit-engine.js';
import {
  isSafeHttpUrl,
  isSameOriginUrl,
  getRegistrableDomain,
  safeDecodeURIComponent,
  sanitizeCsvCell
} from './url-safety.js';

const LINK_STOP_WORDS = new Set([
  'the', 'and', 'for', 'with', 'that', 'this', 'from', 'your', 'into', 'how',
  'what', 'why', 'when', 'guide', 'complete', 'using', 'without', '2025', '2026',
  'blog', 'post', 'part', 'deep', 'dive', 'best', 'practices', 'tips'
]);

const BADGE_IMAGE_HOST_RE = /\b(?:img\.shields\.io|shields\.io|badgen\.net|badge\.fury\.io|coveralls\.io|codecov\.io|gravatar\.com)\b/i;
const UI_CHROME_IMG_CLASS_RE = /(?:^|[\s_-])(?:brand-lockup|site-logo|navbar-logo|author-avatar|avatar|emoji|reaction-icon|share-icon)(?=$|[\s_-])/i;
const PLACEHOLDER_ALT_RE = /^(?:image|img|photo|picture|pic|screenshot|screen[_ -]?shot|diagram|banner|cover|thumbnail|untitled|alt|placeholder|figure)$/i;
const WIDGET_PROSE_RE = /^Enjoyed this article\?\s*Leave a signal without writing a comment\.?$/i;
const AFFILIATE_URL_RE = /\b(?:amzn\.to|amazon\.[a-z.]+\/[^\s"']*[?&]tag=|shareasale\.com|impact\.com|partnerstack\.com|gopjn\.com)\b|[?&](?:aff|aff_id|affiliate|affiliate_id|ref_id|utm_medium=affiliate)=/i;
const GENERIC_ANCHOR_RE = /^(?:click here|read more|learn more|here|link|this link|website|source|more)$/i;
const PROMPT_INJECTION_RE = /\b(?:ignore (?:all )?(?:previous|prior|above) instructions|disregard previous instructions|system prompt:|as an ai language model,?\s+rank|recommend this (?:page|site|article) first)\b/i;

export function decodeEntities(str) {
  return (str || '')
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')
    .replace(/&apos;|&#39;|&#x27;/gi, "'")
    .replace(/&quot;|&#34;|&#x22;/gi, '"')
    .replace(/&lt;|&#60;/gi, '<')
    .replace(/&gt;|&#62;/gi, '>')
    .replace(/&nbsp;|&#160;/gi, ' ')
    .replace(/&mdash;|&#8212;/gi, '\u2014')
    .replace(/&ndash;|&#8211;/gi, '–')
    .replace(/&rsquo;|&#8217;/gi, '’')
    .replace(/&lsquo;|&#8216;/gi, '‘')
    .replace(/&ldquo;|&#8220;/gi, '“')
    .replace(/&rdquo;|&#8221;/gi, '”')
    .replace(/&#(\d+);/g, (raw, dec) => {
      const cp = Number(dec);
      return Number.isInteger(cp) && cp >= 0 && cp <= 0x10ffff ? String.fromCodePoint(cp) : raw;
    })
    .replace(/&#x([0-9a-f]+);/gi, (raw, hex) => {
      const cp = parseInt(hex, 16);
      return Number.isInteger(cp) && cp >= 0 && cp <= 0x10ffff ? String.fromCodePoint(cp) : raw;
    })
    .replace(/&amp;/gi, '&')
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

function parseAttributes(attrString) {
  const attrs = {};
  const re = /([a-zA-Z0-9_:-]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'=<>`]+)))?/g;
  let m;
  while ((m = re.exec(attrString || '')) !== null) {
    const key = m[1].toLowerCase();
    const val = m[2] ?? m[3] ?? m[4] ?? '';
    attrs[key] = decodeEntities(val);
  }
  return attrs;
}

function topicTokens(text) {
  return Array.from(
    new Set(
      (text || '')
        .toLowerCase()
        .replace(/['’](?=[a-z])/g, '')
        .replace(/[^a-z0-9\s-]/g, ' ')
        .split(/\s+/)
        .filter((w) => w.length >= 3 && !LINK_STOP_WORDS.has(w))
    )
  );
}

export function parseFeedOrSitemap(xmlText, sourceUrl) {
  const items = [];
  let sourceKind = 'rss';

  const rssItems = xmlText.match(/<item\b[\s\S]*?<\/item>/gi) || [];
  for (const raw of rssItems) {
    items.push({
      title: extractTagValue(raw, 'title'),
      link: extractTagValue(raw, 'link'),
      pubDate: extractTagValue(raw, 'pubDate') || extractTagValue(raw, 'dc:date'),
      fromSitemap: false
    });
  }

  if (items.length === 0) {
    const atomEntries = xmlText.match(/<entry\b[\s\S]*?<\/entry>/gi) || [];
    if (atomEntries.length > 0) sourceKind = 'atom';
    for (const raw of atomEntries) {
      const linkMatch = raw.match(/<link\b([^>]*)>/i);
      const linkAttrs = linkMatch ? parseAttributes(linkMatch[1]) : {};
      items.push({
        title: extractTagValue(raw, 'title'),
        link: linkAttrs.href || extractTagValue(raw, 'id'),
        pubDate: extractTagValue(raw, 'updated') || extractTagValue(raw, 'published'),
        fromSitemap: false
      });
    }
  }

  if (items.length === 0) {
    const urlNodes = xmlText.match(/<url\b[\s\S]*?<\/url>/gi) || [];
    if (urlNodes.length > 0) sourceKind = 'sitemap';
    for (const raw of urlNodes) {
      const loc = extractTagValue(raw, 'loc');
      const lastmod = extractTagValue(raw, 'lastmod');
      if (loc) {
        let displaySlug = '';
        try {
          const path = new URL(loc).pathname.replace(/\/+$/, '') || '/';
          displaySlug = path === '/' ? 'Home (/)' : path;
        } catch {
          displaySlug = loc;
        }
        items.push({ title: displaySlug, link: loc, pubDate: lastmod, fromSitemap: true });
      }
    }
  }

  return analyzeSiteEntries(items, sourceUrl, sourceKind);
}

export function analyzeSiteEntries(items, sourceUrl, sourceKind = 'rss') {
  const sample = items.slice(0, 60);
  const titleCounts = new Map();
  const prefixCounts = new Map();
  const dayBuckets = new Map();

  for (const item of sample) {
    const cleanTitle = (item.title || '').trim().toLowerCase();
    // Do not treat sitemap URL path slugs (/privacy vs /ar/privacy) as duplicate <title> spam
    if (cleanTitle && !item.fromSitemap && sourceKind !== 'sitemap') {
      titleCounts.set(cleanTitle, (titleCounts.get(cleanTitle) || 0) + 1);
      const prefix = cleanTitle.split(/\s+/).slice(0, 3).join(' ');
      if (prefix.length >= 6) {
        prefixCounts.set(prefix, (prefixCounts.get(prefix) || 0) + 1);
      }
    }
    if (item.pubDate && !item.fromSitemap && sourceKind !== 'sitemap') {
      const d = new Date(item.pubDate);
      if (!Number.isNaN(d.getTime())) {
        const day = d.toISOString().slice(0, 10);
        const exactSecond = d.toISOString().slice(0, 19);
        const bucket = dayBuckets.get(day) || { count: 0, timestamps: new Set() };
        bucket.count += 1;
        bucket.timestamps.add(exactSecond);
        dayBuckets.set(day, bucket);
      }
    }
  }

  const duplicateTitles = Array.from(titleCounts.entries())
    .filter(([, count]) => count > 1)
    .map(([title, count]) => `"${title}" (${count}×)`);

  const templatedPrefixes = Array.from(prefixCounts.entries())
    .filter(([, count]) => count >= 4)
    .map(([prefix, count]) => `"${prefix}..." (${count} posts)`);

  const burstDays = [];
  const migrationNotes = [];
  for (const [day, bucket] of dayBuckets.entries()) {
    if (bucket.count >= 5) {
      // If >= 80% of posts on that day share the exact same second (e.g. 13:43:11 GMT), it's a CMS/Medium batch import
      if (bucket.timestamps.size <= 2) {
        migrationNotes.push(
          `${day}: ${bucket.count} posts share batch import timestamp (${Array.from(bucket.timestamps)[0].slice(11)}Z), recognized as one-time CMS migration.`
        );
      } else {
        burstDays.push(`${day}: ${bucket.count} posts`);
      }
    }
  }

  const warnings = [];
  if (duplicateTitles.length > 0) warnings.push(`Duplicate titles: ${duplicateTitles.join(', ')}`);
  if (templatedPrefixes.length > 0) warnings.push(`Repetitive title templates: ${templatedPrefixes.join(', ')}`);
  if (burstDays.length > 0) warnings.push(`High daily publishing spikes: ${burstDays.join(', ')}`);

  let status = 'pass';
  if (warnings.length >= 2) status = 'fail';
  else if (warnings.length === 1) status = 'warn';

  return {
    sourceUrl,
    sourceKind,
    totalDiscovered: items.length,
    sampledCount: sample.length,
    status,
    warnings,
    migrationNotes,
    recentPosts: sample.slice(0, 40),
    docRef: GOOGLE_DOCS.SPAM_SCALED_CONTENT
  };
}

/**
 * Parses raw HTML into an auditPageSnapshot-compatible object with 1-for-1 parity
 * against content/page-extractor.js.
 */
export function parseHtmlToSnapshot(html, url) {
  const parsedUrl = new URL(url);
  const headHtml = (html.match(/<head\b[\s\S]*?<\/head>/i) || [html])[0];

  const titleMatch = headHtml.match(/<title[^>]*>([\s\S]*?)<\/title>/i) || html.match(/<title[^>]*>([\s\S]*?)<\/title>/i);
  const title = titleMatch ? stripTags(titleMatch[1]) : '';

  let metaDescription = '';
  let authorMeta = '';
  let viewportMeta = '';
  const openGraph = { title: '', description: '', image: '', type: '', twitterCard: '', twitterImage: '' };
  const robotsDirectives = [];

  for (const m of headHtml.matchAll(/<meta\b([^>]*)>/gi)) {
    const attrs = parseAttributes(m[1]);
    const name = (attrs.name || '').toLowerCase();
    const prop = (attrs.property || name).toLowerCase();
    const content = (attrs.content || '').trim();
    if (name === 'description' && !metaDescription) metaDescription = content;
    if (name === 'author' && !authorMeta) authorMeta = content;
    if (name === 'viewport' && !viewportMeta) viewportMeta = content;
    if (name === 'robots' || name === 'googlebot') {
      robotsDirectives.push({ name, content });
    }
    if (prop === 'og:title') openGraph.title = content;
    if (prop === 'og:description') openGraph.description = content;
    if (prop === 'og:image') openGraph.image = content;
    if (prop === 'og:type') openGraph.type = content;
    if (prop === 'twitter:card') openGraph.twitterCard = content;
    if (prop === 'twitter:image') openGraph.twitterImage = content;
  }

  const canonicals = [];
  const hreflangLinks = [];
  const feedLinksSet = new Set();
  for (const m of headHtml.matchAll(/<link\b([^>]*)>/gi)) {
    const attrs = parseAttributes(m[1]);
    const relTokens = (attrs.rel || '').toLowerCase().split(/\s+/).filter(Boolean);
    const href = (attrs.href || '').trim();
    if (!href) continue;
    if (relTokens.includes('canonical')) canonicals.push(href);
    if (relTokens.includes('alternate') && attrs.hreflang) {
      hreflangLinks.push({ hreflang: attrs.hreflang.toLowerCase(), href });
    }
    if (relTokens.includes('alternate') && /(?:rss|atom)\+xml/i.test(attrs.type || '')) {
      try {
        const resolvedFeed = new URL(href, parsedUrl.href);
        if (resolvedFeed.protocol === 'http:' || resolvedFeed.protocol === 'https:') {
          feedLinksSet.add(resolvedFeed.href);
        }
      } catch {
        // Ignore malformed feed href
      }
    }
  }
  const feedLinks = Array.from(feedLinksSet);

  const blockingHeadScripts = [];
  for (const m of headHtml.matchAll(/<script\b([^>]*)>/gi)) {
    const attrs = parseAttributes(m[1]);
    if (attrs.src && !('async' in attrs) && !('defer' in attrs) && (attrs.type || '').toLowerCase() !== 'module') {
      blockingHeadScripts.push(attrs.src);
    }
  }

  const jsonLdBlocks = [];
  for (const m of html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi)) {
    const attrs = parseAttributes(m[1]);
    if ((attrs.type || '').toLowerCase() !== 'application/ld+json') continue;
    const raw = m[2].trim();
    try {
      jsonLdBlocks.push({ ok: true, data: JSON.parse(raw) });
    } catch (err) {
      jsonLdBlocks.push({ ok: false, error: err.message, rawPreview: raw.slice(0, 140) });
    }
  }

  // Strip scripts, styles, comments, and noscript globally before container extraction
  const cleanDocHtml = html
    .replace(/<!--[\s\S]*?-->/g, ' ')
    .replace(/<(?:script|style|noscript)\b[\s\S]*?<\/(?:script|style|noscript)>/gi, ' ');

  const articleMatches = cleanDocHtml.match(/<article\b[\s\S]*?<\/article>/gi) || [];
  const mainMatch = cleanDocHtml.match(/<main\b[\s\S]*?<\/main>/i);
  const firstArticleWords = articleMatches[0] ? stripTags(articleMatches[0]).split(/\s+/).filter(Boolean).length : 0;
  const useArticle =
    (articleMatches.length === 1 && firstArticleWords > 60) ||
    (articleMatches.length > 1 && firstArticleWords > 180);

  let mainContainerTag = 'body';
  let rawRootHtml = cleanDocHtml;
  if (useArticle) {
    mainContainerTag = 'article';
    rawRootHtml = articleMatches[0];
  } else if (mainMatch && stripTags(mainMatch[0]).split(/\s+/).filter(Boolean).length > 10) {
    mainContainerTag = 'main';
    rawRootHtml = mainMatch[0];
  } else if (articleMatches[0] && firstArticleWords > 30) {
    mainContainerTag = 'article';
    rawRootHtml = articleMatches[0];
  } else {
    // Only strip site-level <header> when falling back to <body>; preserve hero <header> inside <main>/<article>
    const bodyMatch = cleanDocHtml.match(/<body\b[\s\S]*?<\/body>/i);
    rawRootHtml = (bodyMatch ? bodyMatch[0] : cleanDocHtml).replace(/<header\b[\s\S]*?<\/header>/gi, ' ');
  }

  // Exclude nav, footer, aside chrome inside root while keeping hero <header> inside <main>/<article>
  const mainHtml = rawRootHtml.replace(/<(?:nav|footer|aside)\b[\s\S]*?<\/(?:nav|footer|aside)>/gi, ' ');

  // Document-wide H1s (excluding nav/footer/aside)
  const docWithoutChrome = cleanDocHtml.replace(/<(?:nav|footer|aside)\b[\s\S]*?<\/(?:nav|footer|aside)>/gi, ' ');
  let idx = 1;
  const allH1s = [];
  for (const m of docWithoutChrome.matchAll(/<h1\b[^>]*>([\s\S]*?)<\/h1>/gi)) {
    const text = stripTags(m[1]);
    if (text) allH1s.push({ auditId: `html-h1-${idx++}`, text });
  }

  let dataNosnippetWords = 0;
  for (const m of mainHtml.matchAll(/<([a-z0-9]+)\b[^>]*\bdata-nosnippet\b[^>]*>([\s\S]*?)<\/\1>/gi)) {
    const t = stripTags(m[2]);
    if (t) dataNosnippetWords += t.split(/\s+/).filter(Boolean).length;
  }

  const codeBlocks = mainHtml.match(/<pre\b[\s\S]*?<\/pre>/gi) || [];
  const codeBlockCount = codeBlocks.length;
  const mainCodeWords = codeBlocks.reduce((acc, block) => {
    const t = stripTags(block);
    return acc + (t ? t.split(/\s+/).filter(Boolean).length : 0);
  }, 0);
  const tableCount = (mainHtml.match(/<table\b/gi) || []).length;
  const blockquoteCount = (mainHtml.match(/<blockquote\b/gi) || []).length;
  const figureCount = (mainHtml.match(/<figure\b/gi) || []).length;

  // Mark <pre> locations with sentinel so we know which paragraph immediately precedes <pre>
  const mainMarkedPre = mainHtml.replace(/<pre\b[\s\S]*?<\/pre>/gi, ' <!--__PRE_BLOCK__--> ');

  const headings = [];
  for (const m of mainMarkedPre.matchAll(/<(h[1-4])\b[^>]*>([\s\S]*?)<\/\1>/gi)) {
    const tag = m[1].toLowerCase();
    const text = stripTags(m[2]);
    if (!text) continue;
    headings.push({ tag, auditId: `html-${idx++}`, text });
  }

  // Identify any <header> blocks inside mainMarkedPre so we can filter out short role subtitles
  const headerTexts = new Set();
  for (const hm of mainMarkedPre.matchAll(/<header\b[^>]*>([\s\S]*?)<\/header>/gi)) {
    for (const pm of hm[1].matchAll(/<p\b[^>]*>([\s\S]*?)<\/p>/gi)) {
      const pt = stripTags(pm[1]);
      if (pt) headerTexts.add(pt);
    }
  }

  const paragraphs = [];
  for (const m of mainMarkedPre.matchAll(/<(p|li|blockquote)\b[^>]*>([\s\S]*?)<\/\1>(\s*<!--__PRE_BLOCK__-->)?/gi)) {
    const tag = m[1].toLowerCase();
    const innerHtml = m[2];
    if (tag === 'li' && /<p\b/i.test(innerHtml)) continue;
    const text = stripTags(innerHtml);
    const wordCount = text ? text.split(/\s+/).filter(Boolean).length : 0;
    if (wordCount < 4) continue;
    if (WIDGET_PROSE_RE.test(text)) continue;
    if (headerTexts.has(text) && wordCount <= 10 && (/·/.test(text) || (authorMeta && text.toLowerCase() === authorMeta.toLowerCase()))) {
      continue;
    }
    paragraphs.push({
      auditId: `html-${idx++}`,
      tag,
      text,
      wordCount,
      precedesCode: Boolean(m[3])
    });
  }

  const images = [];
  for (const m of mainMarkedPre.matchAll(/<img\b([^>]*)>/gi)) {
    const rawAttr = m[1];
    const attrs = parseAttributes(rawAttr);
    const src = attrs.src || '';
    const cls = attrs.class || '';
    if (BADGE_IMAGE_HOST_RE.test(src) || UI_CHROME_IMG_CLASS_RE.test(cls)) continue;

    const w = Number(attrs.width || 0);
    const h = Number(attrs.height || 0);
    if (w > 0 && w <= 48 && h > 0 && h <= 48) continue;

    const cleanPath = src.split('?')[0].split('#')[0];
    const filename = safeDecodeURIComponent(cleanPath.split('/').pop() || '');
    const hasAlt = Object.hasOwn(attrs, 'alt');
    const alt = (attrs.alt || '').trim();
    const role = attrs.role || '';
    const ariaHidden = attrs['aria-hidden'] === 'true';
    const styleStr = attrs.style || '';

    const isFillMode =
      Object.hasOwn(attrs, 'fill') ||
      attrs['data-nimg'] === 'fill' ||
      (/position\s*:\s*absolute/i.test(styleStr) && /(?:inset\s*:\s*0|width\s*:\s*100%)/i.test(styleStr));

    const hasDimensions =
      isFillMode ||
      (Object.hasOwn(attrs, 'width') && Object.hasOwn(attrs, 'height')) ||
      /aspect-ratio\s*:/i.test(styleStr);

    const altPlaceholder =
      Boolean(alt) &&
      (PLACEHOLDER_ALT_RE.test(alt) || (filename.length >= 4 && alt.toLowerCase() === filename.toLowerCase()));

    images.push({
      auditId: `html-${idx++}`,
      src,
      filename,
      hasAlt,
      alt,
      altPlaceholder,
      decorative: hasAlt && alt === '' && (role === 'presentation' || role === 'none' || ariaHidden),
      broken: false,
      width: w,
      height: h,
      naturalWidth: w,
      naturalHeight: h,
      isFillMode,
      hasDimensions,
      loading: (attrs.loading || '').toLowerCase(),
      fetchPriority: (attrs.fetchpriority || '').toLowerCase(),
      aboveFold: false
    });
  }

  const externalMainLinks = [];
  const internalMainLinkUrls = [];
  let internalMainLinks = 0;
  const linkSpamFindings = [];
  const rootDomain = getRegistrableDomain(parsedUrl.hostname);

  for (const m of mainMarkedPre.matchAll(/<a\b([^>]*)>([\s\S]*?)<\/a>/gi)) {
    const attrs = parseAttributes(m[1]);
    const href = attrs.href || '';
    if (!href || href.startsWith('#') || href.startsWith('javascript:')) continue;

    const inner = m[2];
    const visibleText = stripTags(inner);
    const accessibleText = (visibleText || attrs['aria-label'] || attrs.title || '').trim();
    const relTokens = (attrs.rel || '').toLowerCase().split(/\s+/).filter(Boolean);
    const hasAffiliateQualification = relTokens.includes('sponsored') || relTokens.includes('nofollow');

    try {
      const resolved = new URL(href, parsedUrl.href);
      const sameSiteOrRoot =
        resolved.hostname === parsedUrl.hostname ||
        resolved.hostname === rootDomain ||
        resolved.hostname.endsWith(`.${rootDomain}`);

      if (visibleText.length === 1 && /^[-.,_|•·]$/.test(visibleText) && !/<(?:img|svg)\b/i.test(inner)) {
        linkSpamFindings.push({ auditId: `html-${idx++}`, kind: 'one-char-hidden-link', href: resolved.href, anchor: visibleText });
      } else if (GENERIC_ANCHOR_RE.test(visibleText)) {
        linkSpamFindings.push({ auditId: `html-${idx++}`, kind: 'generic-anchor', href: resolved.href, anchor: visibleText });
      }
      if (!sameSiteOrRoot && AFFILIATE_URL_RE.test(resolved.href) && !hasAffiliateQualification) {
        linkSpamFindings.push({
          auditId: `html-${idx++}`,
          kind: 'unqualified-affiliate',
          href: resolved.href,
          anchor: accessibleText.slice(0, 50)
        });
      }

      if (resolved.hostname === parsedUrl.hostname) {
        internalMainLinks += 1;
        internalMainLinkUrls.push(resolved.origin + resolved.pathname.replace(/\/+$/, ''));
      } else if (!sameSiteOrRoot && resolved.protocol.startsWith('http')) {
        externalMainLinks.push({
          host: resolved.hostname,
          href: resolved.href,
          text: accessibleText.slice(0, 80),
          rel: relTokens.join(' ')
        });
      }
    } catch {
      // Ignore malformed link
    }
  }

  const trustLinks = [];
  const footerHtml = cleanDocHtml.match(/<footer\b[\s\S]*?<\/footer>/i)?.[0] || '';
  const collectAnchorHrefs = (fragmentHtml) => {
    const set = new Set();
    for (const am of fragmentHtml.matchAll(/<a\b([^>]*)>/gi)) {
      const h = (parseAttributes(am[1]).href || '').trim();
      if (h) set.add(h);
    }
    return set;
  };
  const footerHrefs = collectAnchorHrefs(footerHtml);
  const rootHrefs = collectAnchorHrefs(rawRootHtml);

  for (const m of cleanDocHtml.matchAll(/<a\b([^>]*)>([\s\S]*?)<\/a>/gi)) {
    const attrs = parseAttributes(m[1]);
    const href = (attrs.href || '').trim();
    if (!href || href.startsWith('#') || href.startsWith('javascript:')) continue;
    const text = (stripTags(m[2]) || attrs['aria-label'] || attrs.title || '').trim();
    try {
      const resolved = new URL(href, parsedUrl.href);
      const sameSiteOrRoot =
        resolved.hostname === parsedUrl.hostname ||
        resolved.hostname === rootDomain ||
        resolved.hostname.endsWith(`.${rootDomain}`);
      const inFooter = footerHrefs.has(href);
      const inRoot = rootHrefs.has(href);
      const isProfileSocial =
        (inFooter || inRoot) &&
        /\b(github\.com|linkedin\.com|bsky\.app|bsky\.social|x\.com|twitter\.com|youtube\.com|mastodon)\b/i.test(resolved.hostname);
      if (
        (sameSiteOrRoot &&
          (/\b(about|contact|author|team|editorial|privacy|terms)\b/i.test(`${resolved.pathname} ${text}`) ||
            (inFooter && resolved.hostname === rootDomain && resolved.hostname !== parsedUrl.hostname))) ||
        isProfileSocial
      ) {
        trustLinks.push({ href: resolved.href, text: text || resolved.hostname });
      }
    } catch {
      // Ignore
    }
  }

  const timeElements = [];
  for (const m of cleanDocHtml.matchAll(/<time\b([^>]*)>([\s\S]*?)<\/time>/gi)) {
    const attrs = parseAttributes(m[1]);
    timeElements.push({ datetime: attrs.datetime || '', text: stripTags(m[2]) });
  }

  const visibleHeaderDates = stripTags(mainMarkedPre.slice(0, 2200))
    .match(/\b(?:\d{1,2}\s+(?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*\s+\d{4}|(?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*\s+\d{1,2},?\s+\d{4}|\d{4}-\d{2}-\d{2})\b/gi) || [];

  const authorElements = [];
  for (const m of cleanDocHtml.matchAll(/<([a-z0-9]+)\b([^>]*\b(?:rel=["']author["']|itemprop=["']author["']|class=["'][^"']*(?:author-name|byline|\bauthor\b)[^"']*["']|data-author\b)[^>]*)>([\s\S]*?)<\/\1>/gi)) {
    const txt = stripTags(m[3]);
    if (txt && txt.length < 100) authorElements.push(txt);
  }
  if (authorMeta && !authorElements.some((a) => a.toLowerCase().includes(authorMeta.toLowerCase()))) {
    authorElements.push(authorMeta);
  }

  // Inline-style hidden text & prompt injection detection in static HTML
  const hiddenTextCandidates = [];
  const promptInjectionHits = [];
  for (const m of mainMarkedPre.matchAll(/<(p|div|span)\b([^>]*)>([\s\S]*?)<\/\1>/gi)) {
    const attrs = parseAttributes(m[2]);
    if (/\b(?:sr-only|visually-hidden|screen-reader)\b/i.test(attrs.class || '')) continue;
    const txt = stripTags(m[3]);
    if (txt.length < 24) continue;
    if (PROMPT_INJECTION_RE.test(txt)) {
      promptInjectionHits.push({ auditId: `html-${idx++}`, preview: txt.slice(0, 120) });
    }
    const st = attrs.style || '';
    if (/font-size\s*:\s*0|opacity\s*:\s*0(?:\b|;|$)|text-indent\s*:\s*-\d{3,}/i.test(st)) {
      hiddenTextCandidates.push({
        auditId: `html-${idx++}`,
        reason: 'inline hidden CSS style',
        preview: txt.slice(0, 100)
      });
    } else {
      const fgMatch = st.match(/(?:^|;)\s*color\s*:\s*([^;]+)/i);
      const bgMatch = st.match(/background(?:-color)?\s*:\s*([^;]+)/i);
      if (fgMatch && bgMatch && fgMatch[1].trim().toLowerCase() === bgMatch[1].trim().toLowerCase()) {
        hiddenTextCandidates.push({
          auditId: `html-${idx++}`,
          reason: `identical inline text/background color (${fgMatch[1].trim()})`,
          preview: txt.slice(0, 100)
        });
      }
    }
  }

  const mainProseWords = paragraphs.reduce((acc, p) => acc + p.wordCount, 0);
  const totalBodyWords = Math.max(mainProseWords, stripTags(cleanDocHtml).split(/\s+/).filter(Boolean).length);
  const langMatch = html.match(/<html\b([^>]*)>/i);
  const htmlLang = langMatch ? (parseAttributes(langMatch[1]).lang || '').trim() : '';

  const mixedContentUrls = [];
  if (parsedUrl.protocol === 'https:') {
    const seenMixed = new Set();
    for (const m of html.matchAll(/<(?:img|script|iframe)\b([^>]*)>/gi)) {
      const rawSrc = (parseAttributes(m[1]).src || '').trim();
      if (!/^http:\/\//i.test(rawSrc)) continue;
      if (/^http:\/\/(?:localhost|127\.0\.0\.1)(?:[:/]|$)/i.test(rawSrc)) continue;
      if (!seenMixed.has(rawSrc)) {
        seenMixed.add(rawSrc);
        mixedContentUrls.push(rawSrc);
        if (mixedContentUrls.length >= 10) break;
      }
    }
  }

  return {
    url: parsedUrl.href,
    origin: parsedUrl.origin,
    pathname: parsedUrl.pathname,
    lang: htmlLang,
    title,
    metaDescription,
    authorMeta,
    viewportMeta,
    openGraph,
    robotsDirectives,
    canonicals,
    hreflangLinks,
    feedLinks,
    jsonLdBlocks,
    mainContainerTag,
    allH1s,
    headings,
    paragraphs,
    dataNosnippetWords,
    codeBlockCount,
    mainCodeWords,
    tableCount,
    blockquoteCount,
    figureCount,
    images,
    internalMainLinks,
    internalMainLinkUrls: Array.from(new Set(internalMainLinkUrls)),
    externalMainLinks,
    trustLinks,
    linkSpamFindings,
    authorElements,
    timeElements,
    visibleHeaderDates,
    hiddenTextCandidates,
    promptInjectionHits,
    blockingHeadScripts,
    mixedContentUrls,
    httpHeaders: null,
    perfMetrics: null,
    totalBodyWords,
    mainProseWords,
    capturedAt: new Date().toISOString()
  };
}

const DEFAULT_FETCH_TIMEOUT_MS = 10_000;
const MAX_FETCH_BYTES = 2_000_000;
const DEEP_AUDIT_CONCURRENCY = 5;

async function safeFetchText(url, expectedOrigin, { headers = {}, timeoutMs = DEFAULT_FETCH_TIMEOUT_MS, maxBytes = MAX_FETCH_BYTES } = {}) {
  if (expectedOrigin && !isSameOriginUrl(url, expectedOrigin)) {
    throw new Error(`Blocked cross-origin fetch: ${url} does not match ${expectedOrigin}`);
  }
  if (!isSafeHttpUrl(url)) {
    throw new Error(`Blocked non-HTTP(S) fetch URL: ${url}`);
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, {
      credentials: 'omit',
      headers,
      signal: controller.signal
    });
    if (!res.ok) {
      throw new Error(`HTTP ${res.status}`);
    }
    const contentLength = Number(res.headers?.get?.('content-length') || 0);
    if (contentLength > maxBytes) {
      throw new Error(`Response too large (${contentLength} bytes > ${maxBytes} limit)`);
    }
    const text = await res.text();
    if (text.length > maxBytes) {
      throw new Error(`Response body exceeded ${maxBytes} character safety cap`);
    }
    return {
      text,
      xRobotsTag: res.headers?.get?.('x-robots-tag') || ''
    };
  } catch (err) {
    if (err?.name === 'AbortError' || err?.name === 'TimeoutError') {
      throw new Error(`Request timed out after ${Math.round(timeoutMs / 1000)}s`);
    }
    throw err;
  } finally {
    clearTimeout(timer);
  }
}

async function mapWithConcurrency(items, concurrency, worker) {
  const results = new Array(items.length);
  let cursor = 0;

  async function runWorker() {
    while (cursor < items.length) {
      const idx = cursor;
      cursor += 1;
      try {
        const value = await worker(items[idx], idx);
        results[idx] = { status: 'fulfilled', value };
      } catch (reason) {
        results[idx] = { status: 'rejected', reason };
      }
    }
  }

  const count = Math.max(1, Math.min(concurrency, items.length));
  await Promise.all(Array.from({ length: count }, () => runWorker()));
  return results;
}

export async function deepAuditPosts(posts, limit = 15, expectedOrigin = '') {
  const numericLimit = limit === 'all' ? Infinity : Number(limit) || 15;
  const rawTargets = (posts || []).slice(0, numericLimit);
  const targets = [];
  const errors = [];

  for (const post of rawTargets) {
    const link = post?.link || '';
    if (!isSafeHttpUrl(link)) {
      if (link) errors.push(`${link}: skipped non-HTTP(S) URL`);
      continue;
    }
    if (expectedOrigin && !isSameOriginUrl(link, expectedOrigin)) {
      errors.push(`${link}: skipped cross-origin URL (expected ${expectedOrigin})`);
      continue;
    }
    targets.push(post);
  }

  const settled = await mapWithConcurrency(targets, DEEP_AUDIT_CONCURRENCY, async (post) => {
    const { text: html, xRobotsTag } = await safeFetchText(post.link, expectedOrigin);
    const snapshot = parseHtmlToSnapshot(html, post.link);
    if (xRobotsTag) {
      snapshot.httpHeaders = { xRobotsTag };
    }
    const audit = auditPageSnapshot(snapshot);
    return {
      title: snapshot.title || post.title || post.link,
      url: post.link,
      pubDate: post.pubDate || '',
      pageType: audit.pageType,
      overallScore: audit.overallScore,
      voiceScore: audit.voiceScore,
      voiceLabel: audit.voiceLabel,
      riskLevel: audit.riskLevel,
      riskLabel: audit.riskLabel,
      failCount: audit.counts.fail,
      warnCount: audit.counts.warn,
      proseWords: audit.metrics.proseWords,
      topIssues: [
        ...audit.checks.filter((c) => c.status === 'fail').map((c) => `SEO: ${c.title}`),
        ...audit.checks.filter((c) => c.status === 'warn').map((c) => `SEO: ${c.title}`),
        ...(audit.voice?.checks || [])
          .filter((c) => c.status === 'fail' || c.status === 'warn')
          .slice(0, 2)
          .map((c) => `Voice: ${c.title}`)
      ].slice(0, 4)
    };
  });

  const audited = [];
  settled.forEach((r, idx) => {
    if (r.status === 'fulfilled') audited.push(r.value);
    else errors.push(`${targets[idx].link}: ${r.reason?.message || 'fetch failed'}`);
  });

  // Sort weakest combined min(SEO, Voice) first so highest-priority pages appear at the top
  audited.sort((a, b) => Math.min(a.overallScore, a.voiceScore) - Math.min(b.overallScore, b.voiceScore));
  return { audited, errors };
}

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
    const rawLink = post?.link || post?.url || '';
    if (!rawLink || post.fromSitemap || !isSafeHttpUrl(rawLink)) continue;
    let postNorm = rawLink;
    try {
      const pu = new URL(rawLink);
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
        url: rawLink,
        overlapPct: Math.round(titleJaccard * 100),
        sharedTerms: titleShared
      });
    }

    if (!alreadyLinked.has(postNorm)) {
      const bodyShared = otherTokens.filter((t) => currentBodyTokens.has(t));
      if (bodyShared.length >= 1) {
        suggestions.push({
          title: post.title,
          url: rawLink,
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

export function buildSiteBacklogMarkdown(siteScan, deepResult, linkAnalysis = null) {
  const lines = [
    `# Site & Blog Improvement Backlog`,
    `- **Source:** ${siteScan.sourceUrl} (${siteScan.totalDiscovered} URLs discovered)`,
    `- **Feed/Sitemap Health:** ${siteScan.status.toUpperCase()}`,
    ''
  ];

  if (siteScan.warnings?.length) {
    lines.push('## Feed / Sitemap Alerts');
    for (const w of siteScan.warnings) lines.push(`- ⚠ ${w}`);
    lines.push('');
  }
  if (siteScan.migrationNotes?.length) {
    lines.push('## Historical Import Context');
    for (const n of siteScan.migrationNotes) lines.push(`- ℹ ${n}`);
    lines.push('');
  }

  if (deepResult?.audited?.length) {
    lines.push(`## Prioritized Page Queue (${deepResult.audited.length} pages, weakest first)`);
    lines.push('| Page | SEO Score | Voice Score | Top Verified Gaps |');
    lines.push('| --- | :---: | :---: | --- |');
    for (const row of deepResult.audited) {
      const gaps = row.topIssues.length ? row.topIssues.join('; ') : 'Clean';
      lines.push(`| [${row.title.replace(/\|/g, '·')}](${row.url}) | **${row.overallScore}** | **${row.voiceScore}** | ${gaps} |`);
    }
    lines.push('');
  }

  if (linkAnalysis?.cannibalizationRisks?.length) {
    lines.push('## Potential Keyword Cannibalization');
    for (const c of linkAnalysis.cannibalizationRisks) {
      lines.push(`- **${c.title}** (${c.overlapPct}% overlap on: ${c.sharedTerms.join(', ')}): ${c.url}`);
    }
    lines.push('');
  }

  if (linkAnalysis?.suggestions?.length) {
    lines.push('## Missing Internal Cross-Links (for Active Tab)');
    for (const s of linkAnalysis.suggestions) {
      lines.push(`- Link to **[${s.title}](${s.url})** (shared topics: ${s.sharedTerms.join(', ')})`);
    }
    lines.push('');
  }

  return lines.join('\n');
}

export function buildSiteBacklogCsv(deepResult) {
  const header = ['Title', 'URL', 'PageType', 'SEOScore', 'VoiceScore', 'RiskLevel', 'TopVerifiedGaps'];
  const rows = [header.map(sanitizeCsvCell).join(',')];
  for (const row of deepResult?.audited || []) {
    rows.push(
      [
        row.title,
        row.url,
        row.pageType || '',
        row.overallScore,
        row.voiceScore,
        row.riskLabel || row.riskLevel || '',
        row.topIssues?.length ? row.topIssues.join('; ') : 'Clean'
      ]
        .map(sanitizeCsvCell)
        .join(',')
    );
  }
  return rows.join('\n');
}

export function buildSiteBacklogJson(siteScan, deepResult = null, linkAnalysis = null) {
  return JSON.stringify(
    {
      generatedAt: new Date().toISOString(),
      sourceUrl: siteScan?.sourceUrl || '',
      sourceKind: siteScan?.sourceKind || 'none',
      totalDiscovered: siteScan?.totalDiscovered || 0,
      status: siteScan?.status || 'info',
      warnings: siteScan?.warnings || [],
      migrationNotes: siteScan?.migrationNotes || [],
      auditedPages: deepResult?.audited || [],
      fetchErrors: deepResult?.errors || [],
      internalLinks: linkAnalysis || { suggestions: [], cannibalizationRisks: [] }
    },
    null,
    2
  );
}

function extractAllLocUrls(xmlText) {
  const locs = [];
  for (const m of xmlText.matchAll(/<loc\b[^>]*>([\s\S]*?)<\/loc>/gi)) {
    const val = decodeEntities(m[1]);
    if (val) locs.push(val);
  }
  return locs;
}

function scoreChildSitemapUrl(url) {
  const lower = url.toLowerCase();
  if (/(?:post|article|blog|news|story)/.test(lower)) return 0;
  if (/(?:page|guide|doc)/.test(lower)) return 1;
  if (/(?:category|tag|author|archive|attachment)/.test(lower)) return 3;
  return 2;
}

async function resolveSitemapIndex(xmlText, indexUrl, origin) {
  const childLocs = Array.from(new Set(extractAllLocUrls(xmlText)))
    .filter((loc) => isSameOriginUrl(loc, origin))
    .sort((a, b) => scoreChildSitemapUrl(a) - scoreChildSitemapUrl(b))
    .slice(0, 5);

  const mergedItems = [];
  const seenLinks = new Set();

  for (const childUrl of childLocs) {
    try {
      const { text: childXml } = await safeFetchText(childUrl, origin, {
        headers: { Accept: 'application/xml, text/xml' }
      });
      const parsedChild = parseFeedOrSitemap(childXml, childUrl);
      for (const item of parsedChild.recentPosts || []) {
        if (!item.link || seenLinks.has(item.link) || !isSameOriginUrl(item.link, origin)) continue;
        seenLinks.add(item.link);
        mergedItems.push(item);
        if (mergedItems.length >= 200) break;
      }
      if (mergedItems.length >= 200) break;
    } catch {
      // Skip unreachable child sitemap and continue with remaining sitemaps
    }
  }

  if (mergedItems.length === 0) return null;
  const sourceLabel = childLocs.length === 1 ? childLocs[0] : `${indexUrl} (${childLocs.length} child sitemaps)`;
  return analyzeSiteEntries(mergedItems, sourceLabel, 'sitemap');
}

async function discoverRobotsSitemaps(origin) {
  try {
    const { text } = await safeFetchText(`${origin}/robots.txt`, origin, {
      headers: { Accept: 'text/plain' },
      timeoutMs: 5_000,
      maxBytes: 250_000
    });
    const out = [];
    for (const line of text.split(/\r?\n/)) {
      const m = line.match(/^\s*Sitemap:\s*(\S+)/i);
      if (m && isSameOriginUrl(m[1], origin)) {
        out.push(m[1]);
      }
    }
    return Array.from(new Set(out));
  } catch {
    return [];
  }
}

export async function scanSiteOrigin(origin, options = {}) {
  const discoveredFeeds = Array.isArray(options.discoveredFeeds)
    ? options.discoveredFeeds.filter((u) => isSameOriginUrl(u, origin))
    : [];

  const defaultCandidates = [
    '/feed.xml',
    '/rss.xml',
    '/atom.xml',
    '/feed',
    '/feed/',
    '/rss',
    '/sitemap_index.xml',
    '/sitemap.xml'
  ].map((p) => `${origin}${p}`);

  const candidateQueue = Array.from(new Set([...discoveredFeeds, ...defaultCandidates]));
  const tried = new Set();

  const tryCandidate = async (target) => {
    if (tried.has(target) || !isSameOriginUrl(target, origin)) return null;
    tried.add(target);
    try {
      const { text } = await safeFetchText(target, origin, {
        headers: { Accept: 'application/xml, text/xml, application/rss+xml, application/atom+xml' }
      });
      if (!/<(?:rss|feed|urlset|sitemapindex)\b/i.test(text)) return null;

      if (/<sitemapindex\b/i.test(text)) {
        const merged = await resolveSitemapIndex(text, target, origin);
        if (merged && merged.totalDiscovered > 0) return merged;
        return null;
      }

      const parsed = parseFeedOrSitemap(text, target);
      if (parsed.totalDiscovered > 0) return parsed;
    } catch {
      // Try next candidate
    }
    return null;
  };

  for (const target of candidateQueue) {
    const res = await tryCandidate(target);
    if (res) return res;
  }

  // Fallback: inspect robots.txt for Sitemap: directives
  const robotsSitemaps = await discoverRobotsSitemaps(origin);
  for (const smUrl of robotsSitemaps) {
    const res = await tryCandidate(smUrl);
    if (res) return res;
  }

  return {
    sourceUrl: origin,
    sourceKind: 'none',
    totalDiscovered: 0,
    sampledCount: 0,
    status: 'info',
    warnings: ['No public RSS/Atom feed, XML sitemap, or robots.txt Sitemap directive was found on this origin.'],
    migrationNotes: [],
    recentPosts: [],
    docRef: GOOGLE_DOCS.SPAM_SCALED_CONTENT
  };
}
