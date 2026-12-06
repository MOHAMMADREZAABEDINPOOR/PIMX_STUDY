import { resolveComboChain, type ResolvedRouteCandidate } from './model-operations';
import type { ActiveTarget, ChatMessage, FallbackCombo, ModelConfig, ProviderConfig, ReasoningEffort } from './types';

export const modelRouteKey = (providerId: string, modelId: string) => JSON.stringify([providerId, modelId]);

export function resolveStudyRoute(target: ActiveTarget | null, combos: FallbackCombo[], providers: ProviderConfig[]): ResolvedRouteCandidate[] {
  if (target?.type === 'combo') {
    const combo = combos.find((c) => c.id === target.comboId);
    return combo ? resolveComboChain(combo, providers) : [];
  }
  if (target?.type !== 'model') return [];
  const provider = providers.find((p) => p.id === target.providerId);
  const model = provider?.models.find((m) => m.enabled && m.id === target.modelId);
  return provider && model ? [{ provider, model }] : [];
}

export function missingInputCapability(model: ModelConfig, messages: ChatMessage[]): 'image' | 'pdf' | undefined {
  const lastUser = messages.findLast((m) => m.role === 'user');
  const prevUser = lastUser?.replyTo?.author === 'assistant' ? messages.slice(0, messages.lastIndexOf(lastUser)).findLast((m) => m.role === 'user') : undefined;
  const files = [...(lastUser?.attachments ?? []), ...(prevUser?.attachments ?? [])];
  if (files.some((f) => f.kind === 'image' && f.dataUrl) && !model.capabilities.vision) return 'image';
  if (files.some((f) => f.kind === 'pdf' && !f.textContent?.trim()) && (!model.capabilities.pdf || files.some(f=>f.kind==='pdf' && !f.textContent?.trim() && !f.dataUrl))) return 'pdf';
}

export function supportedEffort(model: ModelConfig, effort?: ReasoningEffort) {
  if (!effort || effort === 'none') return undefined;
  if (model.reasoningEfforts && model.reasoningEfforts.length > 0) {
    return model.reasoningEfforts.includes(effort) ? effort : undefined;
  }
  return effort;
}

export function reportedModelId(payload: unknown): string | undefined {
  if (!payload || typeof payload !== 'object') return;
  const row = payload as Record<string, unknown>;
  const message = row.message as Record<string, unknown> | undefined;
  const id = row.modelVersion ?? row.model ?? message?.model;
  return typeof id === 'string' && /^[\w.:/@+ -]{1,200}$/.test(id) ? id : undefined;
}
