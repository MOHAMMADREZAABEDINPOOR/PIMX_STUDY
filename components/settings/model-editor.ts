import { REASONING_EFFORTS, type ModelConfig, type ProviderConfig, type ReasoningEffort } from '@/lib/types';

export interface ModelDraft {
  id: string;
  name: string;
  contextLength: string;
  maxOutputTokens: string;
  efforts: ReasoningEffort[];
  vision: boolean;
  pdf: boolean;
}

export function createModelDraft(model?: ModelConfig): ModelDraft {
  return {
    id: model?.id ?? '',
    name: model?.name ?? '',
    contextLength: model?.contextLength?.toString() ?? '',
    maxOutputTokens: model?.maxOutputTokens?.toString() ?? '',
    efforts: model?.reasoningEfforts ?? (model ? [] : REASONING_EFFORTS.filter((effort) => effort !== 'none')),
    vision: model?.capabilities.vision ?? false,
    pdf: model?.capabilities.pdf ?? false,
  };
}

function tokenCount(value: string) {
  if (!value.trim()) return undefined;
  const number = Number(value);
  return /^\d+$/.test(value) && Number.isSafeInteger(number) && number > 0 ? number : NaN;
}

export function saveModelDraft(provider: ProviderConfig, draft: ModelDraft, originalId?: string) {
  const id = draft.id.trim();
  const original = provider.models.find((model) => model.id === originalId);
  const contextLength = tokenCount(draft.contextLength);
  const maxOutputTokens = tokenCount(draft.maxOutputTokens);
  if (!id) return { error: 'id' } as const;
  if (provider.models.some((model) => model.id === id && model.id !== originalId)) return { error: 'duplicate' } as const;
  if (Number.isNaN(contextLength)) return { error: 'context' } as const;
  if (Number.isNaN(maxOutputTokens)) return { error: 'output' } as const;
  if (maxOutputTokens !== undefined && contextLength !== undefined && maxOutputTokens > contextLength) return { error: 'limit' } as const;
  if (originalId !== undefined && !original) return { error: 'missing' } as const;
  if (original && original.testStatus === 'testing' && original.id !== id) return { error: 'testing' } as const;

  const reasoningEfforts = REASONING_EFFORTS.filter((effort) => draft.efforts.includes(effort));
  const preserveLegacyReasoning = Boolean(original?.capabilities.reasoning && original.reasoningEfforts === undefined && reasoningEfforts.length === 0);
  const resetTest = !original || original.id !== id;
  const model: ModelConfig = {
    ...original,
    id,
    name: draft.name.trim() || id,
    providerId: provider.id,
    enabled: original?.enabled ?? true,
    isCustom: original ? original.isCustom : true,
    contextLength,
    maxOutputTokens,
    reasoningEfforts: preserveLegacyReasoning ? undefined : reasoningEfforts,
    capabilities: { ...original?.capabilities, vision: draft.vision, pdf: draft.pdf, reasoning: preserveLegacyReasoning || reasoningEfforts.some((effort) => effort !== 'none') },
    testStatus: resetTest ? 'untested' : original.testStatus,
    ...(resetTest ? { latencyMs: undefined, lastTestedAt: undefined, lastError: undefined, lastErrorCode: undefined } : {}),
  };
  return {
    model,
    provider: { ...provider, models: original ? provider.models.map((item) => item.id === originalId ? model : item) : [model, ...provider.models] },
  } as const;
}
