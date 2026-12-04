import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';

import { AI_PROVIDERS } from '../shared/ai-reviewer.js';
import { FEATURES, buildDemo, buildAgentSpecMarkdown, buildAgentSpecJson } from '../docs/features.js';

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

test('features.html, guide.html, and pipeline.html cross-link without external script CDNs', async () => {
  const [featuresHtml, guideHtml, pipelineHtml, pipelineJs, sidepanelHtml] = await Promise.all([
    fs.readFile(path.join(ROOT, 'docs/features.html'), 'utf8'),
    fs.readFile(path.join(ROOT, 'docs/guide.html'), 'utf8'),
    fs.readFile(path.join(ROOT, 'docs/pipeline.html'), 'utf8'),
    fs.readFile(path.join(ROOT, 'docs/pipeline.js'), 'utf8'),
    fs.readFile(path.join(ROOT, 'sidepanel/sidepanel.html'), 'utf8')
  ]);

  assert.match(featuresHtml, /href="guide\.html"/);
  assert.match(featuresHtml, /href="pipeline\.html"/);
  assert.match(guideHtml, /href="features\.html"/);
  assert.match(guideHtml, /href="pipeline\.html"/);
  assert.match(pipelineHtml, /href="guide\.html"/);
  assert.match(pipelineHtml, /href="features\.html"/);
  assert.match(sidepanelHtml, /id="btn-open-features"/);
  assert.match(sidepanelHtml, /id="btn-open-pipeline"/);
  assert.match(sidepanelHtml, /id="ai-progress-card"/);
  assert.match(sidepanelHtml, /id="btn-ai-cancel"/);

  // Verify Mermaid source blocks & accessible tabs/copy-button patterns in pipeline.html
  assert.match(pipelineHtml, /mindmap\s+root\(\(/);
  assert.match(pipelineHtml, /flowchart TB/);
  assert.match(pipelineHtml, /sequenceDiagram/);
  assert.match(pipelineHtml, /hidden="until-found"/);
  assert.match(pipelineHtml, /command="--copy"/);

  // Verify all 8 step definitions exist in pipeline.js with zero live chrome.*(...) API calls
  const stepNums = [...pipelineJs.matchAll(/num:\s*'(\d{2})'/g)].map((m) => m[1]);
  assert.deepEqual(stepNums, ['01', '02', '03', '04', '05', '06', '07', '08']);
  assert.doesNotMatch(pipelineJs, /\bchrome\.(?:runtime|tabs|scripting|sidePanel)\.[a-zA-Z]+\s*\(/);

  for (const html of [featuresHtml, guideHtml, pipelineHtml, sidepanelHtml]) {
    assert.doesNotMatch(html, /<script[^>]+src="https?:/i);
  }
});

test('docs/features.js stays standalone-compatible with zero chrome.* API calls and 12 v1.1 features', async () => {
  const featuresJs = await fs.readFile(path.join(ROOT, 'docs/features.js'), 'utf8');
  assert.doesNotMatch(featuresJs, /\bchrome\.(?:runtime|tabs|scripting|sidePanel|storage\.local\.(?:get|set))/);
  assert.doesNotMatch(featuresJs, /\.then\s*\(/);
  assert.equal(FEATURES.length, 12);

  const ids = new Set(FEATURES.map((f) => f.id));
  assert.equal(ids.size, 12);
  assert.ok(ids.has('human-voice-detector'), 'Missing Human Voice detector feature card');
  assert.ok(ids.has('authoring-workbench'), 'Missing Authoring Workbench feature card');
  for (const feature of FEATURES) {
    assert.ok(feature.steps.length >= 3, `${feature.id} should document at least 3 steps`);
  }
});

test('docs/guide.js Mindmap covers Voice, Workbench, and every sidepanel GUIDE_MAP target', async () => {
  const [guideJs, sidepanelJs] = await Promise.all([
    fs.readFile(path.join(ROOT, 'docs/guide.js'), 'utf8'),
    fs.readFile(path.join(ROOT, 'sidepanel/sidepanel.js'), 'utf8')
  ]);
  const nodeIds = new Set([...guideJs.matchAll(/id:\s*'([^']+)'/g)].map((m) => m[1]));
  assert.ok(nodeIds.has('pillar-voice'), 'Mindmap missing pillar-voice node');
  assert.ok(nodeIds.has('voice-outline-scaffolding'), 'Mindmap missing voice-outline-scaffolding node');
  assert.ok(nodeIds.has('voice-brochure-vs-friction'), 'Mindmap missing voice-brochure-vs-friction node');
  assert.ok(nodeIds.has('voice-reader-reflection'), 'Mindmap missing voice-reader-reflection node');
  assert.ok(nodeIds.has('authoring-workbench'), 'Mindmap missing authoring-workbench node');

  const mapBlock = sidepanelJs.match(/const GUIDE_MAP = \{([\s\S]*?)\};/)?.[1] || '';
  for (const m of mapBlock.matchAll(/:\s*'([^']+)'/g)) {
    assert.ok(nodeIds.has(m[1]), `sidepanel GUIDE_MAP target "${m[1]}" missing in docs/guide.js NODES`);
  }
});

test('README.md and features showcase document Chrome Built-in AI + all 6 cloud providers', async () => {
  const readme = await fs.readFile(path.join(ROOT, 'README.md'), 'utf8');
  for (const cfg of Object.values(AI_PROVIDERS)) {
    assert.ok(readme.includes(cfg.label), `README.md missing provider label: ${cfg.label}`);
    assert.ok(readme.includes(cfg.defaultModel), `README.md missing defaultModel: ${cfg.defaultModel}`);
  }
});

test('all 12 interactive feature demo sandboxes render without runtime exceptions', () => {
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

test('visual tour exposes Human Visual | Agent Spec mode and valid llms.txt / JSON specs', async () => {
  const featuresHtml = await fs.readFile(path.join(ROOT, 'docs/features.html'), 'utf8');
  assert.match(featuresHtml, /id="btn-mode-human"/);
  assert.match(featuresHtml, /id="btn-mode-agent"/);
  assert.match(featuresHtml, /id="human-playground"/);
  assert.match(featuresHtml, /id="agent-spec-view"/);
  assert.match(featuresHtml, /id="sandbox-stage"/);

  const md = buildAgentSpecMarkdown();
  assert.match(md, /llms\.txt/i);
  assert.match(md, /chrome-ai.*Local on-device \(0 API key/i);
  for (const f of FEATURES) {
    assert.ok(md.includes(f.id), `Agent spec markdown missing feature id ${f.id}`);
  }

  const parsed = JSON.parse(buildAgentSpecJson());
  assert.equal(parsed.features.length, 12);
  const chromeAi = parsed.aiProviders.find((p) => p.id === 'chrome-ai');
  assert.equal(chromeAi?.requiresApiKey, false);
});

test('repository source, docs, and store listing contain zero literal em dash characters', async () => {
  const filesToCheck = [
    'manifest.json',
    'README.md',
    'CHROMEWEBSTORE.md',
    'service-worker.js',
    'content/page-extractor.js',
    'sidepanel/sidepanel.html',
    'sidepanel/sidepanel.js',
    'sidepanel/sidepanel.css',
    'docs/features.html',
    'docs/features.js',
    'docs/features.css',
    'docs/guide.html',
    'docs/guide.js',
    'docs/guide.css',
    'docs/pipeline.html',
    'docs/pipeline.js',
    'docs/pipeline.css',
    'shared/ai-reviewer.js',
    'shared/audit-engine.js',
    'shared/google-docs.js',
    'shared/history-store.js',
    'shared/site-scanner.js',
    'shared/url-safety.js',
    'shared/voice-engine.js',
    'shared/workbench.js'
  ];

  for (const rel of filesToCheck) {
    const content = await fs.readFile(path.join(ROOT, rel), 'utf8');
    assert.ok(!content.includes('\u2014'), `Found forbidden literal em dash in ${rel}`);
  }
});
