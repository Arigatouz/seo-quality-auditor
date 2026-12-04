/**
 * Shared boundary validation, URL safety, public-suffix, and output-escaping helpers.
 * Zero external dependencies. Runs identically in Chrome Extension pages and Node.js.
 */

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

const LOCAL_HOSTS = new Set(['localhost', '127.0.0.1', '[::1]']);

/**
 * Returns true strictly for valid http:// or https:// URLs.
 */
export function isSafeHttpUrl(rawUrl, baseUrl = undefined) {
  if (!rawUrl || typeof rawUrl !== 'string') return false;
  try {
    const u = baseUrl ? new URL(rawUrl, baseUrl) : new URL(rawUrl);
    return u.protocol === 'http:' || u.protocol === 'https:';
  } catch {
    return false;
  }
}

/**
 * Returns true only when `rawUrl` is a valid http(s) URL matching `expectedOrigin`
 * (and prevents scheme downgrade from https:// to http://).
 */
export function isSameOriginUrl(rawUrl, expectedOrigin, baseUrl = undefined) {
  if (!rawUrl || !expectedOrigin) return false;
  try {
    const target = baseUrl ? new URL(rawUrl, baseUrl) : new URL(rawUrl);
    const expected = new URL(expectedOrigin);
    if (target.protocol !== 'http:' && target.protocol !== 'https:') return false;
    return target.origin === expected.origin;
  } catch {
    return false;
  }
}

/**
 * Validates an AI provider endpoint URL (default or user override).
 * Enforces HTTPS for all remote hosts; allows http:// strictly for localhost / 127.0.0.1.
 */
export function validateAiEndpoint(overrideUrl, defaultEndpoint) {
  const custom = String(overrideUrl || '').trim();
  const target = custom || String(defaultEndpoint || '').trim();
  if (!target) {
    throw new Error('Missing AI provider endpoint URL.');
  }

  let parsed;
  try {
    parsed = new URL(target);
  } catch {
    throw new Error(`Invalid custom endpoint URL: "${target}"`);
  }

  const isLocal = LOCAL_HOSTS.has(parsed.hostname.toLowerCase());
  if (parsed.protocol !== 'https:' && !(parsed.protocol === 'http:' && isLocal)) {
    throw new Error(
      `Custom AI endpoint must use https:// (or http://localhost for local models). Refusing insecure URL "${parsed.protocol}//${parsed.host}".`
    );
  }

  let defaultHost = '';
  try {
    defaultHost = new URL(defaultEndpoint).hostname.toLowerCase();
  } catch {
    defaultHost = '';
  }

  return {
    url: parsed.href,
    origin: parsed.origin,
    originPattern: `${parsed.origin}/*`,
    hostname: parsed.hostname.toLowerCase(),
    isLocal,
    isCustomHost: Boolean(custom && defaultHost && parsed.hostname.toLowerCase() !== defaultHost)
  };
}

/**
 * Computes the registrable domain (eTLD+1) handling common multi-part public suffixes
 * such as .co.uk, .com.au, .github.io, and .vercel.app.
 */
export function getRegistrableDomain(hostname) {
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

/**
 * Safe decodeURIComponent wrapper that never throws URIError on malformed `%` sequences.
 */
export function safeDecodeURIComponent(value) {
  const str = String(value || '');
  try {
    return decodeURIComponent(str);
  } catch {
    return str;
  }
}

/**
 * Escapes text for safe interpolation inside double-quoted HTML attributes.
 */
export function escapeHtmlAttr(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

/**
 * Escapes serialized JSON so it cannot break out of a `<script type="application/ld+json">` tag.
 */
export function escapeJsonForHtmlScript(jsonStr) {
  return String(jsonStr ?? '')
    .replace(/</g, '\\u003c')
    .replace(/>/g, '\\u003e')
    .replace(/&/g, '\\u0026')
    .replace(/\u2028/g, '\\u2028')
    .replace(/\u2029/g, '\\u2029');
}

/**
 * Neutralizes CSV formula injection (=, +, -, @, tab, CR) and quotes cell safely.
 */
export function sanitizeCsvCell(value) {
  let str = String(value ?? '').replace(/\r?\n/g, ' ').trim();
  if (/^[=+\-@\t\r]/.test(str)) {
    str = `'${str}`;
  }
  if (/[",]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

/**
 * Returns a Markdown backtick fence guaranteed not to collide with backticks inside `content`.
 */
export function buildSafeCodeFence(content, lang = 'text') {
  const runs = String(content || '').match(/`{3,}/g) || [];
  const maxRun = runs.reduce((max, r) => Math.max(max, r.length), 2);
  const fence = '`'.repeat(maxRun + 1);
  return { open: `${fence}${lang}`, close: fence };
}
