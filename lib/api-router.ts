import type {
  ApiKeyEntry,
  ApiKeyStatus,
  AppErrorDetails,
  AttachmentItem,
  ChatMessage,
  FallbackNotice,
  KeyRotationNotice,
  MemoryItem,
  ModelConfig,
  ProviderConfig,
  ReasoningEffort,
  StudyMode,
} from './types';
import { missingInputCapability, reportedModelId, supportedEffort } from './study-routing';
import { isTrustedOpenRouter, mergeReportedUsage, parseReportedUsage, parseReportedUsageLine, readOpenRouterPricing, type ReportedUsage } from './usage';
import { buildStudySystemPrompt, type StudyPromptMemoryOptions } from './study-prompt';
import { classifyAppError } from './error-classifier';
import { ByteLimitError, MAX_API_REQUEST, MAX_API_RESPONSE, MAX_STUDY_OUTPUT, readLimitedText } from './http-limits';
import { isLoopbackUrl, normalizeEndpointPath, validatedProviderUrl } from './provider-endpoints';

function redactResponse(text: string, provider: ProviderConfig): string {
  const secrets = [...provider.apiKeys.map((item) => item.value), provider.apiKey, ...provider.customHeaders.map((item) => item.value)];
  for (const value of new Set(secrets.filter((v) => v?.length >= 4))) {
    text = text.split(value).join('[redacted]');
    const encoded = encodeURIComponent(value);
    if (encoded !== value) text = text.split(encoded).join('[redacted]');
  }
  return text;
}
import {
  createThinkTagStreamSplitter,
  readTextContent,
  parseModelsListResponse,
  parseStreamLineByProtocol,
  splitThinkTags,
  type ParsedModelSummary,
} from './stream-parsers';
import { shouldTriggerFallback, type ResolvedRouteCandidate } from './model-operations';
import {
  classifyKeyFailure,
  getEligibleKeys,
  shouldRotateApiKey,
} from './key-rotation';

export type KeyStatusChangeHandler = (
  providerId: string,
  keyId: string,
  status: ApiKeyStatus,
  cooldownUntil?: number,
  lastError?: string
) => void;

function resolveBaseUrl(provider: ProviderConfig): string {
  let url = provider.baseUrl.trim().replace(/\/+$/, '');
  if (provider.protocol === 'cloudflare-ai' && provider.accountId?.trim()) {
    url = url.replace('{accountId}', encodeURIComponent(provider.accountId.trim()));
  }
  return url;
}

function customHeadersToRecord(provider: ProviderConfig): Record<string, string> {
  const out: Record<string, string> = {};
  for (const h of provider.customHeaders) {
    const k = h.key.trim();
    const v = h.value.trim();
    if (k && v) out[k] = v;
  }
  return out;
}

function splitDataUrl(dataUrl: string): { mimeType: string; base64: string } {
  const match = dataUrl.match(/^data:([^;]+);base64,(.*)$/);
  if (!match) {
    return { mimeType: 'application/octet-stream', base64: dataUrl };
  }
  return { mimeType: match[1], base64: match[2] };
}

function buildTextContextFromAttachments(attachments?: AttachmentItem[]): string {
  if (!attachments || attachments.length === 0) return '';
  const textDocs = attachments.filter(
    (a) => a.kind === 'text' || (a.kind === 'pdf' && a.textContent)
  );
  if (textDocs.length === 0) return '';
  return textDocs
    .map(
      (doc) =>
        `\n\n[Attached study file: ${doc.name}]\n\`\`\`\n${(doc.textContent || '').slice(0, 24000)}\n\`\`\``
    )
    .join('');
}

function providerRequiresApiKey(provider: ProviderConfig): boolean {
  if (provider.managedId) return false;
  try { return !isLoopbackUrl(new URL(provider.baseUrl)); }
  catch { return true; }
}

async function performRoutedFetch(params: {
  targetUrl: string;
  method: 'GET' | 'POST';
  headers: Record<string, string>;
  body?: string;
  provider: ProviderConfig;
  globalCorsProxyUrl?: string;
  signal: AbortSignal;
}): Promise<Response> {
  const { targetUrl, method, headers, body, provider, signal } = params;
  if (provider.managedId) {
    if (method !== 'POST') throw new Error('Model catalog is managed by the administrator');
    return fetch(`/api/managed/${encodeURIComponent(provider.managedId)}`, { method, body, headers: { 'content-type': 'application/json' }, credentials: 'same-origin', cache: 'no-store', redirect: 'error', signal });
  }
  const target = validatedProviderUrl(targetUrl);
  const base = validatedProviderUrl(resolveBaseUrl(provider));
  if (base.search || target.origin !== base.origin) throw new Error('Use a base URL without query parameters');
  if (body && new TextEncoder().encode(body).byteLength > MAX_API_REQUEST) throw new ByteLimitError();
  return fetch(target.href, { method, headers, body: method === 'POST' ? body : undefined, credentials: 'omit', cache: 'no-store', redirect: 'error', referrerPolicy: 'no-referrer', signal });
}

export function buildChatRequest(params: {
  provider: ProviderConfig;
  apiKeyValue: string;
  model: ModelConfig;
  messages: ChatMessage[];
  studyMode: StudyMode;
  memoryOpts?: StudyPromptMemoryOptions;
  stream: boolean;
  temperature?: number;
  maxTokens?: number;
  reasoningEffort?: ReasoningEffort;
}): { url: string; headers: Record<string, string>; body: string } {
  const {
    provider,
    apiKeyValue,
    model,
    messages,
    studyMode,
    memoryOpts,
    stream,
    temperature,
    maxTokens: requestedMaxTokens,
  } = params;
  const effort = supportedEffort(model, params.reasoningEffort);
  const maxTokens = requestedMaxTokens && model.maxOutputTokens ? Math.min(requestedMaxTokens, model.maxOutputTokens) : requestedMaxTokens ?? model.maxOutputTokens;
  const baseUrl = resolveBaseUrl(provider);
  const systemPrompt = buildStudySystemPrompt(studyMode, memoryOpts);
  const customHeaders = customHeadersToRecord(provider);
  const cleanKey = apiKeyValue.trim();

  if (provider.protocol === 'gemini-native') {
    const action = stream ? 'streamGenerateContent?alt=sse' : 'generateContent';
    const url = `${baseUrl}/models/${encodeURIComponent(model.id)}:${action}`;

    const contents = messages.map((msg) => {
      const parts: Array<Record<string, unknown>> = [];
      const textExtra = buildTextContextFromAttachments(msg.attachments);
      const combinedText = `${msg.content}${textExtra}`.trim();
      if (combinedText) {
        parts.push({ text: combinedText });
      }
      if (msg.attachments) {
        for (const att of msg.attachments) {
          if (((att.kind === 'image' && model.capabilities.vision) || (att.kind === 'pdf' && model.capabilities.pdf)) && att.dataUrl) {
            const { mimeType, base64 } = splitDataUrl(att.dataUrl);
            parts.push({ inline_data: { mime_type: mimeType, data: base64 } });
          }
        }
      }
      if (parts.length === 0) parts.push({ text: ' ' });
      return {
        role: msg.role === 'assistant' ? 'model' : 'user',
        parts,
      };
    });

    const genConfig: Record<string, unknown> = {};
    if (effort && /^gemini-2\.5-/.test(model.id)) {
      const budget = {none:0,minimal:128,low:512,medium:2048,high:8192,xhigh:16384,max:24576}[effort];
      genConfig.thinkingConfig = {thinkingBudget: /^gemini-2\.5-pro/.test(model.id) ? Math.max(128,budget) : budget};
    } else if (effort && /^gemini-3/.test(model.id)) {
      genConfig.thinkingConfig = {thinkingLevel: ({none:'MINIMAL',minimal:'MINIMAL',low:'LOW',medium:'MEDIUM',high:'HIGH',xhigh:'HIGH',max:'HIGH'})[effort]};
    }
    if (typeof temperature === 'number') genConfig.temperature = temperature;
    if (maxTokens) genConfig.maxOutputTokens = maxTokens;

    const payload: Record<string, unknown> = {
      systemInstruction: { parts: [{ text: systemPrompt }] },
      contents,
    };
    if (Object.keys(genConfig).length > 0) {
      payload.generationConfig = genConfig;
    }

    return {
      url,
      headers: {
        'Content-Type': 'application/json',
        ...(cleanKey ? { 'x-goog-api-key': cleanKey } : {}),
        ...customHeaders,
      },
      body: JSON.stringify(payload),
    };
  }

  if (provider.protocol === 'anthropic-native') {
    const url = `${baseUrl}${normalizeEndpointPath(provider.chatEndpoint ?? '', '/messages')}`;
    const anthropicMessages = messages.map((msg) => {
      const blocks: Array<Record<string, unknown>> = [];
      if (msg.attachments) {
        for (const att of msg.attachments) {
          if (att.kind === 'image' && model.capabilities.vision && att.dataUrl) {
            const { mimeType, base64 } = splitDataUrl(att.dataUrl);
            blocks.push({
              type: 'image',
              source: { type: 'base64', media_type: mimeType, data: base64 },
            });
          } else if (att.kind === 'pdf' && model.capabilities.pdf && att.dataUrl) {
            const { base64 } = splitDataUrl(att.dataUrl);
            blocks.push({
              type: 'document',
              source: { type: 'base64', media_type: 'application/pdf', data: base64 },
            });
          }
        }
      }
      const textExtra = buildTextContextFromAttachments(msg.attachments);
      const combinedText = `${msg.content}${textExtra}`.trim();
      if (combinedText || blocks.length === 0) {
        blocks.push({ type: 'text', text: combinedText || ' ' });
      }
      return {
        role: msg.role,
        content: blocks.length === 1 && blocks[0].type === 'text' ? blocks[0].text : blocks,
      };
    });

    const payload: Record<string, unknown> = {
      model: model.id,
      system: systemPrompt,
      messages: anthropicMessages,
      max_tokens: maxTokens ?? 4096,
      stream,
    };
    if (effort && maxTokens !== 8) {
      const budget = { minimal:1024, low:2048, medium:4096, high:8192, xhigh:16384, max:32768 }[effort];
      const limit = maxTokens ?? Math.max(4096, budget + 1024);
      if (limit > 1024) {
        payload.max_tokens = limit;
        payload.thinking = { type:'enabled', budget_tokens: Math.min(budget, limit - 1) };
      }
    }
    if (typeof temperature === 'number' && !payload.thinking) payload.temperature = Math.min(1, Math.max(0, temperature));

    return {
      url,
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': cleanKey,
        'anthropic-version': '2023-06-01',
        'anthropic-dangerous-direct-browser-access': 'true',
        ...customHeaders,
      },
      body: JSON.stringify(payload),
    };
  }

  // OpenAI-compatible
  const url = `${baseUrl}${normalizeEndpointPath(provider.chatEndpoint ?? '', '/chat/completions')}`;
  const formattedMessages = [
    { role: 'system', content: systemPrompt },
    ...messages.map((msg) => {
      const media = (msg.attachments || []).filter((a) => a.dataUrl && ((a.kind === 'image' && model.capabilities.vision) || (a.kind === 'pdf' && model.capabilities.pdf)));
      const textExtra = buildTextContextFromAttachments(msg.attachments);
      const combinedText = `${msg.content}${textExtra}`.trim();

      if (media.length > 0 && msg.role === 'user') {
        const contentParts: Array<Record<string, unknown>> = [];
        if (combinedText) {
          contentParts.push({ type: 'text', text: combinedText });
        }
        for (const file of media) {
          contentParts.push(file.kind === 'image'
            ? { type: 'image_url', image_url: { url: file.dataUrl, detail: 'high' } }
            : { type: 'file', file: { filename: file.name, file_data: file.dataUrl } });
        }
        return { role: msg.role, content: contentParts };
      }

      return { role: msg.role, content: combinedText || ' ' };
    }),
  ];

  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...customHeaders,
  };
  if (cleanKey) {
    headers.Authorization = `Bearer ${cleanKey}`;
  }
  if (provider.id === 'openrouter') {
    headers['HTTP-Referer'] =
      typeof window !== 'undefined' ? window.location.origin : 'https://darsai.app';
    headers['X-Title'] = 'PIMXSTUDY Study Tutor';
  }

  const payload: Record<string, unknown> = {
    model: model.id,
    messages: formattedMessages,
    stream,
  };
  const officialOpenAI = provider.id === 'openai' && !provider.isCustom && baseUrl === 'https://api.openai.com/v1';
  if (stream && (officialOpenAI || isTrustedOpenRouter(provider))) payload.stream_options = { include_usage: true };
  if (isTrustedOpenRouter(provider)) payload.usage = { include: true };
  if (effort && provider.protocol === 'openai-compatible') {
    payload.reasoning_effort = effort;
    if (maxTokens) payload.max_completion_tokens = maxTokens;
  } else {
    if (typeof temperature === 'number') payload.temperature = temperature;
    if (maxTokens) payload.max_tokens = maxTokens;
  }

  return { url, headers, body: JSON.stringify(payload) };
}

function getKeyAttemptsForProvider(provider: ProviderConfig): Array<ApiKeyEntry | null> {
  const eligible = getEligibleKeys(provider);
  if (eligible.length > 0) return eligible;
  if (!providerRequiresApiKey(provider)) return [null];
  return [];
}

export async function fetchProviderModels(
  provider: ProviderConfig,
  globalCorsProxyUrl?: string,
  onKeyStatusChange?: KeyStatusChangeHandler
): Promise<{ ok: true; models: ParsedModelSummary[] } | { ok: false; error: AppErrorDetails }> {
  const baseUrl = resolveBaseUrl(provider);
  const customHeaders = customHeadersToRecord(provider);
  const keyAttempts = getKeyAttemptsForProvider(provider);

  if (keyAttempts.length === 0) {
    return {
      ok: false,
      error: {
        kind: 'invalid_key',
        statusCode: 401,
        providerId: provider.id,
        providerName: provider.name,
        baseUrl,
        rawMessage: `No active API key configured for ${provider.name}. Add an API key first.`,
      },
    };
  }

  let lastError: AppErrorDetails | null = null;

  for (let k = 0; k < keyAttempts.length; k++) {
    const keyEntry = keyAttempts[k];
    const keyVal = keyEntry?.value.trim() || '';
    const startedAt = performance.now();
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 15000);

    let targetUrl = `${baseUrl}${provider.modelsEndpoint.startsWith('/') ? provider.modelsEndpoint : `/${provider.modelsEndpoint}`}`;
    const headers: Record<string, string> = { ...customHeaders };

    if (provider.protocol === 'gemini-native') {
      if (keyVal) headers['x-goog-api-key'] = keyVal;
    } else if (provider.protocol === 'anthropic-native') {
      headers['x-api-key'] = keyVal;
      headers['anthropic-version'] = '2023-06-01';
      headers['anthropic-dangerous-direct-browser-access'] = 'true';
    } else if (provider.protocol === 'cloudflare-ai') {
      const cfRoot = baseUrl.replace(/\/v1$/, '');
      targetUrl = `${cfRoot}/models/search?per_page=100`;
      if (keyVal) headers.Authorization = `Bearer ${keyVal}`;
    } else if (keyVal) {
      headers.Authorization = `Bearer ${keyVal}`;
    }

    try {
      let res = await performRoutedFetch({
        targetUrl,
        method: 'GET',
        headers,
        provider,
        globalCorsProxyUrl,
        signal: controller.signal,
      });

      if (provider.protocol === 'ollama' && res.status === 404) {
        const rootUrl = baseUrl.replace(/\/v1$/, '');
        res = await performRoutedFetch({
          targetUrl: `${rootUrl}/api/tags`,
          method: 'GET',
          headers,
          provider,
          globalCorsProxyUrl,
          signal: controller.signal,
        });
      }

      const latencyMs = Math.round(performance.now() - startedAt);
      const text = res.ok ? await readLimitedText(res, MAX_API_RESPONSE) : redactResponse(await readLimitedText(res, 4096, true), provider);

      if (!res.ok) {
        const err = classifyAppError({
          statusCode: res.status,
          responseBody: text,
          retryAfterHeader: res.headers.get('retry-after'),
          providerId: provider.id,
          providerName: provider.name,
          baseUrl,
          latencyMs,
        });
        lastError = err;
        if (keyEntry && shouldRotateApiKey(err)) {
          const failure = classifyKeyFailure(err);
          onKeyStatusChange?.(
            provider.id,
            keyEntry.id,
            failure.status,
            failure.cooldownUntil,
            err.rawMessage
          );
          if (k < keyAttempts.length - 1) continue;
        }
        return { ok: false, error: err };
      }

      if (keyEntry && keyEntry.status !== 'active') {
        onKeyStatusChange?.(provider.id, keyEntry.id, 'active', undefined, undefined);
      }

      const json = JSON.parse(text);
      const models = parseModelsListResponse(provider.protocol, json, {
        vision: provider.supportsVisionDefault,
        pdf: provider.supportsPdfDefault,
      });
      const pricing = isTrustedOpenRouter(provider) ? readOpenRouterPricing(json,new Date().toISOString().slice(0,10)) : undefined;
      return { ok: true, models: models.map(model=>({...model, catalogPricing:pricing?.get(model.id)})) };
    } catch (err) {
      const appErr = classifyAppError({
        error: err,
        providerId: provider.id,
        providerName: provider.name,
        baseUrl,
        latencyMs: Math.round(performance.now() - startedAt),
      });
      lastError = appErr;
      if (keyEntry && shouldRotateApiKey(appErr) && k < keyAttempts.length - 1) {
        const failure = classifyKeyFailure(appErr);
        onKeyStatusChange?.(
          provider.id,
          keyEntry.id,
          failure.status,
          failure.cooldownUntil,
          appErr.rawMessage
        );
        continue;
      }
      return { ok: false, error: appErr };
    } finally {
      clearTimeout(timeout);
    }
  }

  return {
    ok: false,
    error: lastError ?? {
      kind: 'unknown',
      providerId: provider.id,
      providerName: provider.name,
      rawMessage: 'Failed to fetch models.',
    },
  };
}

export interface ModelTestResult {
  modelId: string;
  passed: boolean;
  latencyMs: number;
  error?: AppErrorDetails;
}

export async function testSingleModel(
  provider: ProviderConfig,
  model: ModelConfig,
  globalCorsProxyUrl?: string,
  onKeyStatusChange?: KeyStatusChangeHandler
): Promise<ModelTestResult> {
  const keyAttempts = getKeyAttemptsForProvider(provider);
  if (keyAttempts.length === 0) {
    return {
      modelId: model.id,
      passed: false,
      latencyMs: 0,
      error: {
        kind: 'invalid_key',
        statusCode: 401,
        providerId: provider.id,
        providerName: provider.name,
        modelId: model.id,
        baseUrl: resolveBaseUrl(provider),
        rawMessage: `No active API key configured for ${provider.name}.`,
      },
    };
  }

  const probeMessage: ChatMessage = {
    id: 'probe',
    conversationId: 'probe',
    role: 'user',
    content: 'Reply with OK',
    createdAt: Date.now(),
  };

  let lastResult: ModelTestResult | null = null;

  for (let k = 0; k < keyAttempts.length; k++) {
    const keyEntry = keyAttempts[k];
    const startedAt = performance.now();
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 12000);

    try {
      const req = buildChatRequest({
        provider,
        apiKeyValue: keyEntry?.value || '',
        model,
        messages: [probeMessage],
        studyMode: 'default',
        stream: false,
        maxTokens: 8,
      });

      const res = await performRoutedFetch({
        targetUrl: req.url,
        method: 'POST',
        headers: req.headers,
        body: req.body,
        provider,
        globalCorsProxyUrl,
        signal: controller.signal,
      });

      const latencyMs = Math.round(performance.now() - startedAt);
      const text = res.ok ? await readLimitedText(res, MAX_API_RESPONSE) : redactResponse(await readLimitedText(res, 4096, true), provider);

      if (!res.ok) {
        const err = classifyAppError({
          statusCode: res.status,
          responseBody: text,
          retryAfterHeader: res.headers.get('retry-after'),
          providerId: provider.id,
          providerName: provider.name,
          modelId: model.id,
          baseUrl: resolveBaseUrl(provider),
          latencyMs,
        });
        lastResult = { modelId: model.id, passed: false, latencyMs, error: err };
        if (keyEntry && shouldRotateApiKey(err)) {
          const failure = classifyKeyFailure(err);
          onKeyStatusChange?.(
            provider.id,
            keyEntry.id,
            failure.status,
            failure.cooldownUntil,
            err.rawMessage
          );
          if (k < keyAttempts.length - 1) continue;
        }
        return lastResult;
      }

      if (keyEntry && keyEntry.status !== 'active') {
        onKeyStatusChange?.(provider.id, keyEntry.id, 'active', undefined, undefined);
      }

      return {
        modelId: model.id,
        passed: true,
        latencyMs,
      };
    } catch (err) {
      const latencyMs = Math.round(performance.now() - startedAt);
      const appErr = classifyAppError({
        error: err,
        providerId: provider.id,
        providerName: provider.name,
        modelId: model.id,
        baseUrl: resolveBaseUrl(provider),
        latencyMs,
      });
      lastResult = { modelId: model.id, passed: false, latencyMs, error: appErr };
      if (keyEntry && shouldRotateApiKey(appErr) && k < keyAttempts.length - 1) {
        const failure = classifyKeyFailure(appErr);
        onKeyStatusChange?.(
          provider.id,
          keyEntry.id,
          failure.status,
          failure.cooldownUntil,
          appErr.rawMessage
        );
        continue;
      }
      return lastResult;
    } finally {
      clearTimeout(timeout);
    }
  }

  return (
    lastResult ?? {
      modelId: model.id,
      passed: false,
      latencyMs: 0,
    }
  );
}

export async function testModelsWithConcurrency(
  provider: ProviderConfig,
  models: ModelConfig[],
  opts: {
    concurrency?: number;
    globalCorsProxyUrl?: string;
    onKeyStatusChange?: KeyStatusChangeHandler;
    onModelStart: (modelId: string) => void;
    onModelFinish: (result: ModelTestResult) => void;
  }
): Promise<void> {
  const limit = Math.max(1, Math.min(opts.concurrency ?? 3, 4));
  let cursor = 0;

  async function worker() {
    while (cursor < models.length) {
      const idx = cursor++;
      const model = models[idx];
      opts.onModelStart(model.id);
      const res = await testSingleModel(
        provider,
        model,
        opts.globalCorsProxyUrl,
        opts.onKeyStatusChange
      );
      opts.onModelFinish(res);
    }
  }

  const workers = Array.from({ length: Math.min(limit, models.length) }, () => worker());
  await Promise.all(workers);
}

export interface StreamCompletionCallbacks {
  onDelta: (chunk: string) => void;
  onReasoningDelta?: (chunk: string) => void;
  onFallbackSwitch?: (notice: FallbackNotice) => void;
  onKeyRotated?: (notice: KeyRotationNotice) => void;
  onKeyStatusChange?: KeyStatusChangeHandler;
  onUsage?: (provider: ProviderConfig, model: ModelConfig, usage?: ReportedUsage, actualModel?: string) => void;
  onComplete: (meta: {
    providerId: string;
    providerName: string;
    modelId: string;
    reportedModelId?: string;
    cancelled?: boolean;
    latencyMs: number;
  }) => void;
  onError: (error: AppErrorDetails, partialProduced: boolean) => void;
}

export async function streamStudyCompletion(params: {
  candidates: ResolvedRouteCandidate[];
  messages: ChatMessage[];
  studyMode: StudyMode;
  agentInstructions?: string;
  memories?: MemoryItem[];
  memoryEnabled?: boolean;
  memoryAutoSave?: boolean;
  agentId?: import('./agents').AgentId;
  memoryBudget?: number;
  stream?: boolean;
  temperature?: number;
  maxHistoryMessages?: number;
  globalCorsProxyUrl?: string;
  signal: AbortSignal;
  callbacks: StreamCompletionCallbacks;
  reasoningEffort?: ReasoningEffort;
  outputLimit?: number;
}): Promise<void> {
  const {
    candidates,
    messages,
    studyMode,
    agentInstructions,
    memories,
    memoryEnabled,
    memoryAutoSave,
    agentId,
    memoryBudget,
    stream = true,
    temperature,
    maxHistoryMessages,
    globalCorsProxyUrl,
    signal,
    callbacks,
    reasoningEffort,
    outputLimit,
  } = params;

  if (candidates.length === 0) {
    callbacks.onError(
      {
        kind: 'no_model_selected',
        providerName: 'PIMXSTUDY',
        rawMessage: 'No enabled model configured. Open Providers & APIs to import models.',
      },
      false
    );
    return;
  }

  const trimmedMessages =
    typeof maxHistoryMessages === 'number' && maxHistoryMessages > 0
      ? messages.slice(-maxHistoryMessages)
      : messages;

  const memoryOpts: StudyPromptMemoryOptions = {
    agentInstructions,
    memories,
    memoryEnabled,
    memoryAutoSave,
    agentId,
    memoryBudget,
  };

  let lastError: AppErrorDetails | null = null;

  for (let i = 0; i < candidates.length; i++) {
    const { provider, model } = candidates[i];
    const unsupported = missingInputCapability(model, trimmedMessages);
    if (unsupported) {
      const err: AppErrorDetails = { kind:'file_error', providerId:provider.id, providerName:provider.name, modelId:model.id, rawMessage:unsupported === 'image' ? 'Selected model does not accept images. Choose a vision model or enable Images for a model that supports them.' : 'Selected model cannot read this PDF. Choose a PDF-capable model or attach an image of the page.' };
      if (i + 1 < candidates.length) { lastError = err; const next = candidates[i+1]; callbacks.onFallbackSwitch?.({fromModel:model.name,fromProvider:provider.name,toModel:next.model.name,toProvider:next.provider.name,reason:err.rawMessage}); continue; }
      callbacks.onError(err,false); return;
    }
    const keyAttempts = getKeyAttemptsForProvider(provider);

    if (keyAttempts.length === 0) {
      const err: AppErrorDetails = {
        kind: 'invalid_key',
        statusCode: 401,
        providerId: provider.id,
        providerName: provider.name,
        modelId: model.id,
        baseUrl: resolveBaseUrl(provider),
        rawMessage: `Missing active API key for ${provider.name}.`,
      };
      lastError = err;
      if (i < candidates.length - 1) {
        const next = candidates[i + 1];
        callbacks.onFallbackSwitch?.({
          fromModel: model.name,
          fromProvider: provider.name,
          toModel: next.model.name,
          toProvider: next.provider.name,
          reason: 'missing API key',
        });
        continue;
      }
      callbacks.onError(err, false);
      return;
    }

    let shouldTryNextCandidate = false;

    for (let k = 0; k < keyAttempts.length; k++) {
      const keyEntry = keyAttempts[k];
      const startedAt = performance.now();
      let producedAnyText = false;
      let producedAnyReasoning = false;
      let usage: ReportedUsage | undefined, actualModel: string | undefined;
      let accepted = false;
      const trusted = isTrustedOpenRouter(provider);

      const reqController = new AbortController();
      const onOuterAbort = () => reqController.abort();
      if (signal.aborted) reqController.abort();
      else signal.addEventListener('abort', onOuterAbort, { once: true });
      let idleTimeoutId = setTimeout(() => reqController.abort(), 75_000);
      const maxTimeoutId = setTimeout(() => reqController.abort(), 180_000);
      const bumpIdleTimeout = () => {
        clearTimeout(idleTimeoutId);
        idleTimeoutId = setTimeout(() => reqController.abort(), 75_000);
      };

      try {
        const req = buildChatRequest({
          provider,
          apiKeyValue: keyEntry?.value || '',
          model,
          messages: trimmedMessages,
          studyMode,
          memoryOpts,
          stream,
          temperature,
          maxTokens: outputLimit,
          reasoningEffort,
        });

        const res = await performRoutedFetch({
          targetUrl: req.url,
          method: 'POST',
          headers: req.headers,
          body: req.body,
          provider,
          globalCorsProxyUrl,
          signal: reqController.signal,
        });
        bumpIdleTimeout();

        if (!res.ok) {
          const bodyText = redactResponse(await readLimitedText(res, 4096, true), provider);
          const err = classifyAppError({
            statusCode: res.status,
            responseBody: bodyText,
            retryAfterHeader: res.headers.get('retry-after'),
            providerId: provider.id,
            providerName: provider.name,
            modelId: model.id,
            baseUrl: resolveBaseUrl(provider),
            latencyMs: Math.round(performance.now() - startedAt),
          });
          lastError = err;

          // Seamless Multi-API Key Auto-Rotation within the same provider
          if (keyEntry && shouldRotateApiKey(err)) {
            const failure = classifyKeyFailure(err);
            callbacks.onKeyStatusChange?.(
              provider.id,
              keyEntry.id,
              failure.status,
              failure.cooldownUntil,
              err.rawMessage
            );
            if (k < keyAttempts.length - 1) {
              const nextKey = keyAttempts[k + 1];
              callbacks.onKeyRotated?.({
                providerId: provider.id,
                providerName: provider.name,
                fromKeyLabel: keyEntry.label,
                toKeyLabel: nextKey?.label || `Key ${k + 2}`,
                reason: err.statusCode ? `HTTP ${err.statusCode}` : err.kind,
              });
              continue;
            }
          }

          if (i < candidates.length - 1 && shouldTriggerFallback(err)) {
            shouldTryNextCandidate = true;
            break;
          }
          callbacks.onError(err, false);
          return;
        }

        if (keyEntry && keyEntry.status !== 'active') {
          callbacks.onKeyStatusChange?.(provider.id, keyEntry.id, 'active', undefined, undefined);
        }

        accepted = true;
        if (!stream || !res.body || /^application\/json\b/i.test(res.headers.get('content-type') ?? '')) {
          const jsonText = await readLimitedText(res, MAX_API_RESPONSE);
          let extracted = '';
          let extractedReasoning = '';
          try {
            const parsed = JSON.parse(jsonText);
            actualModel = reportedModelId(parsed);
            usage = parseReportedUsage(provider.protocol,parsed,trusted);
            const blocks = parsed?.content ?? parsed?.candidates?.[0]?.content?.parts;
             const rawContent = readTextContent(parsed?.choices?.[0]?.message?.content) ||
               readTextContent(parsed?.message?.content) || readTextContent(blocks) ||
               (provider.protocol === 'cloudflare-ai' ? readTextContent(parsed?.result?.response ?? parsed?.response) : '');
            const apiReasoning = parsed?.choices?.[0]?.message?.reasoning_content || parsed?.choices?.[0]?.message?.reasoning || parsed?.message?.thinking ||
              (Array.isArray(blocks) ? blocks.filter(b=>b.thought || b.type==='thinking').map(b=>b.thinking ?? b.text ?? '').join('') : '');
            const split = typeof rawContent === 'string' ? splitThinkTags(rawContent) : { content: '', reasoning: '' };
            extracted = split.content;
            extractedReasoning = [typeof apiReasoning === 'string' ? apiReasoning.trim() : '', split.reasoning].filter(Boolean).join('\n\n');
          } catch {
            const split = splitThinkTags(jsonText);
            extracted = split.content;
            extractedReasoning = split.reasoning;
          }
          if (extractedReasoning) {
            producedAnyReasoning = true;
            callbacks.onReasoningDelta?.(redactResponse(extractedReasoning, provider));
          }
          if (typeof extracted !== 'string' || !extracted.trim()) {
            throw new Error(
              producedAnyReasoning
                ? 'The model returned only internal reasoning without a final answer. Increase max output tokens or lower thinking effort.'
                : 'The provider returned no study answer'
            );
          }
          if (extracted.length > MAX_STUDY_OUTPUT) throw new ByteLimitError();
          callbacks.onDelta(redactResponse(extracted, provider));
          callbacks.onComplete({
            providerId: provider.id,
            providerName: provider.name,
            modelId: model.id,
            reportedModelId: actualModel ? redactResponse(actualModel,provider) : undefined,
            latencyMs: Math.round(performance.now() - startedAt),
          });
          return;
        }

        const reader = res.body.getReader();
        const decoder = new TextDecoder('utf-8');
        const thinkSplitter = createThinkTagStreamSplitter();
        let buffer = '', bytes = 0, characters = 0, ended = false;
        const emitAnswer = (text: string) => {
          if (!text) return;
          characters += text.length;
          if (characters > MAX_STUDY_OUTPUT) throw new ByteLimitError();
          producedAnyText = true;
          callbacks.onDelta(redactResponse(text, provider));
        };
        const emitReasoning = (text: string) => {
          if (!text) return;
          producedAnyReasoning = true;
          callbacks.onReasoningDelta?.(redactResponse(text, provider));
        };
        const consume = (line: string) => {
          const data = line.startsWith('data:') ? line.slice(5).trim() : line.trim();
          if (data.startsWith('{')) { try { actualModel = reportedModelId(JSON.parse(data)) ?? actualModel; } catch {} }
          usage = mergeReportedUsage(usage,parseReportedUsageLine(provider.protocol,line,trusted));
          const parsed = parseStreamLineByProtocol(provider.protocol, line);
          if (parsed.error) throw new Error(redactResponse(parsed.error, provider));
          if (parsed.reasoningDelta) emitReasoning(parsed.reasoningDelta);
          if (parsed.delta) {
            const split = thinkSplitter.push(parsed.delta);
            emitReasoning(split.reasoning);
            emitAnswer(split.content);
          }
        };
        try {
          while (true) {
            const { value, done } = await reader.read();
            if (done) { ended = true; break; }
            bumpIdleTimeout();
            bytes += value.byteLength;
            if (bytes > MAX_API_RESPONSE) throw new ByteLimitError();
            buffer += decoder.decode(value, { stream: true });
            const lines = buffer.split(/\r?\n/);
            buffer = lines.pop() ?? '';
            for (const line of lines) consume(line);
          }
          buffer += decoder.decode();
          if (buffer.trim()) consume(buffer);
          const tail = thinkSplitter.end();
          emitReasoning(tail.reasoning);
          emitAnswer(tail.content);
        } finally {
          if (!ended) void reader.cancel().catch(() => undefined);
          reader.releaseLock();
        }
        if (!producedAnyText) {
          throw new Error(
            producedAnyReasoning
              ? 'The model returned only internal reasoning without a final answer. Increase max output tokens or lower thinking effort.'
              : 'The provider returned no study answer'
          );
        }

        callbacks.onComplete({
          providerId: provider.id,
          providerName: provider.name,
          modelId: model.id,
          reportedModelId: actualModel ? redactResponse(actualModel,provider) : undefined,
          latencyMs: Math.round(performance.now() - startedAt),
        });
        return;
      } catch (err) {
        if (signal.aborted) {
          callbacks.onComplete({
            cancelled: true,
            providerId: provider.id,
            providerName: provider.name,
            modelId: model.id,
            latencyMs: Math.round(performance.now() - startedAt),
          });
          return;
        }

        const appErr = classifyAppError({
          error: err,
          providerId: provider.id,
          providerName: provider.name,
          modelId: model.id,
          baseUrl: resolveBaseUrl(provider),
          latencyMs: Math.round(performance.now() - startedAt),
          wasStreaming: producedAnyText,
        });
        lastError = appErr;

        if (!producedAnyText && keyEntry && shouldRotateApiKey(appErr)) {
          const failure = classifyKeyFailure(appErr);
          callbacks.onKeyStatusChange?.(
            provider.id,
            keyEntry.id,
            failure.status,
            failure.cooldownUntil,
            appErr.rawMessage
          );
          if (k < keyAttempts.length - 1) {
            const nextKey = keyAttempts[k + 1];
            callbacks.onKeyRotated?.({
              providerId: provider.id,
              providerName: provider.name,
              fromKeyLabel: keyEntry.label,
              toKeyLabel: nextKey?.label || `Key ${k + 2}`,
              reason: appErr.kind,
            });
            continue;
          }
        }

        if (!producedAnyText && i < candidates.length - 1 && shouldTriggerFallback(appErr)) {
          shouldTryNextCandidate = true;
          break;
        }

        callbacks.onError(appErr, producedAnyText);
        return;
      } finally {
        clearTimeout(idleTimeoutId);
        clearTimeout(maxTimeoutId);
        signal.removeEventListener('abort', onOuterAbort);
        if (accepted) callbacks.onUsage?.(provider,model,usage,actualModel ? redactResponse(actualModel,provider) : undefined);
      }
    }

    if (shouldTryNextCandidate && i < candidates.length - 1) {
      const next = candidates[i + 1];
      callbacks.onFallbackSwitch?.({
        fromModel: model.name,
        fromProvider: provider.name,
        toModel: next.model.name,
        toProvider: next.provider.name,
        reason: lastError?.statusCode ? `HTTP ${lastError.statusCode}` : lastError?.kind || 'error',
      });
      continue;
    }
  }

  if (lastError) {
    callbacks.onError(lastError, false);
  }
}
