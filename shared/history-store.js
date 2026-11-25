/**
 * Persistent Before/After Score History & User Settings in chrome.storage.local.
 */

import { buildAuditDiff } from './audit-engine.js';

const HISTORY_KEY = 'auditHistoryByUrl';
const SETTINGS_KEY = 'auditorSettings';
const MAX_URLS = 30;
const MAX_REVISIONS_PER_URL = 10;

export const DEFAULT_SETTINGS = {
  theme: 'auto', // 'auto' | 'dark' | 'light'
  autoAudit: false,
  promptTone: 'technical', // 'technical' | 'tutorial' | 'general'
  promptIncludeContent: true,
  promptMaxChars: 6000,
  aiProvider: 'gemini',
  aiModel: 'gemini-2.5-flash',
  aiApiKey: '',
  aiEndpointOverride: '',
  aiKeysByProvider: {},
  aiModelsByProvider: {},
  aiEndpointsByProvider: {}
};

export function normalizeUrlKey(rawUrl) {
  try {
    const u = new URL(rawUrl);
    return u.origin + u.pathname.replace(/\/+$/, '');
  } catch {
    return rawUrl || '';
  }
}

export async function loadSettings() {
  const res = await chrome.storage.local.get([SETTINGS_KEY, 'autoAudit']);
  const saved = res[SETTINGS_KEY] || {};
  return {
    ...DEFAULT_SETTINGS,
    ...saved,
    autoAudit: saved.autoAudit ?? Boolean(res.autoAudit)
  };
}

export async function saveSettings(partial) {
  const current = await loadSettings();
  const next = { ...current, ...partial };
  await chrome.storage.local.set({
    [SETTINGS_KEY]: next,
    autoAudit: Boolean(next.autoAudit)
  });
  return next;
}

export async function recordAuditResult(audit, title = '') {
  const key = normalizeUrlKey(audit.url);
  if (!key) return { diff: null, revisions: [] };

  const { [HISTORY_KEY]: map = {} } = await chrome.storage.local.get(HISTORY_KEY);
  const existing = Array.isArray(map[key]) ? map[key] : [];
  const previous = existing[0] || null;
  const diff = buildAuditDiff(previous, audit);

  const entry = {
    url: audit.url,
    title: title || audit.url,
    overallScore: audit.overallScore,
    riskLevel: audit.riskLevel,
    riskLabel: audit.riskLabel,
    counts: audit.counts,
    issueIds: (audit.checks || [])
      .filter((c) => c.status === 'fail' || c.status === 'warn')
      .map((c) => c.id),
    capturedAt: audit.capturedAt || new Date().toISOString()
  };

  // Avoid duplicate consecutive entries if score & issue set are identical within 10s
  const prevTime = previous ? Date.parse(previous.capturedAt) : 0;
  const curTime = Date.parse(entry.capturedAt);
  const sameFingerprint =
    previous &&
    previous.overallScore === entry.overallScore &&
    JSON.stringify(previous.issueIds) === JSON.stringify(entry.issueIds);

  let updatedList;
  if (sameFingerprint && curTime - prevTime < 60_000) {
    updatedList = [entry, ...existing.slice(1)];
  } else {
    updatedList = [entry, ...existing].slice(0, MAX_REVISIONS_PER_URL);
  }

  map[key] = updatedList;

  // Trim oldest URLs beyond MAX_URLS
  const sortedEntries = Object.entries(map).sort((a, b) => {
    const ta = Date.parse(a[1]?.[0]?.capturedAt || 0);
    const tb = Date.parse(b[1]?.[0]?.capturedAt || 0);
    return tb - ta;
  });
  const trimmedMap = Object.fromEntries(sortedEntries.slice(0, MAX_URLS));

  await chrome.storage.local.set({ [HISTORY_KEY]: trimmedMap });
  return { diff, revisions: updatedList };
}

export async function getAllHistory() {
  const { [HISTORY_KEY]: map = {} } = await chrome.storage.local.get(HISTORY_KEY);
  return Object.entries(map)
    .map(([urlKey, revisions]) => ({ urlKey, revisions }))
    .sort((a, b) => {
      const ta = Date.parse(a.revisions?.[0]?.capturedAt || 0);
      const tb = Date.parse(b.revisions?.[0]?.capturedAt || 0);
      return tb - ta;
    });
}

export async function clearHistoryForUrl(rawUrl) {
  const key = normalizeUrlKey(rawUrl);
  if (!key) return;
  const { [HISTORY_KEY]: map = {} } = await chrome.storage.local.get(HISTORY_KEY);
  if (key in map) {
    delete map[key];
    await chrome.storage.local.set({ [HISTORY_KEY]: map });
  }
}

export async function clearAllHistory() {
  await chrome.storage.local.remove(HISTORY_KEY);
}
