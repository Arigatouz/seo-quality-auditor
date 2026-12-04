import test from 'node:test';
import assert from 'node:assert/strict';

import {
  AI_PROVIDERS,
  extractJsonObject,
  runSemanticReview,
  testProviderConnection
} from '../shared/ai-reviewer.js';

const SAMPLE_AUDIT = { url: 'https://blog.alidevhub.com/post/demo', overallScore: 91 };
const SAMPLE_SNAPSHOT = {
  title: 'Demo Post',
  paragraphs: [{ text: 'In our production Angular setup, testing caught a subtle 404 edge case.' }]
};

const SAMPLE_REVIEW_JSON = {
  informationGainScore: 88,
  verdict: 'Strong real-world debugging details with minimal filler.',
  eeatStrengths: ['First-hand production testing'],
  aiSlopFlags: [],
  rewriteSuggestions: []
};

async function withMockFetch(handler, fn) {
  const original = globalThis.fetch;
  globalThis.fetch = handler;
  try {
    return await fn();
  } finally {
    globalThis.fetch = original;
  }
}

test('extractJsonObject parses plain and markdown-fenced JSON responses', () => {
  assert.deepEqual(extractJsonObject('{"ok":true}'), { ok: true });
  assert.deepEqual(extractJsonObject('```json\n{"ok":true,"n":2}\n```'), { ok: true, n: 2 });
  assert.deepEqual(extractJsonObject('Here is the result:\n{"ok":true}'), { ok: true });
});

test('runSemanticReview works for Gemini provider', async () => {
  let seenUrl = '';
  let seenHeaders = {};
  await withMockFetch(async (url, init) => {
    seenUrl = url;
    seenHeaders = init.headers;
    return new Response(
      JSON.stringify({ candidates: [{ content: { parts: [{ text: JSON.stringify(SAMPLE_REVIEW_JSON) }] } }] }),
      { status: 200 }
    );
  }, async () => {
    const res = await runSemanticReview({
      provider: 'gemini',
      apiKey: 'AIza-test',
      model: 'gemini-2.5-flash',
      audit: SAMPLE_AUDIT,
      snapshot: SAMPLE_SNAPSHOT
    });
    assert.equal(seenUrl, 'https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent');
    assert.equal(seenHeaders['x-goog-api-key'], 'AIza-test');
    assert.equal(res.informationGainScore, 88);
  });
});

test('runSemanticReview works for OpenAI and DeepSeek with json_object response_format', async () => {
  for (const [pid, expectedUrl, model] of [
    ['openai', 'https://api.openai.com/v1/chat/completions', 'gpt-4o-mini'],
    ['deepseek', 'https://api.deepseek.com/chat/completions', 'deepseek-chat']
  ]) {
    let seenUrl = '';
    let seenHeaders = {};
    let seenBody = null;
    await withMockFetch(async (url, init) => {
      seenUrl = url;
      seenHeaders = init.headers;
      seenBody = JSON.parse(init.body);
      return new Response(
        JSON.stringify({ choices: [{ message: { content: JSON.stringify(SAMPLE_REVIEW_JSON) } }] }),
        { status: 200 }
      );
    }, async () => {
      const res = await runSemanticReview({
        provider: pid,
        apiKey: `key-${pid}`,
        model,
        audit: SAMPLE_AUDIT,
        snapshot: SAMPLE_SNAPSHOT
      });
      assert.equal(seenUrl, expectedUrl);
      assert.equal(seenHeaders.Authorization, `Bearer key-${pid}`);
      assert.deepEqual(seenBody.response_format, { type: 'json_object' });
      assert.equal(res.provider, pid);
      assert.equal(res.informationGainScore, 88);
    });
  }
});

test('runSemanticReview works for Z.ai GLM (default & coding endpoint override) and Opper AI', async () => {
  for (const [pid, expectedUrl, model, override] of [
    ['zai', 'https://api.z.ai/api/paas/v4/chat/completions', 'glm-4.7', ''],
    ['zai', 'https://api.z.ai/api/coding/paas/v4/chat/completions', 'glm-5.3', 'https://api.z.ai/api/coding/paas/v4/chat/completions'],
    ['opper', 'https://api.opper.ai/v3/compat/chat/completions', 'claude-sonnet-4-6', '']
  ]) {
    let seenUrl = '';
    let seenBody = null;
    await withMockFetch(async (url, init) => {
      seenUrl = url;
      seenBody = JSON.parse(init.body);
      return new Response(
        JSON.stringify({ choices: [{ message: { content: `\`\`\`json\n${JSON.stringify(SAMPLE_REVIEW_JSON)}\n\`\`\`` } }] }),
        { status: 200 }
      );
    }, async () => {
      const res = await runSemanticReview({
        provider: pid,
        apiKey: `key-${pid}`,
        model,
        endpointOverride: override,
        audit: SAMPLE_AUDIT,
        snapshot: SAMPLE_SNAPSHOT
      });
      assert.equal(seenUrl, expectedUrl);
      assert.equal(seenBody.model, model);
      assert.equal(seenBody.response_format, undefined);
      assert.equal(res.informationGainScore, 88);
    });
  }
});

test('runSemanticReview works for Anthropic Claude with browser access header', async () => {
  let seenUrl = '';
  let seenHeaders = {};
  let seenBody = null;
  await withMockFetch(async (url, init) => {
    seenUrl = url;
    seenHeaders = init.headers;
    seenBody = JSON.parse(init.body);
    return new Response(
      JSON.stringify({ content: [{ type: 'text', text: `\`\`\`json\n${JSON.stringify(SAMPLE_REVIEW_JSON)}\n\`\`\`` }] }),
      { status: 200 }
    );
  }, async () => {
    const res = await runSemanticReview({
      provider: 'claude',
      apiKey: 'sk-ant-test',
      model: 'claude-sonnet-4-6',
      audit: SAMPLE_AUDIT,
      snapshot: SAMPLE_SNAPSHOT
    });
    assert.equal(seenUrl, 'https://api.anthropic.com/v1/messages');
    assert.equal(seenHeaders['x-api-key'], 'sk-ant-test');
    assert.equal(seenHeaders['anthropic-version'], '2023-06-01');
    assert.equal(seenHeaders['anthropic-dangerous-direct-browser-access'], 'true');
    assert.equal(seenBody.model, 'claude-sonnet-4-6');
    assert.equal(res.provider, 'claude');
    assert.equal(res.informationGainScore, 88);
  });
});

test('testProviderConnection checks each provider and surfaces HTTP errors clearly', async () => {
  for (const [pid, cfg] of Object.entries(AI_PROVIDERS)) {
    if (cfg.kind === 'chrome-prompt-api') continue;
    await withMockFetch(async () => {
      const payload =
        pid === 'gemini'
          ? { candidates: [{ content: { parts: [{ text: '{"ok":true}' }] } }] }
          : pid === 'claude'
            ? { content: [{ type: 'text', text: '{"ok":true}' }] }
            : { choices: [{ message: { content: '{"ok":true}' } }] };
      return new Response(JSON.stringify(payload), { status: 200 });
    }, async () => {
      const res = await testProviderConnection({ provider: pid, apiKey: 'test-key' });
      assert.equal(res.ok, true);
      assert.equal(res.provider, pid);
      assert.ok(res.latencyMs >= 0);
    });
  }

  await withMockFetch(async () => new Response('{"error":"bad key"}', { status: 401 }), async () => {
    await assert.rejects(
      () => testProviderConnection({ provider: 'deepseek', apiKey: 'bad' }),
      /DeepSeek API HTTP 401/
    );
  });
});

test('extractJsonObject handles <think> tags, trailing commas, surrounding prose with braces, and reasoning fallback', () => {
  const withThinkAndBraces = [
    '<think>Consider css { color: red } and evaluate first.</think>',
    'Sure, here is the review:',
    '```json',
    '{ "informationGainScore": 85, "verdict": "Good depth", "eeatStrengths": ["Logs"], }',
    '```',
    'Hope {that} helps!'
  ].join('\n');
  const parsed = extractJsonObject(withThinkAndBraces);
  assert.equal(parsed.informationGainScore, 85);
  assert.equal(parsed.verdict, 'Good depth');

  const fromReasoning = extractJsonObject('', '{"ok":true}');
  assert.deepEqual(fromReasoning, { ok: true });
});

test('runSemanticReview handles Gemini thought parts, Z.ai reasoning_content, and length truncation clearly', async () => {
  // Gemini returning thought part first and JSON text part second
  await withMockFetch(async () => new Response(
    JSON.stringify({
      candidates: [{
        content: {
          parts: [
            { thought: true, text: 'Let me think about {foo}...' },
            { text: JSON.stringify(SAMPLE_REVIEW_JSON) }
          ]
        }
      }]
    }),
    { status: 200 }
  ), async () => {
    const res = await runSemanticReview({
      provider: 'gemini',
      apiKey: 'AIza-test',
      audit: SAMPLE_AUDIT,
      snapshot: SAMPLE_SNAPSHOT
    });
    assert.equal(res.informationGainScore, 88);
  });

  // OpenAI-compat truncated at max tokens surfaces clear finish_reason error
  await withMockFetch(async () => new Response(
    JSON.stringify({
      choices: [{ finish_reason: 'length', message: { content: '{"informationGainScore": 88' } }]
    }),
    { status: 200 }
  ), async () => {
    await assert.rejects(
      () => runSemanticReview({ provider: 'zai', apiKey: 'key-zai', audit: SAMPLE_AUDIT, snapshot: SAMPLE_SNAPSHOT }),
      /truncated at token limit \(length\)/
    );
  });
});

test('runSemanticReview aborts cleanly with isUserAbort when AbortSignal is cancelled', async () => {
  const controller = new AbortController();
  controller.abort();

  await assert.rejects(
    () =>
      runSemanticReview({
        provider: 'openai',
        apiKey: 'sk-test',
        audit: SAMPLE_AUDIT,
        snapshot: SAMPLE_SNAPSHOT,
        signal: controller.signal
      }),
    (err) => err?.name === 'AbortError' && err?.isUserAbort === true
  );
});
