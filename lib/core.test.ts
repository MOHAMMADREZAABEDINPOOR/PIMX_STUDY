import test from 'node:test';
import assert from 'node:assert/strict';
import {
  createBuiltInProviders,
  createCustomProvider,
  getProviderLogoUrls,
} from './providers-registry';
import { resolveComposerDir } from './utils';
import { buildStudySystemPrompt, formatSystemPayloadForProtocol } from './study-prompt';
import { classifyAppError, getErrorPresentation, parseRetryAfter } from './error-classifier';
import {
  addCustomModelToProvider,
  applyGlobalBulkAction,
  disableAllModels,
  disableFailedModels,
  enableAllModels,
  enableOnlyPassedModels,
  mergeImportedModels,
  resolveComboChain,
  shouldTriggerFallback,
} from './model-operations';
import {
  addApiKeyToProvider,
  classifyKeyFailure,
  getEligibleKeys,
  maskApiKey,
  shouldRotateApiKey,
  updateApiKeyStatusInProviders,
} from './key-rotation';
import {
  buildMemoryPromptBlock,
  deduplicateNewMemories,
  extractMemoryTags,
  stripStreamingMemoryTags,
} from './memory-engine';
import {
  parseAnthropicSseLine,
  parseGeminiSseLine,
  parseModelsListResponse,
  parseOllamaNdjsonLine,
  parseOpenAISseLine,
} from './stream-parsers';
import { sanitizeHref, validateProxyTargetUrl } from './url-security';
import { buildBackupPayload, parseBackupPayload } from './db';
import { compareSemver } from './services';

test('built-in provider registry contains all 15 required providers with official logos and ZERO hardcoded models', () => {
  const providers = createBuiltInProviders();
  assert.equal(providers.length, 16);
  const ids = providers.map((p) => p.id);
  for (const expected of [
    'google-gemini',
    'anthropic-claude',
    'openai',
    'deepseek',
    'grok-xai',
    'groq',
    'kimi-moonshot',
    'minimax',
    'cloudflare-ai',
    'nvidia-nim',
    'mistral',
    'ollama',
    'openrouter',
    'qwen-dashscope',
    'glm-zhipu',
    'coarena',
  ]) {
    assert.ok(ids.includes(expected), `Missing provider: ${expected}`);
  }
  for (const p of providers) {
    assert.equal(p.models.length, 0, `${p.id} must have zero hardcoded models`);
    assert.equal(p.apiKeys.length, 0, `${p.id} must start with empty key pool`);
    assert.ok(p.logoSlug && p.logoSlug.endsWith('.svg'), `${p.id} must have an official SVG logoSlug`);
    const urls = getProviderLogoUrls(p.logoSlug, p.fallbackLogoSlug);
    assert.ok(urls[0].startsWith('https://unpkg.com/@lobehub/icons-static-svg@latest/icons/'));
    assert.ok(urls[1].startsWith('https://cdn.jsdelivr.net/npm/@lobehub/icons-static-svg@latest/icons/'));
  }

  const kimi = providers.find((p) => p.id === 'kimi-moonshot');
  assert.equal(kimi?.logoSlug, 'kimi-color.svg');
  assert.equal(kimi?.fallbackLogoSlug, 'moonshot.svg');
  assert.equal(getProviderLogoUrls(kimi?.logoSlug, kimi?.fallbackLogoSlug).length, 4);

  for (const darkInvertId of ['openai', 'grok-xai', 'groq', 'ollama', 'openrouter']) {
    const prov = providers.find((p) => p.id === darkInvertId);
    assert.equal(prov?.invertLogoInDark, true, `${darkInvertId} should invert in dark mode`);
  }
});

test('resolveComposerDir enforces RTL/LTR when empty and auto when populated', () => {
  assert.equal(resolveComposerDir('', 'fa'), 'rtl');
  assert.equal(resolveComposerDir('   ', 'fa'), 'rtl');
  assert.equal(resolveComposerDir('', 'en'), 'ltr');
  assert.equal(resolveComposerDir('   ', 'en'), 'ltr');
  assert.equal(resolveComposerDir('Hello world', 'fa'), 'auto');
  assert.equal(resolveComposerDir('سلام دنیا', 'en'), 'auto');
});

test('multi-API key pool orders active keys, skips invalid/exhausted, and classifies failover statuses', () => {
  const [gemini] = createBuiltInProviders();
  const r1 = addApiKeyToProvider(gemini, { label: 'Personal', value: 'demo-key-alpha-1111' });
  assert.equal(r1.added, true);
  const r2 = addApiKeyToProvider(r1.provider, { label: 'Backup', value: 'demo-key-beta-2222' });
  assert.equal(r2.added, true);
  const dup = addApiKeyToProvider(r2.provider, { label: 'Dup', value: 'demo-key-alpha-1111' });
  assert.equal(dup.added, false);

  const now = 1_000_000;
  const k1 = r2.provider.apiKeys[0];
  const k2 = r2.provider.apiKeys[1];

  const rateErr = classifyAppError({ statusCode: 429, retryAfterHeader: '45' });
  assert.equal(shouldRotateApiKey(rateErr), true);
  const failure = classifyKeyFailure(rateErr, now);
  assert.equal(failure.status, 'rate_limited');
  assert.equal(failure.cooldownUntil, now + 45_000);

  const updated = updateApiKeyStatusInProviders(
    [r2.provider],
    gemini.id,
    k1.id,
    failure.status,
    failure.cooldownUntil
  );
  // While k1 is in cooldown, k2 should be tried first
  const ordered = getEligibleKeys(updated[0], now + 10_000);
  assert.equal(ordered.length, 2);
  assert.equal(ordered[0].id, k2.id);

  // Mark k1 invalid -> skipped completely
  const invalidated = updateApiKeyStatusInProviders([r2.provider], gemini.id, k1.id, 'invalid');
  const eligibleAfterInvalid = getEligibleKeys(invalidated[0], now);
  assert.equal(eligibleAfterInvalid.length, 1);
  assert.equal(eligibleAfterInvalid[0].id, k2.id);

  assert.equal(maskApiKey('demo-key-alpha-1111'), 'demo••••••1111');
});

test('smart memory engine strips streaming tags, extracts facts, deduplicates FA/EN, and injects prompt block', () => {
  const partialStream = 'Sure Ali! Let us solve this integral.\n<memory_add category="pro';
  assert.equal(stripStreamingMemoryTags(partialStream), 'Sure Ali! Let us solve this integral.');

  const fullReply =
    'بله علی جان! انتگرال را با هم حل می‌کنیم.\n<memory_add category="profile">نام کاربر علی است</memory_add>\n<memory_add category="weaknesses">در انتگرال‌گیری مشکل دارد</memory_add>';
  const { cleanText, extracted } = extractMemoryTags(fullReply);
  assert.equal(cleanText, 'بله علی جان! انتگرال را با هم حل می‌کنیم.');
  assert.equal(extracted.length, 2);
  assert.equal(extracted[0].category, 'profile');
  assert.equal(extracted[1].category, 'weaknesses');

  // Arabic Yeh vs Persian Yeh deduplication
  const existing = [
    {
      id: 'm1',
      content: 'نام کاربر علي است',
      category: 'profile' as const,
      enabled: true,
      source: 'manual' as const,
      createdAt: 1,
      updatedAt: 1,
    },
  ];
  const deduped = deduplicateNewMemories(extracted, existing, 5000);
  assert.equal(deduped.length, 1);
  assert.equal(deduped[0].content, 'در انتگرال‌گیری مشکل دارد');

  const block = buildMemoryPromptBlock({
    memories: existing,
    memoryEnabled: true,
    memoryAutoSave: true,
  });
  assert.match(block, /\[STUDENT PROFILE & MEMORY\]/);
  assert.match(block, /\[SMART MEMORY EXTRACTION\]/);
});

test('study system prompt locks academic scope, injects memories, and formats per protocol', () => {
  const prompt = buildStudySystemPrompt('step-by-step', {
    memoryEnabled: true,
    memoryAutoSave: false,
    memories: [
      {
        id: 'm1',
        content: 'Grade 12 student preparing for physics exam',
        category: 'academic',
        enabled: true,
        source: 'manual',
        createdAt: 1,
        updatedAt: 1,
      },
    ],
  });
  assert.match(prompt, /strict academic tutor/i);
  assert.match(prompt, /STEP-BY-STEP SOLVER/);
  assert.match(prompt, /Grade 12 student preparing for physics exam/);

  const geminiFmt = formatSystemPayloadForProtocol('gemini-native', 'quiz');
  assert.equal(geminiFmt.field, 'systemInstruction');

  const anthropicFmt = formatSystemPayloadForProtocol('anthropic-native', 'concept');
  assert.equal(anthropicFmt.field, 'system');

  const openaiFmt = formatSystemPayloadForProtocol('openai-compatible', 'summarize');
  assert.equal(openaiFmt.field, 'message');
});

test('bulk model controls work accurately (Enable All, Disable All, Enable Only Passed, Disable Failed)', () => {
  const [gemini] = createBuiltInProviders();
  const { models } = mergeImportedModels(
    [],
    [
      { id: 'model-a', name: 'Model A' },
      { id: 'model-b', name: 'Model B' },
      { id: 'model-c', name: 'Model C' },
    ],
    gemini.id,
    { vision: true, pdf: true }
  );
  const seeded = models.map((m, idx) => ({
    ...m,
    enabled: idx !== 0,
    testStatus: idx === 0 ? ('passed' as const) : idx === 1 ? ('failed' as const) : ('untested' as const),
  }));

  assert.equal(enableAllModels(seeded).every((m) => m.enabled), true);
  assert.equal(disableAllModels(seeded).every((m) => !m.enabled), true);

  const onlyPassed = enableOnlyPassedModels(seeded);
  assert.deepEqual(
    onlyPassed.map((m) => m.enabled),
    [true, false, false]
  );

  const disabledFailed = disableFailedModels(enableAllModels(seeded));
  assert.deepEqual(
    disabledFailed.map((m) => m.enabled),
    [true, false, true]
  );

  const globalResult = applyGlobalBulkAction([{ ...gemini, models: seeded }], 'enable-only-passed');
  assert.equal(globalResult[0].models.filter((m) => m.enabled).length, 1);
});

test('mergeImportedModels deduplicates without overwriting existing test statuses', () => {
  const [openai] = createBuiltInProviders().filter((p) => p.id === 'openai');
  const initial = mergeImportedModels(
    [],
    [{ id: 'gpt-4o-mini', name: 'GPT-4o Mini' }],
    openai.id,
    { vision: true, pdf: false }
  );
  const existing = initial.models.map((m) => ({
    ...m,
    testStatus: 'passed' as const,
    latencyMs: 142,
  }));

  const { models, addedCount } = mergeImportedModels(
    existing,
    [
      { id: 'gpt-4o-mini', name: 'Duplicate Should Skip' },
      { id: 'gpt-4.1-mini', name: 'GPT-4.1 Mini' },
    ],
    openai.id,
    { vision: true, pdf: false }
  );

  assert.equal(addedCount, 1);
  assert.equal(models.length, 2);
  const kept = models.find((m) => m.id === 'gpt-4o-mini');
  assert.equal(kept?.testStatus, 'passed');
  assert.equal(kept?.latencyMs, 142);
});

test('addCustomModelToProvider rejects duplicates and adds custom models cleanly', () => {
  const custom = createCustomProvider({
    name: '9Router Local',
    protocol: 'openai-compatible',
    baseUrl: 'https://router.example.com/v1',
  });
  const first = addCustomModelToProvider(custom, {
    id: 'my-study-model',
    name: 'My Study Model',
    capabilities: { vision: true, pdf: false, reasoning: true },
  });
  assert.equal(first.added, true);
  assert.equal(first.provider.models.length, 1);

  const dup = addCustomModelToProvider(first.provider, {
    id: 'my-study-model',
    capabilities: { vision: false, pdf: false, reasoning: false },
  });
  assert.equal(dup.added, false);
});

test('fallback combo resolves only enabled steps and triggers on 429/503/timeout', () => {
  const providers = createBuiltInProviders();
  providers[0] = addCustomModelToProvider(providers[0], {
    id: 'gemini-custom',
    capabilities: { vision: true, pdf: true, reasoning: true },
  }).provider;
  providers[1] = addCustomModelToProvider(providers[1], {
    id: 'claude-custom',
    capabilities: { vision: true, pdf: true, reasoning: true },
  }).provider;
  providers[1].models[0].enabled = false;
  providers[2] = addCustomModelToProvider(providers[2], {
    id: 'openai-custom',
    capabilities: { vision: true, pdf: false, reasoning: false },
  }).provider;

  const chain = resolveComboChain(
    {
      id: 'combo-1',
      name: 'Study Fast Free',
      steps: [
        { providerId: providers[0].id, modelId: 'gemini-custom' },
        { providerId: providers[1].id, modelId: 'claude-custom' },
        { providerId: providers[2].id, modelId: 'openai-custom' },
      ],
      createdAt: 1,
      updatedAt: 1,
    },
    providers
  );

  assert.equal(chain.length, 2);
  assert.equal(chain[0].provider.id, 'google-gemini');
  assert.equal(chain[1].provider.id, 'openai');

  assert.equal(shouldTriggerFallback(classifyAppError({ statusCode: 429 })), true);
  assert.equal(shouldTriggerFallback(classifyAppError({ statusCode: 503 })), true);
  assert.equal(shouldTriggerFallback(classifyAppError({ statusCode: 401 })), false);
});

test('error classifier maps all HTTP & network states with bilingual output', () => {
  assert.equal(classifyAppError({ isOffline: true }).kind, 'offline');
  assert.equal(classifyAppError({ error: new TypeError('Failed to fetch') }).kind, 'cors');
  assert.equal(classifyAppError({ statusCode: 401 }).kind, 'invalid_key');
  assert.equal(classifyAppError({ statusCode: 402 }).kind, 'quota');
  assert.equal(classifyAppError({ statusCode: 404 }).kind, 'not_found');
  assert.equal(classifyAppError({ statusCode: 413 }).kind, 'payload_too_large');
  assert.equal(classifyAppError({ statusCode: 502 }).kind, 'server_outage');

  const rl = classifyAppError({ statusCode: 429, retryAfterHeader: '17' });
  assert.equal(rl.kind, 'rate_limit');
  assert.equal(rl.retryAfterSeconds, 17);
  assert.equal(parseRetryAfter('30'), 30);

  const faPres = getErrorPresentation(rl, 'fa');
  assert.match(faPres.title, /نرخ درخواست/);
  const enPres = getErrorPresentation(rl, 'en');
  assert.match(enPres.title, /Rate limit/i);
});

test('stream parsers decode OpenAI, Gemini, Anthropic, and Ollama chunks', () => {
  assert.deepEqual(
    parseOpenAISseLine('data: {"choices":[{"delta":{"content":"Euler"}}]}'),
    { delta: 'Euler' }
  );
  assert.deepEqual(parseOpenAISseLine('data: [DONE]'), { done: true });

  assert.deepEqual(
    parseGeminiSseLine('data: {"candidates":[{"content":{"parts":[{"text":"$E=mc^2$"}]}}]}'),
    { delta: '$E=mc^2$' }
  );

  assert.deepEqual(
    parseAnthropicSseLine(
      'data: {"type":"content_block_delta","delta":{"type":"text_delta","text":"Newton"}}'
    ),
    { delta: 'Newton' }
  );

  assert.deepEqual(
    parseOllamaNdjsonLine('{"message":{"content":"Proof"},"done":false}'),
    { delta: 'Proof' }
  );

  const geminiModels = parseModelsListResponse(
    'gemini-native',
    {
      models: [
        {
          name: 'models/gemini-2.5-flash',
          displayName: 'Gemini 2.5 Flash',
          supportedGenerationMethods: ['generateContent'],
        },
      ],
    },
    { vision: true, pdf: true }
  );
  assert.equal(geminiModels.length, 1);
  assert.equal(geminiModels[0].id, 'gemini-2.5-flash');
});

test('SSRF validator blocks private/loopback/metadata hosts and allows public HTTPS APIs', () => {
  assert.equal(validateProxyTargetUrl('https://api.openai.com/v1/chat/completions').ok, true);
  assert.equal(validateProxyTargetUrl('http://api.openai.com/v1/models').ok, false);
  assert.equal(validateProxyTargetUrl('https://localhost:11434/v1/models').ok, false);
  assert.equal(validateProxyTargetUrl('https://127.0.0.1/admin').ok, false);
  assert.equal(validateProxyTargetUrl('https://169.254.169.254/latest/meta-data/').ok, false);
  assert.equal(validateProxyTargetUrl('https://10.0.0.5/internal').ok, false);
  assert.equal(validateProxyTargetUrl('https://192.168.1.1/api').ok, false);
  assert.equal(validateProxyTargetUrl('https://[::1]/v1').ok, false);

  assert.equal(sanitizeHref('javascript:alert(1)'), undefined);
  assert.equal(
    sanitizeHref('https://en.wikipedia.org/wiki/Calculus'),
    'https://en.wikipedia.org/wiki/Calculus'
  );
});

test('backup export strips multi-key pools when requested and preserves memories safely', () => {
  const providers = createBuiltInProviders();
  providers[0] = addApiKeyToProvider(providers[0], {
    label: 'Primary',
    value: 'test-user-provided-value',
  }).provider;

  const memories = [
    {
      id: 'mem-1',
      content: 'Prepares for Konkur math',
      category: 'academic' as const,
      enabled: true,
      source: 'manual' as const,
      createdAt: 100,
      updatedAt: 100,
    },
  ];

  const safeBackup = buildBackupPayload(providers, [], false, memories);
  assert.equal(safeBackup.providers[0].apiKeys.length, 0);
  assert.equal(safeBackup.providers[0].apiKey, '');
  assert.equal(safeBackup.memories?.length, 1);

  const parsed = parseBackupPayload(JSON.stringify(safeBackup));
  assert.equal(parsed.ok, true);
  if (parsed.ok) {
    assert.equal(parsed.providers.length, 16);
    assert.equal(parsed.memories.length, 1);
  }
  assert.equal(compareSemver('1.2.0', '1.0.0'), 1);
});
