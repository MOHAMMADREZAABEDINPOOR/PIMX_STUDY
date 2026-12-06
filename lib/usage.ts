import type { ProviderConfig, ProviderProtocol } from './types';

/** Input includes cache reads and writes; output includes reasoning when the provider includes/breaks it out. */
export interface ReportedUsage {
  inputTokens?: number;
  outputTokens?: number;
  totalTokens?: number;
  cacheReadTokens?: number;
  cacheWriteTokens?: number;
  /** Only populated by a trusted provider that documents USD request cost. */
  reportedUsd?: number;
  /** Provider reported billable categories this calculator cannot price safely. */
  unpricedUsage?: boolean;
}

export interface ModelPricing {
  origin: 'manual' | 'provider';
  source: string;
  /** UTC calendar date when the rate was checked, not necessarily its effective date. */
  checkedAt: string;
  inputUsdPerMillion: number;
  outputUsdPerMillion: number;
  cacheReadUsdPerMillion?: number;
  cacheWriteUsdPerMillion?: number;
  requestUsd?: number;
  /** Catalog rate is displayable but not sufficient for a request estimate. */
  incomplete?: boolean;
}

export interface UsageCost {
  usd: number;
  kind: 'reported' | 'estimate';
  pricing?: ModelPricing;
}

export interface UsageRecord {
  id: string;
  createdAt: number;
  providerId: string;
  providerName?: string;
  modelId: string;
  modelName?: string;
  agentId?: string;
  usage?: ReportedUsage;
  /** Store the snapshot when recording the request; never reprice history on display. */
  cost?: UsageCost;
}

function object(value: unknown): Record<string, unknown> {
  return value != null && typeof value === 'object' && !Array.isArray(value)
    ? value as Record<string, unknown> : {};
}

function count(value: unknown): number | undefined {
  return typeof value === 'number' && Number.isSafeInteger(value) && value >= 0 ? value : undefined;
}

export function parseUsdRate(value: unknown): number | undefined {
  if (typeof value === 'string') {
    const normalized = value.trim().replace(/[۰-۹]/g, (d) => String(d.charCodeAt(0) - 0x06f0))
      .replace(/[٠-٩]/g, (d) => String(d.charCodeAt(0) - 0x0660)).replace(/٫/g, '.');
    if (!/^(?:\d+(?:\.\d*)?|\.\d+)(?:e[+-]?\d+)?$/i.test(normalized)) return undefined;
    value = Number(normalized);
  }
  return typeof value === 'number' && Number.isFinite(value) && value >= 0 ? value : undefined;
}

function calendarDate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const time = Date.parse(value);
  return Number.isFinite(time) && new Date(time).toISOString().slice(0, 10) === value;
}

export function isValidPricing(value: ModelPricing | undefined): value is ModelPricing {
  return Boolean(value && (value.origin === 'manual' || value.origin === 'provider')
    && typeof value.source === 'string' && value.source.trim() && calendarDate(value.checkedAt)
    && [value.inputUsdPerMillion, value.outputUsdPerMillion].every((n) => typeof n === 'number' && parseUsdRate(n) !== undefined)
    && [value.cacheReadUsdPerMillion, value.cacheWriteUsdPerMillion, value.requestUsd]
      .every((n) => n === undefined || (typeof n === 'number' && parseUsdRate(n) !== undefined)));
}

/** Restrict metadata/cost interpretation to the built-in OpenRouter API, not compatible clones. */
export function isTrustedOpenRouter(provider: Pick<ProviderConfig, 'id' | 'isCustom' | 'baseUrl' | 'protocol'>): boolean {
  if (provider.isCustom || provider.id !== 'openrouter' || provider.protocol !== 'openai-compatible') return false;
  try {
    const url = new URL(provider.baseUrl);
    return url.origin === 'https://openrouter.ai' && /^\/api\/v1\/?$/.test(url.pathname)
      && !url.username && !url.password && !url.search && !url.hash;
  } catch { return false; }
}

/** Feed only the JSON returned by the official /api/v1/models endpoint. */
export function readOpenRouterPricing(payload: unknown, checkedAt: string): Map<string, ModelPricing> {
  const rows = object(payload).data;
  const result = new Map<string, ModelPricing>();
  if (!Array.isArray(rows) || !calendarDate(checkedAt)) return result;
  for (const raw of rows) {
    const { id, pricing } = object(raw);
    if (typeof id !== 'string' || !id.trim()) continue;
    const rates = object(pricing);
    const perMillion = (key: string) => {
      const rate = parseUsdRate(rates[key]);
      return rate === undefined ? undefined : parseUsdRate(rate * 1_000_000);
    };
    const inputUsdPerMillion = perMillion('prompt');
    const outputUsdPerMillion = perMillion('completion');
    if (inputUsdPerMillion === undefined || outputUsdPerMillion === undefined) continue;
    const requestUsd = parseUsdRate(rates.request);
    const pricedKeys = new Set(['prompt', 'completion', 'input_cache_read', 'input_cache_write', 'request']);
    result.set(id, {
      origin: 'provider', source: 'https://openrouter.ai/api/v1/models', checkedAt,
      inputUsdPerMillion, outputUsdPerMillion, requestUsd,
      cacheReadUsdPerMillion: perMillion('input_cache_read'),
      cacheWriteUsdPerMillion: perMillion('input_cache_write'),
      incomplete: id === 'openrouter/auto' || id === 'openrouter/free'
        || ('request' in rates && requestUsd === undefined)
        || Object.entries(rates).some(([key, value]) => !pricedKeys.has(key) && parseUsdRate(value) !== 0),
    });
  }
  return result;
}

export function mergeReportedUsage(previous: ReportedUsage | undefined, next: ReportedUsage | undefined): ReportedUsage | undefined {
  if (!previous) return next;
  if (!next) return previous;
  return { ...previous, ...next, ...(previous.unpricedUsage || next.unpricedUsage ? { unpricedUsage: true } : {}) };
}

/** Usage fields are counters, not deltas: replace each field with the latest reported counter. */
export function parseReportedUsage(protocol: ProviderProtocol, payload: unknown, trustedOpenRouter = false): ReportedUsage | undefined {
  const root = object(payload);
  const out: ReportedUsage = {};
  function set(key: Exclude<keyof ReportedUsage, 'unpricedUsage'>, value: number | undefined) {
    if (value !== undefined) out[key] = value;
  }
  if (protocol === 'gemini-native') {
    const data = object(root.usageMetadata);
    set('inputTokens', count(data.promptTokenCount));
    const candidates = count(data.candidatesTokenCount);
    const thoughts = count(data.thoughtsTokenCount);
    if (candidates !== undefined || thoughts !== undefined) set('outputTokens', count((candidates ?? 0) + (thoughts ?? 0)));
    set('totalTokens', count(data.totalTokenCount));
    set('cacheReadTokens', count(data.cachedContentTokenCount));
    if ((count(data.toolUsePromptTokenCount) ?? 0) > 0) out.unpricedUsage = true;
  } else if (protocol === 'anthropic-native') {
    const data = object(root.type === 'message_start' ? object(root.message).usage : root.usage);
    const base = count(data.input_tokens);
    const read = count(data.cache_read_input_tokens);
    const write = count(data.cache_creation_input_tokens);
    if (base !== undefined) set('inputTokens', count(base + (read ?? 0) + (write ?? 0)));
    set('outputTokens', count(data.output_tokens));
    set('cacheReadTokens', read);
    set('cacheWriteTokens', write);
    if ((count(object(data.server_tool_use).web_search_requests) ?? 0) > 0
      || (count(object(data.server_tool_use).web_fetch_requests) ?? 0) > 0
      || ((count(object(data.cache_creation).ephemeral_1h_input_tokens) ?? 0) > 0)) out.unpricedUsage = true;
  } else if (protocol === 'ollama' && ('prompt_eval_count' in root || 'eval_count' in root)) {
    set('inputTokens', count(root.prompt_eval_count));
    set('outputTokens', count(root.eval_count));
  } else {
    const data = object(protocol === 'cloudflare-ai' ? root.usage ?? object(root.result).usage : root.usage);
    const prompt = object(data.prompt_tokens_details);
    const completion = object(data.completion_tokens_details);
    const hit = count(data.prompt_cache_hit_tokens);
    const miss = count(data.prompt_cache_miss_tokens);
    set('inputTokens', count(data.prompt_tokens) ?? (hit !== undefined && miss !== undefined ? count(hit + miss) : undefined));
    set('outputTokens', count(data.completion_tokens));
    set('totalTokens', count(data.total_tokens));
    set('cacheReadTokens', count(prompt.cached_tokens) ?? hit);
    set('cacheWriteTokens', count(prompt.cache_write_tokens));
    if (trustedOpenRouter && protocol === 'openai-compatible') set('reportedUsd', parseUsdRate(data.cost));
    if ([prompt.audio_tokens, prompt.video_tokens, prompt.image_tokens,
      completion.audio_tokens, completion.video_tokens, completion.image_tokens].some((n) => (count(n) ?? 0) > 0)) out.unpricedUsage = true;
  }
  return Object.keys(out).length ? out : undefined;
}

export function parseReportedUsageLine(protocol: ProviderProtocol, line: string, trustedOpenRouter = false): ReportedUsage | undefined {
  let content = line.trim();
  if (content.startsWith('data:')) content = content.slice(5).trim();
  else if (protocol !== 'ollama') return undefined;
  if (!content.startsWith('{')) return undefined;
  try { return parseReportedUsage(protocol, JSON.parse(content), trustedOpenRouter); }
  catch { return undefined; }
}

export function getUsageCost(usage: ReportedUsage | undefined, pricing: ModelPricing | undefined): UsageCost | undefined {
  if (!usage) return undefined;
  const reported = parseUsdRate(usage.reportedUsd);
  if (reported !== undefined) return { usd: reported, kind: 'reported' };
  if (usage.unpricedUsage || !isValidPricing(pricing) || pricing.incomplete) return undefined;
  const input = count(usage.inputTokens), output = count(usage.outputTokens);
  if (input === undefined || output === undefined
    || (usage.totalTokens !== undefined && usage.totalTokens !== input + output)) return undefined;
  const reads = count(usage.cacheReadTokens);
  const writes = count(usage.cacheWriteTokens);
  const readPrice = pricing.cacheReadUsdPerMillion;
  const writePrice = pricing.cacheWriteUsdPerMillion;
  if ((reads ?? 0) + (writes ?? 0) > input
    || ((reads ?? 0) > 0 && readPrice === undefined)
    || ((writes ?? 0) > 0 && writePrice === undefined)
    || (input > 0 && reads === undefined && readPrice !== undefined && readPrice !== pricing.inputUsdPerMillion)
    || (input > 0 && writes === undefined && writePrice !== undefined && writePrice !== pricing.inputUsdPerMillion)) return undefined;
  const usd = ((input - (reads ?? 0) - (writes ?? 0)) * pricing.inputUsdPerMillion
    + (reads ?? 0) * (readPrice ?? 0) + (writes ?? 0) * (writePrice ?? 0)
    + output * pricing.outputUsdPerMillion) / 1_000_000 + (pricing.requestUsd ?? 0);
  return Number.isFinite(usd) ? { usd, kind: 'estimate', pricing: { ...pricing } } : undefined;
}

export interface UsageTotals {
  requests: number;
  inputTokens?: number;
  outputTokens?: number;
  totalTokens?: number;
  cacheReadTokens?: number;
  cacheWriteTokens?: number;
  reportedUsd?: number;
  estimatedUsd?: number;
  requestsWithoutUsage: number;
  requestsWithoutCompleteTokens: number;
  requestsWithoutCost: number;
}

export interface UsageGroup extends UsageTotals { key: string; label: string; detail?: string }

export function localUsageDay(time: number): string {
  const d = new Date(time);
  return `${String(d.getFullYear()).padStart(4, '0')}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

export function filterUsageByDays(records: readonly UsageRecord[], days: number | null, now = Date.now()): readonly UsageRecord[] {
  if (days === null) return records;
  const start = new Date(now);
  start.setHours(0, 0, 0, 0);
  start.setDate(start.getDate() - days + 1);
  return records.filter((r) => r.createdAt >= +start && r.createdAt <= now);
}

export function summarizeUsage(records: readonly UsageRecord[]) {
  const empty = (): UsageTotals => ({ requests: 0, requestsWithoutUsage: 0, requestsWithoutCompleteTokens: 0, requestsWithoutCost: 0 });
  const totals = empty();
  const byModel = new Map<string, UsageGroup>(), byAgent = new Map<string, UsageGroup>(), byDay = new Map<string, UsageGroup>();
  const fields = ['inputTokens', 'outputTokens', 'cacheReadTokens', 'cacheWriteTokens'] as const;
  function add(target: UsageTotals, r: UsageRecord) {
    target.requests++;
    const u = r.usage;
    if (!u || ![...fields, 'totalTokens' as const].some((field) => count(u[field]) !== undefined)) target.requestsWithoutUsage++;
    for (const field of fields) {
      const n = count(u?.[field]);
      if (n !== undefined) target[field] = (target[field] ?? 0) + n;
    }
    const input = count(u?.inputTokens), output = count(u?.outputTokens);
    const total = count(u?.totalTokens) ?? (input !== undefined && output !== undefined ? count(input + output) : undefined);
    if (total === undefined) target.requestsWithoutCompleteTokens++;
    else target.totalTokens = (target.totalTokens ?? 0) + total;
    if (r.cost && parseUsdRate(r.cost.usd) !== undefined) {
      const kind = r.cost.kind === 'reported' ? 'reportedUsd' : 'estimatedUsd';
      target[kind] = (target[kind] ?? 0) + r.cost.usd;
    } else target.requestsWithoutCost++;
  }
  function group(map: Map<string, UsageGroup>, key: string, label: string, detail?: string) {
    const found = map.get(key);
    if (found) return found;
    const entry = { ...empty(), key, label, detail };
    map.set(key, entry);
    return entry;
  }
  for (const r of records) {
    add(totals, r);
    add(group(byModel, JSON.stringify([r.providerId, r.modelId]), r.modelName || r.modelId, r.providerName || r.providerId), r);
    add(group(byAgent, r.agentId ?? '', r.agentId ?? ''), r);
    if (Number.isFinite(new Date(r.createdAt).getTime())) {
      const day = localUsageDay(r.createdAt);
      add(group(byDay, day, day), r);
    }
  }
  const rank = (a: UsageGroup, b: UsageGroup) => b.requests - a.requests || a.label.localeCompare(b.label);
  return { totals, byModel: [...byModel.values()].sort(rank), byAgent: [...byAgent.values()].sort(rank), byDay: [...byDay.values()].sort((a, b) => b.key.localeCompare(a.key)) };
}

export function summarizeUsageByProvider(records: readonly UsageRecord[]): UsageGroup[] {
  const byProvider = new Map<string, UsageGroup>();
  for (const r of records) {
    const key = r.providerId || 'unknown';
    let entry = byProvider.get(key);
    if (!entry) {
      entry = {
        key,
        label: r.providerName || r.providerId || 'Unknown',
        requests: 0,
        requestsWithoutUsage: 0,
        requestsWithoutCompleteTokens: 0,
        requestsWithoutCost: 0,
      };
      byProvider.set(key, entry);
    }
    if (r.providerName && entry.label === entry.key) {
      entry.label = r.providerName;
    }
    entry.requests++;
    const u = r.usage;
    const input = count(u?.inputTokens);
    const output = count(u?.outputTokens);
    const cacheRead = count(u?.cacheReadTokens);
    const cacheWrite = count(u?.cacheWriteTokens);
    if (input === undefined && output === undefined && count(u?.totalTokens) === undefined) {
      entry.requestsWithoutUsage++;
    }
    if (input !== undefined) entry.inputTokens = (entry.inputTokens ?? 0) + input;
    if (output !== undefined) entry.outputTokens = (entry.outputTokens ?? 0) + output;
    if (cacheRead !== undefined) entry.cacheReadTokens = (entry.cacheReadTokens ?? 0) + cacheRead;
    if (cacheWrite !== undefined) entry.cacheWriteTokens = (entry.cacheWriteTokens ?? 0) + cacheWrite;
    const total = count(u?.totalTokens) ?? (input !== undefined && output !== undefined ? count(input + output) : undefined);
    if (total === undefined) entry.requestsWithoutCompleteTokens++;
    else entry.totalTokens = (entry.totalTokens ?? 0) + total;
    if (r.cost && parseUsdRate(r.cost.usd) !== undefined) {
      const kind = r.cost.kind === 'reported' ? 'reportedUsd' : 'estimatedUsd';
      entry[kind] = (entry[kind] ?? 0) + r.cost.usd;
    } else {
      entry.requestsWithoutCost++;
    }
  }
  return [...byProvider.values()].sort(
    (a, b) => (b.totalTokens ?? 0) - (a.totalTokens ?? 0) || b.requests - a.requests
  );
}
