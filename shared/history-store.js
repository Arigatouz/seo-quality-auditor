/**
 * Persistent Before/After Score History (Dual SEO + Human Voice) & User Settings
 * stored strictly locally in chrome.storage.local (with optional session-only API keys
 * in chrome.storage.session).
 */

import { buildAuditDiff } from './audit-engine.js';

const HISTORY_KEY = 'auditHistoryByUrl';
const SETTINGS_KEY = 'auditorSettings';
const SESSION_KEYS_KEY = 'auditorSessionApiKeys';
const MAX_URLS = 30;
const MAX_REVISIONS_PER_URL = 10;

export const DEFAULT_SETTINGS = {
  theme: 'auto', // 'auto' | 'dark' | 'light'
  autoAudit: false,
  voiceProfile: 'auto', // 'auto' | 'builder' | 'editorial' | 'reference'
  promptTone: 'technical', // 'technical' | 'tutorial' | 'general'
  promptIncludeContent: true,
  promptMaxChars: 6000,
  aiProvider: 'gemini',
  aiModel: 'gemini-2.5-flash',
  aiApiKey: '',
  aiEndpointOverride: '',
  aiSessionOnly: false,
  aiCloudConsentConfirmed: false,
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

function getSessionArea() {
  return globalThis.chrome?.storage?.session || null;
}

export async function loadSettings() {
  const res = await chrome.storage.local.get([SETTINGS_KEY, 'autoAudit']);
  const saved = res[SETTINGS_KEY] || {};
  const merged = {
    ...DEFAULT_SETTINGS,
    ...saved,
    autoAudit: saved.autoAudit ?? Boolean(res.autoAudit)
  };

  if (merged.aiSessionOnly) {
    const sessionArea = getSessionArea();
    if (sessionArea) {
      const sessionRes = await sessionArea.get(SESSION_KEYS_KEY);
      const sessionKeys = sessionRes?.[SESSION_KEYS_KEY] || {};
      merged.aiApiKey = sessionKeys.aiApiKey || '';
      merged.aiKeysByProvider = sessionKeys.aiKeysByProvider || {};
    }
  }

  return merged;
}

export async function saveSettings(partial) {
  const current = await loadSettings();
  const next = { ...current, ...partial };
  const sessionArea = getSessionArea();

  if (next.aiSessionOnly && sessionArea) {
    const localCopy = {
      ...next,
      aiApiKey: '',
      aiKeysByProvider: {}
    };
    await Promise.all([
      chrome.storage.local.set({
        [SETTINGS_KEY]: localCopy,
        autoAudit: Boolean(next.autoAudit)
      }),
      sessionArea.set({
        [SESSION_KEYS_KEY]: {
          aiApiKey: next.aiApiKey || '',
          aiKeysByProvider: next.aiKeysByProvider || {}
        }
      })
    ]);
  } else {
    const ops = [
      chrome.storage.local.set({
        [SETTINGS_KEY]: next,
        autoAudit: Boolean(next.autoAudit)
      })
    ];
    if (sessionArea?.remove) {
      ops.push(sessionArea.remove(SESSION_KEYS_KEY));
    }
    await Promise.all(ops);
  }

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
    voiceScore: audit.voiceScore ?? null,
    voiceLabel: audit.voiceLabel || '',
    riskLevel: audit.riskLevel,
    riskLabel: audit.riskLabel,
    counts: audit.counts,
    issueIds: (audit.checks || [])
      .filter((c) => c.status === 'fail' || c.status === 'warn')
      .map((c) => c.id),
    capturedAt: audit.capturedAt || new Date().toISOString()
  };

  const prevTime = previous ? Date.parse(previous.capturedAt) : 0;
  const curTime = Date.parse(entry.capturedAt);
  const sameFingerprint =
    previous &&
    previous.overallScore === entry.overallScore &&
    previous.voiceScore === entry.voiceScore &&
    JSON.stringify(previous.issueIds) === JSON.stringify(entry.issueIds);

  let updatedList;
  if (sameFingerprint && curTime - prevTime < 60_000) {
    updatedList = [entry, ...existing.slice(1)];
  } else {
    updatedList = [entry, ...existing].slice(0, MAX_REVISIONS_PER_URL);
  }

  map[key] = updatedList;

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
