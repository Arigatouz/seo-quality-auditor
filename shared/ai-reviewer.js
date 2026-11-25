/**
 * Optional BYO-Key LLM semantic Information Gain & E-E-A-T reviewer.
 * Supports Google Gemini, OpenAI, DeepSeek, Z.ai (GLM), Anthropic Claude, and Opper AI.
 */

export const AI_PROVIDERS = {
  gemini: {
    id: 'gemini',
    label: 'Google Gemini API',
    kind: 'gemini',
    defaultModel: 'gemini-2.5-flash',
    endpoint: 'https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent',
    keyPlaceholder: 'AIza...'
  },
  openai: {
    id: 'openai',
    label: 'OpenAI API',
    kind: 'openai-compat',
    defaultModel: 'gpt-4o-mini',
    endpoint: 'https://api.openai.com/v1/chat/completions',
    supportsJsonFormat: true,
    keyPlaceholder: 'sk-...'
  },
  deepseek: {
    id: 'deepseek',
    label: 'DeepSeek API',
    kind: 'openai-compat',
    defaultModel: 'deepseek-chat',
    endpoint: 'https://api.deepseek.com/chat/completions',
    supportsJsonFormat: true,
    keyPlaceholder: 'sk-...'
  },
  zai: {
    id: 'zai',
    label: 'Z.ai (GLM)',
    kind: 'openai-compat',
    defaultModel: 'glm-4.7',
    endpoint: 'https://api.z.ai/api/paas/v4/chat/completions',
    supportsJsonFormat: false,
    keyPlaceholder: 'Z.ai API key (glm-4.7, glm-5.3, glm-4.7-flash)'
  },
  claude: {
    id: 'claude',
    label: 'Anthropic Claude API',
    kind: 'anthropic',
    defaultModel: 'claude-sonnet-4-6',
    endpoint: 'https://api.anthropic.com/v1/messages',
    keyPlaceholder: 'sk-ant-...'
  },
  opper: {
    id: 'opper',
    label: 'Opper AI',
    kind: 'openai-compat',
    defaultModel: 'claude-sonnet-4-6',
    endpoint: 'https://api.opper.ai/v3/compat/chat/completions',
    supportsJsonFormat: false,
    keyPlaceholder: 'op-...'
  }
};

export function getProviderConfig(providerId) {
  return AI_PROVIDERS[providerId] || AI_PROVIDERS.gemini;
}

function findBalancedJsonObjects(text) {
  const candidates = [];
  let i = 0;
  while (i < text.length) {
    if (text[i] === '{') {
      let depth = 0;
      let inString = false;
      let escaped = false;
      let j = i;
      while (j < text.length) {
        const ch = text[j];
        if (inString) {
          if (escaped) {
            escaped = false;
          } else if (ch === '\\') {
            escaped = true;
          } else if (ch === '"') {
            inString = false;
          }
        } else if (ch === '"') {
          inString = true;
        } else if (ch === '{') {
          depth += 1;
        } else if (ch === '}') {
          depth -= 1;
          if (depth === 0) {
            candidates.push(text.slice(i, j + 1));
            break;
          }
        }
        j += 1;
      }
    }
    i += 1;
  }
  return candidates;
}

function tryParseJsonObject(candidate) {
  const trimmed = (candidate || '').trim();
  if (!trimmed) return null;
  for (const variant of [trimmed, trimmed.replace(/,\s*([}\]])/g, '$1')]) {
    try {
      const parsed = JSON.parse(variant);
      if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
        return parsed;
      }
    } catch {
      // Try next cleanup variant.
    }
  }
  return null;
}

function scoreParsedCandidate(obj) {
  if (!obj) return -1;
  let score = 0;
  if ('informationGainScore' in obj) score += 4;
  if ('verdict' in obj) score += 2;
  if ('eeatStrengths' in obj || 'aiSlopFlags' in obj) score += 2;
  if ('ok' in obj) score += 2;
  return score;
}

export function extractJsonObject(text, reasoningText = '') {
  const trySource = (sourceText) => {
    if (!sourceText || typeof sourceText !== 'string') return null;

    // Remove <think>...</think> blocks (or unclosed trailing <think>) before looking for JSON.
    const withoutThink = sourceText
      .replace(/<think>[\s\S]*?<\/think>/gi, '')
      .replace(/<think>[\s\S]*$/gi, '')
      .trim();

    if (!withoutThink) return null;

    const candidates = [];

    // 1. Collect any fenced code blocks anywhere in the response (preferring later blocks).
    const fenceRegex = /```(?:json)?\s*([\s\S]*?)```/gi;
    let match;
    while ((match = fenceRegex.exec(withoutThink)) !== null) {
      candidates.push(match[1]);
    }

    // 2. Also inspect the whole stripped response and balanced {...} spans.
    const unfencedWhole = withoutThink
      .replace(/^```(?:json)?\s*/i, '')
      .replace(/\s*```$/i, '')
      .trim();
    candidates.push(unfencedWhole);

    const balanced = findBalancedJsonObjects(withoutThink);
    for (let idx = balanced.length - 1; idx >= 0; idx -= 1) {
      candidates.push(balanced[idx]);
    }

    let bestObj = null;
    let bestScore = -1;
    for (const candidate of candidates) {
      const parsed = tryParseJsonObject(candidate);
      if (!parsed) continue;
      const rank = scoreParsedCandidate(parsed);
      if (rank > bestScore) {
        bestScore = rank;
        bestObj = parsed;
      }
    }
    return bestObj;
  };

  const fromMain = trySource(text);
  if (fromMain) return fromMain;

  const fromReasoning = trySource(reasoningText);
  if (fromReasoning) return fromReasoning;

  const preview = (text || reasoningText || '').replace(/\s+/g, ' ').trim().slice(0, 140);
  const detail = preview ? ` Preview: "${preview}"` : ' Provider returned empty text.';
  throw new Error(`Provider response did not contain valid JSON.${detail}`);
}

function buildReviewPrompt(audit, snapshot) {
  const prose = (snapshot?.paragraphs || [])
    .slice(0, 18)
    .map((p) => p.text)
    .join('\n\n')
    .slice(0, 4800);

  return [
    'Evaluate this webpage strictly through Google\'s Search Central People-First Content, Information Gain, E-E-A-T, and Oct 2026 AI-content guidelines.',
    'Do NOT invent missing author facts; mark missing human proof with [AUTHOR_TODO].',
    'Return ONLY valid JSON matching this schema (no markdown commentary outside JSON):',
    '{',
    '  "informationGainScore": number (0-100),',
    '  "verdict": string (1 concise sentence),',
    '  "eeatStrengths": string[] (max 3),',
    '  "aiSlopFlags": string[] (max 4 specific phrases or thin claims),',
    '  "rewriteSuggestions": [{ "target": string, "suggestion": string }] (max 3)',
    '}',
    '',
    `URL: ${audit.url}`,
    `Title: ${snapshot?.title || ''}`,
    `Deterministic Score: ${audit.overallScore}/100`,
    '',
    'Main Prose Excerpt:',
    prose
  ].join('\n');
}

function normalizeMessageContent(rawContent) {
  if (typeof rawContent === 'string') return rawContent;
  if (Array.isArray(rawContent)) {
    return rawContent
      .map((part) => (typeof part === 'string' ? part : part?.text || ''))
      .filter(Boolean)
      .join('\n');
  }
  return '';
}

async function invokeProvider({ provider, apiKey, model, endpointOverride = '', systemPrompt, userPrompt, maxTokens = 4096 }) {
  const cfg = getProviderConfig(provider);
  const cleanKey = (apiKey || '').trim();
  if (!cleanKey) {
    throw new Error(`Add an API key for ${cfg.label} in Settings first.`);
  }

  const targetModel = (model || '').trim() || cfg.defaultModel;
  const customUrl = (endpointOverride || '').trim();

  if (cfg.kind === 'gemini') {
    const endpoint =
      customUrl || cfg.endpoint.replace('{model}', encodeURIComponent(targetModel));
    const res = await fetch(endpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-goog-api-key': cleanKey
      },
      body: JSON.stringify({
        contents: [{ parts: [{ text: `${systemPrompt}\n\n${userPrompt}` }] }],
        generationConfig: {
          responseMimeType: 'application/json',
          temperature: 0.2,
          maxOutputTokens: maxTokens
        }
      })
    });
    if (!res.ok) {
      const errBody = await res.text();
      throw new Error(`${cfg.label} HTTP ${res.status}: ${errBody.slice(0, 180)}`);
    }
    const json = await res.json();
    const parts = json.candidates?.[0]?.content?.parts || [];
    const content = parts
      .filter((p) => !p.thought && typeof p.text === 'string')
      .map((p) => p.text)
      .join('\n');
    const reasoning = parts
      .filter((p) => p.thought && typeof p.text === 'string')
      .map((p) => p.text)
      .join('\n');
    const finishReason = json.candidates?.[0]?.finishReason || '';
    return { provider: cfg.id, model: targetModel, text: content, reasoning, finishReason };
  }

  if (cfg.kind === 'anthropic') {
    const endpoint = customUrl || cfg.endpoint;
    const res = await fetch(endpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': cleanKey,
        'anthropic-version': '2023-06-01',
        'anthropic-dangerous-direct-browser-access': 'true'
      },
      body: JSON.stringify({
        model: targetModel,
        max_tokens: maxTokens,
        temperature: 0.2,
        system: systemPrompt,
        messages: [{ role: 'user', content: userPrompt }]
      })
    });
    if (!res.ok) {
      const errBody = await res.text();
      throw new Error(`${cfg.label} HTTP ${res.status}: ${errBody.slice(0, 180)}`);
    }
    const json = await res.json();
    const blocks = json.content || [];
    const text = blocks
      .filter((b) => b.type === 'text' && typeof b.text === 'string')
      .map((b) => b.text)
      .join('\n');
    const reasoning = blocks
      .filter((b) => b.type === 'thinking' && typeof b.thinking === 'string')
      .map((b) => b.thinking)
      .join('\n');
    const finishReason = json.stop_reason || '';
    return { provider: cfg.id, model: targetModel, text, reasoning, finishReason };
  }

  // OpenAI-compatible path: OpenAI, DeepSeek, Z.ai (GLM), Opper AI
  const endpoint = customUrl || cfg.endpoint;
  const payload = {
    model: targetModel,
    temperature: 0.2,
    max_tokens: maxTokens,
    messages: [
      { role: 'system', content: systemPrompt },
      { role: 'user', content: userPrompt }
    ]
  };
  if (cfg.supportsJsonFormat) {
    payload.response_format = { type: 'json_object' };
  }

  const res = await fetch(endpoint, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${cleanKey}`
    },
    body: JSON.stringify(payload)
  });
  if (!res.ok) {
    const errBody = await res.text();
    throw new Error(`${cfg.label} HTTP ${res.status}: ${errBody.slice(0, 180)}`);
  }
  const json = await res.json();
  const choice = json.choices?.[0];
  const content = normalizeMessageContent(choice?.message?.content);
  const reasoning = choice?.message?.reasoning_content || choice?.message?.reasoning || '';
  const finishReason = choice?.finish_reason || '';
  return { provider: cfg.id, model: targetModel, text: content, reasoning, finishReason };
}

function parseProviderJson(res) {
  try {
    return extractJsonObject(res.text, res.reasoning);
  } catch (err) {
    const reason = (res.finishReason || '').toLowerCase();
    if (reason === 'length' || reason === 'max_tokens') {
      throw new Error(`Provider response truncated at token limit (${res.finishReason}) before completing valid JSON.`);
    }
    throw err;
  }
}

export async function runSemanticReview({ provider, apiKey, model, endpointOverride = '', audit, snapshot }) {
  const prompt = buildReviewPrompt(audit, snapshot);
  const res = await invokeProvider({
    provider,
    apiKey,
    model,
    endpointOverride,
    systemPrompt: 'You are an expert Google SEO & editorial quality evaluator. Output ONLY one raw JSON object starting with { and ending with }. No prose, no markdown fences.',
    userPrompt: prompt,
    maxTokens: 4096
  });
  const parsed = parseProviderJson(res);
  const rawScore = Number(parsed.informationGainScore);
  return {
    ...parsed,
    provider: res.provider,
    model: res.model,
    informationGainScore: Number.isFinite(rawScore) ? Math.max(0, Math.min(100, Math.round(rawScore))) : 0,
    verdict: typeof parsed.verdict === 'string' ? parsed.verdict : '',
    eeatStrengths: Array.isArray(parsed.eeatStrengths) ? parsed.eeatStrengths : [],
    aiSlopFlags: Array.isArray(parsed.aiSlopFlags) ? parsed.aiSlopFlags : [],
    rewriteSuggestions: Array.isArray(parsed.rewriteSuggestions) ? parsed.rewriteSuggestions : []
  };
}

export async function testProviderConnection({ provider, apiKey, model, endpointOverride = '' }) {
  const started = Date.now();
  const res = await invokeProvider({
    provider,
    apiKey,
    model,
    endpointOverride,
    systemPrompt: 'Respond ONLY with one raw JSON object starting with { and ending with }.',
    userPrompt: 'Return strictly {"ok":true}',
    maxTokens: 512
  });
  const parsed = parseProviderJson(res);
  return {
    ok: Boolean(parsed?.ok ?? true),
    provider: res.provider,
    model: res.model,
    latencyMs: Date.now() - started
  };
}
