'use client';

import React, { useMemo, useState, type FormEvent } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Eye,
  EyeOff,
  Loader2,
  Plus,
  RefreshCw,
  Search,
  Sparkles,
  Trash2,
  Zap,
} from 'lucide-react';
import { createBuiltInProviders } from '@/lib/providers-registry';
import { fetchProviderModels, testSingleModel } from '@/lib/api-router';
import { ProviderLogo } from '@/components/ProviderLogo';
import type { Language, ModelConfig, ProviderConfig } from '@/lib/types';

export interface AdminManagedAssignment {
  id: string;
  uid: string;
  name: string;
  endpoint: string;
  model: string;
}

interface AdminManagedProviderGridProps {
  uid: string;
  language: Language;
  assigned: AdminManagedAssignment[];
  busy: boolean;
  onAssign: (payload: {
    uid: string;
    name: string;
    endpoint: string;
    model: string;
    secret: string;
  }) => Promise<boolean>;
  onRemove: (assignment: AdminManagedAssignment) => void;
}

function buildAdminChatEndpoint(provider: ProviderConfig, baseUrl: string, accountId?: string): string {
  let clean = baseUrl.trim().replace(/\/+$/, '');
  if (provider.protocol === 'cloudflare-ai' && accountId?.trim()) {
    clean = clean.replace('{accountId}', encodeURIComponent(accountId.trim()));
  }
  if (provider.id === 'google-gemini') {
    if (clean.includes('/chat/completions')) return clean;
    return 'https://generativelanguage.googleapis.com/v1beta/openai/chat/completions';
  }
  if (clean.endsWith('/chat/completions') || clean.endsWith('/messages')) {
    return clean;
  }
  return `${clean}/chat/completions`;
}

export function AdminManagedProviderGrid({
  uid,
  language,
  assigned,
  busy,
  onAssign,
  onRemove,
}: AdminManagedProviderGridProps) {
  const fa = language === 'fa';
  const catalog = useMemo(() => createBuiltInProviders(), []);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [isCustomMode, setIsCustomMode] = useState(false);

  const selectedProvider = useMemo(
    () => catalog.find((p) => p.id === selectedId) ?? null,
    [catalog, selectedId],
  );

  // Per-provider draft state
  const [serviceName, setServiceName] = useState('');
  const [baseUrl, setBaseUrl] = useState('');
  const [accountId, setAccountId] = useState('');
  const [apiKey, setApiKey] = useState('');
  const [showKey, setShowKey] = useState(false);
  const [customModelId, setCustomModelId] = useState('');
  const [modelSearch, setModelSearch] = useState('');
  const [importedModels, setImportedModels] = useState<ModelConfig[]>([]);
  const [fetching, setFetching] = useState(false);
  const [testingId, setTestingId] = useState<string | null>(null);
  const [testResults, setTestResults] = useState<
    Record<string, { ok: boolean; latencyMs?: number; error?: string }>
  >({});
  const [localError, setLocalError] = useState('');
  const [localStatus, setLocalStatus] = useState('');

  const openProvider = (provider: ProviderConfig) => {
    setSelectedId(provider.id);
    setIsCustomMode(false);
    setServiceName(provider.name);
    setBaseUrl(provider.baseUrl);
    setAccountId(provider.accountId || '');
    setApiKey('');
    setCustomModelId('');
    setModelSearch('');
    setImportedModels([]);
    setTestResults({});
    setLocalError('');
    setLocalStatus('');
  };

  const openCustom = () => {
    setSelectedId(null);
    setIsCustomMode(true);
    setServiceName('');
    setBaseUrl('https://api.example.com/v1');
    setAccountId('');
    setApiKey('');
    setCustomModelId('');
    setModelSearch('');
    setImportedModels([]);
    setTestResults({});
    setLocalError('');
    setLocalStatus('');
  };

  const activeConfig: ProviderConfig | null = useMemo(() => {
    if (isCustomMode) {
      return {
        id: 'custom-admin',
        name: serviceName || 'Custom Provider',
        shortMark: 'CS',
        protocol: 'openai-compatible',
        baseUrl: baseUrl.trim(),
        modelsEndpoint: '/models',
        chatEndpoint: '/chat/completions',
        apiKey: apiKey.trim(),
        apiKeys: [],
        customHeaders: [],
        useCorsProxy: true,
        isCustom: true,
        supportsVisionDefault: true,
        supportsPdfDefault: false,
        models: importedModels,
      };
    }
    if (!selectedProvider) return null;
    return {
      ...selectedProvider,
      baseUrl: baseUrl.trim() || selectedProvider.baseUrl,
      accountId: accountId.trim() || undefined,
      apiKey: apiKey.trim(),
      useCorsProxy: selectedProvider.protocol !== 'ollama',
      models: importedModels,
    };
  }, [isCustomMode, selectedProvider, serviceName, baseUrl, accountId, apiKey, importedModels]);

  const handleImportModels = async () => {
    if (!activeConfig) return;
    if (!apiKey.trim() && activeConfig.protocol !== 'ollama') {
      setLocalError(fa ? 'ابتدا کلید API را وارد کن.' : 'Enter an API key first.');
      return;
    }
    setFetching(true);
    setLocalError('');
    setLocalStatus('');
    try {
      const res = await fetchProviderModels(activeConfig);
      if (!res.ok) {
        setLocalError(res.error.rawMessage || (fa ? 'دریافت فهرست مدل‌ها ناموفق بود.' : 'Failed to import models.'));
        return;
      }
      const mapped: ModelConfig[] = res.models.map((m) => ({
        id: m.id,
        name: m.name,
        providerId: activeConfig.id,
        enabled: true,
        contextLength: m.contextLength,
        maxOutputTokens: m.maxOutputTokens,
        reasoningEfforts: m.reasoningEfforts,
        capabilities: {
          vision: m.capabilities?.vision ?? activeConfig.supportsVisionDefault,
          pdf: m.capabilities?.pdf ?? activeConfig.supportsPdfDefault,
          reasoning: m.capabilities?.reasoning ?? false,
        },
        testStatus: 'untested',
      }));
      setImportedModels(mapped);
      setLocalStatus(
        fa
          ? `${mapped.length.toLocaleString('fa-IR')} مدل با موفقیت دریافت شد.`
          : `Imported ${mapped.length} models successfully.`,
      );
    } catch (err) {
      setLocalError(
        err instanceof Error
          ? err.message
          : fa
            ? 'دریافت فهرست مدل‌ها ناموفق بود.'
            : 'Failed to import models.',
      );
    } finally {
      setFetching(false);
    }
  };

  const handleTestModel = async (modelId: string) => {
    if (!activeConfig) return;
    if (!apiKey.trim()) {
      setLocalError(fa ? 'برای تست اتصال، کلید API را وارد کن.' : 'Enter API key to test.');
      return;
    }
    setTestingId(modelId);
    setLocalError('');
    try {
      const targetModel: ModelConfig =
        importedModels.find((m) => m.id === modelId) ?? {
          id: modelId,
          name: modelId,
          providerId: activeConfig.id,
          enabled: true,
          capabilities: {
            vision: activeConfig.supportsVisionDefault,
            pdf: activeConfig.supportsPdfDefault,
            reasoning: false,
          },
          testStatus: 'testing',
        };
      const result = await testSingleModel(activeConfig, targetModel);
      setTestResults((prev) => ({
        ...prev,
        [modelId]: {
          ok: result.passed,
          latencyMs: result.latencyMs,
          error: result.error?.rawMessage,
        },
      }));
    } finally {
      setTestingId(null);
    }
  };

  const handleAssignModel = async (modelId: string) => {
    if (!activeConfig) return;
    const cleanKey = apiKey.trim();
    const cleanName = (serviceName || activeConfig.name).trim();
    const endpoint = buildAdminChatEndpoint(activeConfig, baseUrl || activeConfig.baseUrl, accountId);

    if (!cleanName) {
      setLocalError(fa ? 'نام سرویس را وارد کن.' : 'Provider service name is required.');
      return;
    }
    if (!endpoint.startsWith('https://')) {
      setLocalError(fa ? 'نشانی سرویس باید با https:// آغاز شود.' : 'Endpoint URL must use HTTPS.');
      return;
    }
    if (!modelId.trim()) {
      setLocalError(fa ? 'شناسه مدل را وارد یا انتخاب کن.' : 'Select or enter a model ID.');
      return;
    }
    if (!cleanKey) {
      setLocalError(fa ? 'کلید API برای ذخیره نزد سرور الزامی است.' : 'API key secret is required.');
      return;
    }

    setLocalError('');
    const ok = await onAssign({
      uid,
      name: cleanName,
      endpoint,
      model: modelId.trim(),
      secret: cleanKey,
    });
    if (ok) {
      setLocalStatus(
        fa ? `مدل «${modelId.trim()}» به کاربر اختصاص داده شد.` : `Assigned ${modelId.trim()} cleanly.`,
      );
    }
  };

  const handleCustomSubmit = (e: FormEvent) => {
    e.preventDefault();
    void handleAssignModel(customModelId);
  };

  const filteredModels = useMemo(() => {
    const q = modelSearch.trim().toLowerCase();
    if (!q) return importedModels;
    return importedModels.filter(
      (m) => m.id.toLowerCase().includes(q) || m.name.toLowerCase().includes(q),
    );
  }, [importedModels, modelSearch]);

  const matchingAssigned = useMemo(() => {
    if (isCustomMode) return assigned;
    if (!selectedProvider) return assigned;
    const hostHint = (() => {
      try {
        return new URL(selectedProvider.baseUrl).hostname.toLowerCase();
      } catch {
        return '';
      }
    })();
    return assigned.filter((a) => {
      const lowerName = a.name.toLowerCase();
      const lowerEnd = a.endpoint.toLowerCase();
      return (
        lowerName.includes(selectedProvider.name.split(' ')[0].toLowerCase()) ||
        (hostHint && lowerEnd.includes(hostHint))
      );
    });
  }, [assigned, selectedProvider, isCustomMode]);

  const countForProvider = (provider: ProviderConfig) => {
    let host = '';
    try {
      host = new URL(provider.baseUrl).hostname.toLowerCase();
    } catch {
      host = '';
    }
    return assigned.filter(
      (a) =>
        a.name.toLowerCase().includes(provider.name.split(' ')[0].toLowerCase()) ||
        (host && a.endpoint.toLowerCase().includes(host)),
    ).length;
  };

  // Grid View (15 built-in providers + Custom)
  if (!selectedProvider && !isCustomMode) {
    const ArrowDir = fa ? ChevronLeft : ChevronRight;
    return (
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-sm font-bold text-[var(--text-primary)]">
              {fa ? 'سرویس‌های اختصاصی کاربر (ارائه‌دهندگان و کلیدها)' : 'Assigned Providers & APIs'}
            </h3>
            <p className="mt-0.5 text-[11px] text-[var(--text-muted)]">
              {fa
                ? 'کارت هر ارائه‌دهنده را انتخاب کن، کلید سرور را وارد کن و مدل‌های واقعی را ایمپورت و اختصاص بده.'
                : 'Pick a provider card to enter a server key, import models, and assign to this user.'}
            </p>
          </div>
          <button
            type="button"
            onClick={openCustom}
            className="inline-flex h-8 items-center gap-1.5 rounded-xl border border-[var(--accent)]/40 bg-[var(--accent-soft)] px-3 text-[11px] font-bold text-[var(--accent)] transition hover:border-[var(--accent)]"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>{fa ? 'سرویس دلخواه' : 'Custom API'}</span>
          </button>
        </div>

        {/* Currently Active Managed Models Summary */}
        {assigned.length > 0 && (
          <div className="space-y-1.5">
            {assigned.map((prov) => (
              <div
                key={prov.id}
                className="flex items-center justify-between gap-2 rounded-xl border border-emerald-500/30 bg-emerald-500/8 px-3 py-2 text-xs"
              >
                <div className="min-w-0">
                  <p className="truncate font-bold text-[var(--text-primary)]">{prov.name}</p>
                  <p dir="ltr" className="truncate font-mono text-[11px] text-emerald-400">
                    {prov.model}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => onRemove(prov)}
                  aria-label={`Remove ${prov.model}`}
                  className="shrink-0 rounded-lg p-1.5 text-rose-400 transition hover:bg-rose-500/15"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            ))}
          </div>
        )}

        {/* Exact Dark 15+ Provider Cards Grid */}
        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
          {catalog.map((provider) => {
            const count = countForProvider(provider);
            return (
              <button
                key={provider.id}
                type="button"
                onClick={() => openProvider(provider)}
                className={`group flex flex-col justify-between gap-3 rounded-2xl border p-3.5 text-start transition-all ${
                  count > 0
                    ? 'border-[var(--accent)]/50 bg-[var(--bg-surface)] shadow-[0_0_20px_var(--accent-glow)]/20'
                    : 'border-[var(--border-subtle)] bg-[var(--bg-surface)]/90 hover:border-[var(--border-strong)] hover:bg-[var(--bg-surface)]'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex min-w-0 items-center gap-2.5">
                    <ProviderLogo
                      providerId={provider.id}
                      name={provider.name}
                      size={20}
                      frameClassName="h-9 w-9 shrink-0 rounded-xl bg-[var(--bg-canvas)] border border-[var(--border-subtle)]"
                    />
                    <div className="min-w-0">
                      <p className="truncate text-xs font-extrabold text-[var(--text-primary)]">
                        {provider.name}
                      </p>
                      <p dir="ltr" className="truncate font-mono text-[10px] text-[var(--text-muted)]">
                        {provider.protocol}
                      </p>
                    </div>
                  </div>
                  <ArrowDir className="h-4 w-4 shrink-0 text-[var(--text-muted)] transition-transform group-hover:translate-x-0.5 rtl:group-hover:-translate-x-0.5" />
                </div>

                <div className="flex items-center justify-between border-t border-[var(--border-subtle)]/70 pt-2 text-[10px]">
                  <span
                    className={`inline-flex items-center gap-1 font-semibold ${
                      count > 0 ? 'text-emerald-400' : 'text-[var(--text-muted)]'
                    }`}
                  >
                    <span
                      className={`h-1.5 w-1.5 rounded-full ${
                        count > 0 ? 'bg-emerald-400' : 'bg-[var(--text-muted)]/50'
                      }`}
                    />
                    {count > 0
                      ? fa
                        ? 'اختصاص‌یافته'
                        : 'Assigned'
                      : fa
                        ? 'تنظیم‌نشده'
                        : 'Not assigned'}
                  </span>
                  <span className="font-mono text-[var(--text-secondary)]">
                    {fa ? `${count.toLocaleString('fa-IR')} مدل فعال` : `${count} models`}
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      </div>
    );
  }

  // Detail View for Selected Provider / Custom API
  const BackIcon = fa ? ArrowRight : ArrowLeft;
  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={() => {
            setSelectedId(null);
            setIsCustomMode(false);
          }}
          className="inline-flex h-8 items-center gap-1.5 rounded-xl border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3 text-xs font-semibold text-[var(--text-primary)] hover:bg-[var(--bg-elevated)]"
        >
          <BackIcon className="h-3.5 w-3.5" />
          <span>{fa ? 'بازگشت به ارائه‌دهندگان' : 'Back to Providers'}</span>
        </button>

        {selectedProvider && (
          <div className="flex items-center gap-2">
            <ProviderLogo
              providerId={selectedProvider.id}
              name={selectedProvider.name}
              size={18}
              frameClassName="h-7 w-7 rounded-lg bg-[var(--bg-surface)]"
            />
            <span className="text-xs font-extrabold text-[var(--text-primary)]">
              {selectedProvider.name}
            </span>
          </div>
        )}
      </div>

      {localError && (
        <div className="rounded-xl border border-rose-500/40 bg-rose-500/10 px-3 py-2 text-xs font-medium text-rose-400">
          {localError}
        </div>
      )}
      {localStatus && (
        <div className="flex items-center gap-2 rounded-xl border border-emerald-500/40 bg-emerald-500/10 px-3 py-2 text-xs font-medium text-emerald-400">
          <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
          <span>{localStatus}</span>
        </div>
      )}

      {/* Existing Assigned Models for this Provider */}
      {matchingAssigned.length > 0 && (
        <div className="space-y-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)]/70 p-3">
          <p className="text-[11px] font-bold text-[var(--text-secondary)]">
            {fa ? 'مدل‌های فعال اختصاص‌یافته روی این سرویس:' : 'Active assigned models:'}
          </p>
          {matchingAssigned.map((prov) => (
            <div
              key={prov.id}
              className="flex items-center justify-between gap-2 rounded-lg border border-emerald-500/25 bg-emerald-500/8 px-2.5 py-1.5"
            >
              <span dir="ltr" className="truncate font-mono text-[11px] font-bold text-emerald-300">
                {prov.model}
              </span>
              <button
                type="button"
                onClick={() => onRemove(prov)}
                className="rounded p-1 text-rose-400 hover:bg-rose-500/15"
                aria-label={`Remove ${prov.model}`}
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </div>
          ))}
        </div>
      )}

      {/* Dark Connection & Server Secret Box */}
      <div className="space-y-3 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4">
        <div className="grid gap-3 sm:grid-cols-2">
          <label className="grid gap-1 text-[11px] font-semibold text-[var(--text-secondary)]">
            <span>{fa ? 'نام نمایشی سرویس' : 'Display Label'}</span>
            <input
              type="text"
              value={serviceName}
              onChange={(e) => setServiceName(e.target.value)}
              placeholder={fa ? 'مثلاً Gemini Plus' : 'Service Label'}
              className="h-9 w-full rounded-xl border border-[var(--border-strong)] bg-[var(--bg-canvas)] px-3 text-xs text-[var(--text-primary)] outline-none [color-scheme:dark] focus:border-[var(--accent)]"
            />
          </label>

          <label className="grid gap-1 text-[11px] font-semibold text-[var(--text-secondary)]">
            <span>{fa ? 'نشانی پایه API (HTTPS)' : 'API Base URL (HTTPS)'}</span>
            <input
              dir="ltr"
              type="text"
              value={baseUrl}
              onChange={(e) => setBaseUrl(e.target.value)}
              placeholder="https://api.example.com/v1"
              className="h-9 w-full rounded-xl border border-[var(--border-strong)] bg-[var(--bg-canvas)] px-3 text-left font-mono text-xs text-[var(--text-primary)] outline-none [color-scheme:dark] focus:border-[var(--accent)]"
            />
          </label>
        </div>

        {selectedProvider?.protocol === 'cloudflare-ai' && (
          <label className="grid gap-1 text-[11px] font-semibold text-[var(--text-secondary)]">
            <span>{fa ? 'شناسه اکانت کلادفلر (Account ID)' : 'Cloudflare Account ID'}</span>
            <input
              dir="ltr"
              type="text"
              value={accountId}
              onChange={(e) => setAccountId(e.target.value)}
              placeholder="e.g. 8f59437c5f387ae..."
              className="h-9 w-full rounded-xl border border-[var(--border-strong)] bg-[var(--bg-canvas)] px-3 text-left font-mono text-xs text-[var(--text-primary)] outline-none [color-scheme:dark] focus:border-[var(--accent)]"
            />
          </label>
        )}

        <div className="space-y-1">
          <span className="block text-[11px] font-semibold text-[var(--text-secondary)]">
            {fa ? 'کلید API (محرمانه نزد سرور)' : 'API Key Secret (Encrypted on Server)'}
          </span>
          <div className="flex flex-wrap gap-2">
            <div className="relative min-w-[200px] flex-1">
              <input
                dir="ltr"
                type={showKey ? 'text' : 'password'}
                autoComplete="new-password"
                value={apiKey}
                onChange={(e) => setApiKey(e.target.value)}
                placeholder="sk-..."
                className="h-9 w-full rounded-xl border border-[var(--border-strong)] bg-[var(--bg-canvas)] pl-3 pr-9 text-left font-mono text-xs text-[var(--text-primary)] outline-none [color-scheme:dark] focus:border-[var(--accent)]"
              />
              <button
                type="button"
                onClick={() => setShowKey((v) => !v)}
                aria-label="Toggle API key"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[var(--text-muted)] hover:text-[var(--text-primary)]"
              >
                {showKey ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
              </button>
            </div>
            <button
              type="button"
              disabled={fetching || !apiKey.trim()}
              onClick={() => void handleImportModels()}
              className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-[var(--accent)]/45 bg-[var(--accent-soft)] px-3 text-xs font-bold text-[var(--accent)] transition hover:bg-[var(--accent)] hover:text-[var(--accent-cta-fg)] disabled:opacity-45"
            >
              {fetching ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <RefreshCw className="h-3.5 w-3.5" />
              )}
              <span>{fa ? 'دریافت مدل‌ها' : 'Import Models'}</span>
            </button>
          </div>
        </div>

        {/* Manual / Direct Model Assignment Form */}
        <form noValidate onSubmit={handleCustomSubmit} className="flex flex-wrap gap-2 pt-1">
          <input
            dir="ltr"
            type="text"
            value={customModelId}
            onChange={(e) => setCustomModelId(e.target.value)}
            placeholder={fa ? 'شناسه مدل دلخواه (مثلاً gpt-4o یا gemini-2.5-flash)' : 'Custom model ID...'}
            className="h-9 min-w-[180px] flex-1 rounded-xl border border-[var(--border-strong)] bg-[var(--bg-canvas)] px-3 text-left font-mono text-xs text-[var(--text-primary)] outline-none [color-scheme:dark] focus:border-[var(--accent)]"
          />
          <button
            type="button"
            disabled={testingId !== null || !customModelId.trim() || !apiKey.trim()}
            onClick={() => void handleTestModel(customModelId)}
            className="inline-flex h-9 items-center gap-1 rounded-xl border border-[var(--border-strong)] bg-[var(--bg-canvas)] px-3 text-xs font-semibold text-[var(--text-secondary)] hover:text-[var(--text-primary)] disabled:opacity-40"
          >
            {testingId === customModelId ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <Zap className="h-3.5 w-3.5 text-amber-400" />
            )}
            <span>{fa ? 'تست' : 'Test'}</span>
          </button>
          <button
            type="submit"
            disabled={busy || !customModelId.trim() || !apiKey.trim()}
            className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-[var(--accent-cta)] px-3.5 text-xs font-bold text-[var(--accent-cta-fg)] transition hover:opacity-95 disabled:opacity-45"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>{fa ? 'اختصاص به کاربر' : 'Assign'}</span>
          </button>
        </form>
      </div>

      {/* Imported Models Browser */}
      {importedModels.length > 0 && (
        <div className="space-y-2.5 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4">
          <div className="relative">
            <Search className="pointer-events-none absolute start-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[var(--text-muted)]" />
            <input
              type="search"
              value={modelSearch}
              onChange={(e) => setModelSearch(e.target.value)}
              placeholder={fa ? 'جستجو در مدل‌های دریافتی…' : 'Filter imported models…'}
              className="h-8 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] pe-3 ps-8 text-xs text-[var(--text-primary)] outline-none [color-scheme:dark] focus:border-[var(--accent)]"
            />
          </div>

          <div className="darsai-scroll max-h-56 space-y-1.5 overflow-y-auto pe-1">
            {filteredModels.map((mod) => {
              const isAlready = assigned.some((a) => a.model === mod.id);
              const tRes = testResults[mod.id];
              return (
                <div
                  key={mod.id}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)]/80 px-3 py-2"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5">
                      <span dir="ltr" className="truncate font-mono text-[11px] font-bold text-[var(--text-primary)]">
                        {mod.id}
                      </span>
                      {mod.capabilities.reasoning && (
                        <Sparkles className="h-3 w-3 shrink-0 text-violet-400" />
                      )}
                    </div>
                    {tRes && (
                      <p
                        dir="ltr"
                        className={`mt-0.5 font-mono text-[10px] ${
                          tRes.ok ? 'text-emerald-400' : 'text-rose-400'
                        }`}
                      >
                        {tRes.ok ? `OK · ${tRes.latencyMs ?? 0}ms` : tRes.error || 'Failed'}
                      </p>
                    )}
                  </div>

                  <div className="flex shrink-0 items-center gap-1.5">
                    <button
                      type="button"
                      disabled={testingId === mod.id}
                      onClick={() => void handleTestModel(mod.id)}
                      className="inline-flex h-7 items-center gap-1 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2 text-[10px] font-semibold text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                    >
                      {testingId === mod.id ? (
                        <Loader2 className="h-3 w-3 animate-spin" />
                      ) : (
                        <Zap className="h-3 w-3 text-amber-400" />
                      )}
                      <span>{fa ? 'تست' : 'Test'}</span>
                    </button>
                    <button
                      type="button"
                      disabled={busy || isAlready}
                      onClick={() => void handleAssignModel(mod.id)}
                      className={`inline-flex h-7 items-center gap-1 rounded-lg px-2.5 text-[10px] font-bold transition ${
                        isAlready
                          ? 'border border-emerald-500/40 bg-emerald-500/15 text-emerald-400'
                          : 'bg-[var(--accent-cta)] text-[var(--accent-cta-fg)] hover:opacity-95'
                      }`}
                    >
                      {isAlready ? <Check className="h-3 w-3" /> : <Plus className="h-3 w-3" />}
                      <span>{isAlready ? (fa ? 'فعال' : 'Active') : fa ? 'اختصاص' : 'Assign'}</span>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
