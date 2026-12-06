'use client';

import { useEffect, useState } from 'react';
import {
  AlertTriangle,
  Check,
  ChevronDown,
  ChevronUp,
  Copy,
  KeyRound,
  Layers,
  Plus,
  RefreshCw,
  ShieldAlert,
  Terminal,
  WifiOff,
  Wrench,
} from 'lucide-react';
import type { AppErrorDetails, Language } from '@/lib/types';
import { getErrorPresentation } from '@/lib/error-classifier';
import { getTranslations } from '@/lib/i18n';
import { AiLoader } from '@/components/ui/ai-loader';

interface ErrorCardProps {
  error: AppErrorDetails;
  language: Language;
  isRetrying?: boolean;
  onEditProviderKey?: (providerId?: string) => void;
  onEnableCorsProxy?: (providerId?: string) => void;
  onSwitchModel?: () => void;
  onOpenCombos?: () => void;
  onRetry?: () => void;
  onStartNewChat?: () => void;
  onManageStorage?: () => void;
  onTestProvider?: (providerId?: string) => void;
}

export function ErrorCard({
  error,
  language,
  isRetrying = false,
  onEditProviderKey,
  onEnableCorsProxy,
  onSwitchModel,
  onOpenCombos,
  onRetry,
  onStartNewChat,
  onManageStorage,
  onTestProvider,
}: ErrorCardProps) {
  const t = getTranslations(language);
  const pres = getErrorPresentation(error, language);
  const [showTech, setShowTech] = useState(false);
  const [showOllamaGuide, setShowOllamaGuide] = useState(false);
  const [copied, setCopied] = useState(false);
  const [countdown, setCountdown] = useState(error.retryAfterSeconds ?? 0);

  useEffect(() => {
    if (countdown <= 0) return;
    const timer = setInterval(() => {
      setCountdown((prev) => (prev > 1 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(timer);
  }, [countdown]);

  if (isRetrying) {
    return (
      <div
        role="status"
        data-slot="error-state"
        className="my-2 flex items-center gap-2.5 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-4 py-3 text-xs text-[var(--text-secondary)]"
      >
        <RefreshCw className="h-3.5 w-3.5 animate-spin text-[var(--accent)]" strokeWidth={1.85} />
        <AiLoader
          variant="shimmer-text"
          text={language === 'fa' ? 'در حال تلاش مجدد…' : 'Retrying…'}
          className="text-xs"
        />
      </div>
    );
  }

  const toneBorder =
    pres.tone === 'danger'
      ? 'border-[var(--danger)]/30 bg-[var(--danger-soft)]'
      : pres.tone === 'warning'
        ? 'border-[var(--warning)]/30 bg-[var(--warning-soft)]'
        : 'border-[var(--border-strong)] bg-[var(--bg-elevated)]';

  const toneText =
    pres.tone === 'danger'
      ? 'text-[var(--danger)]'
      : pres.tone === 'warning'
        ? 'text-[var(--warning)]'
        : 'text-[var(--text-primary)]';

  const Icon =
    error.kind === 'offline'
      ? WifiOff
      : error.kind === 'invalid_key'
        ? KeyRound
        : error.kind === 'cors'
          ? ShieldAlert
          : AlertTriangle;

  const isOllama =
    error.providerId === 'ollama' ||
    (error.baseUrl && (error.baseUrl.includes('localhost') || error.baseUrl.includes('11434')));

  const technicalJson = JSON.stringify(
    {
      kind: error.kind,
      provider: error.providerName ?? error.providerId,
      modelId: error.modelId,
      statusCode: error.statusCode,
      latencyMs: error.latencyMs,
      baseUrl: error.baseUrl,
      message: error.rawMessage,
      raw: error.rawJson?.slice(0, 1200),
    },
    null,
    2
  );

  const handleCopyError = async () => {
    try {
      await navigator.clipboard.writeText(technicalJson);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Ignore clipboard failure
    }
  };

  return (
    <div
      data-slot="error-state"
      className={`my-2 rounded-2xl border p-4 transition-colors ${toneBorder}`}
    >
      <div className="flex items-start gap-3">
        <div className={`mt-0.5 shrink-0 ${toneText}`}>
          <Icon className="h-5 w-5" strokeWidth={1.75} aria-hidden="true" />
        </div>
        <div className="min-w-0 flex-1 space-y-2.5">
          <div role="alert">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h4 className="text-sm font-semibold text-[var(--text-primary)]">{pres.title}</h4>
            <span className={`font-mono-tabular text-xs font-medium ${toneText}`}>
              {pres.codeLabel}
              {error.latencyMs ? ` · ${error.latencyMs} ms` : ''}
            </span>
          </div>

          <p className="text-xs leading-relaxed text-[var(--text-secondary)]">
            {pres.description}
          </p>
          </div>

          {/* Recovery Action Bar */}
          <div className="flex flex-wrap items-center gap-2 pt-1">
            {(error.kind === 'invalid_key' || error.kind === 'no_model_selected') && onEditProviderKey && (
              <button
                type="button"
                onClick={() => onEditProviderKey(error.providerId)}
                className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg bg-[var(--accent-cta)] px-3 py-1.5 text-xs font-medium text-[var(--accent-cta-fg)] transition-opacity hover:opacity-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]"
              >
                <KeyRound className="h-3.5 w-3.5" strokeWidth={1.75} />
                {t.editProviderKey}
              </button>
            )}

            {error.kind === 'cors' && isOllama && (
              <button
                type="button"
                onClick={() => setShowOllamaGuide((v) => !v)}
                className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3 py-1.5 text-xs font-medium text-[var(--text-primary)] hover:bg-[var(--bg-elevated)]"
              >
                <Terminal className="h-3.5 w-3.5" strokeWidth={1.75} />
                {t.showOllamaFix}
              </button>
            )}

            {error.kind === 'cors' && !isOllama && onEnableCorsProxy && (
              <button
                type="button"
                onClick={() => onEnableCorsProxy(error.providerId)}
                className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg bg-[var(--accent-cta)] px-3 py-1.5 text-xs font-medium text-[var(--accent-cta-fg)] hover:opacity-95"
              >
                <ShieldAlert className="h-3.5 w-3.5" strokeWidth={1.75} />
                {language === 'fa' ? 'فعال‌سازی پروکسی CORS' : 'Enable CORS Proxy'}
              </button>
            )}

            {(error.kind === 'timeout' || error.kind === 'stream_interrupted' || error.kind === 'offline') && (
              <span className="w-full text-[11px] leading-relaxed text-[var(--text-secondary)]">
                {language === 'fa'
                  ? error.kind === 'offline'
                     ? 'اتصال وای‌فای یا داده را بررسی کن، بعد دوباره پیام را بفرست.'
                     : 'اگر این خطا تکرار شد، یک مدل سریع‌تر انتخاب کن یا، اگر مدل اجازه می‌دهد، میزان تفکر را کم کن.'
                  : error.kind === 'offline'
                     ? 'Check your Wi-Fi or mobile data, then send the message again.'
                     : 'If this keeps happening, try a faster model or lower its reasoning effort if supported.'}
              </span>
            )}

            {error.kind === 'not_found' && onTestProvider && (
              <button
                type="button"
                onClick={() => onTestProvider(error.providerId)}
                className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg bg-[var(--accent-cta)] px-3 py-1.5 text-xs font-medium text-[var(--accent-cta-fg)] hover:opacity-95"
              >
                <Wrench className="h-3.5 w-3.5" strokeWidth={1.75} />
                {t.testProvider}
              </button>
            )}

            {(error.kind === 'quota' || error.kind === 'rate_limit' || error.kind === 'server_outage') &&
              onSwitchModel && (
                <button
                  type="button"
                  onClick={onSwitchModel}
                  className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3 py-1.5 text-xs font-medium text-[var(--text-primary)] hover:bg-[var(--bg-elevated)]"
                >
                  {t.switchModel}
                </button>
              )}

            {(error.kind === 'quota' || error.kind === 'rate_limit') && onOpenCombos && (
              <button
                type="button"
                onClick={onOpenCombos}
                className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3 py-1.5 text-xs font-medium text-[var(--text-primary)] hover:bg-[var(--bg-elevated)]"
              >
                <Layers className="h-3.5 w-3.5" strokeWidth={1.75} />
                {t.activateCombo}
              </button>
            )}

            {error.kind === 'payload_too_large' && onStartNewChat && (
              <button
                type="button"
                onClick={onStartNewChat}
                className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg bg-[var(--accent-cta)] px-3 py-1.5 text-xs font-medium text-[var(--accent-cta-fg)] hover:opacity-95"
              >
                <Plus className="h-3.5 w-3.5" strokeWidth={1.75} />
                {t.startNewChat}
              </button>
            )}

            {error.kind === 'storage_error' && onManageStorage && (
              <button
                type="button"
                onClick={onManageStorage}
                className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg bg-[var(--accent-cta)] px-3 py-1.5 text-xs font-medium text-[var(--accent-cta-fg)] hover:opacity-95"
              >
                {t.manageStorage}
              </button>
            )}

            {onRetry && error.kind !== 'offline' && error.kind !== 'no_model_selected' && (
              <button
                type="button"
                onClick={onRetry}
                disabled={countdown > 0}
                className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3 py-1.5 text-xs font-medium text-[var(--text-primary)] hover:bg-[var(--bg-elevated)] disabled:opacity-60"
              >
                <RefreshCw className="h-3.5 w-3.5" strokeWidth={1.75} />
                {countdown > 0 ? t.retryInSeconds(countdown) : t.retryNow}
              </button>
            )}

            <button
              type="button"
              onClick={() => setShowTech((v) => !v)}
              aria-expanded={showTech}
              className="inline-flex items-center gap-1 whitespace-nowrap rounded-lg px-2.5 py-1.5 text-xs font-medium text-[var(--text-secondary)] hover:bg-[var(--bg-surface)]/70 hover:text-[var(--text-primary)]"
            >
              {t.technicalDetails}
              {showTech ? (
                <ChevronUp className="h-3.5 w-3.5" strokeWidth={1.75} />
              ) : (
                <ChevronDown className="h-3.5 w-3.5" strokeWidth={1.75} />
              )}
            </button>
          </div>

          {showOllamaGuide && (
            <div className="mt-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-3 text-xs space-y-2">
              <p className="font-semibold text-[var(--text-primary)]">{t.ollamaGuideTitle}</p>
              <p className="text-[var(--text-secondary)]">{t.ollamaGuideBody}</p>
              <pre
                dir="ltr"
                className="darsai-scroll overflow-x-auto rounded-lg bg-[var(--bg-canvas)] p-2.5 font-mono-tabular text-[11px] text-[var(--text-primary)] border border-[var(--border-subtle)]"
              >
{`# macOS / Linux
OLLAMA_ORIGINS="*" ollama serve

# Windows PowerShell
$env:OLLAMA_ORIGINS="*"; ollama serve`}
              </pre>
            </div>
          )}

          {showTech && (
            <div className="mt-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-3 space-y-2">
              <div className="flex items-center justify-between gap-2 text-xs text-[var(--text-secondary)]">
                <span className="font-mono-tabular">
                  {error.providerName || error.providerId || 'Provider'} · {error.modelId || '—'}
                </span>
                <button
                  type="button"
                  onClick={handleCopyError}
                  className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs font-medium text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)]"
                >
                  {copied ? (
                    <>
                      <Check className="h-3.5 w-3.5 text-[var(--success)]" strokeWidth={1.75} />
                      <span>{t.copied}</span>
                    </>
                  ) : (
                    <>
                      <Copy className="h-3.5 w-3.5" strokeWidth={1.75} />
                      <span>{t.copyError}</span>
                    </>
                  )}
                </button>
              </div>
              <pre
                dir="ltr"
                className="darsai-scroll max-h-48 overflow-auto rounded-lg bg-[var(--bg-canvas)] p-2.5 font-mono-tabular text-[11px] text-[var(--text-secondary)]"
              >
                {technicalJson}
              </pre>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
