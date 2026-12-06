'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  ArrowLeft,
  CheckCircle2,
  ChevronRight,
  Eye,
  EyeOff,
  KeyRound,
  Loader2,
  Pencil,
  Play,
  Plus,
  RefreshCw,
  RotateCcw,
  Search,
  Server,
  Trash2,
  XCircle,
} from 'lucide-react';
import type {
  ApiKeyStatus,
  Language,
  ModelConfig,
  ProviderConfig,
} from '@/lib/types';
import { getTranslations } from '@/lib/i18n';
import {
  applyGlobalBulkAction,
  disableAllModels,
  disableFailedModels,
  enableAllModels,
  enableOnlyPassedModels,
  mergeImportedModels,
} from '@/lib/model-operations';
import {
  addApiKeyToProvider,
  countEnabledKeys,
  isProviderConfigured,
  maskApiKey,
  normalizeProviderKeys,
  updateApiKeyStatusInProviders,
} from '@/lib/key-rotation';
import {
  fetchProviderModels,
  testModelsWithConcurrency,
  testSingleModel,
} from '@/lib/api-router';
import { resolveComposerDir } from '@/lib/utils';
import { ProviderLogo } from '../ProviderLogo';
import { CustomProviderForm } from './CustomProviderForm';
import { ModelEditor, modelColumnLabels } from './ModelEditor';
import { saveModelDraft, type ModelDraft } from './model-editor';
import { LiveStatusButton } from '@/components/ui/animated-buttons';
import styles from './provider-settings.module.css';

interface ProvidersTabProps {
  language: Language;
  providers: ProviderConfig[];
  selectedProviderId: string | null;
  globalCorsProxyUrl: string;
  onSelectProvider: (providerId: string | null) => void;
  onUpdateProviders: (next: ProviderConfig[], modelIdChange?: { providerId: string; oldId: string; newId: string }) => void;
  onToast: (msg: string, tone?: 'info' | 'success' | 'warning' | 'danger') => void;
}

export function ProvidersTab({
  language,
  providers,
  selectedProviderId,
  globalCorsProxyUrl,
  onSelectProvider,
  onUpdateProviders,
  onToast,
}: ProvidersTabProps) {
  const t = getTranslations(language);

  const providersRef = useRef(providers);
  useEffect(() => {
    providersRef.current = providers;
  }, [providers]);

  const [creatingProvider, setCreatingProvider] = useState(false);
  const modelEntryRef = useRef<HTMLButtonElement>(null);
  const editButtonRef = useRef<HTMLButtonElement>(null);
  const returnToProviderEntry = useRef(false);
  const fa = language === 'fa';
  const columnLabels = modelColumnLabels(language);

  // Key Pool state
  const [newKeyLabel, setNewKeyLabel] = useState('');
  const [newKeyValue, setNewKeyValue] = useState('');
  const [showNewKeyValue, setShowNewKeyValue] = useState(false);
  const [revealedKeyIds, setRevealedKeyIds] = useState<Record<string, boolean>>({});

  // Models state
  const [modelFilter, setModelFilter] = useState('');
  const [importingModels, setImportingModels] = useState(false);
  const [testingAll, setTestingAll] = useState(false);
  const [expandedModelErrorId, setExpandedModelErrorId] = useState<string | null>(null);

  const [modelEditor, setModelEditor] = useState<{ mode: 'new' } | { mode: 'edit'; id: string } | null>(null);

  const selectedProvider = useMemo(
    () => (selectedProviderId ? providers.find((p) => p.id === selectedProviderId) ?? null : null),
    [providers, selectedProviderId]
  );

  const totalModelsGlobally = useMemo(
    () => providers.reduce((acc, p) => acc + p.models.length, 0),
    [providers]
  );

  const updateCurrentProvider = (updater: (p: ProviderConfig) => ProviderConfig) => {
    if (!selectedProvider) return;
    const next = providersRef.current.map((p) => (p.id === selectedProvider.id ? updater(p) : p));
    onUpdateProviders(next);
  };

  const handleKeyStatusChange = (
    providerId: string,
    keyId: string,
    status: ApiKeyStatus,
    cooldownUntil?: number,
    lastError?: string
  ) => {
    const next = updateApiKeyStatusInProviders(
      providersRef.current,
      providerId,
      keyId,
      status,
      cooldownUntil,
      lastError
    );
    onUpdateProviders(next);
  };

  const handleAddKey = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedProvider) return;
    const res = addApiKeyToProvider(selectedProvider, {
      label: newKeyLabel,
      value: newKeyValue,
    });
    if (!res.added) {
      onToast(res.error || 'Could not add API key', 'warning');
      return;
    }
    updateCurrentProvider(() => res.provider);
    setNewKeyLabel('');
    setNewKeyValue('');
    setShowNewKeyValue(false);
    onToast(t.keyAddedToast, 'success');
  };

  const handleImportModels = async () => {
    if (!selectedProvider || importingModels) return;
    setImportingModels(true);
    const res = await fetchProviderModels(
      selectedProvider,
      globalCorsProxyUrl,
      handleKeyStatusChange
    );
    setImportingModels(false);

    if (!res.ok) {
      onToast(res.error.rawMessage, 'danger');
      return;
    }

    const latest = providersRef.current.find((p) => p.id === selectedProvider.id);
    if (!latest) return;
    const { models, addedCount } = mergeImportedModels(
      latest.models,
      res.models,
      latest.id,
      { vision: latest.supportsVisionDefault, pdf: latest.supportsPdfDefault }
    );
    onUpdateProviders(
      providersRef.current.map((p) => (p.id === latest.id ? { ...p, models } : p))
    );
    onToast(t.modelsImportedToast(addedCount), 'success');
  };

  const handleTestModel = async (model: ModelConfig) => {
    if (!selectedProvider) return;
    const pid = selectedProvider.id;

    onUpdateProviders(
      providersRef.current.map((p) =>
        p.id === pid
          ? {
              ...p,
              models: p.models.map((m) =>
                m.id === model.id ? { ...m, testStatus: 'testing' as const } : m
              ),
            }
          : p
      )
    );

    const result = await testSingleModel(
      selectedProvider,
      model,
      globalCorsProxyUrl,
      handleKeyStatusChange
    );

    onUpdateProviders(
      providersRef.current.map((p) =>
        p.id === pid
          ? {
              ...p,
              models: p.models.map((m) =>
                m.id === model.id
                  ? {
                      ...m,
                      testStatus: result.passed ? ('passed' as const) : ('failed' as const),
                      latencyMs: result.latencyMs,
                      lastTestedAt: Date.now(),
                      lastError: result.error?.rawMessage,
                      lastErrorCode: result.error?.statusCode
                        ? String(result.error.statusCode)
                        : result.error?.kind,
                    }
                  : m
              ),
            }
          : p
      )
    );
  };

  const handleTestAllModels = async () => {
    if (!selectedProvider || testingAll || selectedProvider.models.length === 0) return;
    setTestingAll(true);
    const pid = selectedProvider.id;

    await testModelsWithConcurrency(selectedProvider, selectedProvider.models, {
      concurrency: 3,
      globalCorsProxyUrl,
      onKeyStatusChange: handleKeyStatusChange,
      onModelStart: (modelId) => {
        onUpdateProviders(
          providersRef.current.map((p) =>
            p.id === pid
              ? {
                  ...p,
                  models: p.models.map((m) =>
                    m.id === modelId ? { ...m, testStatus: 'testing' as const } : m
                  ),
                }
              : p
          )
        );
      },
      onModelFinish: (result) => {
        onUpdateProviders(
          providersRef.current.map((p) =>
            p.id === pid
              ? {
                  ...p,
                  models: p.models.map((m) =>
                    m.id === result.modelId
                      ? {
                          ...m,
                          testStatus: result.passed ? ('passed' as const) : ('failed' as const),
                          latencyMs: result.latencyMs,
                          lastTestedAt: Date.now(),
                          lastError: result.error?.rawMessage,
                          lastErrorCode: result.error?.statusCode
                            ? String(result.error.statusCode)
                            : result.error?.kind,
                        }
                      : m
                  ),
                }
              : p
          )
        );
      },
    });
    setTestingAll(false);
  };

  const closeProviderForm = () => {
    returnToProviderEntry.current = true;
    setCreatingProvider(false);
  };

  const openModelEditor = () => setModelEditor({ mode: 'new' });
  const closeModelEditor = () => {
    setModelEditor(null);
    (modelEditor?.mode === 'edit' ? editButtonRef.current : modelEntryRef.current)?.focus();
  };

  const handleSaveModel = (draft: ModelDraft) => {
    const provider = providersRef.current.find((item) => item.id === selectedProviderId);
    if (!provider) return 'missing';
    const originalId = modelEditor?.mode === 'edit' ? modelEditor.id : undefined;
    const result = saveModelDraft(provider, draft, originalId);
    if (result.error) return result.error;
    const next = providersRef.current.map((item) => item.id === provider.id ? result.provider : item);
    providersRef.current = next;
    onUpdateProviders(next, originalId && originalId !== result.model.id ? { providerId: provider.id, oldId: originalId, newId: result.model.id } : undefined);
    closeModelEditor();
    if (!originalId || originalId !== result.model.id || modelFilter) {
      setModelFilter('');
      modelEntryRef.current?.focus();
    }
    onToast(fa ? 'تنظیمات مدل ذخیره شد.' : 'Model settings saved.', 'success');
  };

  const handleSpotlightMove = (e: React.MouseEvent<HTMLButtonElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    e.currentTarget.style.setProperty('--spot-x', `${e.clientX - rect.left}px`);
    e.currentTarget.style.setProperty('--spot-y', `${e.clientY - rect.top}px`);
  };

  const filteredModels = useMemo(() => {
    if (!selectedProvider) return [];
    const q = modelFilter.trim().toLowerCase();
    if (!q) return selectedProvider.models;
    return selectedProvider.models.filter(
      (m) => m.name.toLowerCase().includes(q) || m.id.toLowerCase().includes(q)
    );
  }, [selectedProvider, modelFilter]);

  const selectedKeys = useMemo(
    () => (selectedProvider ? normalizeProviderKeys(selectedProvider) : []),
    [selectedProvider]
  );

  return (
    <AnimatePresence mode="wait">
      {creatingProvider ? (
        <motion.div key="provider-create" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
          <CustomProviderForm
            language={language}
            onCancel={closeProviderForm}
            onCreate={(provider) => {
              const next = [...providersRef.current, provider];
              providersRef.current = next;
              onUpdateProviders(next);
              setModelFilter('');
              setModelEditor(null);
              onSelectProvider(provider.id);
              setCreatingProvider(false);
              onToast(fa ? 'ارائه‌دهنده اضافه شد. حالا یک مدل اضافه یا وارد کن.' : 'Provider added. Next, add or import a model.', 'success');
            }}
          />
        </motion.div>
      ) : !selectedProvider ? (
        /* ================= CARD GRID VIEW ================= */
        <motion.div
          key="providers-grid"
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -4 }}
          transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
          className="space-y-5"
        >
          <div>
            <h3 className="text-base font-semibold text-[var(--text-primary)]">
              {t.providersHeading}
            </h3>
            <p className="mt-1 text-xs leading-relaxed text-[var(--text-secondary)]">
              {t.providersSubtitle}
            </p>
          </div>

          {/* Responsive 2–3 Column Provider Cards Grid */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {providers.map((p) => {
              const connected = isProviderConfigured(p);
              const keyCount = countEnabledKeys(p);
              const enabledModels = p.models.filter((m) => m.enabled).length;

              return (
                <button
                  key={p.id}
                  type="button"
                  onMouseMove={handleSpotlightMove}
                  onClick={() => {
                    setModelFilter('');
                    setModelEditor(null);
                    onSelectProvider(p.id);
                  }}
                  className="spotlight-card group flex flex-col justify-between rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-4 text-start transition-colors hover:border-[var(--border-strong)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex min-w-0 items-center gap-3">
                      <ProviderLogo
                        providerId={p.id}
                        slug={p.logoSlug}
                        fallbackSlug={p.fallbackLogoSlug}
                        invertInDark={p.invertLogoInDark}
                        name={p.name}
                        size={22}
                      />
                      <div className="min-w-0 flex-1">
                        <div className="min-w-0 overflow-hidden">
                          <span
                            dir="ltr"
                            className="block truncate text-sm font-semibold text-[var(--text-primary)] ltr:text-left rtl:text-right"
                          >
                            {p.name}
                          </span>
                        </div>
                        <p
                          dir="ltr"
                          className="truncate font-mono-tabular text-[11px] text-[var(--text-muted)] ltr:text-left rtl:text-right"
                        >
                          {p.protocol}
                        </p>
                      </div>
                    </div>
                    <ChevronRight
                      className="mt-1 h-4 w-4 shrink-0 text-[var(--text-muted)] transition-transform group-hover:translate-x-0.5 group-hover:text-[var(--accent)] rtl:rotate-180 rtl:group-hover:-translate-x-0.5"
                      strokeWidth={1.75}
                    />
                  </div>

                  <div className="mt-4 flex flex-col gap-1 border-t border-[var(--border-subtle)] pt-3 text-[11px]">
                    <span
                      className={`inline-flex items-center gap-1.5 font-medium whitespace-nowrap ${
                        connected ? 'text-[var(--success)]' : 'text-[var(--text-muted)]'
                      }`}
                    >
                      <span
                        className={`h-1.5 w-1.5 shrink-0 rounded-full ${
                          connected ? 'bg-[var(--success)]' : 'bg-[var(--border-strong)]'
                        }`}
                      />
                      <span>{connected ? t.connectedBadge : t.notConfiguredBadge}</span>
                    </span>
                    <span className="truncate font-mono-tabular text-[var(--text-muted)]">
                      {t.providerCardMeta(keyCount, enabledModels)}
                    </span>
                  </div>
                </button>
              );
            })}

            {/* + Add Custom Provider Card */}
            <button
              type="button"
              ref={(button) => {
                if (button && returnToProviderEntry.current) {
                  returnToProviderEntry.current = false;
                  button.focus();
                }
              }}
              onClick={() => setCreatingProvider(true)}
              className="group flex flex-col items-center justify-center gap-2 rounded-2xl border border-dashed border-[var(--border-strong)] bg-[var(--bg-canvas)]/50 p-5 text-center transition-colors hover:border-[var(--accent)] hover:bg-[var(--accent-soft)]/30 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]"
            >
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[var(--accent-soft)] text-[var(--accent)]">
                <Plus className="h-5 w-5" strokeWidth={1.9} />
              </span>
              <span className="text-sm font-semibold text-[var(--text-primary)]">
                {t.addCustomProvider}
              </span>
              <span className="max-w-[200px] text-[11px] leading-relaxed text-[var(--text-muted)]">
                {t.addCustomProviderDesc}
              </span>
            </button>
          </div>

          {/* Global Bulk Actions Bar (shown once user has imported models) */}
          {totalModelsGlobally > 0 && (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-4 py-3">
              <span className="text-xs font-medium text-[var(--text-secondary)]">
                {t.globalBulkLabel} ({totalModelsGlobally})
              </span>
              <div className="flex flex-wrap gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    onUpdateProviders(applyGlobalBulkAction(providers, 'enable-all'));
                    onToast(t.bulkActionToast, 'success');
                  }}
                  className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-1 text-[11px] font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                >
                  {t.bulkEnableAll}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onUpdateProviders(applyGlobalBulkAction(providers, 'disable-all'));
                    onToast(t.bulkActionToast, 'info');
                  }}
                  className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-1 text-[11px] font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                >
                  {t.bulkDisableAll}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onUpdateProviders(applyGlobalBulkAction(providers, 'enable-only-passed'));
                    onToast(t.bulkActionToast, 'success');
                  }}
                  className="rounded-lg border border-[var(--success)]/30 bg-[var(--success-soft)] px-2.5 py-1 text-[11px] font-medium text-[var(--success)]"
                >
                  {t.bulkEnablePassed}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onUpdateProviders(applyGlobalBulkAction(providers, 'disable-failed'));
                    onToast(t.bulkActionToast, 'info');
                  }}
                  className="rounded-lg border border-[var(--danger)]/30 bg-[var(--danger-soft)] px-2.5 py-1 text-[11px] font-medium text-[var(--danger)]"
                >
                  {t.bulkDisableFailed}
                </button>
              </div>
            </div>
          )}
        </motion.div>
      ) : (
        /* ================= PROVIDER DETAIL VIEW ================= */
        <motion.div
          key={`provider-detail-${selectedProvider.id}`}
          initial={{ opacity: 0, x: language === 'fa' ? -10 : 10 }}
          animate={{ opacity: 1, x: 0 }}
          exit={{ opacity: 0, x: language === 'fa' ? 10 : -10 }}
          transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
          className="space-y-6"
        >
          {/* Back Header */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border-subtle)] pb-4">
            <div className="flex min-w-0 items-center gap-3">
              <button
                type="button"
                onClick={() => {
                  setModelEditor(null);
                  onSelectProvider(null);
                }}
                className="inline-flex min-h-[36px] shrink-0 items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 text-xs font-medium text-[var(--text-secondary)] transition-colors hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]"
              >
                <ArrowLeft className="h-3.5 w-3.5 rtl:rotate-180" strokeWidth={1.75} />
                <span>{t.backToProviders}</span>
              </button>
              <ProviderLogo
                providerId={selectedProvider.id}
                slug={selectedProvider.logoSlug}
                fallbackSlug={selectedProvider.fallbackLogoSlug}
                invertInDark={selectedProvider.invertLogoInDark}
                name={selectedProvider.name}
                size={22}
              />
              <div className="min-w-0">
                <h3 className="truncate text-base font-semibold text-[var(--text-primary)]">
                  <span dir="ltr" className="inline-block max-w-full truncate align-bottom">
                    {selectedProvider.name}
                  </span>
                </h3>
                <p className="font-mono-tabular text-[11px] text-[var(--text-muted)]">
                  <span dir="ltr">{selectedProvider.protocol}</span> · {selectedKeys.length}{' '}
                  {language === 'fa' ? 'کلید' : 'keys'} · {selectedProvider.models.length}{' '}
                  {language === 'fa' ? 'مدل' : 'models'}
                </p>
              </div>
            </div>

            {selectedProvider.isCustom && (
              <button
                type="button"
                onClick={() => {
                  const next = providers.filter((p) => p.id !== selectedProvider.id);
                  onUpdateProviders(next);
                  onSelectProvider(null);
                }}
                className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--danger)]/35 bg-[var(--danger-soft)] px-3 py-1.5 text-xs font-medium text-[var(--danger)]"
              >
                <Trash2 className="h-3.5 w-3.5" strokeWidth={1.75} />
                <span>{t.delete}</span>
              </button>
            )}
          </div>

          {/* 1. Multi-API Key Pool with Auto-Rotation */}
          <section className="space-y-3.5 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-4">
            <div className="flex items-start gap-2.5">
              <KeyRound className="mt-0.5 h-4 w-4 shrink-0 text-[var(--accent)]" strokeWidth={1.75} />
              <div className="min-w-0">
                <h4 className="text-sm font-semibold text-[var(--text-primary)]">
                  {t.apiKeysPoolTitle}
                </h4>
                <p className="mt-0.5 text-xs leading-relaxed text-[var(--text-secondary)]">
                  {t.apiKeysPoolDesc}
                </p>
              </div>
            </div>

            {/* Key List */}
            {selectedKeys.length === 0 ? (
              <div className="rounded-xl border border-dashed border-[var(--border-strong)] bg-[var(--bg-surface)] px-4 py-4 text-center text-xs text-[var(--text-muted)]">
                {t.noKeysYet}
              </div>
            ) : (
              <div className="space-y-2">
                {selectedKeys.map((keyItem) => {
                  const revealed = Boolean(revealedKeyIds[keyItem.id]);
                  const statusColor =
                    keyItem.status === 'active'
                      ? 'text-[var(--success)] bg-[var(--success-soft)] border-[var(--success)]/30'
                      : keyItem.status === 'rate_limited'
                        ? 'text-[var(--warning)] bg-[var(--warning-soft)] border-[var(--warning)]/30'
                        : 'text-[var(--danger)] bg-[var(--danger-soft)] border-[var(--danger)]/30';

                  return (
                    <div
                      key={keyItem.id}
                      className="flex flex-wrap items-center justify-between gap-2.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-3"
                    >
                      <div className="flex min-w-0 flex-1 items-center gap-3">
                        <button
                          type="button"
                          role="switch"
                          aria-checked={keyItem.enabled}
                          aria-label={`Toggle ${keyItem.label}`}
                          onClick={() =>
                            updateCurrentProvider((p) => ({
                              ...p,
                              apiKeys: normalizeProviderKeys(p).map((k) =>
                                k.id === keyItem.id ? { ...k, enabled: !k.enabled } : k
                              ),
                            }))
                          }
                          className={`relative inline-flex h-5 w-9 shrink-0 items-center rounded-full transition-colors ${
                            keyItem.enabled ? 'bg-[var(--accent-cta)]' : 'bg-[var(--border-strong)]'
                          }`}
                        >
                          <span
                            className={`inline-block h-3.5 w-3.5 transform rounded-full bg-white transition-transform ${
                              keyItem.enabled
                                ? 'translate-x-4.5 rtl:-translate-x-4.5'
                                : 'translate-x-0.5 rtl:-translate-x-0.5'
                            }`}
                          />
                        </button>

                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="truncate text-xs font-semibold text-[var(--text-primary)]">
                              {keyItem.label}
                            </span>
                            <span
                              className={`inline-flex items-center rounded-md border px-1.5 py-0.5 text-[10px] font-medium ${statusColor}`}
                            >
                              {t.keyStatusLabels[keyItem.status]}
                            </span>
                          </div>
                          <p
                            dir="ltr"
                            className="mt-0.5 truncate font-mono-tabular text-[11px] text-[var(--text-muted)] text-start"
                          >
                            {revealed ? keyItem.value : maskApiKey(keyItem.value)}
                          </p>
                        </div>
                      </div>

                      <div className="flex shrink-0 items-center gap-1">
                        {keyItem.status !== 'active' && (
                          <button
                            type="button"
                            onClick={() =>
                              handleKeyStatusChange(selectedProvider.id, keyItem.id, 'active')
                            }
                            title={t.resetKeyStatus}
                            aria-label={t.resetKeyStatus}
                            className="inline-flex h-8 items-center gap-1 rounded-lg border border-[var(--border-subtle)] px-2 text-[11px] text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)]"
                          >
                            <RotateCcw className="h-3 w-3" />
                            <span>{t.resetKeyStatus}</span>
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() =>
                            setRevealedKeyIds((prev) => ({
                              ...prev,
                              [keyItem.id]: !prev[keyItem.id],
                            }))
                          }
                          aria-label={revealed ? 'Hide API key' : 'Reveal API key'}
                          className="flex h-8 w-8 items-center justify-center rounded-lg text-[var(--text-muted)] hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)]"
                        >
                          {revealed ? (
                            <EyeOff className="h-3.5 w-3.5" strokeWidth={1.75} />
                          ) : (
                            <Eye className="h-3.5 w-3.5" strokeWidth={1.75} />
                          )}
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            updateCurrentProvider((p) => ({
                              ...p,
                              apiKeys: normalizeProviderKeys(p).filter((k) => k.id !== keyItem.id),
                            }))
                          }
                          aria-label={`${t.delete} ${keyItem.label}`}
                          className="flex h-8 w-8 items-center justify-center rounded-lg text-[var(--text-muted)] hover:bg-[var(--danger-soft)] hover:text-[var(--danger)]"
                        >
                          <Trash2 className="h-3.5 w-3.5" strokeWidth={1.75} />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            {/* Add New API Key Form (Zero RTL Icon Overlap: ps-4 pe-11) */}
            <form noValidate onSubmit={handleAddKey} className="grid grid-cols-1 gap-2 sm:grid-cols-12">
              <input
                type="text"
                dir={resolveComposerDir(newKeyLabel, language)}
                value={newKeyLabel}
                onChange={(e) => setNewKeyLabel(e.target.value)}
                placeholder={t.keyLabelPlaceholder}
                aria-label={t.keyLabelPlaceholder}
                className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3.5 py-2.5 text-start text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent)] focus:outline-none sm:col-span-4"
              />
              <div className="relative sm:col-span-5">
                <input
                  type={showNewKeyValue ? 'text' : 'password'}
                  dir={resolveComposerDir(newKeyValue, language)}
                  value={newKeyValue}
                  onChange={(e) => setNewKeyValue(e.target.value)}
                  placeholder={t.keyValuePlaceholder}
                  aria-label={t.keyValuePlaceholder}
                  autoComplete="off"
                  className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] py-2.5 pe-11 ps-4 text-start font-mono-tabular text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent)] focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => setShowNewKeyValue((v) => !v)}
                  aria-label={showNewKeyValue ? 'Hide key' : 'Show key'}
                  className="absolute end-2 top-1/2 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-lg text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                >
                  {showNewKeyValue ? (
                    <EyeOff className="h-3.5 w-3.5" strokeWidth={1.75} />
                  ) : (
                    <Eye className="h-3.5 w-3.5" strokeWidth={1.75} />
                  )}
                </button>
              </div>
              <button
                type="submit"
                disabled={!newKeyValue.trim()}
                className="inline-flex min-h-[38px] items-center justify-center gap-1.5 whitespace-nowrap rounded-xl bg-[var(--accent-cta)] px-3.5 text-xs font-medium text-[var(--accent-cta-fg)] hover:opacity-95 disabled:opacity-40 sm:col-span-3"
              >
                <Plus className="h-3.5 w-3.5" strokeWidth={2} />
                <span>{t.addKeyBtn}</span>
              </button>
            </form>
          </section>

          {/* 2. Connection Settings */}
          <section className="space-y-4 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-4">
            <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-medium text-[var(--text-primary)]">
                  {t.baseUrlLabel}
                </label>
                <input
                  type="text"
                  dir="ltr"
                  value={selectedProvider.baseUrl}
                  onChange={(e) =>
                    updateCurrentProvider((p) => ({ ...p, baseUrl: e.target.value }))
                  }
                  className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3.5 py-2 font-mono-tabular text-xs text-[var(--text-primary)] focus:border-[var(--accent)] focus:outline-none"
                />
                <p className="mt-1 text-[11px] text-[var(--text-muted)]">{t.baseUrlDesc}</p>
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-[var(--text-primary)]">
                  {t.modelsEndpointLabel}
                </label>
                <input
                  type="text"
                  dir="ltr"
                  value={selectedProvider.modelsEndpoint}
                  onChange={(e) =>
                    updateCurrentProvider((p) => ({ ...p, modelsEndpoint: e.target.value }))
                  }
                  className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3.5 py-2 font-mono-tabular text-xs text-[var(--text-primary)] focus:border-[var(--accent)] focus:outline-none"
                />
              </div>

              {selectedProvider.chatEndpoint !== undefined && <label className="text-xs">{fa ? 'مسیر سفارشی چت' : 'Custom chat path'}<input dir="ltr" maxLength={220} className="mt-1 block w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-2" value={selectedProvider.chatEndpoint} onChange={(e)=>updateCurrentProvider((p)=>({...p,chatEndpoint:e.target.value}))}/></label>}
              {selectedProvider.protocol === 'cloudflare-ai' && (
                <div className="sm:col-span-2">
                  <label className="mb-1 block text-xs font-medium text-[var(--text-primary)]">
                    {t.accountIdLabel}
                  </label>
                  <input
                    type="text"
                    dir="ltr"
                    value={selectedProvider.accountId ?? ''}
                    onChange={(e) =>
                      updateCurrentProvider((p) => ({ ...p, accountId: e.target.value }))
                    }
                    placeholder="e.g. 9f8a7b6c5d4e3f2a1b0c"
                    className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3.5 py-2 font-mono-tabular text-xs text-[var(--text-primary)] focus:border-[var(--accent)] focus:outline-none"
                  />
                </div>
              )}
            </div>

            {/* Custom Headers */}
            <div className="space-y-2 border-t border-[var(--border-subtle)] pt-3">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <span className="block text-xs font-medium text-[var(--text-primary)]">
                    {t.customHeadersLabel}
                  </span>
                  <span className="block text-[11px] text-[var(--text-muted)]">
                    {t.customHeadersDesc}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    updateCurrentProvider((p) => ({
                      ...p,
                      customHeaders: [...p.customHeaders, { key: '', value: '' }],
                    }))
                  }
                  className="inline-flex shrink-0 items-center gap-1 rounded-lg px-2 py-1 text-xs font-medium text-[var(--accent)] hover:bg-[var(--accent-soft)]"
                >
                  <Plus className="h-3.5 w-3.5" />
                  <span>{t.addHeader}</span>
                </button>
              </div>
              {selectedProvider.customHeaders.map((hdr, idx) => (
                <div key={idx} className="flex items-center gap-2">
                  <input
                    type="text"
                    dir="ltr"
                    value={hdr.key}
                    placeholder="Header-Name"
                    onChange={(e) =>
                      updateCurrentProvider((p) => ({
                        ...p,
                        customHeaders: p.customHeaders.map((item, i) =>
                          i === idx ? { ...item, key: e.target.value } : item
                        ),
                      }))
                    }
                    className="w-1/3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-1.5 font-mono-tabular text-xs text-[var(--text-primary)] focus:border-[var(--accent)] focus:outline-none"
                  />
                  <input
                    type="text"
                    dir="ltr"
                    value={hdr.value}
                    placeholder="Value"
                    onChange={(e) =>
                      updateCurrentProvider((p) => ({
                        ...p,
                        customHeaders: p.customHeaders.map((item, i) =>
                          i === idx ? { ...item, value: e.target.value } : item
                        ),
                      }))
                    }
                    className="flex-1 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-1.5 font-mono-tabular text-xs text-[var(--text-primary)] focus:border-[var(--accent)] focus:outline-none"
                  />
                  <button
                    type="button"
                    aria-label="Remove header"
                    onClick={() =>
                      updateCurrentProvider((p) => ({
                        ...p,
                        customHeaders: p.customHeaders.filter((_, i) => i !== idx),
                      }))
                    }
                    className="flex h-8 w-8 items-center justify-center rounded-lg text-[var(--text-muted)] hover:bg-[var(--danger-soft)] hover:text-[var(--danger)]"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))}
            </div>
          </section>

          {/* 3. Models Section (ZERO Hardcoded Models) */}
          <section className={`space-y-4 ${styles.modelSection}`} aria-labelledby="provider-models-heading">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h4 id="provider-models-heading" className="text-sm font-semibold text-[var(--text-primary)]">{fa ? 'مدل‌ها' : 'Models'}</h4>
              <LiveStatusButton
                status={importingModels ? 'importing' : testingAll ? 'syncing' : 'idle'}
                language={language}
              />
            </div>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => void handleImportModels()}
                  disabled={importingModels}
                  className="inline-flex min-h-[38px] items-center gap-1.5 whitespace-nowrap rounded-xl bg-[var(--accent-cta)] px-4 py-1.5 text-xs font-medium text-[var(--accent-cta-fg)] hover:opacity-95 disabled:opacity-50"
                >
                  {importingModels ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <RefreshCw className="h-3.5 w-3.5" strokeWidth={1.75} />
                  )}
                  <span>{importingModels ? t.importingModels : t.importModels}</span>
                </button>

                <button
                  type="button"
                  ref={modelEntryRef}
                  onClick={openModelEditor}
                  className="inline-flex min-h-[38px] items-center gap-1.5 whitespace-nowrap rounded-xl border border-[var(--border-strong)] bg-[var(--bg-canvas)] px-3.5 py-1.5 text-xs font-medium text-[var(--text-primary)] hover:bg-[var(--bg-elevated)]"
                >
                  <Plus className="h-3.5 w-3.5" strokeWidth={1.75} />
                  <span>{t.addCustomModel}</span>
                </button>

                {selectedProvider.models.length > 0 && (
                  <button
                    type="button"
                    onClick={() => void handleTestAllModels()}
                    disabled={testingAll}
                    className="inline-flex min-h-[38px] items-center gap-1.5 whitespace-nowrap rounded-xl border border-[var(--border-strong)] bg-[var(--bg-canvas)] px-3.5 py-1.5 text-xs font-medium text-[var(--text-primary)] hover:bg-[var(--bg-elevated)] disabled:opacity-50"
                  >
                    {testingAll ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <Play className="h-3.5 w-3.5" strokeWidth={1.75} />
                    )}
                    <span>{testingAll ? t.testingAll : t.testAll}</span>
                  </button>
                )}
              </div>

              {selectedProvider.models.length > 3 && (
                <div className="relative min-w-[200px] flex-1 sm:max-w-[240px]">
                  <Search
                    className="pointer-events-none absolute start-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[var(--text-muted)]"
                    strokeWidth={1.75}
                  />
                  <input
                    type="text"
                    dir={resolveComposerDir(modelFilter, language)}
                    value={modelFilter}
                    onChange={(e) => setModelFilter(e.target.value)}
                    placeholder={t.filterModelsPlaceholder}
                    aria-label={t.filterModelsPlaceholder}
                    className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] py-2 pe-3 ps-9 text-start text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent)] focus:outline-none"
                  />
                </div>
              )}
            </div>

            {modelEditor?.mode === 'new' && (
              <ModelEditor
                key="new"
                language={language}
                providerDefaults={{
                  vision: selectedProvider.supportsVisionDefault,
                  pdf: selectedProvider.supportsPdfDefault,
                }}
                onCancel={closeModelEditor}
                onSave={handleSaveModel}
              />
            )}

            {/* Empty State OR Per-Provider Bulk Controls + Model List */}
            {selectedProvider.models.length === 0 ? (
              <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-[var(--border-strong)] bg-[var(--bg-canvas)]/50 px-6 py-10 text-center">
                <Server className="mb-3 h-7 w-7 text-[var(--text-muted)]" strokeWidth={1.6} />
                <p className="text-sm font-semibold text-[var(--text-primary)]">
                  {t.emptyModelsTitle}
                </p>
                <p className="mt-1.5 max-w-md text-xs leading-relaxed text-[var(--text-secondary)]">
                  {t.emptyModelsDesc}
                </p>
              </div>
            ) : (
              <>
                <div className="flex flex-wrap items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      updateCurrentProvider((p) => ({ ...p, models: enableAllModels(p.models) }));
                      onToast(t.bulkActionToast, 'success');
                    }}
                    className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-2.5 py-1 text-[11px] font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                  >
                    {t.bulkEnableAll}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      updateCurrentProvider((p) => ({ ...p, models: disableAllModels(p.models) }));
                      onToast(t.bulkActionToast, 'info');
                    }}
                    className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-2.5 py-1 text-[11px] font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                  >
                    {t.bulkDisableAll}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      updateCurrentProvider((p) => ({
                        ...p,
                        models: enableOnlyPassedModels(p.models),
                      }));
                      onToast(t.bulkActionToast, 'success');
                    }}
                    className="rounded-lg border border-[var(--success)]/30 bg-[var(--success-soft)] px-2.5 py-1 text-[11px] font-medium text-[var(--success)]"
                  >
                    {t.bulkEnablePassed}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      updateCurrentProvider((p) => ({
                        ...p,
                        models: disableFailedModels(p.models),
                      }));
                      onToast(t.bulkActionToast, 'info');
                    }}
                    className="rounded-lg border border-[var(--danger)]/30 bg-[var(--danger-soft)] px-2.5 py-1 text-[11px] font-medium text-[var(--danger)]"
                  >
                    {t.bulkDisableFailed}
                  </button>
                </div>

                {filteredModels.length === 0 ? (
                  <p className="py-3 text-sm text-[var(--text-secondary)]" role="status">{fa ? 'مدلی با این جست‌وجو پیدا نشد.' : 'No models match this search.'}</p>
                ) : (
                  <div className="overflow-x-auto rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)]/70 p-2 sm:p-3">
                    <table className={styles.modelTable} aria-labelledby="provider-models-heading" role="table">
                      <thead role="rowgroup">
                        <tr role="row">
                          {columnLabels.map((label, index) => <th key={label} scope="col" role="columnheader" className={[
                            styles.idCol, styles.nameCol, `${styles.tokenCol} ${styles.number}`, `${styles.tokenCol} ${styles.number}`, styles.effortCol, styles.acceptsCol, styles.actionsCol,
                          ][index]}>{label}</th>)}
                        </tr>
                      </thead>
                      <tbody role="rowgroup">
                        {filteredModels.map((model) => (
                          <React.Fragment key={model.id}>
                            <tr role="row" className="transition-colors hover:bg-[var(--bg-surface)]/70">
                              {[
                                <bdi key="id" className="font-mono-tabular text-[11px] font-semibold text-[var(--accent)]">{model.id}</bdi>,
                                <bdi key="name" className="font-semibold text-[var(--text-primary)]">{model.name}</bdi>,
                                <span key="ctx" dir="ltr" className="font-mono-tabular text-[11px] text-[var(--text-secondary)]">{model.contextLength?.toLocaleString(language) ?? '—'}</span>,
                                <span key="out" dir="ltr" className="font-mono-tabular text-[11px] text-[var(--text-secondary)]">{model.maxOutputTokens?.toLocaleString(language) ?? '—'}</span>,
                                <div key="efforts" className="flex flex-wrap gap-1">
                                  {model.reasoningEfforts && model.reasoningEfforts.length > 0 ? (
                                    model.reasoningEfforts.slice(0, 4).map((e) => (
                                      <span key={e} className="rounded-md border border-violet-500/30 bg-violet-500/10 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-violet-300">
                                        {e}
                                      </span>
                                    ))
                                  ) : (
                                    <span className="text-[11px] text-[var(--text-muted)]">—</span>
                                  )}
                                  {model.reasoningEfforts && model.reasoningEfforts.length > 4 && (
                                    <span className="font-mono text-[10px] text-[var(--text-muted)]">+{model.reasoningEfforts.length - 4}</span>
                                  )}
                                </div>,
                                <div key="accepts" className="flex flex-wrap gap-1">
                                  <span className="rounded-md bg-[var(--bg-elevated)] px-1.5 py-0.5 text-[10px] font-semibold text-[var(--text-secondary)]">
                                    {fa ? 'متن' : 'Text'}
                                  </span>
                                  {model.capabilities.vision && (
                                    <span className="rounded-md border border-sky-500/30 bg-sky-500/10 px-1.5 py-0.5 text-[10px] font-semibold text-sky-400">
                                      {fa ? 'تصویر' : 'Vision'}
                                    </span>
                                  )}
                                  {model.capabilities.pdf && (
                                    <span className="rounded-md border border-emerald-500/30 bg-emerald-500/10 px-1.5 py-0.5 text-[10px] font-semibold text-emerald-400">
                                      PDF
                                    </span>
                                  )}
                                </div>,
                              ].map((item, index) => (
                                <td key={columnLabels[index]} role="cell" className={index === 2 || index === 3 ? styles.number : undefined}>
                                  <span className={styles.mobileLabel} aria-hidden="true">{columnLabels[index]}</span>{item}
                                </td>
                              ))}
                              <td role="cell">
                                <div className={styles.rowActions}>
                                <button
                                  type="button"
                                  role="switch"
                                  aria-checked={model.enabled}
                                  aria-label={fa ? `فعال‌بودن ${model.name}` : `Enable ${model.name}`}
                                  onClick={() => updateCurrentProvider((provider) => ({ ...provider, models: provider.models.map((item) => item.id === model.id ? { ...item, enabled: !item.enabled } : item) }))}
                                  className="grid min-h-7 min-w-9 place-items-center rounded-lg"
                                >
                                  <span className={`inline-flex h-5 w-9 items-center rounded-full px-0.5 ${model.enabled ? 'justify-end bg-[var(--accent-cta)]' : 'justify-start bg-[var(--border-strong)]'}`} aria-hidden="true">
                                    <span className="h-3.5 w-3.5 rounded-full bg-white" />
                                  </span>
                                </button>
                                <button
                                  type="button"
                                  ref={modelEditor?.mode === 'edit' && modelEditor.id === model.id ? editButtonRef : undefined}
                                  aria-expanded={modelEditor?.mode === 'edit' && modelEditor.id === model.id}
                                  onClick={() => setModelEditor({ mode: 'edit', id: model.id })}
                                  aria-label={`${t.edit} ${model.name}`}
                                  title={t.edit}
                                  className="flex h-7 w-7 items-center justify-center rounded-lg text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)]"
                                >
                                  <Pencil className="h-3.5 w-3.5" strokeWidth={1.75} aria-hidden="true" />
                                </button>
                              {model.testStatus === 'passed' && (
                                <span className="inline-flex items-center gap-1 font-mono-tabular text-[11px] font-medium text-[var(--success)]">
                                  <CheckCircle2 className="h-3.5 w-3.5" strokeWidth={1.75} />
                                  <span>{model.latencyMs ? `${model.latencyMs} ms` : t.statusPassed}</span>
                                </span>
                              )}
                              {model.testStatus === 'failed' && (
                                <button
                                  type="button"
                                  onClick={() =>
                                    setExpandedModelErrorId(
                                      expandedModelErrorId === model.id ? null : model.id
                                    )
                                  }
                                  className="inline-flex items-center gap-1 font-mono-tabular text-[11px] font-medium text-[var(--danger)] hover:underline"
                                >
                                  <XCircle className="h-3.5 w-3.5" strokeWidth={1.75} />
                                  <span>{model.lastErrorCode || t.statusFailed}</span>
                                </button>
                              )}
                              {model.testStatus === 'testing' && (
                                <span className="inline-flex items-center gap-1 text-[11px] text-[var(--warning)]">
                                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                                  <span>{t.statusTesting}</span>
                                </span>
                              )}
                              {model.testStatus === 'untested' && (
                                <span className="text-[11px] text-[var(--text-muted)]">
                                  {t.statusUntested}
                                </span>
                              )}

                              <button
                                type="button"
                                onClick={() => void handleTestModel(model)}
                                disabled={testingAll || model.testStatus === 'testing'}
                                className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-1 text-[11px] font-medium text-[var(--text-primary)] hover:border-[var(--border-strong)] disabled:opacity-40"
                              >
                                {t.testModel}
                              </button>

                              <button
                                type="button"
                                onClick={() =>
                                  updateCurrentProvider((p) => ({
                                    ...p,
                                    models: p.models.filter((m) => m.id !== model.id),
                                  }))
                                }
                                aria-label={`${t.delete} ${model.name}`}
                                className="flex h-7 w-7 items-center justify-center rounded-lg text-[var(--text-muted)] hover:bg-[var(--danger-soft)] hover:text-[var(--danger)]"
                              >
                                <Trash2 className="h-3.5 w-3.5" strokeWidth={1.75} />
                              </button>
                              </div>
                            </td>
                          </tr>
                          {modelEditor?.mode === 'edit' && modelEditor.id === model.id && (
                            <tr role="row"><td role="cell" colSpan={columnLabels.length}>
                              <ModelEditor
                                key={model.id}
                                language={language}
                                model={model}
                                providerDefaults={{
                                  vision: selectedProvider.supportsVisionDefault,
                                  pdf: selectedProvider.supportsPdfDefault,
                                }}
                                onCancel={closeModelEditor}
                                onSave={handleSaveModel}
                              />
                            </td></tr>
                          )}
                          {expandedModelErrorId === model.id && model.lastError && (
                            <tr role="row"><td role="cell" colSpan={columnLabels.length}>
                              <p className="rounded-xl border border-[var(--danger)]/25 bg-[var(--danger-soft)] px-3 py-2 text-xs text-[var(--text-primary)]" dir="auto">{model.lastError}</p>
                            </td></tr>
                          )}
                        </React.Fragment>
                      ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </>
            )}
          </section>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
