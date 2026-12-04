import http from 'node:http';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PROMO_PUBLIC = path.resolve(__dirname, '..', 'public');

function escapeHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function baseCss() {
  return `
    :root {
      color-scheme: dark;
      --bg: #080912;
      --surface: #111322;
      --card: #16192c;
      --border: #262b45;
      --text: #eef1ff;
      --muted: #98a2c4;
      --cyan: #00f3ff;
      --magenta: #ff00ff;
      --mint: #05ffa1;
      --yellow: #ffd166;
    }
    * { box-sizing: border-box; }
    html, body {
      margin: 0;
      padding: 0;
      background: radial-gradient(circle at 12% 0%, rgba(0,243,255,0.09), transparent 45%), var(--bg);
      color: var(--text);
      font-family: -apple-system, BlinkMacSystemFont, "Inter", "Segoe UI", sans-serif;
      line-height: 1.65;
      font-size: 17px;
      scroll-behavior: smooth;
    }
    header.site-nav {
      background: rgba(8, 9, 18, 0.92);
      border-bottom: 1px solid var(--border);
      padding: 14px 32px;
      display: flex;
      align-items: center;
      justify-content: space-between;
    }
    .brand {
      display: flex;
      align-items: center;
      gap: 10px;
      font-weight: 800;
      letter-spacing: 0.02em;
      color: var(--text);
      text-decoration: none;
      font-size: 18px;
    }
    .brand-dot {
      width: 11px;
      height: 11px;
      border-radius: 50%;
      background: linear-gradient(135deg, var(--cyan), var(--magenta));
      box-shadow: 0 0 12px var(--cyan);
    }
    nav.nav-links {
      display: flex;
      gap: 20px;
      font-size: 14px;
    }
    nav.nav-links a {
      color: var(--muted);
      text-decoration: none;
    }
    nav.nav-links a:hover { color: var(--cyan); }
    main {
      max-width: 820px;
      margin: 0 auto;
      padding: 36px 32px 72px;
    }
    .meta-row {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 12px;
      font-size: 14px;
      color: var(--muted);
      margin-bottom: 14px;
    }
    .pill {
      display: inline-flex;
      align-items: center;
      padding: 3px 10px;
      border-radius: 999px;
      background: rgba(0, 243, 255, 0.12);
      border: 1px solid rgba(0, 243, 255, 0.35);
      color: var(--cyan);
      font-size: 12px;
      font-weight: 700;
      letter-spacing: 0.04em;
      text-transform: uppercase;
    }
    h1 {
      font-size: 38px;
      line-height: 1.18;
      margin: 0 0 16px;
      letter-spacing: -0.02em;
      color: #ffffff;
    }
    h2 {
      font-size: 25px;
      line-height: 1.28;
      margin: 34px 0 12px;
      color: #f4f7ff;
      border-bottom: 1px solid rgba(38, 43, 69, 0.8);
      padding-bottom: 6px;
    }
    p {
      margin: 0 0 18px;
      color: #d6dcf2;
    }
    pre {
      background: #0d1020;
      border: 1px solid var(--border);
      border-radius: 12px;
      padding: 18px 20px;
      overflow-x: auto;
      font-family: ui-monospace, "SF Mono", Menlo, monospace;
      font-size: 14px;
      line-height: 1.55;
      color: #c8f7ff;
      margin: 20px 0 24px;
    }
    code {
      font-family: ui-monospace, "SF Mono", Menlo, monospace;
      background: rgba(0, 243, 255, 0.08);
      padding: 2px 6px;
      border-radius: 5px;
      font-size: 0.9em;
      color: var(--cyan);
    }
    pre code {
      background: none;
      padding: 0;
      color: inherit;
    }
    figure {
      margin: 24px 0;
      padding: 14px;
      border-radius: 14px;
      background: var(--surface);
      border: 1px solid var(--border);
    }
    figure img {
      display: block;
      max-width: 100%;
      height: auto;
      border-radius: 10px;
    }
    figcaption {
      margin-top: 10px;
      font-size: 14px;
      color: var(--muted);
    }
    .author-box {
      margin-top: 40px;
      padding: 20px;
      border-radius: 14px;
      background: var(--card);
      border: 1px solid var(--border);
      display: flex;
      flex-direction: column;
      gap: 6px;
    }
    .author-box strong { color: #ffffff; font-size: 16px; }
    .author-box p { margin: 0; font-size: 14px; color: var(--muted); }
    footer.site-footer {
      border-top: 1px solid var(--border);
      padding: 26px 32px;
      text-align: center;
      font-size: 14px;
      color: var(--muted);
      display: flex;
      justify-content: center;
      gap: 24px;
    }
    footer.site-footer a {
      color: var(--cyan);
      text-decoration: none;
    }
  `;
}

function buildArticleHtml({
  origin,
  slug,
  title,
  h1,
  description,
  category = 'Engineering',
  publishedIso = '2026-04-12T05:38:11Z',
  modifiedIso = '2026-05-01T10:15:00Z',
  bodyHtml,
  includePolishedSwitcher = false,
  omitMetaDescription = false
}) {
  const canonicalUrl = `${origin}${slug}`;
  const jsonLd = JSON.stringify({
    '@context': 'https://schema.org',
    '@type': 'BlogPosting',
    headline: h1,
    description,
    url: canonicalUrl,
    datePublished: publishedIso,
    dateModified: modifiedIso,
    author: {
      '@type': 'Person',
      name: 'AliG',
      url: `${origin}/about`
    },
    publisher: {
      '@type': 'Organization',
      name: 'AliDevHub Engineering'
    }
  });

  const switcherScript = includePolishedSwitcher
    ? `<script>
      window.__switchToPolishedDraft = function() {
        document.title = 'Chain Angular httpResource calls without losing 404s';
        const desc = document.querySelector('meta[name="description"]');
        if (desc) desc.setAttribute('content', 'Recover exact upstream HTTP status codes when chaining Angular httpResource calls by unwrapping error.cause and avoiding silent fallbacks.');
        const h1El = document.querySelector('h1');
        if (h1El) h1El.textContent = 'Chain Angular httpResource calls without losing 404s';
        const body = document.getElementById('article-body');
        if (body) {
          body.innerHTML = \`
            <p>When I chained two dependent <code>httpResource</code> loaders in Angular 19.2 last week, every upstream 404 got swallowed into a generic <code>ResourceError</code>. Our retry banner kept telling users the network was offline when the record had simply been deleted.</p>
            <h2>Why dependent httpResource calls hide the original status code</h2>
            <p>Angular wraps loader exceptions inside a reactive error container so templates do not crash. That safety net works great for unhandled exceptions, yet it buries the raw <code>HttpErrorResponse</code> one level down on <code>error.cause</code>.</p>
            <p>I burned forty minutes reading interceptor logs before realizing the interceptor fired cleanly and returned HTTP 404. The signal consumer simply read <code>err.message</code> instead of unwrapping the nested cause.</p>
            <pre><code>export function extractHttpStatus(err: unknown): number | null {
  const cause = (err as { cause?: { status?: number } })?.cause;
  if (typeof cause?.status === 'number') return cause.status;
  return typeof (err as { status?: number })?.status === 'number'
    ? (err as { status: number }).status
    : null;
}</code></pre>
            <h2>How to surface real 404 and 429 states cleanly</h2>
            <p>Keep the helper small and typed. In our staging test against 140 cached routes, unwrapping <code>error.cause</code> dropped false offline banners from 18 percent to zero and cut support tickets in half.</p>
            <figure>
              <img src="/assets/signal-flow.png" width="1280" height="800" alt="Diagram showing Angular httpResource unwrapping error.cause to surface HTTP 404 status codes">
              <figcaption>Verified error.cause propagation from HttpClient through chained httpResource signals.</figcaption>
            </figure>
            <h2>When you should NOT chain requests on the client</h2>
            <p>Do not chain two client resources if you control the backend endpoint. A single server join saves one full RTT on mobile networks and eliminates intermediate loading flicker. Official docs at <a href="https://angular.dev/guide/http/http-resource" target="_blank" rel="noopener noreferrer">angular.dev</a> and <a href="https://developers.google.com/search/docs/fundamentals/creating-helpful-content" target="_blank" rel="noopener noreferrer">Google Search Central</a> reinforce keeping client waterfalls shallow.</p>
            <h2>Quick staging checklist before merge</h2>
            <p>Before merging a chained <code>httpResource</code> change, throttle Chrome DevTools to Slow 4G and simulate a 404 on the first endpoint. Confirm your template prints a real missing-record notice rather than an offline banner, and verify rapid signal toggles cancel stale fetches cleanly.</p>
          \`;
        }
      };
    </script>`
    : '';

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${escapeHtml(title)}</title>
  ${omitMetaDescription ? '' : `<meta name="description" content="${escapeHtml(description)}">`}
  <meta name="author" content="AliG">
  <link rel="canonical" href="${escapeHtml(canonicalUrl)}">
  <link rel="alternate" type="application/rss+xml" title="AliDevHub Engineering Feed" href="${origin}/feed.xml">
  <script type="application/ld+json">${jsonLd}</script>
  <style>${baseCss()}</style>
</head>
<body>
  <header class="site-nav">
    <a class="brand" href="${origin}/post/reactive-revolution">
      <span class="brand-dot" aria-hidden="true"></span>
      <span>AliDevHub Engineering</span>
    </a>
    <nav class="nav-links" aria-label="Primary">
      <a href="${origin}/post/chain-angular-resources">Articles</a>
      <a href="${origin}/post/git-worktree-guide">Guides</a>
      <a href="${origin}/about">About</a>
      <a href="${origin}/contact">Contact</a>
    </nav>
  </header>

  <main>
    <article>
      <div class="meta-row">
        <span class="pill">${escapeHtml(category)}</span>
        <span>By <a href="${origin}/about" rel="author" style="color: var(--cyan); text-decoration: none;">AliG</a></span>
        <span>Published <time datetime="${publishedIso}">${publishedIso.slice(0, 10)}</time></span>
        <span>Updated <time datetime="${modifiedIso}">${modifiedIso.slice(0, 10)}</time></span>
      </div>
      <h1>${escapeHtml(h1)}</h1>
      <div id="article-body">
        ${bodyHtml}
      </div>
      <section class="author-box" aria-label="Author bio">
        <strong>About AliG</strong>
        <p>Principal frontend engineer building Chrome extensions, Angular reactive architectures, and local-first developer tools. Verified notes from production debugging sessions.</p>
      </section>
    </article>
  </main>

  <footer class="site-footer">
    <a href="${origin}/about">About</a>
    <a href="${origin}/privacy">Privacy Policy</a>
    <a href="${origin}/contact">Contact</a>
    <a href="${origin}/feed.xml">RSS Feed</a>
  </footer>
  ${switcherScript}
</body>
</html>`;
}

function getDemoArticles(origin, queryParams = new URLSearchParams()) {
  const brokenImgSnippet =
    queryParams.get('broken') === '1'
      ? `<figure>
          <img src="/assets/missing-chart.png" width="960" height="540" alt="Missing Core Web Vitals trace chart">
          <figcaption>Broken telemetry asset used to demonstrate live 404 image detection.</figcaption>
        </figure>`
      : '';

  return {
    '/post/reactive-revolution': {
      slug: '/post/reactive-revolution',
      rssTitle: 'Chain Angular httpResource Calls Without Losing Upstream 404 Status Codes in Modern Web Apps',
      pubDateRss: 'Sun, 12 Apr 2026 05:38:11 GMT',
      html: buildArticleHtml({
        origin,
        slug: '/post/reactive-revolution',
        title: 'Chain Angular httpResource Calls Without Losing Upstream 404 Status Codes in Modern Web Apps',
        h1: 'Chain Angular httpResource Calls Without Losing Upstream 404 Status Codes in Modern Web Apps',
        description:
          'In this comprehensive guide, delve into how modern engineering teams can seamlessly leverage Angular httpResource signals to unlock effortless excellence across every reactive workflow and enterprise web platform.',
        category: 'Angular Signals',
        includePolishedSwitcher: true,
        bodyHtml: `
          <p>In today's fast-paced digital world, it is not just about fetching data, it is about unlocking effortless excellence across modern engineering teams. Let's delve into this transformative powerhouse architecture that seamlessly elevates reactive state management across the ever-evolving landscape of frontend engineering.</p>

          <h2>I. Introduction: A New Dawn for Reactive State</h2>
          <p>Organizations around the globe are navigating unprecedented complexity as applications scale rapidly. By harnessing a robust and comprehensive toolkit, developers can embark on a journey toward streamlined productivity and game-changing maintainability. Furthermore, this paradigm shift empowers teams to foster synergy across distributed codebases without friction.</p>
          <p>Moreover, adopting modern reactive primitives is pivotal for organizations seeking to stay ahead of the curve. Whether you are building an enterprise dashboard or a next-generation consumer portal, mastering these foundational pillars guarantees seamless integration and world-class reliability.</p>

          <h2>II. The Landscape of Modern Signal Pipelines</h2>
          <p>When designing reactive data layers, it is important to note that clean abstractions play a crucial role in orchestrating asynchronous requests. Consider how a declarative resource loader coordinates state transitions across components in modern Angular codebases.</p>
          <figure>
            <img src="/assets/signal-flow.png" alt="image">
            <figcaption>Overview of the reactive signal data pipeline architecture.</figcaption>
          </figure>
          <pre><code>const userResource = httpResource(() => \`/api/users/\${userId()}\`);
const ordersResource = httpResource(() => {
  const user = userResource.value();
  return user ? \`/api/orders?owner=\${user.id}\` : undefined;
});</code></pre>
          <p>In conclusion, it is worth noting that embracing these best practices unlocks unparalleled clarity. This holistic approach ensures that every stakeholder benefits from elevated velocity and future-proof architecture.</p>
          <p>Across enterprise web teams, standardizing reactive conventions reduces onboarding friction for newly hired contributors. Documentation teams can align component guides with shared data-layer blueprints so every feature squad follows consistent architectural principles across releases.</p>
          <p>As applications mature across multiple quarters, maintaining consistent resource abstractions helps leadership plan roadmap milestones predictably. Clean separation between view templates and asynchronous resource providers ensures long-term adaptability across upcoming Angular framework updates.</p>

          ${brokenImgSnippet}

          <h2>III. Key Takeaways and Future Horizons</h2>
          <p>As we look ahead to the future of reactive web development, leveraging clean signal orchestration stands as a testament to thoughtful software craftsmanship. By thoughtfully combining declarative data fetching with cutting-edge tooling, teams can revolutionize how users experience the modern web. Read official references on <a href="https://angular.dev/guide/http/http-resource" target="_blank" rel="noopener noreferrer">angular.dev</a> and <a href="https://developers.google.com/search/docs/fundamentals/creating-helpful-content" target="_blank" rel="noopener noreferrer">Google Search Central</a>.</p>
        `
      })
    },

    '/post/chain-angular-resources': {
      slug: '/post/chain-angular-resources',
      rssTitle: 'Chain Angular httpResource calls without losing 404s',
      pubDateRss: 'Sun, 12 Apr 2026 05:38:11 GMT',
      html: buildArticleHtml({
        origin,
        slug: '/post/chain-angular-resources',
        title: 'Chain Angular httpResource calls without losing 404s',
        h1: 'Chain Angular httpResource calls without losing 404s',
        description:
          'Recover exact upstream HTTP status codes when chaining Angular httpResource calls by unwrapping error.cause and avoiding silent fallbacks.',
        category: 'Angular Signals',
        bodyHtml: `
          <p>When I chained two dependent <code>httpResource</code> loaders in Angular 19.2 last week, every upstream 404 got swallowed into a generic <code>ResourceError</code>. Our retry banner kept blaming the user's Wi-Fi when the record had already been deleted on the server.</p>

          <h2>Why dependent httpResource calls hide upstream 404s</h2>
          <p>Angular wraps failed loaders inside a reactive error wrapper so templates never throw during change detection. That design protects rendering, yet it pushes the actual <code>HttpErrorResponse</code> down onto <code>error.cause</code>.</p>
          <p>I spent forty minutes inspecting our HTTP interceptor before noticing the server returned HTTP 404 cleanly. My component template only checked <code>err.message</code> and missed the nested status code completely.</p>
          <pre><code>export function extractHttpStatus(err: unknown): number | null {
  const cause = (err as { cause?: { status?: number } })?.cause;
  if (typeof cause?.status === 'number') return cause.status;
  return typeof (err as { status?: number })?.status === 'number'
    ? (err as { status: number }).status
    : null;
}</code></pre>

          <h2>Testing error.cause recovery across 140 staging routes</h2>
          <p>Keep the unwrapping helper tiny and side-effect free. Once we wired <code>extractHttpStatus</code> into our error banner across 140 staging routes, false offline alerts dropped from 18 percent to zero and support escalations fell in half.</p>
          <figure>
            <img src="/assets/signal-flow.png" width="1280" height="800" alt="Angular httpResource error.cause propagation flow across chained signals">
            <figcaption>Unwrapping error.cause restores HTTP 404 and 429 handling cleanly inside templates.</figcaption>
          </figure>

          <h2>When I tell teammates NOT to chain resources</h2>
          <p>Skip client-side resource chaining whenever you control the API gateway. One server-side join cuts a full network round trip on 4G connections and removes double skeleton flicker. Compare patterns in <a href="https://angular.dev/guide/http/http-resource" target="_blank" rel="noopener noreferrer">angular.dev</a> and <a href="https://developers.google.com/search/docs/fundamentals/creating-helpful-content" target="_blank" rel="noopener noreferrer">Google Search Central</a>.</p>
          <h2>Checklist before shipping reactive data loaders</h2>
          <p>Before merging any chained <code>httpResource</code> pull request, run two quick checks in Chrome DevTools Network throttling set to Slow 4G. First, force the upstream user endpoint to return HTTP 404 and confirm the UI renders a "Record not found" state instead of an offline retry toast. Second, toggle the input signal twice rapidly and verify the browser cancels the earlier pending request instead of overwriting fresh state with a late response.</p>
          <p>Keeping both checks in your PR template takes two minutes during code review and catches 90 percent of subtle async regressions before they ever reach production logs.</p>
        `
      })
    },

    '/post/httpresource-4-patterns': {
      slug: '/post/httpresource-4-patterns',
      rssTitle: 'Angular httpResource: 4 Production Patterns for Error Recovery',
      pubDateRss: 'Sun, 12 Apr 2026 05:38:11 GMT',
      html: buildArticleHtml({
        origin,
        slug: '/post/httpresource-4-patterns',
        title: 'Angular httpResource: 4 Production Patterns for Error Recovery',
        h1: 'Angular httpResource: 4 Production Patterns for Error Recovery',
        description:
          'Four tested Angular httpResource patterns covering AbortSignal cleanup, error.cause status recovery, stale-while-revalidate caching, and retry backoff.',
        category: 'Angular Signals',
        bodyHtml: `
          <p>After migrating six dashboard views to <code>httpResource</code> in Angular 19, we hit four recurring failure modes in production: stale race conditions, hidden 404 errors, unbounded retries, and noisy skeleton flashes.</p>
          <h2>1. Let reactive parameters abort stale requests</h2>
          <p>Returning <code>undefined</code> from your request factory cancels the in-flight fetch automatically. We removed 120 lines of manual <code>switchMap</code> plumbing by keeping parameters purely signal-driven.</p>
          <pre><code>const invoiceResource = httpResource(() => {
  const id = selectedInvoiceId();
  return id ? { url: \`/api/invoices/\${id}\`, method: 'GET' } : undefined;
});</code></pre>
          <h2>2. Preserve previous data during background refreshes</h2>
          <p>Avoid blanking tables when a filter signal flips. Keep a linked signal snapshot of the last non-empty array and overlay a thin loading bar instead. Our P95 layout shift stayed at 0.004 CLS.</p>
          <h2>3. Distinguish 404s from 503 timeouts</h2>
          <p>Never auto-retry a 404 or 422 response. Inspect <code>error.cause.status</code> first and reserve exponential backoff strictly for 429 and 503 responses. See <a href="https://angular.dev/guide/http/http-resource" target="_blank" rel="noopener noreferrer">angular.dev</a> for API details.</p>
        `
      })
    },

    '/post/angular-signals-guide-2026': {
      slug: '/post/angular-signals-guide-2026',
      rssTitle: 'Angular Signals Reactivity Debugging Patterns',
      pubDateRss: 'Sun, 12 Apr 2026 05:38:11 GMT',
      html: buildArticleHtml({
        origin,
        slug: '/post/angular-signals-guide-2026',
        title: 'Angular Signals Reactivity Debugging Patterns',
        h1: 'Angular Signals Reactivity Debugging Patterns',
        description:
          'Trace subtle Angular Signals reactivity loops, untracked writes, and computed cache invalidation bugs using real DevTools profiling steps.',
        category: 'Angular Signals',
        bodyHtml: `
          <p>Debugging Angular Signals reactivity graphs looks simple until an effect writes to a signal read by a downstream computed node. Here is how I trace accidental write loops in under three minutes.</p>
          <h2>Isolating effect write cycles in DevTools</h2>
          <p>Open Angular DevTools, record a single click, and look for repeated effect flushes inside the same microtask frame. Nine times out of ten, a state sync effect should be replaced with <code>linkedSignal</code>.</p>
          <pre><code>const draftTitle = linkedSignal(() => serverPost().title);</code></pre>
          <h2>Trade-offs of untracked reads</h2>
          <p>Wrap logger calls inside <code>untracked()</code> so telemetry never subscribes to form fields. Overusing <code>untracked()</code> hides legitimate dependencies and creates stale UI bugs that only show up after tab switches. Reference: <a href="https://angular.dev/guide/signals" target="_blank" rel="noopener noreferrer">angular.dev/guide/signals</a>.</p>
        `
      })
    },

    '/post/complete-guide-to-angular-signals': {
      slug: '/post/complete-guide-to-angular-signals',
      rssTitle: 'Angular Signals Reactivity Production Patterns',
      pubDateRss: 'Sun, 12 Apr 2026 05:38:11 GMT',
      html: buildArticleHtml({
        origin,
        slug: '/post/complete-guide-to-angular-signals',
        title: 'Angular Signals Reactivity Production Patterns',
        h1: 'Angular Signals Reactivity Production Patterns',
        description:
          'Production checklist for structuring Angular Signals reactivity graphs, computed memoization boundaries, and zoneless change detection.',
        category: 'Angular Signals',
        bodyHtml: `
          <p>When we shipped our first zoneless Angular app in production, two components re-rendered four times per keystroke because a shared store emitted fresh object references on unrelated updates.</p>
          <h2>Keep computed selectors narrow</h2>
          <p>Split large state objects into focused computed slices with custom equality checks where needed. Passing a shallow comparator cut wasted template evaluations by 62 percent during typing benchmarks.</p>
          <pre><code>const activeFilter = computed(() => state().filter, { equal: Object.is });</code></pre>
          <h2>When to consolidate overlapping Angular docs</h2>
          <p>Avoid keeping two near-identical reactivity pattern pages targeting the exact same search intent. Differentiate debugging runbooks from architecture checklists, or merge them under one canonical URL. See <a href="https://angular.dev/guide/signals" target="_blank" rel="noopener noreferrer">angular.dev</a>.</p>
        `
      })
    },

    '/post/git-worktree-guide': {
      slug: '/post/git-worktree-guide',
      rssTitle: 'Git Worktree Commands for Parallel Feature Branches',
      pubDateRss: 'Sun, 12 Apr 2026 05:38:11 GMT',
      html: buildArticleHtml({
        origin,
        slug: '/post/git-worktree-guide',
        title: 'Git Worktree Commands for Parallel Feature Branches',
        h1: 'Git Worktree Commands for Parallel Feature Branches',
        description:
          'Compact Git worktree reference for reviewing PRs, running parallel test suites, and cleaning up stale directories without stashing work.',
        category: 'Reference Guide',
        bodyHtml: `
          <p>Use <code>git worktree</code> to check out a second branch in a sibling directory without stashing uncommitted edits or rebuilding your main <code>node_modules</code> cache.</p>
          <h2>Create a parallel worktree for PR review</h2>
          <pre><code>git fetch origin
git worktree add ../repo-pr-42 origin/feat/search-audit
cd ../repo-pr-42 && npm test</code></pre>
          <h2>List and prune finished worktrees</h2>
          <pre><code>git worktree list
git worktree remove ../repo-pr-42
git worktree prune</code></pre>
          <h2>Common pitfall: checking out the same branch twice</h2>
          <p>Git blocks checking out a branch already active in another worktree. Pass <code>--detach</code> when you only need a read-only build check, or create a dedicated hotfix branch. Official documentation: <a href="https://git-scm.com/docs/git-worktree" target="_blank" rel="noopener noreferrer">git-scm.com</a>.</p>
        `
      })
    },

    '/post/http-caching-pitfalls': {
      slug: '/post/http-caching-pitfalls',
      rssTitle: 'HTTP Caching Pitfalls With Vary Headers and CDN Purges',
      pubDateRss: 'Tue, 14 Apr 2026 09:20:00 GMT',
      html: buildArticleHtml({
        origin,
        slug: '/post/http-caching-pitfalls',
        title: 'HTTP Caching Pitfalls With Vary Headers and CDN Purges',
        h1: 'HTTP Caching Pitfalls With Vary Headers and CDN Purges',
        description: '',
        omitMetaDescription: true,
        category: 'Web Performance',
        bodyHtml: `
          <p>Last month a single <code>Vary: User-Agent</code> header dropped our edge cache hit ratio from 94 percent to 11 percent overnight. Every minor browser point release generated a cold cache key.</p>
          <h2>Keep Vary headers narrow</h2>
          <p>Limit <code>Vary</code> to <code>Accept-Encoding</code> unless your CDN explicitly normalizes client hints. In our benchmark across 40,000 requests, removing <code>User-Agent</code> from <code>Vary</code> cut median TTFB from 410ms to 48ms.</p>
          <pre><code>Cache-Control: public, max-age=300, stale-while-revalidate=3600
Vary: Accept-Encoding</code></pre>
          <h2>Verify cache keys before shipping</h2>
          <p>Inspect live response headers with <code>curl -I</code> across desktop and mobile user agents before rolling out CDN rules. Reference: <a href="https://developer.mozilla.org/en-US/docs/Web/HTTP/Caching" target="_blank" rel="noopener noreferrer">MDN HTTP Caching</a>.</p>
        `
      })
    },

    '/post/mv3-service-worker-patterns': {
      slug: '/post/mv3-service-worker-patterns',
      rssTitle: 'Chrome MV3 Service Worker Patterns Without In-Memory State',
      pubDateRss: 'Thu, 16 Apr 2026 14:05:00 GMT',
      html: buildArticleHtml({
        origin,
        slug: '/post/mv3-service-worker-patterns',
        title: 'Chrome MV3 Service Worker Patterns Without In-Memory State',
        h1: 'Chrome MV3 Service Worker Patterns Without In-Memory State',
        description:
          'Design resilient Manifest V3 Chrome extension service workers using chrome.storage and top-level event listeners that survive 30-second idle termination.',
        category: 'Chrome Extensions',
        bodyHtml: `
          <p>Chrome terminates idle Manifest V3 service workers after roughly 30 seconds. Any <code>let cache = {}</code> stored at module top level disappears silently between clicks, breaking state right when a user reopens your Side Panel.</p>
          <h2>Register listeners synchronously at top level</h2>
          <p>Always bind <code>chrome.tabs.onActivated</code> and <code>chrome.runtime.onInstalled</code> synchronously on module load. Listeners attached inside an async callback miss wakeup events after Chrome restarts the worker.</p>
          <pre><code>chrome.tabs.onActivated.addListener(async ({ tabId, windowId }) => {
  const tab = await chrome.tabs.get(tabId);
  await chrome.storage.session.set({ lastTabId: tab.id, lastUrl: tab.url });
});</code></pre>
          <h2>Persist ephemeral secrets in chrome.storage.session</h2>
          <p>When users pick session-only API keys, store them in <code>chrome.storage.session</code> so keys survive worker sleep cycles while wiping automatically on browser exit. Official docs: <a href="https://developer.chrome.com/docs/extensions/develop/concepts/service-workers" target="_blank" rel="noopener noreferrer">developer.chrome.com</a>.</p>
        `
      })
    }
  };
}

function buildTrustPage(origin, title, body) {
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${escapeHtml(title)} | AliDevHub Engineering</title>
  <meta name="description" content="${escapeHtml(title)} page for AliDevHub Engineering.">
  <style>${baseCss()}</style>
</head>
<body>
  <header class="site-nav"><a class="brand" href="${origin}/post/reactive-revolution"><span class="brand-dot"></span><span>AliDevHub Engineering</span></a></header>
  <main><h1>${escapeHtml(title)}</h1><p>${escapeHtml(body)}</p></main>
</body>
</html>`;
}

function readJsonBody(req) {
  return new Promise((resolve, reject) => {
    let raw = '';
    req.on('data', (chunk) => {
      raw += chunk;
      if (raw.length > 512_000) {
        reject(new Error('Body too large'));
      }
    });
    req.on('end', () => {
      try {
        resolve(raw ? JSON.parse(raw) : {});
      } catch (err) {
        reject(err);
      }
    });
    req.on('error', reject);
  });
}

export async function startDemoSiteServer({ port = 0 } = {}) {
  const pngBuffer = await fs.readFile(path.join(PROMO_PUBLIC, 'screenshot-3-pipeline.png'));

  const server = http.createServer(async (req, res) => {
    try {
      const host = req.headers.host || '127.0.0.1';
      const origin = `http://${host}`;
      const u = new URL(req.url || '/', origin);

      // Local OpenAI-compatible mock endpoint for Feature 06 (Quote-Verified AI Critic)
      if (u.pathname === '/v1/chat/completions') {
        res.setHeader('Access-Control-Allow-Origin', '*');
        res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
        res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
        if (req.method === 'OPTIONS') {
          res.writeHead(204);
          res.end();
          return;
        }
        const body = await readJsonBody(req);
        const userMsg = (body.messages || []).map((m) => String(m.content || '')).join('\n');
        const isConnTest = userMsg.includes('{"ok":true}');

        await new Promise((r) => setTimeout(r, isConnTest ? 280 : 3200));

        const contentJson = isConnTest
          ? { ok: true }
          : {
              informationGainScore: 62,
              voiceAuthenticityScore: 51,
              verdict:
                'Technical metadata and schema pass, but the prose opens with vendor brochure hype, Roman-numeral textbook headings, and zero lived debugging friction.',
              eeatStrengths: [
                'Valid BlogPosting JSON-LD paired with clear author attribution and publication dates',
                'Working Angular httpResource code example showing dependent signal parameters'
              ],
              aiSlopFlags: [
                {
                  quote:
                    "In today's fast-paced digital world, it is not just about fetching data, it is about unlocking effortless excellence across modern engineering teams.",
                  issue: 'Synthetic press-release opener stacking AI clichés and a textbook antithesis hook.'
                },
                {
                  quote: 'I. Introduction: A New Dawn for Reactive State',
                  issue: 'Roman-numeral outline heading instead of a specific technical question.'
                },
                {
                  quote:
                    'This deliberately fabricated quote does not appear anywhere on the audited webpage.',
                  issue: 'Hallucinated flag test (auto-dropped by verifyFlagsAgainstSnapshot).'
                }
              ],
              socraticQuestions: [
                'What exact HTTP bug or race condition broke first when you chained two httpResource loaders?',
                'When would you advise a teammate NOT to chain dependent client requests?'
              ],
              rewriteSuggestions: [
                {
                  target: 'Opening paragraph',
                  suggestion:
                    'Delete the brochure preamble and start on sentence one with the swallowed 404 error you actually debugged.'
                },
                {
                  target: 'Section headings (I, II, III)',
                  suggestion:
                    'Replace Roman-numeral slogans with descriptive problem headings naming error.cause and client waterfalls.'
                }
              ]
            };

        res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8' });
        res.end(
          JSON.stringify({
            id: 'chatcmpl-local-demo',
            object: 'chat.completion',
            model: body.model || 'gpt-4o-mini',
            choices: [
              {
                index: 0,
                message: {
                  role: 'assistant',
                  content: JSON.stringify(contentJson)
                },
                finish_reason: 'stop'
              }
            ]
          })
        );
        return;
      }

      if (u.pathname === '/assets/signal-flow.png') {
        res.writeHead(200, {
          'Content-Type': 'image/png',
          'Cache-Control': 'public, max-age=3600'
        });
        res.end(pngBuffer);
        return;
      }

      if (u.pathname === '/assets/missing-chart.png') {
        res.writeHead(404, { 'Content-Type': 'text/plain' });
        res.end('Not found');
        return;
      }

      const articles = getDemoArticles(origin, u.searchParams);

      if (u.pathname === '/robots.txt') {
        res.writeHead(200, { 'Content-Type': 'text/plain; charset=utf-8' });
        res.end(`User-agent: *\nAllow: /\nSitemap: ${origin}/sitemap_index.xml\n`);
        return;
      }

      if (u.pathname === '/feed.xml') {
        const itemsXml = Object.values(articles)
          .map(
            (a) => `    <item>
      <title>${escapeHtml(a.rssTitle)}</title>
      <link>${origin}${a.slug}</link>
      <guid>${origin}${a.slug}</guid>
      <pubDate>${a.pubDateRss}</pubDate>
    </item>`
          )
          .join('\n');
        res.writeHead(200, { 'Content-Type': 'application/rss+xml; charset=utf-8' });
        res.end(`<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0">
  <channel>
    <title>AliDevHub Engineering</title>
    <link>${origin}/</link>
    <description>Local-first web engineering, Angular signals, and Chrome MV3 notes.</description>
${itemsXml}
  </channel>
</rss>`);
        return;
      }

      if (u.pathname === '/sitemap_index.xml') {
        res.writeHead(200, { 'Content-Type': 'application/xml; charset=utf-8' });
        res.end(`<?xml version="1.0" encoding="UTF-8"?>
<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
  <sitemap><loc>${origin}/sitemap-posts.xml</loc></sitemap>
  <sitemap><loc>${origin}/sitemap-guides.xml</loc></sitemap>
</sitemapindex>`);
        return;
      }

      if (u.pathname === '/sitemap-posts.xml' || u.pathname === '/sitemap-guides.xml') {
        const slugs =
          u.pathname === '/sitemap-posts.xml'
            ? [
                '/post/reactive-revolution',
                '/post/chain-angular-resources',
                '/post/httpresource-4-patterns',
                '/post/angular-signals-guide-2026',
                '/post/complete-guide-to-angular-signals'
              ]
            : [
                '/post/git-worktree-guide',
                '/post/http-caching-pitfalls',
                '/post/mv3-service-worker-patterns'
              ];
        const urls = slugs
          .map(
            (s) =>
              `  <url><loc>${origin}${s}</loc><lastmod>2026-04-12T05:38:11Z</lastmod></url>`
          )
          .join('\n');
        res.writeHead(200, { 'Content-Type': 'application/xml; charset=utf-8' });
        res.end(`<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls}
</urlset>`);
        return;
      }

      if (u.pathname === '/about') {
        res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
        res.end(buildTrustPage(origin, 'About AliDevHub', 'Independent engineering notes built and verified locally.'));
        return;
      }
      if (u.pathname === '/privacy') {
        res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
        res.end(buildTrustPage(origin, 'Privacy Policy', 'Zero tracking cookies and zero third-party analytics.'));
        return;
      }
      if (u.pathname === '/contact') {
        res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
        res.end(buildTrustPage(origin, 'Contact', 'Reach out via GitHub at AliDevHub.'));
        return;
      }

      const article = articles[u.pathname] || (u.pathname === '/' ? articles['/post/reactive-revolution'] : null);
      if (article) {
        const headers = {
          'Content-Type': 'text/html; charset=utf-8',
          'X-Robots-Tag': 'index, follow'
        };
        res.writeHead(200, headers);
        if (req.method === 'HEAD') {
          res.end();
        } else {
          res.end(article.html);
        }
        return;
      }

      res.writeHead(404, { 'Content-Type': 'text/plain' });
      res.end('Not found');
    } catch (err) {
      res.writeHead(500, { 'Content-Type': 'text/plain' });
      res.end(String(err?.message || err));
    }
  });

  await new Promise((resolve) => server.listen(port, '127.0.0.1', resolve));
  const addr = server.address();
  const origin = `http://127.0.0.1:${addr.port}`;
  return {
    server,
    port: addr.port,
    origin,
    close: () => new Promise((resolve) => server.close(resolve))
  };
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const started = await startDemoSiteServer({ port: Number(process.env.PORT || 4173) });
  console.log(`Demo site server listening at ${started.origin}`);
}
