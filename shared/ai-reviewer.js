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

export function extractJsonObject(text) {
  const raw = (text || '').trim();
  const unfenced = raw.replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/i, '').trim();
  try {
    return JSON.parse(unfenced);
  } catch {
    const start = unfenced.indexOf('{');
    const end = unfenced.lastIndexOf('}');
    if (start !== -1 && end > start) {
      return JSON.parse(unfenced.slice(start, end + 1));
    }
    throw new Error('Provider response did not contain valid JSON.');
  }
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

async function invokeProvider({ provider, apiKey, model, endpointOverride = '', systemPrompt, userPrompt, maxTokens = 1400 }) {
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
    const content = json.candidates?.[0]?.content?.parts?.[0]?.text || '';
    return { provider: cfg.id, model: targetModel, text: content };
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
    const textBlock = (json.content || []).find((b) => b.type === 'text');
    return { provider: cfg.id, model: targetModel, text: textBlock?.text || '' };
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
  const content = json.choices?.[0]?.message?.content || '';
  return { provider: cfg.id, model: targetModel, text: content };
}

export async function runSemanticReview({ provider, apiKey, model, endpointOverride = '', audit, snapshot }) {
  const prompt = buildReviewPrompt(audit, snapshot);
  const res = await invokeProvider({
    provider,
    apiKey,
    model,
    endpointOverride,
    systemPrompt: 'You are an expert Google SEO & editorial quality evaluator returning strict JSON.',
    userPrompt: prompt,
    maxTokens: 1400
  });
  return {
    provider: res.provider,
    model: res.model,
    ...extractJsonObject(res.text)
  };
}

export async function testProviderConnection({ provider, apiKey, model, endpointOverride = '' }) {
  const started = Date.now();
  const res = await invokeProvider({
    provider,
    apiKey,
    model,
    endpointOverride,
    systemPrompt: 'Respond only with strict JSON.',
    userPrompt: 'Return strictly {"ok":true}',
    maxTokens: 60
  });
  const parsed = extractJsonObject(res.text);
  return {
    ok: Boolean(parsed?.ok ?? true),
    provider: res.provider,
    model: res.model,
    latencyMs: Date.now() - started
  };
}
