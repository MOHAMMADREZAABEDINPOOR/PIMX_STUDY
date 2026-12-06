'use client';

import { useMemo } from 'react';
import { ProviderLogo } from '@/components/ProviderLogo';

interface ModelLogoRule {
  pattern: RegExp;
  slug: string;
  fallbackSlug?: string;
  invertInDark?: boolean;
}

const MODEL_LOGO_RULES: ModelLogoRule[] = [
  { pattern: /deepseek/i, slug: 'deepseek-color.svg', fallbackSlug: 'deepseek.svg' },
  { pattern: /claude|sonnet|opus|haiku|anthropic/i, slug: 'claude-color.svg', fallbackSlug: 'anthropic.svg' },
  { pattern: /gpt|chatgpt|\bo1\b|\bo3\b|\bo4\b|o1-|o3-|o4-|openai/i, slug: 'openai.svg', invertInDark: true },
  { pattern: /gemini|gemma/i, slug: 'gemini-color.svg', fallbackSlug: 'google-color.svg' },
  { pattern: /amazon|bedrock|\bnova\b|nova-|titan/i, slug: 'aws-color.svg', fallbackSlug: 'bedrock-color.svg' },
  { pattern: /kimi|moonshot/i, slug: 'kimi-color.svg', fallbackSlug: 'moonshot.svg' },
  { pattern: /\bmuse\b|muse-|llama|meta\//i, slug: 'meta-color.svg', fallbackSlug: 'meta.svg' },
  { pattern: /mimo|xiaomi/i, slug: 'xiaomimimo.svg', fallbackSlug: 'xiaomi.svg', invertInDark: true },
  { pattern: /hunyuan|\bhy[-_]?4/i, slug: 'hunyuan-color.svg' },
  { pattern: /glm|chatglm|zhipu/i, slug: 'zhipu-color.svg', fallbackSlug: 'chatglm-color.svg' },
  { pattern: /qwen|qwq/i, slug: 'qwen-color.svg', fallbackSlug: 'alibabacloud-color.svg' },
  { pattern: /mistral|mixtral|codestral|pixtral|devstral/i, slug: 'mistral-color.svg' },
  { pattern: /grok/i, slug: 'grok.svg', invertInDark: true },
  { pattern: /minimax|abab/i, slug: 'minimax-color.svg' },
  { pattern: /cohere|command-/i, slug: 'cohere-color.svg' },
  { pattern: /perplexity|sonar/i, slug: 'perplexity-color.svg' },
  { pattern: /nemotron|nvidia/i, slug: 'nvidia-color.svg' },
  { pattern: /\bphi[-_]/i, slug: 'microsoft-color.svg' },
  { pattern: /\byi[-_]/i, slug: 'yi-color.svg' },
  { pattern: /step[-_]/i, slug: 'stepfun-color.svg' },
  { pattern: /doubao/i, slug: 'doubao-color.svg' },
  { pattern: /baichuan/i, slug: 'baichuan-color.svg' },
  { pattern: /ernie|wenxin/i, slug: 'wenxin-color.svg' },
];

export function resolveModelLogoMeta(modelId?: string, modelName?: string) {
  const haystack = `${modelId ?? ''} ${modelName ?? ''}`.trim();
  for (const rule of MODEL_LOGO_RULES) {
    if (rule.pattern.test(haystack)) {
      return rule;
    }
  }
  return null;
}

export interface ModelLogoProps {
  modelId?: string;
  modelName?: string;
  providerId?: string;
  providerLogoSlug?: string;
  providerFallbackLogoSlug?: string;
  providerInvertInDark?: boolean;
  size?: number;
  className?: string;
}

export function ModelLogo({
  modelId,
  modelName,
  providerId,
  providerLogoSlug,
  providerFallbackLogoSlug,
  providerInvertInDark,
  size = 16,
  className,
}: ModelLogoProps) {
  const matched = useMemo(
    () => resolveModelLogoMeta(modelId, modelName),
    [modelId, modelName]
  );

  return (
    <ProviderLogo
      providerId={matched ? undefined : providerId}
      slug={matched ? matched.slug : providerLogoSlug}
      fallbackSlug={matched ? (matched.fallbackSlug ?? providerLogoSlug) : providerFallbackLogoSlug}
      invertInDark={matched ? (matched.invertInDark ?? false) : providerInvertInDark}
      name={modelName || modelId || 'AI Model'}
      size={size}
      framed={false}
      className={className}
    />
  );
}
