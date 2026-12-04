import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

import { parseHtmlToSnapshot } from '../shared/site-scanner.js';
import { auditPageSnapshot } from '../shared/audit-engine.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const EXTRACTOR_CODE = fs.readFileSync(path.join(ROOT, 'content/page-extractor.js'), 'utf8');

/**
 * Lightweight HTML-to-DOM tree builder supporting the exact DOM APIs used by
 * content/page-extractor.js so we can verify 1-for-1 parity in Node.js without external packages.
 */
function buildMiniDom(html, pageUrl) {
  const VOID_TAGS = new Set(['meta', 'link', 'img', 'br', 'hr', 'input', 'source']);

  function decode(s) {
    return (s || '')
      .replace(/&apos;|&#39;/gi, "'")
      .replace(/&quot;/gi, '"')
      .replace(/&lt;/gi, '<')
      .replace(/&gt;/gi, '>')
      .replace(/&amp;/gi, '&');
  }

  function parseAttrs(raw) {
    const map = {};
    const re = /([a-zA-Z0-9_:-]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'=<>`]+)))?/g;
    let m;
    while ((m = re.exec(raw || '')) !== null) {
      map[m[1].toLowerCase()] = decode(m[2] ?? m[3] ?? m[4] ?? '');
    }
    return map;
  }

  class MiniElement {
    constructor(tagName, attrs = {}, parent = null) {
      this.tagName = tagName.toUpperCase();
      this.attributes = { ...attrs };
      this.parentElement = parent;
      this.children = [];
      this._textNodes = [];
      this.style = { aspectRatio: /aspect-ratio\s*:/i.test(attrs.style || '') ? '16/9' : '' };
    }
    get className() {
      return this.attributes.class || '';
    }
    get id() {
      return this.attributes.id || '';
    }
    set id(v) {
      this.attributes.id = String(v);
    }
    get src() {
      return this.attributes.src || '';
    }
    get width() {
      return Number(this.attributes.width || 0);
    }
    get height() {
      return Number(this.attributes.height || 0);
    }
    get naturalWidth() {
      return this.width;
    }
    get naturalHeight() {
      return this.height;
    }
    get nextElementSibling() {
      if (!this.parentElement) return null;
      const idx = this.parentElement.children.indexOf(this);
      return idx >= 0 ? this.parentElement.children[idx + 1] || null : null;
    }
    get textContent() {
      if (this.children.length === 0) return this._textNodes.join(' ');
      const parts = [...this._textNodes];
      for (const c of this.children) parts.push(c.textContent);
      return parts.join(' ');
    }
    set textContent(v) {
      this.children = [];
      this._textNodes = [String(v)];
    }
    get innerText() {
      return this.textContent;
    }
    hasAttribute(name) {
      return Object.hasOwn(this.attributes, name.toLowerCase());
    }
    getAttribute(name) {
      return this.hasAttribute(name) ? this.attributes[name.toLowerCase()] : null;
    }
    setAttribute(name, val) {
      this.attributes[name.toLowerCase()] = String(val);
    }
    removeAttribute(name) {
      delete this.attributes[name.toLowerCase()];
    }
    appendChild(child) {
      child.parentElement = this;
      this.children.push(child);
      return child;
    }
    append(...nodes) {
      for (const n of nodes) {
        if (n instanceof MiniElement) this.appendChild(n);
      }
    }
    remove() {
      if (!this.parentElement) return;
      this.parentElement.children = this.parentElement.children.filter((c) => c !== this);
    }
    contains(other) {
      let cur = other;
      while (cur) {
        if (cur === this) return true;
        cur = cur.parentElement;
      }
      return false;
    }
    closest(selectorList) {
      let cur = this;
      while (cur) {
        if (matchesAny(cur, selectorList)) return cur;
        cur = cur.parentElement;
      }
      return null;
    }
    querySelectorAll(selectorList) {
      const results = [];
      const walk = (node) => {
        for (const child of node.children) {
          if (matchesAny(child, selectorList)) results.push(child);
          walk(child);
        }
      };
      walk(this);
      return results;
    }
    querySelector(selectorList) {
      return this.querySelectorAll(selectorList)[0] || null;
    }
  }

  function matchSingleSimple(el, part) {
    let rem = part.trim();
    if (!rem) return false;

    // Handle :not(...) clauses
    const notRe = /:not\(([^)]+)\)/g;
    const negations = [];
    rem = rem.replace(notRe, (_, inner) => {
      negations.push(inner);
      return '';
    });
    for (const neg of negations) {
      if (matchSingleSimple(el, neg)) return false;
    }

    // Extract [attr...] clauses
    const attrRe = /\[\s*([a-zA-Z0-9_:-]+)(?:\s*(\*=|=)\s*(?:"([^"]*)"|'([^']*)'|([^\s\]]+))(?:\s+i)?)?\s*\]/g;
    let am;
    while ((am = attrRe.exec(rem)) !== null) {
      const attrName = am[1].toLowerCase();
      const op = am[2];
      const expected = (am[3] ?? am[4] ?? am[5] ?? '').toLowerCase();
      if (!op) {
        if (!el.hasAttribute(attrName)) return false;
      } else {
        const actual = (el.getAttribute(attrName) || '').toLowerCase();
        if (op === '=' && actual !== expected) return false;
        if (op === '*=' && !actual.includes(expected)) return false;
      }
    }
    rem = rem.replace(attrRe, '').trim();

    if (rem.startsWith('.')) {
      const cls = rem.slice(1);
      return el.className.split(/\s+/).includes(cls);
    }
    if (rem.startsWith('#')) {
      return el.id === rem.slice(1);
    }
    if (rem) {
      return el.tagName.toLowerCase() === rem.toLowerCase();
    }
    return true;
  }

  function splitDescendantParts(sel) {
    const parts = [];
    let cur = '';
    let depth = 0;
    for (const ch of sel.trim()) {
      if (ch === '[' || ch === '(') depth++;
      else if (ch === ']' || ch === ')') depth = Math.max(0, depth - 1);
      if (/\s/.test(ch) && depth === 0) {
        if (cur) parts.push(cur);
        cur = '';
      } else {
        cur += ch;
      }
    }
    if (cur) parts.push(cur);
    return parts;
  }

  function matchesSingleSelector(el, sel) {
    const parts = splitDescendantParts(sel);
    if (parts.length === 0 || !matchSingleSimple(el, parts[parts.length - 1])) return false;
    let cur = el.parentElement;
    for (let i = parts.length - 2; i >= 0; i--) {
      while (cur && !matchSingleSimple(cur, parts[i])) {
        cur = cur.parentElement;
      }
      if (!cur) return false;
      cur = cur.parentElement;
    }
    return true;
  }

  function matchesAny(el, selectorList) {
    return selectorList
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean)
      .some((sel) => matchesSingleSelector(el, sel));
  }

  // Tokenize HTML into tree
  const clean = html.replace(/<!--[\s\S]*?-->/g, '');
  const rootDoc = new MiniElement('#document');
  const stack = [rootDoc];
  const tokenRe = /<script\b([^>]*)>([\s\S]*?)<\/script>|<style\b([^>]*)>([\s\S]*?)<\/style>|<\/([a-zA-Z0-9:-]+)\s*>|<([a-zA-Z0-9:-]+)([^>]*?)(\/?)>|([^<]+)/gi;
  let m;
  while ((m = tokenRe.exec(clean)) !== null) {
    const parent = stack[stack.length - 1];
    if (m[1] !== undefined) {
      const sEl = new MiniElement('script', parseAttrs(m[1]), parent);
      sEl._textNodes.push(m[2]);
      parent.children.push(sEl);
    } else if (m[3] !== undefined) {
      const stEl = new MiniElement('style', parseAttrs(m[3]), parent);
      stEl._textNodes.push(m[4]);
      parent.children.push(stEl);
    } else if (m[5]) {
      const closeTag = m[5].toLowerCase();
      for (let i = stack.length - 1; i > 0; i--) {
        if (stack[i].tagName.toLowerCase() === closeTag) {
          stack.length = i;
          break;
        }
      }
    } else if (m[6]) {
      const tag = m[6].toLowerCase();
      if (tag === '!doctype') continue;
      const el = new MiniElement(tag, parseAttrs(m[7]), parent);
      parent.children.push(el);
      if (!m[8] && !VOID_TAGS.has(tag)) {
        stack.push(el);
      }
    } else if (m[9]) {
      const t = decode(m[9]).replace(/\s+/g, ' ').trim();
      if (t) parent._textNodes.push(t);
    }
  }

  const docEl = rootDoc.querySelector('html') || rootDoc;
  const headEl = rootDoc.querySelector('head');
  const bodyEl = rootDoc.querySelector('body') || docEl;
  const titleEl = rootDoc.querySelector('title');
  const parsedUrl = new URL(pageUrl);

  const document = {
    title: titleEl ? titleEl.textContent.trim() : '',
    documentElement: docEl,
    head: headEl,
    body: bodyEl,
    createElement: (t) => new MiniElement(t),
    getElementById: (id) => rootDoc.querySelector(`#${id}`),
    querySelector: (sel) => rootDoc.querySelector(sel),
    querySelectorAll: (sel) => rootDoc.querySelectorAll(sel)
  };

  return {
    document,
    location: {
      href: parsedUrl.href,
      origin: parsedUrl.origin,
      pathname: parsedUrl.pathname,
      hostname: parsedUrl.hostname
    }
  };
}

async function runDomExtractorInVm(html, url) {
  const { document, location } = buildMiniDom(html, url);
  const sandbox = {
    document,
    location,
    URL,
    CSS: { escape: (s) => String(s) },
    requestAnimationFrame: (cb) => cb(),
    setTimeout,
    clearTimeout,
    performance: { getEntriesByType: () => [] },
    getComputedStyle: (el) => {
      const st = el.getAttribute('style') || '';
      const fg = st.match(/(?:^|;)\s*color\s*:\s*([^;]+)/i)?.[1]?.trim() || 'rgb(20,20,20)';
      const bg = st.match(/background(?:-color)?\s*:\s*([^;]+)/i)?.[1]?.trim() || 'rgba(0,0,0,0)';
      const fsVal = st.match(/font-size\s*:\s*(\d+)/i)?.[1] || '16';
      return { fontSize: `${fsVal}px`, opacity: '1', textIndent: '0px', color: fg, backgroundColor: bg };
    }
  };
  sandbox.globalThis = sandbox;
  vm.createContext(sandbox);
  vm.runInContext(EXTRACTOR_CODE, sandbox);
  const snap = await sandbox.__seoSlopAuditor.extractPageSnapshot();
  snap.perfMetrics = null; // Normalize live perf timing so scores compare deterministically
  return snap;
}

test('Extractor Parity Gate: browser DOM extractor and static parseHtmlToSnapshot produce identical scores & findings', async () => {
  const sampleHtml = `<!doctype html>
  <html lang="en">
  <head>
    <title>Engineering notes | AliDevHub</title>
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <meta content="Deep dives into Angular, Signals, RxJS, and front-end architecture." name="description">
    <meta name="author" content="Ali Gamal">
    <link href="https://blog.alidevhub.com/" rel="canonical">
    <link rel="alternate" type="application/rss+xml" href="/feed.xml">
    <meta property="og:image" content="https://blog.alidevhub.com/assets/og.png">
    <script type="application/ld+json">
      {"@context":"https://schema.org","@type":"WebSite","name":"AliDevHub","url":"https://blog.alidevhub.com","author":{"@type":"Person","name":"Ali Gamal","url":"https://alidevhub.com"}}
    </script>
  </head>
  <body>
    <nav><a href="/">Nav Home</a></nav>
    <main>
      <header>
        <h1>Writing about the web.</h1>
      </header>
      <p>Practical notes on Angular resources, hydration, testing, and production debugging.</p>
      <img ng-img="true" fill="" src="https://hackmd.io/_uploads/SJIxfCwzfg.png" alt="Cover illustration for resource chaining" style="position: absolute; width: 100%; height: 100%; inset: 0;">
      <img class="brand-lockup__img" src="/brand/lockup.svg" width="1078" height="258" alt="">
      <img src="https://img.shields.io/badge/Twitter-000000" alt="Twitter">
      <p>Enjoyed this article? Leave a signal without writing a comment.</p>
    </main>
    <footer>
      <a href="https://alidevhub.com">About</a>
      <a href="https://alidevhub.com/privacy">Privacy</a>
    </footer>
  </body>
  </html>`;

  const domSnap = await runDomExtractorInVm(sampleHtml, 'https://blog.alidevhub.com/');
  const staticSnap = parseHtmlToSnapshot(sampleHtml, 'https://blog.alidevhub.com/');

  assert.equal(domSnap.allH1s.length, 1, 'DOM extractor preserves <main><header><h1>');
  assert.equal(staticSnap.allH1s.length, 1, 'Static HTML parser preserves <main><header><h1>');
  assert.equal(domSnap.allH1s[0].text, staticSnap.allH1s[0].text);
  assert.equal(domSnap.paragraphs.length, staticSnap.paragraphs.length);
  assert.equal(domSnap.images.length, staticSnap.images.length);
  assert.equal(domSnap.images[0].isFillMode, true);
  assert.equal(staticSnap.images[0].isFillMode, true);
  assert.equal(domSnap.viewportMeta, staticSnap.viewportMeta);
  assert.deepEqual(Array.from(domSnap.feedLinks), Array.from(staticSnap.feedLinks));
  assert.deepEqual(Array.from(domSnap.mixedContentUrls), Array.from(staticSnap.mixedContentUrls));

  const domAudit = auditPageSnapshot(domSnap);
  const staticAudit = auditPageSnapshot(staticSnap);

  assert.equal(domAudit.pageType, staticAudit.pageType);
  assert.deepEqual(
    domAudit.checks.map((c) => `${c.id}:${c.status}:${c.score}`),
    staticAudit.checks.map((c) => `${c.id}:${c.status}:${c.score}`)
  );
  assert.equal(domAudit.overallScore, staticAudit.overallScore);
  assert.equal(domAudit.voiceScore, staticAudit.voiceScore);
});
