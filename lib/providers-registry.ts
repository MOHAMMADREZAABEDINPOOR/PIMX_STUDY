import type { ProviderConfig, ProviderProtocol } from './types';

export const UNPKG_ICON_BASE = 'https://unpkg.com/@lobehub/icons-static-svg@latest/icons';
export const JSDELIVR_ICON_BASE =
  'https://cdn.jsdelivr.net/npm/@lobehub/icons-static-svg@latest/icons';

export function getProviderLogoUrls(logoSlug?: string, fallbackLogoSlug?: string): string[] {
  const urls: string[] = [];
  if (logoSlug) {
    urls.push(`${UNPKG_ICON_BASE}/${logoSlug}`);
    urls.push(`${JSDELIVR_ICON_BASE}/${logoSlug}`);
  }
  if (fallbackLogoSlug) {
    urls.push(`${UNPKG_ICON_BASE}/${fallbackLogoSlug}`);
    urls.push(`${JSDELIVR_ICON_BASE}/${fallbackLogoSlug}`);
  }
  return urls;
}

/**
 * All 15 built-in providers start with ZERO hardcoded models (models: [])
 * and empty API key pools (apiKeys: []). Users import real models directly
 * from each provider's API or add custom model IDs manually.
 */
export function createBuiltInProviders(): ProviderConfig[] {
  return [
    {
      id: 'google-gemini',
      name: 'Google Gemini',
      shortMark: 'GM',
      logoSlug: 'gemini-color.svg',
      invertLogoInDark: false,
      protocol: 'gemini-native',
      baseUrl: 'https://generativelanguage.googleapis.com/v1beta',
      modelsEndpoint: '/models',
      apiKey: '',
      apiKeys: [],
      customHeaders: [],
      useCorsProxy: false,
      isCustom: false,
      supportsVisionDefault: true,
      supportsPdfDefault: true,
      models: [],
    },
    {
      id: 'anthropic-claude',
      name: 'Anthropic Claude',
      shortMark: 'CL',
      logoSlug: 'claude-color.svg',
      invertLogoInDark: false,
      protocol: 'anthropic-native',
      baseUrl: 'https://api.anthropic.com/v1',
      modelsEndpoint: '/models',
      apiKey: '',
      apiKeys: [],
      customHeaders: [],
      useCorsProxy: false,
      isCustom: false,
      supportsVisionDefault: true,
      supportsPdfDefault: true,
      models: [],
    },
    {
      id: 'openai',
      name: 'OpenAI (GPT)',
      shortMark: 'OA',
      logoSlug: 'openai.svg',
      invertLogoInDark: true,
      protocol: 'openai-compatible',
      baseUrl: 'https://api.openai.com/v1',
      modelsEndpoint: '/models',
      apiKey: '',
      apiKeys: [],
      customHeaders: [],
      useCorsProxy: false,
      isCustom: false,
      supportsVisionDefault: true,
      supportsPdfDefault: false,
      models: [],
    },
    {
      id: 'deepseek',
      name: 'DeepSeek',
      shortMark: 'DS',
      logoSlug: 'deepseek-color.svg',
      invertLogoInDark: false,
      protocol: 'openai-compatible',
      baseUrl: 'https://api.deepseek.com/v1',
      modelsEndpoint: '/models',
      apiKey: '',
      apiKeys: [],
      customHeaders: [],
      useCorsProxy: false,
      isCustom: false,
      supportsVisionDefault: false,
      supportsPdfDefault: false,
      models: [],
    },
    {
      id: 'grok-xai',
      name: 'Grok (xAI)',
      shortMark: 'GX',
      logoSlug: 'grok.svg',
      invertLogoInDark: true,
      protocol: 'openai-compatible',
      baseUrl: 'https://api.x.ai/v1',
      modelsEndpoint: '/models',
      apiKey: '',
      apiKeys: [],
      customHeaders: [],
      useCorsProxy: false,
      isCustom: false,
      supportsVisionDefault: true,
      supportsPdfDefault: false,
      models: [],
    },
    {
      id: 'groq',
      name: 'Groq',
      shortMark: 'GQ',
      logoSlug: 'groq.svg',
      invertLogoInDark: true,
      protocol: 'openai-compatible',
      baseUrl: 'https://api.groq.com/openai/v1',
      modelsEndpoint: '/models',
      apiKey: '',
      apiKeys: [],
      customHeaders: [],
      useCorsProxy: false,
      isCustom: false,
      supportsVisionDefault: true,
      supportsPdfDefault: false,
      models: [],
    },
    {
      id: 'kimi-moonshot',
      name: 'Kimi (Moonshot)',
      shortMark: 'KM',
      logoSlug: 'kimi-color.svg',
      fallbackLogoSlug: 'moonshot.svg',
      invertLogoInDark: false,
      protocol: 'openai-compatible',
      baseUrl: 'https://api.moonshot.ai/v1',
      modelsEndpoint: '/models',
      apiKey: '',
      apiKeys: [],
      customHeaders: [],
      useCorsProxy: false,
      isCustom: false,
      supportsVisionDefault: true,
      supportsPdfDefault: false,
      models: [],
    },
    {
      id: 'minimax',
      name: 'MiniMax',
      shortMark: 'MM',
      logoSlug: 'minimax-color.svg',
      invertLogoInDark: false,
      protocol: 'openai-compatible',
      baseUrl: 'https://api.minimax.chat/v1',
      modelsEndpoint: '/models',
      apiKey: '',
      apiKeys: [],
      customHeaders: [],
      useCorsProxy: false,
      isCustom: false,
      supportsVisionDefault: true,
      supportsPdfDefault: false,
      models: [],
    },
    {
      id: 'cloudflare-ai',
      name: 'Cloudflare Workers AI',
      shortMark: 'CF',
      logoSlug: 'cloudflare-color.svg',
      invertLogoInDark: false,
      protocol: 'cloudflare-ai',
      baseUrl: 'https://api.cloudflare.com/client/v4/accounts/{accountId}/ai/v1',
      modelsEndpoint: '/models/search',
      apiKey: '',
      apiKeys: [],
      accountId: '',
      customHeaders: [],
      useCorsProxy: false,
      isCustom: false,
      supportsVisionDefault: false,
      supportsPdfDefault: false,
      models: [],
    },
    {
      id: 'nvidia-nim',
      name: 'NVIDIA NIM',
      shortMark: 'NV',
      logoSlug: 'nvidia-color.svg',
      invertLogoInDark: false,
      protocol: 'openai-compatible',
      baseUrl: 'https://integrate.api.nvidia.com/v1',
      modelsEndpoint: '/models',
      apiKey: '',
      apiKeys: [],
      customHeaders: [],
      useCorsProxy: false,
      isCustom: false,
      supportsVisionDefault: false,
      supportsPdfDefault: false,
      models: [],
    },
    {
      id: 'mistral',
      name: 'Mistral AI',
      shortMark: 'MS',
      logoSlug: 'mistral-color.svg',
      invertLogoInDark: false,
      protocol: 'openai-compatible',
      baseUrl: 'https://api.mistral.ai/v1',
      modelsEndpoint: '/models',
      apiKey: '',
      apiKeys: [],
      customHeaders: [],
      useCorsProxy: false,
      isCustom: false,
      supportsVisionDefault: true,
      supportsPdfDefault: false,
      models: [],
    },
    {
      id: 'ollama',
      name: 'Ollama Cloud',
      shortMark: 'OL',
      logoSlug: 'ollama.svg',
      invertLogoInDark: true,
      protocol: 'openai-compatible',
      baseUrl: 'https://ollama.com/v1',
      modelsEndpoint: '/models',
      apiKey: '',
      apiKeys: [],
      customHeaders: [],
      useCorsProxy: false,
      isCustom: false,
      supportsVisionDefault: true,
      supportsPdfDefault: false,
      models: [],
    },
    {
      id: 'openrouter',
      name: 'OpenRouter',
      shortMark: 'OR',
      logoSlug: 'openrouter.svg',
      invertLogoInDark: true,
      protocol: 'openai-compatible',
      baseUrl: 'https://openrouter.ai/api/v1',
      modelsEndpoint: '/models',
      apiKey: '',
      apiKeys: [],
      customHeaders: [],
      useCorsProxy: false,
      isCustom: false,
      supportsVisionDefault: true,
      supportsPdfDefault: false,
      models: [],
    },
    {
      id: 'qwen-dashscope',
      name: 'Qwen (DashScope)',
      shortMark: 'QW',
      logoSlug: 'qwen-color.svg',
      invertLogoInDark: false,
      protocol: 'openai-compatible',
      baseUrl: 'https://dashscope-intl.aliyuncs.com/compatible-mode/v1',
      modelsEndpoint: '/models',
      apiKey: '',
      apiKeys: [],
      customHeaders: [],
      useCorsProxy: false,
      isCustom: false,
      supportsVisionDefault: true,
      supportsPdfDefault: false,
      models: [],
    },
    {
      id: 'glm-zhipu',
      name: 'GLM (Zhipu AI)',
      shortMark: 'GL',
      logoSlug: 'zhipu-color.svg',
      invertLogoInDark: false,
      protocol: 'openai-compatible',
      baseUrl: 'https://open.bigmodel.cn/api/paas/v4',
      modelsEndpoint: '/models',
      apiKey: '',
      apiKeys: [],
      customHeaders: [],
      useCorsProxy: false,
      isCustom: false,
      supportsVisionDefault: true,
      supportsPdfDefault: false,
      models: [],
    },
    {
      id: 'coarena',
      name: 'CoArena',
      shortMark: 'CA',
      logoSlug: 'deepseek-color.svg',
      protocol: 'openai-compatible',
      baseUrl: 'https://coarena.ai/api/v1',
      modelsEndpoint: '/models',
      apiKey: '',
      apiKeys: [],
      customHeaders: [],
      useCorsProxy: false,
      isCustom: false,
      supportsVisionDefault: true,
      supportsPdfDefault: false,
      models: [],
    },
  ];
}

const BUILTIN_LOGO_MAP = new Map(
  createBuiltInProviders().map((p) => [
    p.id,
    {
      logoSlug: p.logoSlug,
      fallbackLogoSlug: p.fallbackLogoSlug,
      invertLogoInDark: p.invertLogoInDark,
    },
  ])
);

export function getBuiltInProviderLogoMeta(providerId: string): {
  logoSlug?: string;
  fallbackLogoSlug?: string;
  invertLogoInDark?: boolean;
} {
  return BUILTIN_LOGO_MAP.get(providerId) ?? {};
}

export function createCustomProvider(params: {
  name: string;
  protocol: ProviderProtocol;
  baseUrl: string;
  modelsEndpoint?: string;
  chatEndpoint?: string;
  useCorsProxy?: boolean;
  apiKey?: string;
  supportsVision?: boolean;
  supportsPdf?: boolean;
}): ProviderConfig {
  const cleanName = params.name.trim() || 'Custom Provider';
  const id = `custom-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
  const words = cleanName.split(/\s+/).filter(Boolean);
  const shortMark =
    words.length >= 2
      ? (words[0][0] + words[1][0]).toUpperCase()
      : cleanName.slice(0, 2).toUpperCase();

  const initialKey = params.apiKey?.trim() || '';
  return {
    id,
    name: cleanName,
    shortMark,
    protocol: params.protocol,
    baseUrl: params.baseUrl.trim().replace(/\/+$/, ''),
    chatEndpoint: params.chatEndpoint,
    modelsEndpoint: (params.modelsEndpoint?.trim() || '/models').startsWith('/')
      ? params.modelsEndpoint?.trim() || '/models'
      : `/${params.modelsEndpoint?.trim()}`,
    apiKey: '',
    apiKeys: initialKey
      ? [
          {
            id: `key-${Date.now()}-1`,
            label: 'Key 1',
            value: initialKey,
            enabled: true,
            status: 'active',
            createdAt: Date.now(),
          },
        ]
      : [],
    customHeaders: [],
    useCorsProxy: params.useCorsProxy ?? false,
    isCustom: true,
    supportsVisionDefault: params.supportsVision ?? false,
    supportsPdfDefault: params.supportsPdf ?? false,
    models: [],
  };
}

export interface InferredModelSpecs {
  vision: boolean;
  pdf: boolean;
  reasoning: boolean;
  reasoningEfforts: import('./types').ReasoningEffort[];
  contextLength?: number;
  maxOutputTokens?: number;
  recognized: boolean;
}

/**
 * Automatically infers context window, max output tokens, input modalities, and
 * supported reasoning effort levels from a model ID + provider defaults.
 */
export function inferModelSpecs(
  modelId: string,
  defaults: { vision: boolean; pdf: boolean } = { vision: false, pdf: false }
): InferredModelSpecs {
  const lower = modelId.trim().toLowerCase();

  let contextLength: number | undefined;
  let maxOutputTokens: number | undefined;
  let reasoningEfforts: import('./types').ReasoningEffort[] = [];
  let vision =
    defaults.vision ||
    /vision|vl\b|4o|4\.1|4\.5|gpt-5|o1|o3|o4|gemini|claude-3|claude-sonnet-4|claude-opus-4|claude-haiku-4|pixtral|llava|qvq|glm-4v|glm-4\.5v|grok-2-vision|grok-3|grok-4|gemma-3|llama-4|mistral-small-3\.1/.test(
      lower
    );
  let pdf =
    defaults.pdf ||
    /gemini|claude-3-5|claude-3-7|claude-sonnet-4|claude-opus-4|claude-haiku-4|gpt-4\.1|gpt-4o|gpt-5|o3|o4/.test(
      lower
    );
  let reasoning =
    /reasoner|deepseek-r1|deepseek-r2|\bo1\b|\bo3\b|\bo4\b|thinking|qwq|2\.5-pro|2\.5-flash|gemini-3|sonnet-4|opus-4|3\.7-sonnet|haiku-4|gpt-5|grok-3-mini|grok-4|kimi-k2|qwen3|magistral|glm-z1/.test(
      lower
    );
  let recognized = false;

  if (/gemini-3|gemini-2\.5/.test(lower)) {
    recognized = true;
    contextLength = 1_048_576;
    maxOutputTokens = 65_536;
    vision = true;
    pdf = true;
    if (/pro/.test(lower) && /2\.5/.test(lower)) {
      reasoning = true;
      reasoningEfforts = ['minimal', 'low', 'medium', 'high', 'max'];
    } else if (/lite/.test(lower) || /flash/.test(lower) || /gemini-3/.test(lower)) {
      reasoning = true;
      reasoningEfforts = ['none', 'minimal', 'low', 'medium', 'high', 'max'];
    }
  } else if (/gemini-2\.0|gemini-1\.5/.test(lower)) {
    recognized = true;
    contextLength = /gemini-1\.5-pro/.test(lower) ? 2_097_152 : 1_048_576;
    maxOutputTokens = 8_192;
    vision = true;
    pdf = true;
    reasoning = /thinking/.test(lower);
    reasoningEfforts = reasoning ? ['none', 'low', 'medium', 'high'] : [];
  } else if (/claude-sonnet-4|claude-opus-4|claude-haiku-4|claude-3-7|claude-3\.7/.test(lower)) {
    recognized = true;
    contextLength = 200_000;
    maxOutputTokens = /opus-4/.test(lower) ? 32_000 : 64_000;
    vision = true;
    pdf = true;
    reasoning = true;
    reasoningEfforts = ['none', 'low', 'medium', 'high', 'max'];
  } else if (/claude-3-5|claude-3\.5|claude-3/.test(lower)) {
    recognized = true;
    contextLength = 200_000;
    maxOutputTokens = 8_192;
    vision = true;
    pdf = true;
    reasoning = false;
  } else if (/gpt-5|\bo1\b|\bo3\b|\bo4/.test(lower)) {
    recognized = true;
    contextLength = /gpt-5/.test(lower) ? 400_000 : 200_000;
    maxOutputTokens = 100_000;
    vision = true;
    pdf = true;
    reasoning = true;
    reasoningEfforts = ['low', 'medium', 'high', 'xhigh'];
  } else if (/gpt-4\.1|gpt-4\.5/.test(lower)) {
    recognized = true;
    contextLength = 1_047_576;
    maxOutputTokens = 32_768;
    vision = true;
    pdf = true;
    reasoning = false;
  } else if (/gpt-4o/.test(lower)) {
    recognized = true;
    contextLength = 128_000;
    maxOutputTokens = 16_384;
    vision = true;
    pdf = true;
    reasoning = false;
  } else if (/deepseek-r1|deepseek-reasoner/.test(lower)) {
    recognized = true;
    contextLength = 128_000;
    maxOutputTokens = 16_384;
    vision = false;
    pdf = false;
    reasoning = true;
    reasoningEfforts = ['low', 'medium', 'high'];
  } else if (/deepseek/.test(lower)) {
    recognized = true;
    contextLength = 128_000;
    maxOutputTokens = 8_192;
    vision = false;
    pdf = false;
    reasoning = false;
  } else if (/qwen3|qwq|qvq/.test(lower)) {
    recognized = true;
    contextLength = 131_072;
    maxOutputTokens = 16_384;
    reasoning = true;
    reasoningEfforts = /qwq/.test(lower) ? ['low', 'medium', 'high'] : ['none', 'low', 'medium', 'high'];
  } else if (/qwen/.test(lower)) {
    recognized = true;
    contextLength = 131_072;
    maxOutputTokens = 8_192;
  } else if (/llama-4/.test(lower)) {
    recognized = true;
    contextLength = /scout/.test(lower) ? 10_000_000 : 1_000_000;
    maxOutputTokens = 16_384;
    vision = true;
  } else if (/llama-3/.test(lower)) {
    recognized = true;
    contextLength = 131_072;
    maxOutputTokens = 8_192;
  } else if (/grok-4|grok-3/.test(lower)) {
    recognized = true;
    contextLength = 131_072;
    maxOutputTokens = 16_384;
    vision = true;
    if (/mini|grok-4/.test(lower)) {
      reasoning = true;
      reasoningEfforts = ['low', 'medium', 'high'];
    }
  } else if (/kimi-k2|mistral|pixtral|magistral|glm-4|glm-z1|gemma-3/.test(lower)) {
    recognized = true;
    contextLength = /kimi/.test(lower) ? 256_000 : 131_072;
    maxOutputTokens = 8_192;
    if (reasoning) {
      reasoningEfforts = ['none', 'low', 'medium', 'high'];
    }
  }

  return {
    vision,
    pdf,
    reasoning,
    reasoningEfforts,
    contextLength,
    maxOutputTokens,
    recognized,
  };
}

export function inferModelCapabilities(
  modelId: string,
  defaults: { vision: boolean; pdf: boolean }
): { vision: boolean; pdf: boolean; reasoning: boolean } {
  const specs = inferModelSpecs(modelId, defaults);
  return {
    vision: specs.vision,
    pdf: specs.pdf,
    reasoning: specs.reasoning,
  };
}
