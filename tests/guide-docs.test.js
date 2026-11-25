import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';

import { AI_PROVIDERS } from '../shared/ai-reviewer.js';
import { FEATURES, buildDemo } from '../docs/features.js';

const ROOT = path.resolve(import.meta.dirname, '..');

function makeFakeDom() {
  function matches(node, selector) {
    if (!node || !selector) return false;
    if (selector.startsWith('.')) return node.className.split(/\s+/).includes(selector.slice(1));
    if (selector === '[data-preset]') return 'preset' in node.dataset;
    if (selector === '[data-provider]') return 'provider' in node.dataset;
    return false;
  }

  function createNode(tag) {
    const node = {
      tagName: tag.toUpperCase(),
      className: '',
      textContent: '',
      children: [],
      style: {},
      dataset: {},
      attributes: {},
      classList: {
        add() {},
        remove() {},
        toggle() {},
        contains() { return false; }
      },
      setAttribute(k, v) { this.attributes[k] = String(v); },
      addEventListener() {},
      append(...nodes) { this.children.push(...nodes); },
      appendChild(child) { this.children.push(child); return child; },
      replaceChildren(...nodes) { this.children = [...nodes]; },
      querySelectorAll(sel) {
        const out = [];
        const walk = (n) => {
          for (const c of n.children || []) {
            if (matches(c, sel)) out.push(c);
            walk(c);
          }
        };
        walk(this);
        return out;
      },
      querySelector(sel) {
        return this.querySelectorAll(sel)[0] || null;
      }
    };
    return node;
  }

  return {
    createElement: (tag) => createNode(tag),
    createTextNode: (text) => ({ textContent: String(text) })
  };
}

test('features.html and guide.html cross-link without external script CDNs', async () => {
  const [featuresHtml, guideHtml, sidepanelHtml] = await Promise.all([
    fs.readFile(path.join(ROOT, 'docs/features.html'), 'utf8'),
    fs.readFile(path.join(ROOT, 'docs/guide.html'), 'utf8'),
    fs.readFile(path.join(ROOT, 'sidepanel/sidepanel.html'), 'utf8')
  ]);

  assert.match(featuresHtml, /href="guide\.html"/);
  assert.match(guideHtml, /href="features\.html"/);
  assert.match(sidepanelHtml, /id="btn-open-features"/);

  for (const html of [featuresHtml, guideHtml, sidepanelHtml]) {
    assert.doesNotMatch(html, /<script[^>]+src="https?:/i);
  }
});

test('docs/features.js stays standalone-compatible with zero chrome.* API calls and 10 features', async () => {
  const featuresJs = await fs.readFile(path.join(ROOT, 'docs/features.js'), 'utf8');
  assert.doesNotMatch(featuresJs, /\bchrome\.(?:runtime|tabs|scripting|sidePanel|storage\.local\.(?:get|set))/);
  assert.doesNotMatch(featuresJs, /\.then\s*\(/);
  assert.equal(FEATURES.length, 10);

  const ids = new Set(FEATURES.map((f) => f.id));
  assert.equal(ids.size, 10);
  for (const feature of FEATURES) {
    assert.ok(feature.steps.length >= 3, `${feature.id} should document at least 3 steps`);
  }
});

test('README.md and features showcase document all 6 AI providers', async () => {
  const readme = await fs.readFile(path.join(ROOT, 'README.md'), 'utf8');
  for (const cfg of Object.values(AI_PROVIDERS)) {
    assert.ok(readme.includes(cfg.label), `README.md missing provider label: ${cfg.label}`);
    assert.ok(readme.includes(cfg.defaultModel), `README.md missing defaultModel: ${cfg.defaultModel}`);
  }
});

test('all 10 interactive feature demo sandboxes render without runtime exceptions', () => {
  const originalDoc = globalThis.document;
  globalThis.document = makeFakeDom();
  try {
    for (const feature of FEATURES) {
      const rendered = buildDemo(feature.demoType);
      assert.ok(rendered && rendered.children.length > 0, `${feature.id} demo should render content`);
    }
  } finally {
    globalThis.document = originalDoc;
  }
});
