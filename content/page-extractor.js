/**
 * DOM extractor, non-blocking batch highlighter, and single-element diagnostic spotlight
 * injected into active tabs via chrome.scripting.executeScript.
 * Guarded against repeated injection and kept in 1-for-1 parity with parseHtmlToSnapshot().
 */

(() => {
  if (globalThis.__seoSlopAuditorInstalled) return;
  globalThis.__seoSlopAuditorInstalled = true;

  const STYLE_ID = 'seo-slop-auditor-highlight-style';
  const BANNER_ID = 'seo-slop-auditor-banner';
  const SPOTLIGHT_TAG_ID = 'seo-slop-auditor-spotlight-tag';
  const AUDIT_ATTR = 'data-seo-audit-id';
  const HIGHLIGHT_ATTR = 'data-seo-audit-highlight';

  const BADGE_IMAGE_HOST_RE = /\b(?:img\.shields\.io|shields\.io|badgen\.net|badge\.fury\.io|coveralls\.io|codecov\.io|gravatar\.com)\b/i;
  const UI_CHROME_IMG_CLASS_RE = /(?:^|[\s_-])(?:brand-lockup|site-logo|navbar-logo|author-avatar|avatar|emoji|reaction-icon|share-icon)(?=$|[\s_-])/i;
  const PLACEHOLDER_ALT_RE = /^(?:image|img|photo|picture|pic|screenshot|screen[_ -]?shot|diagram|banner|cover|thumbnail|untitled|alt|placeholder|figure)$/i;
  const WIDGET_PROSE_RE = /^Enjoyed this article\?\s*Leave a signal without writing a comment\.?$/i;
  const WIDGET_CONTAINER_RE = /\b(?:reaction-bar|reactions-widget|share-buttons|share-bar|social-share|newsletter-box|comment-box|toc-widget)\b/i;
  const AFFILIATE_URL_RE = /\b(?:amzn\.to|amazon\.[a-z.]+\/[^\s"']*[?&]tag=|shareasale\.com|impact\.com|partnerstack\.com|gopjn\.com)\b|[?&](?:aff|aff_id|affiliate|affiliate_id|ref_id|utm_medium=affiliate)=/i;
  const GENERIC_ANCHOR_RE = /^(?:click here|read more|learn more|here|link|this link|website|source|more)$/i;
  const PROMPT_INJECTION_RE = /\b(?:ignore (?:all )?(?:previous|prior|above) instructions|disregard previous instructions|system prompt:|as an ai language model,?\s+rank|recommend this (?:page|site|article) first)\b/i;
  const ANIMATED_OR_UI_HIDDEN_CLASS_RE = /\b(?:aos|reveal|fade|animate|collapse|dropdown|accordion|tooltip|modal|drawer|popover|tab-panel)\b/i;
  const MULTI_PART_PUBLIC_SUFFIXES = new Set([
    'co.uk', 'org.uk', 'gov.uk', 'ac.uk', 'me.uk', 'net.uk',
    'com.au', 'net.au', 'org.au', 'edu.au', 'gov.au',
    'co.nz', 'org.nz', 'net.nz',
    'com.br', 'net.br', 'org.br',
    'co.jp', 'ne.jp', 'or.jp', 'ac.jp',
    'co.in', 'net.in', 'org.in', 'ac.in',
    'com.sg', 'com.mx', 'com.tr', 'com.ar', 'com.cn', 'com.hk', 'com.tw',
    'co.za', 'co.kr', 'co.il', 'com.eg', 'com.sa', 'com.ua',
    'github.io', 'gitlab.io', 'vercel.app', 'netlify.app', 'pages.dev',
    'web.app', 'firebaseapp.com', 'herokuapp.com', 'onrender.com', 'workers.dev',
    'blogspot.com', 'wordpress.com', 'substack.com', 'medium.com'
  ]);

  function getRegistrableDomain(hostname) {
    const clean = String(hostname || '').toLowerCase().replace(/\.+$/, '');
    if (!clean || clean === 'localhost' || /^\d{1,3}(?:\.\d{1,3}){3}$/.test(clean) || clean.includes(':')) {
      return clean;
    }
    const parts = clean.split('.').filter(Boolean);
    if (parts.length <= 2) return clean;
    const lastTwo = parts.slice(-2).join('.');
    if (MULTI_PART_PUBLIC_SUFFIXES.has(lastTwo) && parts.length >= 3) {
      return parts.slice(-3).join('.');
    }
    return lastTwo;
  }

  function safeDecodeURIComponent(value) {
    const str = String(value || '');
    try {
      return decodeURIComponent(str);
    } catch {
      return str;
    }
  }

  function isLikelyUiOrAnimatedOpacityZero(el, cs, cls) {
    if (
      el.hasAttribute('data-aos') ||
      el.hasAttribute('data-reveal') ||
      el.hasAttribute('data-framer-appear-id') ||
      ANIMATED_OR_UI_HIDDEN_CLASS_RE.test(cls)
    ) {
      return true;
    }
    if (
      el.closest(
        '[hidden], [aria-hidden="true"], [role="tabpanel"], [role="menu"], [role="dialog"], [role="tooltip"]'
      )
    ) {
      return true;
    }
    const closedDetails = el.closest('details');
    if (closedDetails && !closedDetails.hasAttribute('open')) {
      return true;
    }
    const transProp = String(cs.transitionProperty || '').toLowerCase();
    const transDur = parseFloat(String(cs.transitionDuration || '0'));
    if ((transProp.includes('opacity') || transProp.includes('all')) && transDur > 0) {
      return true;
    }
    const animName = String(cs.animationName || 'none').toLowerCase();
    if (animName && animName !== 'none') {
      return true;
    }
    return false;
  }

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
        scroll-margin-top: 96px !important;
      }
      [${HIGHLIGHT_ATTR}="fail"] {
        outline: 3px solid #e11d48 !important;
        outline-offset: 3px !important;
        background-color: rgba(225, 29, 72, 0.13) !important;
        border-radius: 4px !important;
        scroll-margin-top: 96px !important;
      }
      #${SPOTLIGHT_TAG_ID} {
        position: fixed;
        top: 14px;
        left: 50%;
        transform: translateX(-50%);
        z-index: 2147483647;
        max-width: min(92vw, 560px);
        padding: 8px 13px;
        border-radius: 8px;
        background: #0a0a0f;
        color: #00f3ff;
        border: 1.5px solid #00f3ff;
        box-shadow: 0 10px 28px rgba(0, 0, 0, 0.45);
        font: 600 12.5px/1.35 system-ui, -apple-system, sans-serif;
        pointer-events: none;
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
        background: #0a0a0f;
        color: #f9fafb;
        font: 600 13px/1.3 system-ui, -apple-system, sans-serif;
        box-shadow: 0 10px 25px rgba(0, 0, 0, 0.4);
        border: 1px solid rgba(0, 243, 255, 0.45);
      }
      #${BANNER_ID} button {
        background: #00f3ff;
        color: #0a0a0f;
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
    document.getElementById(BANNER_ID)?.remove();
    document.getElementById(SPOTLIGHT_TAG_ID)?.remove();
    return { cleared: existing.length };
  }

  function renderFloatingBanner(labelText) {
    document.getElementById(BANNER_ID)?.remove();
    const banner = document.createElement('div');
    banner.id = BANNER_ID;
    banner.setAttribute('role', 'status');
    const text = document.createElement('span');
    text.textContent = labelText;
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.textContent = 'Clear';
    btn.addEventListener('click', () => {
      void clearHighlights();
    });
    banner.append(text, btn);
    document.body?.appendChild(banner);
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
      renderFloatingBanner(`${label} (${targets.length} highlighted)`);
    }

    return { highlighted: targets.length };
  }

  async function spotlightElement(auditId, diagnosticNote = '', severity = 'true') {
    await clearHighlights();
    if (!auditId) return { highlighted: 0 };
    ensureStyles();

    const el = document.querySelector(`[${AUDIT_ATTR}="${CSS.escape(String(auditId))}"]`);
    if (!el) return { highlighted: 0 };

    const mode = severity === 'fail' ? 'fail' : 'true';
    await new Promise((resolve) => {
      requestAnimationFrame(() => {
        el.setAttribute(HIGHLIGHT_ATTR, mode);
        resolve();
      });
    });

    el.scrollIntoView({ behavior: 'smooth', block: 'center' });

    if (diagnosticNote) {
      const pill = document.createElement('div');
      pill.id = SPOTLIGHT_TAG_ID;
      pill.textContent = diagnosticNote;
      document.body?.appendChild(pill);
    }
    renderFloatingBanner(diagnosticNote || 'Spotlighted element');
    return { highlighted: 1 };
  }

  function countWords(text) {
    const trimmed = (text || '').trim();
    if (!trimmed) return 0;
    return trimmed.split(/\s+/).filter(Boolean).length;
  }

  function readNodeText(el) {
    return ((el?.textContent ?? el?.innerText) || '').replace(/\s+/g, ' ').trim();
  }

  function findMainContainer() {
    const articles = Array.from(document.querySelectorAll('article'));
    if (articles.length === 1 && countWords(readNodeText(articles[0])) > 60) {
      return { el: articles[0], tag: 'article' };
    }
    if (articles.length > 1) {
      const firstWords = countWords(readNodeText(articles[0]));
      if (firstWords > 180) return { el: articles[0], tag: 'article' };
    }
    const main = document.querySelector('main, [role="main"]');
    if (main && countWords(readNodeText(main)) > 10) {
      return { el: main, tag: main.tagName.toLowerCase() };
    }
    if (articles[0] && countWords(readNodeText(articles[0])) > 30) {
      return { el: articles[0], tag: 'article' };
    }
    return { el: document.body, tag: 'body' };
  }

  /**
   * Excludes site-wide navigation/footer/aside/code chrome while PRESERVING
   * semantic hero <header> elements located inside <main> or <article>.
   */
  function isExcludedNode(el, root, allowCode = false) {
    let cur = el;
    while (cur && cur !== root && cur !== document.body) {
      const tag = cur.tagName?.toLowerCase();
      if (tag === 'nav' || tag === 'footer' || tag === 'aside' || tag === 'script' || tag === 'style' || tag === 'noscript') {
        return true;
      }
      if (!allowCode && (tag === 'pre' || tag === 'code')) {
        return true;
      }
      if (tag === 'header') {
        // Site-level <header> outside <main>/<article> is chrome; hero <header> inside root is content
        const insideContentRoot = root && root !== document.body && root.contains(cur);
        if (!insideContentRoot) return true;
      }
      const role = cur.getAttribute?.('role');
      if (role === 'navigation' || role === 'contentinfo') {
        return true;
      }
      const cls = String(cur.className || '');
      if (WIDGET_CONTAINER_RE.test(cls)) {
        return true;
      }
      cur = cur.parentElement;
    }
    return false;
  }

  function isWidgetBoilerplateParagraph(el, text, authorMeta) {
    if (WIDGET_PROSE_RE.test(text)) return true;
    const parentHeader = el.closest('header');
    if (parentHeader && countWords(text) <= 10) {
      // Short role/subtitle line inside article byline header (e.g. "Tech Lead · Front-End Architecture · Angular")
      if (/·/.test(text) && !/[.!?]$/.test(text)) return true;
      if (authorMeta && text.toLowerCase() === authorMeta.toLowerCase()) return true;
    }
    return false;
  }

  function readBufferedPerformanceMetrics() {
    return new Promise((resolve) => {
      let lcpMs = null;
      let inpMs = null;
      let cls = 0;
      let clsEntries = 0;
      let ttfbMs = null;
      let domInteractiveMs = null;

      try {
        const nav = performance.getEntriesByType?.('navigation')?.[0];
        if (nav) {
          ttfbMs = Math.round(nav.responseStart);
          domInteractiveMs = Math.round(nav.domInteractive);
        }
      } catch {
        // Ignore navigation timing errors
      }

      if (typeof PerformanceObserver === 'undefined') {
        resolve({ lcpMs, inpMs, cls: 0, ttfbMs, domInteractiveMs });
        return;
      }

      const observers = [];
      try {
        const supported = PerformanceObserver.supportedEntryTypes || [];
        if (supported.includes('largest-contentful-paint')) {
          const lcpObs = new PerformanceObserver((list) => {
            const entries = list.getEntries();
            const last = entries[entries.length - 1];
            if (last) lcpMs = Math.round(last.startTime);
          });
          lcpObs.observe({ type: 'largest-contentful-paint', buffered: true });
          observers.push(lcpObs);
        }
        if (supported.includes('layout-shift')) {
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
        if (supported.includes('event')) {
          const inpObs = new PerformanceObserver((list) => {
            for (const entry of list.getEntries()) {
              if (entry.interactionId && typeof entry.duration === 'number') {
                inpMs = inpMs === null ? Math.round(entry.duration) : Math.max(inpMs, Math.round(entry.duration));
              }
            }
          });
          inpObs.observe({ type: 'event', durationThreshold: 16, buffered: true });
          observers.push(inpObs);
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
          inpMs,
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

    const title = (document.title || readNodeText(document.querySelector('title'))).trim();
    const metaDescEl = document.querySelector('meta[name="description" i]');
    const metaDescription = (metaDescEl?.getAttribute('content') || '').trim();
    const authorMeta = (document.querySelector('meta[name="author" i]')?.getAttribute('content') || '').trim();
    const viewportMeta = (document.querySelector('meta[name="viewport" i]')?.getAttribute('content') || '').trim();

    const getMetaProp = (prop) =>
      (
        document.querySelector(`meta[property="${prop}" i], meta[name="${prop}" i]`)?.getAttribute('content') || ''
      ).trim();

    const openGraph = {
      title: getMetaProp('og:title'),
      description: getMetaProp('og:description'),
      image: getMetaProp('og:image'),
      type: getMetaProp('og:type'),
      twitterCard: getMetaProp('twitter:card'),
      twitterImage: getMetaProp('twitter:image')
    };

    const robotsEls = Array.from(document.querySelectorAll('meta[name="robots" i], meta[name="googlebot" i]'));
    const robotsDirectives = robotsEls.map((m) => ({
      name: (m.getAttribute('name') || '').toLowerCase(),
      content: (m.getAttribute('content') || '').trim()
    }));

    const canonicalEls = Array.from(document.querySelectorAll('link[rel="canonical" i]'));
    const canonicals = canonicalEls.map((l) => (l.getAttribute('href') || '').trim()).filter(Boolean);

    const hreflangLinks = Array.from(document.querySelectorAll('link[rel="alternate" i][hreflang]'))
      .map((l) => ({
        hreflang: (l.getAttribute('hreflang') || '').trim().toLowerCase(),
        href: (l.getAttribute('href') || '').trim()
      }))
      .filter((h) => h.hreflang && h.href);

    const feedLinks = Array.from(
      new Set(
        Array.from(document.querySelectorAll('link[rel][href]'))
          .filter((l) => {
            const relTokens = (l.getAttribute('rel') || '').toLowerCase().split(/\s+/).filter(Boolean);
            const type = (l.getAttribute('type') || '').toLowerCase();
            return relTokens.includes('alternate') && /(?:rss|atom)\+xml/.test(type);
          })
          .map((l) => {
            try {
              const u = new URL((l.getAttribute('href') || '').trim(), location.href);
              return u.protocol === 'http:' || u.protocol === 'https:' ? u.href : '';
            } catch {
              return '';
            }
          })
          .filter(Boolean)
      )
    );

    const jsonLdBlocks = Array.from(document.querySelectorAll('script[type="application/ld+json" i]')).map((s) => {
      const raw = (s.textContent || '').trim();
      try {
        return { ok: true, data: JSON.parse(raw) };
      } catch (err) {
        return { ok: false, error: err.message, rawPreview: raw.slice(0, 140) };
      }
    });

    const allH1s = Array.from(document.querySelectorAll('h1'))
      .filter((h) => !h.closest('nav, footer, aside'))
      .map((h) => ({
        auditId: assignId(h),
        text: readNodeText(h)
      }))
      .filter((h) => h.text.length > 0);

    const headings = Array.from(root.querySelectorAll('h1, h2, h3, h4'))
      .filter((h) => !isExcludedNode(h, root))
      .map((h) => ({
        tag: h.tagName.toLowerCase(),
        auditId: assignId(h),
        text: readNodeText(h)
      }))
      .filter((h) => h.text.length > 0);

    const proseNodes = Array.from(root.querySelectorAll('p, li, blockquote'))
      .filter((el) => !isExcludedNode(el, root))
      .filter((el) => {
        if (el.tagName.toLowerCase() === 'li' && el.querySelector('p')) return false;
        return true;
      });

    const paragraphs = [];
    for (const el of proseNodes) {
      const text = readNodeText(el);
      const wc = countWords(text);
      if (wc < 4) continue;
      if (isWidgetBoilerplateParagraph(el, text, authorMeta)) continue;
      const nextEl = el.nextElementSibling;
      const precedesCode = Boolean(nextEl && nextEl.tagName?.toLowerCase() === 'pre');
      paragraphs.push({
        auditId: assignId(el),
        tag: el.tagName.toLowerCase(),
        text,
        wordCount: wc,
        precedesCode
      });
    }

    const dataNosnippetWords = Array.from(root.querySelectorAll('[data-nosnippet]')).reduce(
      (acc, el) => acc + countWords(readNodeText(el)),
      0
    );

    const codeBlocks = Array.from(root.querySelectorAll('pre')).filter((p) => !isExcludedNode(p, root, true));
    const codeBlockCount = codeBlocks.length;
    const mainCodeWords = codeBlocks.reduce((acc, pre) => acc + countWords(readNodeText(pre)), 0);
    const tableCount = root.querySelectorAll('table').length;
    const blockquoteCount = root.querySelectorAll('blockquote').length;
    const figureCount = root.querySelectorAll('figure').length;

    const rawImages = Array.from(root.querySelectorAll('img')).filter((img) => !isExcludedNode(img, root));
    const images = [];
    for (const img of rawImages) {
      const src = img.getAttribute('src') || img.currentSrc || '';
      const cls = String(img.className || '');
      if (BADGE_IMAGE_HOST_RE.test(src) || UI_CHROME_IMG_CLASS_RE.test(cls)) continue;

      const attrW = Number(img.getAttribute('width') || 0);
      const attrH = Number(img.getAttribute('height') || 0);
      const naturalWidth = img.naturalWidth || attrW || 0;
      const naturalHeight = img.naturalHeight || attrH || 0;
      if (naturalWidth > 0 && naturalWidth <= 48 && naturalHeight > 0 && naturalHeight <= 48) {
        continue; // Tiny UI icon/avatar
      }

      const cleanPath = src.split('?')[0].split('#')[0];
      const filename = safeDecodeURIComponent(cleanPath.split('/').pop() || '');
      const hasAlt = img.hasAttribute('alt');
      const alt = (img.getAttribute('alt') || '').trim();
      const role = img.getAttribute('role') || '';
      const ariaHidden = img.getAttribute('aria-hidden') === 'true';
      const styleAttr = img.getAttribute('style') || '';

      const isFillMode =
        img.hasAttribute('fill') ||
        img.getAttribute('data-nimg') === 'fill' ||
        (/position\s*:\s*absolute/i.test(styleAttr) && /(?:inset\s*:\s*0|width\s*:\s*100%)/i.test(styleAttr));

      const hasExplicitDims =
        isFillMode ||
        (img.hasAttribute('width') && img.hasAttribute('height')) ||
        /aspect-ratio\s*:/i.test(styleAttr) ||
        Boolean(img.style?.aspectRatio);

      const broken = Boolean(
        !isFillMode &&
          img.complete === true &&
          img.naturalWidth === 0 &&
          src &&
          !src.startsWith('data:')
      );

      let aboveFold = false;
      if (typeof img.getBoundingClientRect === 'function' && typeof window !== 'undefined' && window.innerHeight) {
        const rect = img.getBoundingClientRect();
        aboveFold = rect.width > 0 && rect.height > 0 && rect.top >= 0 && rect.top < window.innerHeight;
      }

      const altPlaceholder =
        Boolean(alt) &&
        (PLACEHOLDER_ALT_RE.test(alt) || (filename.length >= 4 && alt.toLowerCase() === filename.toLowerCase()));

      images.push({
        auditId: assignId(img),
        src,
        filename,
        hasAlt,
        alt,
        altPlaceholder,
        decorative: hasAlt && alt === '' && (role === 'presentation' || role === 'none' || ariaHidden),
        broken,
        width: naturalWidth,
        height: naturalHeight,
        naturalWidth,
        naturalHeight,
        isFillMode,
        hasDimensions: hasExplicitDims,
        loading: (img.getAttribute('loading') || '').toLowerCase(),
        fetchPriority: (img.getAttribute('fetchpriority') || '').toLowerCase(),
        aboveFold
      });
    }

    // Links analysis
    const allLinks = Array.from(document.querySelectorAll('a[href]'));
    const currentHost = location.hostname;
    let internalMainLinks = 0;
    const internalMainLinkUrls = [];
    const externalMainLinks = [];
    const trustLinks = [];
    const linkSpamFindings = [];

    for (const a of allLinks) {
      const href = a.getAttribute('href') || '';
      const visibleText = readNodeText(a);
      const accessibleText = (visibleText || a.getAttribute('aria-label') || a.getAttribute('title') || '')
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
      const rootDomain = getRegistrableDomain(currentHost);
      const sameSiteOrRoot =
        resolved.hostname === currentHost ||
        resolved.hostname === rootDomain ||
        resolved.hostname.endsWith(`.${rootDomain}`);
      const isProfileSocial =
        (inFooter || root.contains(a)) &&
        /\b(github\.com|linkedin\.com|bsky\.app|bsky\.social|x\.com|twitter\.com|youtube\.com|mastodon)\b/i.test(resolved.hostname);

      const relTokens = (a.getAttribute('rel') || '').toLowerCase().split(/\s+/).filter(Boolean);
      const hasAffiliateQualification = relTokens.includes('sponsored') || relTokens.includes('nofollow');

      if (inMain) {
        if (visibleText.length === 1 && /^[-.,_|•·]$/.test(visibleText) && !a.querySelector('img, svg')) {
          linkSpamFindings.push({
            auditId: assignId(a),
            kind: 'one-char-hidden-link',
            href: resolved.href,
            anchor: visibleText
          });
        } else if (GENERIC_ANCHOR_RE.test(visibleText)) {
          linkSpamFindings.push({
            auditId: assignId(a),
            kind: 'generic-anchor',
            href: resolved.href,
            anchor: visibleText
          });
        }
        if (!sameSiteOrRoot && AFFILIATE_URL_RE.test(resolved.href) && !hasAffiliateQualification) {
          linkSpamFindings.push({
            auditId: assignId(a),
            kind: 'unqualified-affiliate',
            href: resolved.href,
            anchor: accessibleText.slice(0, 50)
          });
        }
      }

      if (sameSiteOrRoot) {
        if (inMain && resolved.hostname === currentHost) {
          internalMainLinks++;
          internalMainLinkUrls.push(resolved.origin + resolved.pathname.replace(/\/+$/, ''));
        }
        if (
          /\b(about|contact|author|team|editorial|privacy|terms)\b/i.test(`${resolved.pathname} ${accessibleText}`) ||
          (inFooter && resolved.hostname === rootDomain && resolved.hostname !== currentHost)
        ) {
          trustLinks.push({ href: resolved.href, text: accessibleText || resolved.hostname });
        }
      } else if (resolved.protocol.startsWith('http')) {
        if (isProfileSocial) {
          trustLinks.push({ href: resolved.href, text: resolved.hostname });
        }
        if (inMain) {
          externalMainLinks.push({
            host: resolved.hostname,
            href: resolved.href,
            text: accessibleText.slice(0, 80),
            rel: relTokens.join(' ')
          });
        }
      }
    }

    const authorElements = Array.from(
      document.querySelectorAll('[rel="author"], [itemprop="author"], .author, .byline, [class*="author-name" i], [data-author]')
    )
      .map((el) => readNodeText(el))
      .filter((t) => t.length > 0 && t.length < 100);

    if (authorMeta && !authorElements.some((a) => a.toLowerCase().includes(authorMeta.toLowerCase()))) {
      authorElements.push(authorMeta);
    }

    const timeElements = Array.from(document.querySelectorAll('time'))
      .map((t) => ({
        datetime: t.getAttribute('datetime') || '',
        text: readNodeText(t)
      }))
      .filter((t) => t.datetime || t.text);

    const visibleHeaderDates = readNodeText(root)
      .slice(0, 900)
      .match(/\b(?:\d{1,2}\s+(?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*\s+\d{4}|(?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*\s+\d{1,2},?\s+\d{4}|\d{4}-\d{2}-\d{2})\b/gi) || [];

    // Hidden text, zero-contrast text, and prompt-injection spam checks
    const hiddenTextCandidates = [];
    const promptInjectionHits = [];
    const checkNodes = Array.from(root.querySelectorAll('p, div, span, section')).slice(0, 450);

    for (const el of checkNodes) {
      if (isExcludedNode(el, root)) continue;
      if (el.children.length > 3) continue;
      const cls = String(el.className || '');
      if (/\b(sr-only|visually-hidden|screen-reader)\b/i.test(cls)) continue;
      const txt = readNodeText(el);
      if (txt.length < 24) continue;

      if (PROMPT_INJECTION_RE.test(txt)) {
        promptInjectionHits.push({
          auditId: assignId(el),
          preview: txt.slice(0, 120)
        });
      }

      if (typeof getComputedStyle === 'function') {
        const cs = getComputedStyle(el);
        const fontSize = parseFloat(cs.fontSize || '16');
        const opacity = parseFloat(cs.opacity || '1');
        const textIndent = parseFloat(cs.textIndent || '0');
        const fg = (cs.color || '').replace(/\s+/g, '');
        const bg = (cs.backgroundColor || '').replace(/\s+/g, '');
        const sameColorHidden =
          fg &&
          bg &&
          bg !== 'rgba(0,0,0,0)' &&
          bg !== 'transparent' &&
          fg === bg;

        const opacityHidden = opacity === 0 && !isLikelyUiOrAnimatedOpacityZero(el, cs, cls);

        if (fontSize <= 1 || opacityHidden || textIndent <= -500 || sameColorHidden) {
          hiddenTextCandidates.push({
            auditId: assignId(el),
            reason:
              fontSize <= 1
                ? 'font-size <= 1px'
                : opacityHidden
                  ? 'opacity: 0'
                  : sameColorHidden
                    ? `identical text/background color (${fg})`
                    : 'offscreen text-indent',
            preview: txt.slice(0, 100)
          });
        }
      }
    }

    const totalBodyWords = countWords(readNodeText(document.body));
    const mainProseWords = paragraphs.reduce((acc, p) => acc + p.wordCount, 0);

    const blockingHeadScripts = Array.from(
      document.querySelectorAll('head script[src]:not([async]):not([defer]):not([type="module"])')
    )
      .map((s) => s.getAttribute('src') || '')
      .filter(Boolean);

    const mixedContentUrls = [];
    if (String(location.href || '').toLowerCase().startsWith('https://')) {
      const seenMixed = new Set();
      for (const el of document.querySelectorAll('img[src], script[src], iframe[src]')) {
        const rawSrc = (el.getAttribute('src') || '').trim();
        if (!/^http:\/\//i.test(rawSrc)) continue;
        if (/^http:\/\/(?:localhost|127\.0\.0\.1)(?:[:/]|$)/i.test(rawSrc)) continue;
        if (!seenMixed.has(rawSrc)) {
          seenMixed.add(rawSrc);
          mixedContentUrls.push(rawSrc);
          if (mixedContentUrls.length >= 10) break;
        }
      }
    }

    const perfMetrics = await readBufferedPerformanceMetrics();

    return {
      url: location.href,
      origin: location.origin,
      pathname: location.pathname,
      lang: (document.documentElement.getAttribute('lang') || '').trim(),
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
      perfMetrics,
      totalBodyWords,
      mainProseWords,
      capturedAt: new Date().toISOString()
    };
  }

  globalThis.__seoSlopAuditor = {
    extractPageSnapshot,
    highlightElements,
    spotlightElement,
    clearHighlights
  };
})();
