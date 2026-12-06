import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  filterUsageByDays, getUsageCost, isTrustedOpenRouter, isValidPricing, localUsageDay,
  mergeReportedUsage, parseReportedUsage, parseReportedUsageLine, parseUsdRate, readOpenRouterPricing, summarizeUsage,
  type ModelPricing, type UsageRecord,
} from './usage';

const rates: ModelPricing = {
  origin: 'manual', source: 'Example test rates', checkedAt: '2025-06-01',
  inputUsdPerMillion: 3, outputUsdPerMillion: 15, cacheReadUsdPerMillion: 1, cacheWriteUsdPerMillion: 5,
};

test('Anthropic streams report uncached input separately and replace output counters', () => {
  const start = parseReportedUsageLine('anthropic-native', 'data: {"type":"message_start","message":{"usage":{"input_tokens":100,"output_tokens":1,"cache_read_input_tokens":20,"cache_creation_input_tokens":10}}}');
  const next = parseReportedUsageLine('anthropic-native', 'data: {"type":"message_delta","usage":{"output_tokens":10}}');
  const usage = mergeReportedUsage(start, next);
  assert.deepEqual(usage, { inputTokens: 130, outputTokens: 10, cacheReadTokens: 20, cacheWriteTokens: 10 });
  assert.deepEqual(getUsageCost(usage, rates), { usd: 0.00052, kind: 'estimate', pricing: rates });
  assert.equal(getUsageCost(usage, { ...rates, cacheWriteUsdPerMillion: undefined }), undefined);
});

test('Gemini preserves cache and adds separately reported thinking without double counting', () => {
  assert.deepEqual(parseReportedUsage('gemini-native', { usageMetadata: {
    promptTokenCount: 50, candidatesTokenCount: 12, thoughtsTokenCount: 8, totalTokenCount: 70, cachedContentTokenCount: 17,
  } }), { inputTokens: 50, outputTokens: 20, totalTokens: 70, cacheReadTokens: 17 });
  assert.equal(getUsageCost(parseReportedUsage('gemini-native', { usageMetadata: {
    promptTokenCount: 50, candidatesTokenCount: 12, totalTokenCount: 70, toolUsePromptTokenCount: 8,
  } }), rates), undefined);
});

test('OpenAI-style usage-only SSE, DeepSeek cache, Ollama NDJSON and Cloudflare result envelope', () => {
  assert.deepEqual(parseReportedUsageLine('openai-compatible', 'data: {"choices":[],"usage":{"prompt_tokens":40,"completion_tokens":9,"total_tokens":49,"prompt_tokens_details":{"cached_tokens":5},"completion_tokens_details":{"reasoning_tokens":4}}}'), {
    inputTokens: 40, outputTokens: 9, totalTokens: 49, cacheReadTokens: 5,
  });
  assert.equal(parseReportedUsage('openai-compatible', { usage: { prompt_cache_hit_tokens: 0, prompt_cache_miss_tokens: 40 } })?.inputTokens, 40);
  assert.deepEqual(parseReportedUsageLine('ollama', '{"done":true,"prompt_eval_count":10,"eval_count":6}'), { inputTokens: 10, outputTokens: 6 });
  assert.deepEqual(parseReportedUsage('cloudflare-ai', { result: { usage: { prompt_tokens: 3, completion_tokens: 0 } } }), { inputTokens: 3, outputTokens: 0 });
  assert.equal(parseReportedUsageLine('openai-compatible', 'data: [DONE]'), undefined);
  assert.equal(parseReportedUsage('openai-compatible', { usage: { prompt_tokens: '10', completion_tokens: -1, total_tokens: Infinity } }), undefined);
});

test('OpenRouter metadata is gated to its official HTTPS base and converted from USD per token', () => {
  const provider = { id: 'openrouter', isCustom: false, baseUrl: 'https://openrouter.ai/api/v1/', protocol: 'openai-compatible' as const };
  assert.ok(isTrustedOpenRouter(provider));
  for (const baseUrl of ['https://openrouter.ai.example/api/v1', 'http://openrouter.ai/api/v1', 'https://example.com/api/v1', 'https://openrouter.ai/other']) {
    assert.equal(isTrustedOpenRouter({ ...provider, baseUrl }), false);
  }
  assert.equal(isTrustedOpenRouter({ ...provider, isCustom: true }), false);
  const prices = readOpenRouterPricing({ data: [
    { id: 'example/model', pricing: { prompt: '0.000003', completion: '0.000015', input_cache_read: '0', request: '0.1', image: '0' } },
    { id: 'example/multimodal', pricing: { prompt: '0', completion: '0', image: '0.00001' } },
    { id: 'openrouter/auto', pricing: { prompt: '0', completion: '0' } },
    { id: 'example/invalid', pricing: { prompt: '', completion: '0' } },
  ] }, '2025-06-01');
  const price = prices.get('example/model');
  assert.equal(price?.inputUsdPerMillion, 3);
  assert.equal(price?.cacheReadUsdPerMillion, 0);
  assert.equal(price?.requestUsd, 0.1);
  assert.equal(prices.get('example/multimodal')?.incomplete, true);
  assert.equal(prices.get('openrouter/auto')?.incomplete, true);
  assert.equal(prices.has('example/invalid'), false);
  const payload = { usage: { cost: 0, prompt_tokens: 4, completion_tokens: 2 } };
  assert.equal(getUsageCost(parseReportedUsage('openai-compatible', payload), undefined), undefined);
  assert.deepEqual(getUsageCost(parseReportedUsage('openai-compatible', payload, true), undefined), { usd: 0, kind: 'reported' });
});

test('Unknown, invalid, partial and verified free are not conflated', () => {
  assert.equal(parseUsdRate('۰٫۰۰۳'), 0.003);
  assert.equal(parseUsdRate('  '), undefined);
  assert.equal(parseUsdRate('1e-7'), 0.0000001);
  assert.equal(isValidPricing({ ...rates, checkedAt: '2025-02-29' }), false);
  assert.equal(getUsageCost({ inputTokens: 10 }, rates), undefined);
  assert.equal(getUsageCost({ inputTokens: 10, outputTokens: 2 }, rates), undefined);
  assert.equal(getUsageCost({ inputTokens: 10, outputTokens: 2, cacheReadTokens: 11 }, rates), undefined);
  assert.equal(getUsageCost({ inputTokens: 10, outputTokens: 2, totalTokens: 14 }, rates), undefined);
  const free = { ...rates, inputUsdPerMillion: 0, outputUsdPerMillion: 0, cacheReadUsdPerMillion: undefined, cacheWriteUsdPerMillion: undefined };
  assert.equal(getUsageCost({ inputTokens: 10, outputTokens: 2 }, free)?.usd, 0);
  assert.equal(getUsageCost({ inputTokens: 10, outputTokens: 2 }, { ...free, incomplete: true }), undefined);
  const mutable = { ...rates, cacheWriteUsdPerMillion: undefined };
  const cost = getUsageCost({ inputTokens: 0, outputTokens: 100 }, mutable);
  mutable.outputUsdPerMillion = 999;
  assert.equal(cost?.pricing?.outputUsdPerMillion, 15);
});

test('Breakdowns reconcile by provider/model, study assistant and local day while retaining missing data', () => {
  const now = +new Date(2025, 5, 15, 12);
  const old = +new Date(2025, 5, 8, 23, 59);
  const records: UsageRecord[] = [
    { id: 'a', createdAt: now, providerId: 'one', modelId: 'same', agentId: 'physics', usage: { inputTokens: 100, outputTokens: 10, cacheReadTokens: 5 }, cost: { usd: 0.01, kind: 'reported' } },
    { id: 'b', createdAt: now - 1000, providerId: 'two', modelId: 'same', agentId: 'discrete', cost: { usd: 0, kind: 'estimate' } },
    { id: 'c', createdAt: now, providerId: 'one', modelId: 'same', usage: { inputTokens: 5 } },
    { id: 'd', createdAt: old, providerId: 'two', modelId: 'same', agentId: 'physics', usage: { totalTokens: 7 } },
  ];
  const { totals, byDay, byModel, byAgent } = summarizeUsage(records);
  assert.deepEqual(totals, {
    requests: 4, inputTokens: 105, outputTokens: 10, totalTokens: 117, cacheReadTokens: 5,
    requestsWithoutUsage: 1, requestsWithoutCompleteTokens: 2, requestsWithoutCost: 2, reportedUsd: 0.01, estimatedUsd: 0,
  });
  assert.equal(byModel.length, 2);
  assert.equal(byAgent.length, 3);
  assert.deepEqual(byDay.map((g) => g.key), [localUsageDay(now), localUsageDay(old)]);
  for (const groups of [byDay, byModel, byAgent]) assert.equal(groups.reduce((sum, g) => sum + g.requests, 0), totals.requests);
  assert.deepEqual(filterUsageByDays(records, 7, now).map((r) => r.id), ['a', 'b', 'c']);
});
