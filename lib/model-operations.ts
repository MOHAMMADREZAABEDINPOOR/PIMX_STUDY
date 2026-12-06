import type {
  AppErrorDetails,
  ComboStep,
  FallbackCombo,
  ModelCapabilities,
  ModelConfig,
  ProviderConfig,
  ReasoningEffort,
} from './types';
import { inferModelSpecs } from './providers-registry';
import { isProviderConfigured } from './key-rotation';

export function enableAllModels(models: ModelConfig[]): ModelConfig[] {
  return models.map((m) => ({ ...m, enabled: true }));
}

export function disableAllModels(models: ModelConfig[]): ModelConfig[] {
  return models.map((m) => ({ ...m, enabled: false }));
}

export function enableOnlyPassedModels(models: ModelConfig[]): ModelConfig[] {
  return models.map((m) => ({
    ...m,
    enabled: m.testStatus === 'passed',
  }));
}

export function disableFailedModels(models: ModelConfig[]): ModelConfig[] {
  return models.map((m) => ({
    ...m,
    enabled: m.testStatus === 'failed' ? false : m.enabled,
  }));
}

export function applyGlobalBulkAction(
  providers: ProviderConfig[],
  action: 'enable-all' | 'disable-all' | 'enable-only-passed' | 'disable-failed'
): ProviderConfig[] {
  const fn =
    action === 'enable-all'
      ? enableAllModels
      : action === 'disable-all'
        ? disableAllModels
        : action === 'enable-only-passed'
          ? enableOnlyPassedModels
          : disableFailedModels;

  return providers.map((p) => ({
    ...p,
    models: fn(p.models),
  }));
}

export function mergeImportedModels(
  existing: ModelConfig[],
  incoming: Array<{
    id: string;
    name?: string;
    contextLength?: number;
    maxOutputTokens?: number;
    reasoningEfforts?: ReasoningEffort[];
    catalogPricing?: ModelConfig['catalogPricing'];
    capabilities?: Partial<ModelCapabilities>;
  }>,
  providerId: string,
  defaults: { vision: boolean; pdf: boolean }
): { models: ModelConfig[]; addedCount: number } {
  const existingMap = new Map(existing.map((m) => [m.id, m]));
  let addedCount = 0;

  const next = [...existing];
  for (const item of incoming) {
    const trimmedId = item.id.trim();
    if (!trimmedId) continue;
    const specs = inferModelSpecs(trimmedId, defaults);
    const previous = existingMap.get(trimmedId);
    if (previous) {
      if (item.catalogPricing || previous.catalogPricing || !previous.contextLength || !previous.maxOutputTokens) {
        const updated: ModelConfig = {
          ...previous,
          contextLength: previous.contextLength ?? item.contextLength ?? specs.contextLength,
          maxOutputTokens: previous.maxOutputTokens ?? item.maxOutputTokens ?? specs.maxOutputTokens,
          reasoningEfforts: previous.reasoningEfforts ?? item.reasoningEfforts ?? specs.reasoningEfforts,
          catalogPricing: item.catalogPricing ?? previous.catalogPricing,
        };
        const index = next.findIndex((model) => model.id === trimmedId);
        next[index] = updated;
        existingMap.set(trimmedId, updated);
      }
      continue;
    }

    const efforts = item.reasoningEfforts ?? specs.reasoningEfforts;
    const newModel: ModelConfig = {
      id: trimmedId,
      name: item.name?.trim() || trimmedId,
      providerId,
      enabled: true,
      isCustom: false,
      contextLength: item.contextLength ?? specs.contextLength,
      maxOutputTokens: item.maxOutputTokens ?? specs.maxOutputTokens,
      reasoningEfforts: efforts,
      catalogPricing: item.catalogPricing,
      capabilities: {
        vision: item.capabilities?.vision ?? specs.vision ?? defaults.vision,
        pdf: item.capabilities?.pdf ?? specs.pdf ?? defaults.pdf,
        reasoning: item.capabilities?.reasoning ?? specs.reasoning ?? efforts.some((e) => e !== 'none'),
      },
      testStatus: 'untested',
    };
    existingMap.set(trimmedId, newModel);
    next.push(newModel);
    addedCount++;
  }

  return { models: next, addedCount };
}

export function addCustomModelToProvider(
  provider: ProviderConfig,
  input: {
    id: string;
    name?: string;
    contextLength?: number;
    capabilities: ModelCapabilities;
  }
): { provider: ProviderConfig; added: boolean; error?: string } {
  const id = input.id.trim();
  if (!id) {
    return { provider, added: false, error: 'Model ID is required' };
  }
  if (provider.models.some((m) => m.id === id)) {
    return { provider, added: false, error: 'Model ID already exists for this provider' };
  }

  const newModel: ModelConfig = {
    id,
    name: input.name?.trim() || id,
    providerId: provider.id,
    enabled: true,
    isCustom: true,
    contextLength: input.contextLength,
    capabilities: input.capabilities,
    testStatus: 'untested',
  };

  return {
    added: true,
    provider: {
      ...provider,
      models: [newModel, ...provider.models],
    },
  };
}

export interface ResolvedRouteCandidate {
  provider: ProviderConfig;
  model: ModelConfig;
}

export function resolveComboChain(
  combo: FallbackCombo,
  providers: ProviderConfig[]
): ResolvedRouteCandidate[] {
  const providerMap = new Map(providers.map((p) => [p.id, p]));
  const chain: ResolvedRouteCandidate[] = [];

  for (const step of combo.steps) {
    const provider = providerMap.get(step.providerId);
    if (!provider) continue;
    const model = provider.models.find((m) => m.id === step.modelId);
    if (!model || !model.enabled) continue;
    chain.push({ provider, model });
  }
  return chain;
}

export function shouldTriggerFallback(error: AppErrorDetails): boolean {
  if (
    error.kind === 'rate_limit' ||
    error.kind === 'timeout' ||
    error.kind === 'server_outage' ||
    error.kind === 'quota'
  ) {
    return true;
  }
  if (error.statusCode && [402, 429, 500, 502, 503, 504].includes(error.statusCode)) {
    return true;
  }
  return false;
}

export function countProviderStats(providers: ProviderConfig[]): {
  totalModels: number;
  enabledModels: number;
  passedModels: number;
  failedModels: number;
  configuredProviders: number;
} {
  let totalModels = 0;
  let enabledModels = 0;
  let passedModels = 0;
  let failedModels = 0;
  let configuredProviders = 0;

  for (const p of providers) {
    if (isProviderConfigured(p)) {
      configuredProviders++;
    }
    for (const m of p.models) {
      totalModels++;
      if (m.enabled) enabledModels++;
      if (m.testStatus === 'passed') passedModels++;
      if (m.testStatus === 'failed') failedModels++;
    }
  }

  return {
    totalModels,
    enabledModels,
    passedModels,
    failedModels,
    configuredProviders,
  };
}

export function reorderComboSteps(steps: ComboStep[], fromIndex: number, toIndex: number): ComboStep[] {
  if (fromIndex < 0 || toIndex < 0 || fromIndex >= steps.length || toIndex >= steps.length) {
    return steps;
  }
  const copy = [...steps];
  const [moved] = copy.splice(fromIndex, 1);
  copy.splice(toIndex, 0, moved);
  return copy;
}
