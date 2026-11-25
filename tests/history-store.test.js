import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';

import {
  normalizeUrlKey,
  recordAuditResult,
  getAllHistory,
  clearHistoryForUrl
} from '../shared/history-store.js';

async function withMockStorage(fn) {
  const store = {};
  const prevChrome = globalThis.chrome;
  globalThis.chrome = {
    storage: {
      local: {
        async get(keys) {
          if (typeof keys === 'string') return { [keys]: store[keys] };
          const out = {};
          for (const k of keys || []) out[k] = store[k];
          return out;
        },
        async set(obj) {
          Object.assign(store, obj);
        },
        async remove(key) {
          delete store[key];
        }
      }
    }
  };
  try {
    return await fn();
  } finally {
    globalThis.chrome = prevChrome;
  }
}

test('clearHistoryForUrl deletes only the specified page history before a clean re-audit', async () => {
  await withMockStorage(async () => {
    await recordAuditResult({
      url: 'https://blog.alidevhub.com/post/first/?utm=1',
      overallScore: 68,
      riskLevel: 'medium',
      riskLabel: 'Needs Human Polish',
      counts: { pass: 12, warn: 3, fail: 1 },
      checks: [{ id: 'ai-cliche-density', status: 'warn' }],
      capturedAt: '2026-11-25T10:00:00Z'
    }, 'First');

    await recordAuditResult({
      url: 'https://blog.alidevhub.com/post/second/',
      overallScore: 92,
      riskLevel: 'low',
      riskLabel: 'Low Derank Risk',
      counts: { pass: 15, warn: 1, fail: 0 },
      checks: [],
      capturedAt: '2026-11-25T10:01:00Z'
    }, 'Second');

    assert.equal((await getAllHistory()).length, 2);
    await clearHistoryForUrl('https://blog.alidevhub.com/post/first');

    const remaining = await getAllHistory();
    assert.equal(remaining.length, 1);
    assert.equal(remaining[0].urlKey, normalizeUrlKey('https://blog.alidevhub.com/post/second'));
  });
});

test('sidepanel exposes Clear Audit and Clear & Re-audit buttons', async () => {
  const html = await fs.readFile(path.resolve(import.meta.dirname, '..', 'sidepanel/sidepanel.html'), 'utf8');
  assert.match(html, /id="btn-clear-audit"/);
  assert.match(html, /id="btn-clear-reaudit"/);
});
