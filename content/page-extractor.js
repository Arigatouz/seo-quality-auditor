/**
 * DOM extractor and non-blocking page highlighter injected into active tabs
 * via chrome.scripting.executeScript.
 * Guarded against repeated injection and safe on any arbitrary site DOM.
 */

(() => {
  if (globalThis.__seoSlopAuditorInstalled) return;
  globalThis.__seoSlopAuditorInstalled = true;

  const STYLE_ID = 'seo-slop-auditor-highlight-style';
  const BANNER_ID = 'seo-slop-auditor-banner';
  const AUDIT_ATTR = 'data-seo-audit-id';
  const HIGHLIGHT_ATTR = 'data-seo-audit-highlight';

  function ensureStyles() {
    if (document.getElementById(STYLE_ID)) return;
    const style = document.createElement('style');
    style.id = STYLE_ID;
    style.textContent = `
      [${HIGHLIGHT_ATTR}="true"] {
        outline: 3px solid #d97706 !important;
        outline-offset: 3px !important;
        background-color: rgba(245, 158, 11, 0.14) !important;
        border-radius: 4px !important;
        scroll-margin-top: 84px !important;
      }
      [${HIGHLIGHT_ATTR}="fail"] {
        outline: 3px solid #dc2626 !important;
        outline-offset: 3px !important;
        background-color: rgba(220, 38, 38, 0.12) !important;
        border-radius: 4px !important;
        scroll-margin-top: 84px !important;
      }
      #${BANNER_ID} {
        position: fixed;
        bottom: 16px;
        right: 16px;
        z-index: 2147483647;
        display: flex;
        align-items: center;
        gap: 10px;
        padding: 10px 14px;
        border-radius: 10px;
        background: #111827;
        color: #f9fafb;
        font: 600 13px/1.3 system-ui, -apple-system, sans-serif;
        box-shadow: 0 10px 25px rgba(0, 0, 0, 0.35);
        border: 1px solid rgba(255, 255, 255, 0.18);
      }
      #${BANNER_ID} button {
        background: #f59e0b;
        color: #111827;
        border: 0;
        border-radius: 6px;
        padding: 4px 10px;
        font: 700 12px/1.2 system-ui, sans-serif;
        cursor: pointer;
      }
    `;
    (document.head || document.documentElement).appendChild(style);
  }

  async function clearHighlights() {
    const existing = Array.from(document.querySelectorAll(`[${HIGHLIGHT_ATTR}]`));
    const BATCH = 20;
    for (let i = 0; i < existing.length; i += BATCH) {
      const batch = existing.slice(i, i + BATCH);
      await new Promise((resolve) => {
        requestAnimationFrame(() => {
          for (const el of batch) {
            el.removeAttribute(HIGHLIGHT_ATTR);
          }
          resolve();
        });
      });
      if (globalThis.scheduler?.yield) {
        await scheduler.yield();
      }
    }
    const banner = document.getElementById(BANNER_ID);
    if (banner) banner.remove();
    return { cleared: existing.length };
  }

  async function highlightElements(auditIds, label = 'Flagged items', severity = 'true') {
    await clearHighlights();
    if (!Array.isArray(auditIds) || auditIds.length === 0) {
      return { highlighted: 0 };
    }
    ensureStyles();

    const targets = [];
    for (const id of auditIds) {
      const el = document.querySelector(`[${AUDIT_ATTR}="${CSS.escape(String(id))}"]`);
      if (el) targets.push(el);
    }

    const mode = severity === 'fail' ? 'fail' : 'true';
    const BATCH = 20;
    for (let i = 0; i < targets.length; i += BATCH) {
      const batch = targets.slice(i, i + BATCH);
      await new Promise((resolve) => {
        requestAnimationFrame(() => {
          for (const el of batch) {
            el.setAttribute(HIGHLIGHT_ATTR, mode);
          }
          resolve();
        });
      });
      if (globalThis.scheduler?.yield) {
        await scheduler.yield();
      }
    }

    if (targets.length > 0) {
      targets[0].scrollIntoView({ behavior: 'smooth', block: 'center' });
      const banner = document.createElement('div');
      banner.id = BANNER_ID;
      banner.setAttribute('role', 'status');
      const text = document.createElement('span');
      text.textContent = `${label} (${targets.length} highlighted)`;
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.textContent = 'Clear';
      btn.addEventListener('click', () => {
        clearHighlights();
      });
      banner.appendChild(text);
      banner.appendChild(btn);
      document.body?.appendChild(banner);
    }

    return { highlighted: targets.length };
  }

  function countWords(text) {
    const trimmed = (text || '').trim();
    if (!trimmed) return 0;
    return trimmed.split(/\s+/).length;
  }

  function findMainContainer() {
    const article = document.querySelector('article');
    if (article && countWords(article.innerText) > 80) {
      return { el: article, tag: 'article' };
    }
    const main = document.querySelector('main, [role="main"]');
    if (main && countWords(main.innerText) > 50) {
      return { el: main, tag: main.tagName.toLowerCase() };
    }
    return { el: document.body, tag: 'body' };
  }

  function isExcludedNode(el, root) {
    let cur = el;
    while (cur && cur !== root && cur !== document.body) {
      const tag = cur.tagName?.toLowerCase();
      if (tag === 'nav' || tag === 'header' || tag === 'footer' || tag === 'aside' || tag === 'pre' || tag === 'code') {
        return true;
      }
      const role = cur.getAttribute?.('role');
      if (role === 'navigation' || role === 'banner' || role === 'contentinfo') {
        return true;
      }
      cur = cur.parentElement;
    }
    return false;
  }

  function readBufferedPerformanceMetrics() {
    return new Promise((resolve) => {
      let lcpMs = null;
      let cls = 0;
      let clsEntries = 0;
      let ttfbMs = null;
      let domInteractiveMs = null;

      try {
        const nav = performance.getEntriesByType('navigation')[0];
        if (nav) {
          ttfbMs = Math.round(nav.responseStart);
          domInteractiveMs = Math.round(nav.domInteractive);
        }
      } catch {
        // Ignore navigation timing access errors
      }

      const observers = [];
      try {
        if (PerformanceObserver.supportedEntryTypes?.includes('largest-contentful-paint')) {
          const lcpObs = new PerformanceObserver((list) => {
            const entries = list.getEntries();
            const last = entries[entries.length - 1];
            if (last) lcpMs = Math.round(last.startTime);
          });
          lcpObs.observe({ type: 'largest-contentful-paint', buffered: true });
          observers.push(lcpObs);
        }
        if (PerformanceObserver.supportedEntryTypes?.includes('layout-shift')) {
          const clsObs = new PerformanceObserver((list) => {
            for (const entry of list.getEntries()) {
              if (!entry.hadRecentInput) {
                cls += entry.value;
                clsEntries++;
              }
            }
          });
          clsObs.observe({ type: 'layout-shift', buffered: true });
          observers.push(clsObs);
        }
      } catch {
        // Buffered PerformanceObserver unsupported
      }

      setTimeout(() => {
        for (const obs of observers) {
          try {
            obs.disconnect();
          } catch {
            // Ignore
          }
        }
        resolve({
          lcpMs,
          cls: clsEntries > 0 ? Number(cls.toFixed(3)) : 0,
          ttfbMs,
          domInteractiveMs
        });
      }, 40);
    });
  }

  async function extractPageSnapshot() {
    await clearHighlights();
    for (const stale of document.querySelectorAll(`[${AUDIT_ATTR}]`)) {
      stale.removeAttribute(AUDIT_ATTR);
    }

    let nextId = 1;
    const assignId = (el) => {
      let existing = el.getAttribute(AUDIT_ATTR);
      if (!existing) {
        existing = `seo-${nextId++}`;
        el.setAttribute(AUDIT_ATTR, existing);
      }
      return existing;
    };

    const { el: mainEl, tag: mainContainerTag } = findMainContainer();
    const root = mainEl || document.body;

    const title = (document.title || '').trim();
    const metaDescEl = document.querySelector('meta[name="description" i]');
    const metaDescription = (metaDescEl?.getAttribute('content') || '').trim();

    const robotsEls = Array.from(document.querySelectorAll('meta[name="robots" i], meta[name="googlebot" i]'));
    const robotsDirectives = robotsEls.map((m) => ({
      name: (m.getAttribute('name') || '').toLowerCase(),
      content: (m.getAttribute('content') || '').trim()
    }));

    const canonicalEls = Array.from(document.querySelectorAll('link[rel="canonical" i]'));
    const canonicals = canonicalEls.map((l) => (l.getAttribute('href') || '').trim()).filter(Boolean);

    const jsonLdBlocks = Array.from(document.querySelectorAll('script[type="application/ld+json" i]')).map((s) => {
      const raw = (s.textContent || '').trim();
      try {
        return { ok: true, data: JSON.parse(raw) };
      } catch (err) {
        return { ok: false, error: err.message, rawPreview: raw.slice(0, 140) };
      }
    });

    const allH1s = Array.from(document.querySelectorAll('h1')).map((h) => ({
      auditId: assignId(h),
      text: (h.innerText || h.textContent || '').trim()
    })).filter((h) => h.text.length > 0);

    const headings = Array.from(root.querySelectorAll('h1, h2, h3, h4'))
      .filter((h) => !isExcludedNode(h, root))
      .map((h) => ({
        tag: h.tagName.toLowerCase(),
        auditId: assignId(h),
        text: (h.innerText || h.textContent || '').trim()
      }))
      .filter((h) => h.text.length > 0);

    // Extract prose blocks excluding nav/header/footer/aside/pre/code
    const proseNodes = Array.from(root.querySelectorAll('p, li, blockquote'))
      .filter((el) => !isExcludedNode(el, root))
      .filter((el) => {
        // Skip li that just wraps nested p to avoid double counting
        if (el.tagName.toLowerCase() === 'li' && el.querySelector('p')) return false;
        return true;
      });

    const paragraphs = [];
    for (const el of proseNodes) {
      const text = (el.innerText || el.textContent || '').replace(/\s+/g, ' ').trim();
      const wc = countWords(text);
      if (wc < 4) continue;
      paragraphs.push({
        auditId: assignId(el),
        tag: el.tagName.toLowerCase(),
        text,
        wordCount: wc
      });
    }

    const codeBlocks = Array.from(root.querySelectorAll('pre')).filter((p) => !isExcludedNode(p, root) || p.tagName.toLowerCase() === 'pre');
    const codeBlockCount = codeBlocks.length;
    const mainCodeWords = codeBlocks.reduce((acc, pre) => acc + countWords(pre.innerText || pre.textContent || ''), 0);
    const tableCount = root.querySelectorAll('table').length;
    const blockquoteCount = root.querySelectorAll('blockquote').length;
    const figureCount = root.querySelectorAll('figure').length;

    const images = Array.from(root.querySelectorAll('img'))
      .filter((img) => !isExcludedNode(img, root))
      .map((img) => {
        const src = img.getAttribute('src') || img.currentSrc || '';
        const cleanPath = src.split('?')[0].split('#')[0];
        const filename = cleanPath.split('/').pop() || '';
        const hasAlt = img.hasAttribute('alt');
        const alt = (img.getAttribute('alt') || '').trim();
        const role = img.getAttribute('role') || '';
        const ariaHidden = img.getAttribute('aria-hidden') === 'true';
        const rect = img.getBoundingClientRect();
        const aboveFold = rect.width > 0 && rect.height > 0 && rect.top >= 0 && rect.top < window.innerHeight;
        const hasDimensions =
          (img.hasAttribute('width') && img.hasAttribute('height')) ||
          Boolean(img.style?.aspectRatio);
        return {
          auditId: assignId(img),
          src,
          filename,
          hasAlt,
          alt,
          decorative: (hasAlt && alt === '') && (role === 'presentation' || role === 'none' || ariaHidden),
          width: img.naturalWidth || img.width || 0,
          height: img.naturalHeight || img.height || 0,
          hasDimensions,
          loading: (img.getAttribute('loading') || '').toLowerCase(),
          fetchPriority: (img.getAttribute('fetchpriority') || '').toLowerCase(),
          aboveFold
        };
      });

    // Links analysis
    const allLinks = Array.from(document.querySelectorAll('a[href]'));
    const currentHost = location.hostname;
    let internalMainLinks = 0;
    const internalMainLinkUrls = [];
    const externalMainLinks = [];
    const trustLinks = [];

    for (const a of allLinks) {
      const href = a.getAttribute('href') || '';
      const text = (a.innerText || a.textContent || a.getAttribute('aria-label') || a.getAttribute('title') || '')
        .replace(/\s+/g, ' ')
        .trim();
      if (!href || href.startsWith('#') || href.startsWith('javascript:')) continue;

      let resolved;
      try {
        resolved = new URL(href, location.href);
      } catch {
        continue;
      }

      const inMain = root.contains(a) && !isExcludedNode(a, root);
      const inFooter = Boolean(a.closest('footer'));
      const rootDomain = currentHost.split('.').slice(-2).join('.');
      const sameSiteOrRoot = resolved.hostname === currentHost || resolved.hostname === rootDomain || resolved.hostname.endsWith(`.${rootDomain}`);
      const isProfileSocial = inFooter && /\b(github\.com|linkedin\.com|bsky\.app|x\.com|twitter\.com|youtube\.com|mastodon)\b/i.test(resolved.hostname);

      if (sameSiteOrRoot) {
        if (inMain && resolved.hostname === currentHost) {
          internalMainLinks++;
          internalMainLinkUrls.push(resolved.origin + resolved.pathname.replace(/\/+$/, ''));
        }
        if (
          /\b(about|contact|author|team|editorial|privacy|terms)\b/i.test(`${resolved.pathname} ${text}`) ||
          (inFooter && resolved.hostname === rootDomain && resolved.hostname !== currentHost)
        ) {
          trustLinks.push({ href: resolved.href, text: text || resolved.hostname });
        }
      } else if (resolved.protocol.startsWith('http')) {
        if (isProfileSocial) {
          trustLinks.push({ href: resolved.href, text: resolved.hostname });
        }
        if (inMain) {
          externalMainLinks.push({
            host: resolved.hostname,
            href: resolved.href,
            text: text.slice(0, 80)
          });
        }
      }
    }

    // Author & Date DOM signals
    const authorElements = Array.from(
      document.querySelectorAll('[rel="author"], [itemprop="author"], .author, .byline, [class*="author" i], [data-author]')
    )
      .map((el) => (el.innerText || el.textContent || '').replace(/\s+/g, ' ').trim())
      .filter((t) => t.length > 0 && t.length < 140);

    const timeElements = Array.from(document.querySelectorAll('time'))
      .map((t) => ({
        datetime: t.getAttribute('datetime') || '',
        text: (t.innerText || t.textContent || '').trim()
      }))
      .filter((t) => t.datetime || t.text);

    const visibleHeaderDates = (root.innerText || '')
      .slice(0, 700)
      .match(/\b(?:\d{1,2}\s+(?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*\s+\d{4}|(?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*\s+\d{1,2},?\s+\d{4}|\d{4}-\d{2}-\d{2})\b/gi) || [];

    // Hidden text / spam check inside main content
    const hiddenTextCandidates = [];
    const checkNodes = Array.from(root.querySelectorAll('p, div, span')).slice(0, 400);
    for (const el of checkNodes) {
      if (isExcludedNode(el, root)) continue;
      if (el.children.length > 3) continue;
      const cls = String(el.className || '');
      if (/\b(sr-only|visually-hidden|screen-reader)\b/i.test(cls)) continue;
      const txt = (el.innerText || el.textContent || '').trim();
      if (txt.length < 40) continue;
      const cs = getComputedStyle(el);
      const fontSize = parseFloat(cs.fontSize || '16');
      const opacity = parseFloat(cs.opacity || '1');
      const textIndent = parseFloat(cs.textIndent || '0');
      if (fontSize <= 1 || opacity === 0 || textIndent <= -500) {
        hiddenTextCandidates.push({
          auditId: assignId(el),
          reason: fontSize <= 1 ? 'tiny font-size' : opacity === 0 ? 'opacity: 0' : 'negative text-indent',
          preview: txt.slice(0, 100)
        });
      }
    }

    const totalBodyWords = countWords(document.body?.innerText || '');
    const mainProseWords = paragraphs.reduce((acc, p) => acc + p.wordCount, 0);

    const blockingHeadScripts = Array.from(
      document.querySelectorAll('head script[src]:not([async]):not([defer]):not([type="module"])')
    ).map((s) => s.getAttribute('src') || '').filter(Boolean);

    const perfMetrics = await readBufferedPerformanceMetrics();

    return {
      url: location.href,
      origin: location.origin,
      pathname: location.pathname,
      lang: (document.documentElement.getAttribute('lang') || '').trim(),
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
      internalMainLinks,
      internalMainLinkUrls: Array.from(new Set(internalMainLinkUrls)),
      externalMainLinks,
      trustLinks,
      authorElements,
      timeElements,
      visibleHeaderDates,
      hiddenTextCandidates,
      blockingHeadScripts,
      perfMetrics,
      totalBodyWords,
      mainProseWords,
      capturedAt: new Date().toISOString()
    };
  }

  globalThis.__seoSlopAuditor = {
    extractPageSnapshot,
    highlightElements,
    clearHighlights
  };
})();
