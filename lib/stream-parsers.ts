import type { ProviderProtocol, ReasoningEffort } from './types';
import { inferModelSpecs } from './providers-registry';

export interface ParsedModelSummary {
  id: string;
  name: string;
  contextLength?: number;
  maxOutputTokens?: number;
  reasoningEfforts?: ReasoningEffort[];
  capabilities: {
    vision: boolean;
    pdf: boolean;
    reasoning: boolean;
  };
}

export interface ParsedStreamChunk {
  delta?: string;
  reasoningDelta?: string;
  done?: boolean;
  error?: string;
}

function makeChunk(delta: string, reasoningDelta: string, done?: boolean): ParsedStreamChunk {
  const out: ParsedStreamChunk = {};
  if (delta) out.delta = delta;
  if (reasoningDelta) out.reasoningDelta = reasoningDelta;
  if (done !== undefined) out.done = done;
  return out;
}

export function readTextContent(value: unknown): string {
  if (typeof value === 'string') return value;
  if (!Array.isArray(value)) return '';
  return value.filter((block) => block && !block.thought && (!block.type || block.type === 'text' || block.type === 'output_text'))
    .map((block) => typeof block.text === 'string' ? block.text : '').join('');
}

/**
 * Splits completed `<think>...</think>` blocks from a non-streaming response string.
 */
export function splitThinkTags(text: string): { content: string; reasoning: string } {
  const thoughts: string[] = [];
  let content = text.replace(/<think>([\s\S]*?)<\/think>/gi, (_, inner: string) => {
    if (inner.trim()) thoughts.push(inner.trim());
    return '';
  });
  const unclosedIdx = content.search(/<think>/i);
  if (unclosedIdx !== -1) {
    const tail = content.slice(unclosedIdx + 7).trim();
    if (tail) thoughts.push(tail);
    content = content.slice(0, unclosedIdx);
  }
  return {
    content: content.replace(/^\s*\n+/, ''),
    reasoning: thoughts.join('\n\n'),
  };
}

/**
 * Stateful streaming splitter that diverts `<think>...</think>` tokens into reasoningDelta.
 */
export function createThinkTagStreamSplitter() {
  let inThink = false;
  let pending = '';

  const flushSafe = (chunk: string, isEnd: boolean): { content: string; reasoning: string } => {
    pending += chunk;
    let content = '';
    let reasoning = '';

    while (pending.length > 0) {
      if (inThink) {
        const closeIdx = pending.search(/<\/think>/i);
        if (closeIdx !== -1) {
          reasoning += pending.slice(0, closeIdx);
          pending = pending.slice(closeIdx + 8);
          inThink = false;
          continue;
        }
        if (!isEnd) {
          const keep = Math.min(pending.length, 7);
          const safeLen = pending.length - keep;
          if (safeLen > 0) {
            reasoning += pending.slice(0, safeLen);
            pending = pending.slice(safeLen);
          }
          break;
        }
        reasoning += pending;
        pending = '';
      } else {
        const openIdx = pending.search(/<think>/i);
        if (openIdx !== -1) {
          content += pending.slice(0, openIdx);
          pending = pending.slice(openIdx + 7);
          inThink = true;
          continue;
        }
        if (!isEnd) {
          const keep = Math.min(pending.length, 6);
          const safeLen = pending.length - keep;
          if (safeLen > 0) {
            content += pending.slice(0, safeLen);
            pending = pending.slice(safeLen);
          }
          break;
        }
        content += pending;
        pending = '';
      }
    }

    return { content, reasoning };
  };

  return {
    push(chunk: string) {
      return flushSafe(chunk, false);
    },
    end() {
      return flushSafe('', true);
    },
  };
}

export function parseOpenAISseLine(line: string, cloudflare = false): ParsedStreamChunk {
  const trimmed = line.trim();
  if (!trimmed || trimmed.startsWith(':')) return {};
  if (!trimmed.startsWith('data:')) return {};

  const dataStr = trimmed.slice(5).trim();
  if (dataStr === '[DONE]') return { done: true };

  try {
    const parsed = JSON.parse(dataStr);
    if (parsed?.error) {
      return {
        error:
          typeof parsed.error === 'string'
            ? parsed.error
            : parsed.error?.message || 'Upstream stream error',
      };
    }
    const choice = parsed?.choices?.[0];
    const deltaObj = choice?.delta;
    const content = readTextContent(deltaObj?.content) ||
      (cloudflare ? readTextContent(parsed?.response) : '');
    const reasoning =
      typeof deltaObj?.reasoning_content === 'string'
        ? deltaObj.reasoning_content
        : typeof deltaObj?.reasoning === 'string'
          ? deltaObj.reasoning
          : typeof deltaObj?.thinking === 'string'
            ? deltaObj.thinking
            : '';
    if (content || reasoning) return makeChunk(content, reasoning);
    if (choice?.finish_reason) return { done: false };
    return {};
  } catch {
    return {};
  }
}

export function parseGeminiSseLine(line: string): ParsedStreamChunk {
  const trimmed = line.trim();
  if (!trimmed || trimmed.startsWith(':')) return {};
  if (!trimmed.startsWith('data:')) return {};

  const dataStr = trimmed.slice(5).trim();
  if (dataStr === '[DONE]') return { done: true };

  try {
    const parsed = JSON.parse(dataStr);
    if (parsed?.error) {
      return { error: parsed.error?.message || 'Gemini stream error' };
    }
    const parts = parsed?.candidates?.[0]?.content?.parts;
    if (Array.isArray(parts)) {
      let text = '';
      let thought = '';
      for (const p of parts as Array<{ text?: string; thought?: boolean }>) {
        if (typeof p?.text !== 'string') continue;
        if (p.thought) thought += p.text;
        else text += p.text;
      }
      if (text || thought) return makeChunk(text, thought);
    }
    return {};
  } catch {
    return {};
  }
}

export function parseAnthropicSseLine(
  line: string
): ParsedStreamChunk {
  const trimmed = line.trim();
  if (!trimmed || trimmed.startsWith(':') || trimmed.startsWith('event:')) return {};
  if (!trimmed.startsWith('data:')) return {};

  const dataStr = trimmed.slice(5).trim();
  if (!dataStr) return {};

  try {
    const parsed = JSON.parse(dataStr);
    if (parsed?.type === 'error') {
      return { error: parsed?.error?.message || 'Anthropic stream error' };
    }
    if (parsed?.type === 'message_stop') {
      return { done: true };
    }
    if (parsed?.type === 'content_block_delta') {
      if (parsed?.delta?.type === 'text_delta' && typeof parsed?.delta?.text === 'string') {
        return { delta: parsed.delta.text };
      }
      if (
        parsed?.delta?.type === 'thinking_delta' &&
        typeof parsed?.delta?.thinking === 'string'
      ) {
        return { reasoningDelta: parsed.delta.thinking };
      }
    }
    return {};
  } catch {
    return {};
  }
}

export function parseOllamaNdjsonLine(
  line: string
): ParsedStreamChunk {
  const trimmed = line.trim();
  if (!trimmed) return {};
  if (trimmed.startsWith('data:')) {
    return parseOpenAISseLine(trimmed);
  }
  try {
    const parsed = JSON.parse(trimmed);
    if (parsed?.error) {
      return { error: String(parsed.error) };
    }
    const thinking = typeof parsed?.message?.thinking === 'string' ? parsed.message.thinking : '';
    if (parsed?.done === true) {
      const content = typeof parsed?.message?.content === 'string' ? parsed.message.content : '';
      return thinking ? { delta: content, reasoningDelta: thinking, done: true } : { delta: content, done: true };
    }
    if (typeof parsed?.message?.content === 'string' || thinking) {
      const content = typeof parsed?.message?.content === 'string' ? parsed.message.content : '';
      return makeChunk(content, thinking);
    }
    if (typeof parsed?.response === 'string') {
      return { delta: parsed.response };
    }
    return {};
  } catch {
    return {};
  }
}

export function parseStreamLineByProtocol(
  protocol: ProviderProtocol,
  line: string
): ParsedStreamChunk {
  switch (protocol) {
    case 'gemini-native':
      return parseGeminiSseLine(line);
    case 'anthropic-native':
      return parseAnthropicSseLine(line);
    case 'ollama':
      return parseOllamaNdjsonLine(line);
    case 'cloudflare-ai':
      return parseOpenAISseLine(line, true);
    default:
      return parseOpenAISseLine(line);
  }
}

export function parseModelsListResponse(
  protocol: ProviderProtocol,
  payload: unknown,
  defaults: { vision: boolean; pdf: boolean }
): ParsedModelSummary[] {
  if (!payload || typeof payload !== 'object') return [];
  const obj = payload as Record<string, unknown>;

  if (protocol === 'gemini-native' && Array.isArray(obj.models)) {
    return (obj.models as Array<Record<string, unknown>>)
      .filter((m) => {
        const methods = m.supportedGenerationMethods;
        return !Array.isArray(methods) || methods.includes('generateContent');
      })
      .map((m) => {
        const rawName = String(m.name || '');
        const id = rawName.replace(/^models\//, '');
        const displayName = typeof m.displayName === 'string' ? m.displayName : id;
        const specs = inferModelSpecs(id, defaults);
        const contextLength =
          typeof m.inputTokenLimit === 'number' ? m.inputTokenLimit : specs.contextLength;
        const maxOutputTokens =
          typeof m.outputTokenLimit === 'number' ? m.outputTokenLimit : specs.maxOutputTokens;
        return {
          id,
          name: displayName,
          contextLength,
          maxOutputTokens,
          reasoningEfforts: specs.reasoningEfforts,
          capabilities: { vision: specs.vision, pdf: specs.pdf, reasoning: specs.reasoning },
        };
      })
      .filter((m) => Boolean(m.id));
  }

  // Ollama native /api/tags
  if (protocol === 'ollama' && Array.isArray(obj.models)) {
    return (obj.models as Array<Record<string, unknown>>)
      .map((m) => {
        const id = String(m.name || m.model || '');
        const specs = inferModelSpecs(id, defaults);
        return {
          id,
          name: id,
          contextLength: specs.contextLength,
          maxOutputTokens: specs.maxOutputTokens,
          reasoningEfforts: specs.reasoningEfforts,
          capabilities: { vision: specs.vision, pdf: specs.pdf, reasoning: specs.reasoning },
        };
      })
      .filter((m) => Boolean(m.id));
  }

  // Cloudflare /models/search returns { result: [...] }
  if (protocol === 'cloudflare-ai' && Array.isArray(obj.result)) {
    return (obj.result as Array<Record<string, unknown>>)
      .map((m) => {
        const id = String(m.name || m.id || '');
        const specs = inferModelSpecs(id, defaults);
        return {
          id,
          name: typeof m.name === 'string' ? m.name : id,
          contextLength: specs.contextLength,
          maxOutputTokens: specs.maxOutputTokens,
          reasoningEfforts: specs.reasoningEfforts,
          capabilities: { vision: specs.vision, pdf: specs.pdf, reasoning: specs.reasoning },
        };
      })
      .filter((m) => Boolean(m.id));
  }

  // OpenAI / Anthropic / OpenRouter / DeepSeek / Mistral / NVIDIA / Qwen / GLM standard { data: [...] }
  const list = Array.isArray(obj.data)
    ? obj.data
    : Array.isArray(payload)
      ? payload
      : [];

  return (list as Array<Record<string, unknown>>)
    .map((m) => {
      const id = String(m.id || m.name || '');
      const displayName =
        typeof m.display_name === 'string'
          ? m.display_name
          : typeof m.name === 'string'
            ? m.name
            : id;
      const specs = inferModelSpecs(id, defaults);
      const topProvider = (m.top_provider as { context_length?: unknown; max_completion_tokens?: unknown } | undefined);
      const contextLength =
        typeof m.context_length === 'number'
          ? m.context_length
          : typeof m.max_context_length === 'number'
            ? m.max_context_length
            : typeof m.input_token_limit === 'number'
              ? m.input_token_limit
              : typeof topProvider?.context_length === 'number'
                ? topProvider.context_length
                : specs.contextLength;
      const maxOutputTokens =
        typeof m.max_output_tokens === 'number'
          ? m.max_output_tokens
          : typeof m.max_completion_tokens === 'number'
            ? m.max_completion_tokens
            : typeof topProvider?.max_completion_tokens === 'number'
              ? topProvider.max_completion_tokens
              : typeof m.max_tokens === 'number'
                ? m.max_tokens
                : specs.maxOutputTokens;
      const modalities = (m.architecture as { input_modalities?: unknown } | undefined)?.input_modalities ?? m.input_modalities;
      const supportedParams = Array.isArray(m.supported_parameters) ? m.supported_parameters : [];
      const apiReasoning = supportedParams.includes('reasoning') || supportedParams.includes('include_reasoning');
      const hasVision = Array.isArray(modalities) ? modalities.includes('image') || specs.vision : specs.vision;
      const hasPdf = Array.isArray(modalities) ? modalities.includes('file') || modalities.includes('pdf') || specs.pdf : specs.pdf;
      const hasReasoning = apiReasoning || specs.reasoning;
      const reasoningEfforts = hasReasoning && specs.reasoningEfforts.length === 0
        ? (['low', 'medium', 'high'] as ReasoningEffort[])
        : specs.reasoningEfforts;

      return {
        id,
        name: displayName,
        contextLength,
        maxOutputTokens,
        reasoningEfforts,
        capabilities: {
          vision: hasVision,
          pdf: hasPdf,
          reasoning: hasReasoning,
        },
      };
    })
    .filter((m) => Boolean(m.id));
}
