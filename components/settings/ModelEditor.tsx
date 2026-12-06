'use client';

import { useId, useState, type FormEvent } from 'react';
import { motion } from 'motion/react';
import {
  Brain,
  Check,
  FileText,
  Image as ImageIcon,
  Layers,
  Sparkles,
  Type,
  Wand2,
} from 'lucide-react';
import { getTranslations } from '@/lib/i18n';
import { inferModelSpecs } from '@/lib/providers-registry';
import { REASONING_EFFORTS, type Language, type ModelConfig, type ReasoningEffort } from '@/lib/types';
import { cn, resolveComposerDir } from '@/lib/utils';
import { createModelDraft, type ModelDraft, type saveModelDraft } from './model-editor';
import styles from './provider-settings.module.css';

type DraftError = NonNullable<ReturnType<typeof saveModelDraft>['error']>;

const NO_SPINNER =
  '[appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none';

export function modelColumnLabels(language: Language) {
  return language === 'fa'
    ? ['شناسه مدل', 'نام نمایشی', 'پنجرهٔ زمینه', 'حداکثر خروجی', 'سطح استدلال', 'ورودی‌های مجاز', 'آزمون و عملیات']
    : ['Model ID', 'Display name', 'Context window', 'Max output', 'Efforts', 'Accepts', 'Test and actions'];
}

export function modelInputLabel(model: ModelConfig, language: Language) {
  return [
    language === 'fa' ? 'متن' : 'Text',
    model.capabilities.vision && (language === 'fa' ? 'تصویر' : 'Images'),
    model.capabilities.pdf && 'PDF',
  ]
    .filter(Boolean)
    .join(language === 'fa' ? '، ' : ', ');
}

interface Props {
  language: Language;
  model?: ModelConfig;
  providerDefaults?: { vision: boolean; pdf: boolean };
  onCancel: () => void;
  onSave: (draft: ModelDraft) => DraftError | undefined;
}

const EFFORT_LABELS: Record<ReasoningEffort, { fa: string; en: string }> = {
  none: { fa: 'خاموش (none)', en: 'none' },
  minimal: { fa: 'حداقلی (minimal)', en: 'minimal' },
  low: { fa: 'کم (low)', en: 'low' },
  medium: { fa: 'متوسط (medium)', en: 'medium' },
  high: { fa: 'زیاد (high)', en: 'high' },
  xhigh: { fa: 'بسیار زیاد (xhigh)', en: 'xhigh' },
  max: { fa: 'حداکثر (max)', en: 'max' },
};

export function ModelEditor({
  language,
  model,
  providerDefaults = { vision: false, pdf: false },
  onCancel,
  onSave,
}: Props) {
  const t = getTranslations(language);
  const fa = language === 'fa';
  const headingId = useId();
  const [idLabel, nameLabel, contextLabel, outputLabel, effortsLabel, acceptsLabel] = modelColumnLabels(language);

  // When creating a brand-new manual model, default-enable standard options cleanly
  const [draft, setDraft] = useState<ModelDraft>(() => {
    if (model) return createModelDraft(model);
    return {
      id: '',
      name: '',
      contextLength: '128000',
      maxOutputTokens: '8192',
      efforts: ['none', 'low', 'medium', 'high'],
      vision: true,
      pdf: providerDefaults.pdf,
    };
  });

  const [touched, setTouched] = useState<Set<keyof ModelDraft>>(() => new Set());
  const [autoMatched, setAutoMatched] = useState<boolean>(false);
  const [error, setError] = useState<DraftError>();

  const tokenLabel = fa ? 'مثلاً 128000' : 'e.g. 128000';
  const errors: Record<DraftError, string> = {
    id: fa ? 'شناسهٔ مدل را وارد کن.' : 'Enter the model ID.',
    duplicate: fa ? 'این شناسه در همین ارائه‌دهنده ثبت شده است.' : 'This provider already has a model with that ID.',
    context: fa ? 'پنجرهٔ زمینه باید عدد صحیح مثبت باشد.' : 'Enter a positive whole number for context window.',
    output: fa ? 'حداکثر خروجی باید عدد صحیح مثبت باشد.' : 'Enter a positive whole number for max output.',
    limit: fa ? 'حداکثر خروجی نمی‌تواند از پنجرهٔ زمینه بیشتر باشد.' : 'Max output cannot exceed the context window.',
    missing: fa ? 'این مدل دیگر موجود نیست. فرم را ببند و دوباره مدل را انتخاب کن.' : 'That model no longer exists. Close the editor and select a model again.',
    testing: fa ? 'پس از پایان آزمون می‌توانی شناسه را تغییر بدهی.' : 'Wait for the test to finish before changing the model ID.',
  };

  function applySpecsForId(idValue: string, forceAll = false) {
    const trimmed = idValue.trim();
    if (!trimmed) {
      setAutoMatched(false);
      return;
    }
    const specs = inferModelSpecs(trimmed, providerDefaults);
    setAutoMatched(specs.recognized);

    setDraft((prev) => {
      const next = { ...prev };
      if (forceAll || !touched.has('contextLength')) {
        next.contextLength = specs.contextLength
          ? String(specs.contextLength)
          : !model
            ? '128000'
            : prev.contextLength;
      }
      if (forceAll || !touched.has('maxOutputTokens')) {
        next.maxOutputTokens = specs.maxOutputTokens
          ? String(specs.maxOutputTokens)
          : !model
            ? '8192'
            : prev.maxOutputTokens;
      }
      if (forceAll || !touched.has('vision')) {
        next.vision = specs.recognized ? specs.vision : true;
      }
      if (forceAll || !touched.has('pdf')) {
        next.pdf = specs.recognized ? specs.pdf : providerDefaults.pdf;
      }
      if (forceAll || !touched.has('efforts')) {
        next.efforts =
          specs.reasoningEfforts.length > 0
            ? specs.reasoningEfforts
            : specs.recognized
              ? []
              : ['none', 'low', 'medium', 'high'];
      }
      return next;
    });
  }

  function setField<K extends keyof ModelDraft>(key: K, value: ModelDraft[K]) {
    setTouched((prev) => {
      const next = new Set(prev);
      next.add(key);
      return next;
    });
    setDraft((previous) => ({ ...previous, [key]: value }));
    setError(undefined);
  }

  function handleIdChange(nextId: string) {
    setDraft((previous) => ({ ...previous, id: nextId }));
    setError(undefined);
    if (!model) {
      applySpecsForId(nextId, false);
    }
  }

  function toggleEffort(effort: ReasoningEffort) {
    const exists = draft.efforts.includes(effort);
    setField(
      'efforts',
      exists ? draft.efforts.filter((item) => item !== effort) : [...draft.efforts, effort]
    );
  }

  function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(onSave(draft));
  }

  return (
    <motion.form
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.2 }}
      className={cn(
        styles.form,
        'rounded-2xl border border-[var(--border-strong)] bg-[var(--bg-canvas)]/95 p-4 shadow-[0_12px_36px_rgba(0,0,0,0.16)] sm:p-5'
      )}
      onSubmit={save}
      aria-labelledby={headingId}
    >
      {/* Header Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-subtle)] pb-3">
        <div className="flex items-center gap-2">
          <span className="flex h-7 w-7 items-center justify-center rounded-xl bg-[var(--accent-soft)] text-[var(--accent)]">
            <Layers className="h-3.5 w-3.5" />
          </span>
          <div>
            <h5 id={headingId} className="text-sm font-bold text-[var(--text-primary)]">
              {model ? (fa ? 'ویرایش مشخصات مدل' : 'Edit Model Capabilities') : t.customModelFormTitle}
            </h5>
            {autoMatched && (
              <p className="inline-flex items-center gap-1 text-[11px] font-medium text-emerald-400">
                <Sparkles className="h-3 w-3" />
                <span>
                  {fa
                    ? 'مشخصات و قابلیت‌های مدل به‌صورت خودکار تشخیص داده شدند'
                    : 'Capabilities auto-detected from model family'}
                </span>
              </p>
            )}
          </div>
        </div>

        <button
          type="button"
          onClick={() => applySpecsForId(draft.id, true)}
          disabled={!draft.id.trim()}
          className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--accent)]/35 bg-[var(--accent-soft)] px-3 py-1.5 text-[11px] font-bold text-[var(--accent)] transition-all hover:border-[var(--accent)] disabled:opacity-40"
        >
          <Wand2 className="h-3 w-3" />
          <span>{fa ? 'تشخیص خودکار' : 'Auto-detect'}</span>
        </button>
      </div>

      {/* Inputs Grid — No Ugly Native Spinners */}
      <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
        <label className="flex flex-col gap-1.5">
          <span className="text-xs font-semibold text-[var(--text-secondary)]">{idLabel}</span>
          <input
            className="min-h-10 w-full rounded-xl border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3 font-mono-tabular text-xs text-[var(--text-primary)] transition-colors placeholder:text-[var(--text-muted)] focus:border-[var(--accent)] focus:outline-none"
            required
            autoFocus
            dir="ltr"
            autoCapitalize="none"
            spellCheck={false}
            placeholder="e.g. gemini-2.5-flash"
            value={draft.id}
            aria-invalid={error === 'id' || error === 'duplicate'}
            onChange={(event) => handleIdChange(event.target.value)}
          />
        </label>

        <label className="flex flex-col gap-1.5">
          <span className="text-xs font-semibold text-[var(--text-secondary)]">{nameLabel}</span>
          <input
            className="min-h-10 w-full rounded-xl border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3 text-xs text-[var(--text-primary)] transition-colors placeholder:text-[var(--text-muted)] focus:border-[var(--accent)] focus:outline-none"
            dir={resolveComposerDir(draft.name, language)}
            placeholder={draft.id || (fa ? 'نام نمایشی مدل' : 'Display Name')}
            value={draft.name}
            onChange={(event) => setField('name', event.target.value)}
          />
        </label>

        <label className="flex flex-col gap-1.5">
          <span className="flex items-center justify-between text-xs font-semibold text-[var(--text-secondary)]">
            <span>{contextLabel}</span>
            <span className="font-mono text-[10px] text-[var(--text-muted)]">Tokens</span>
          </span>
          <input
            className={cn(
              'min-h-10 w-full rounded-xl border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3 text-end font-mono-tabular text-xs text-[var(--text-primary)] transition-colors placeholder:text-[var(--text-muted)] focus:border-[var(--accent)] focus:outline-none',
              NO_SPINNER
            )}
            type="number"
            min={1}
            step={1}
            inputMode="numeric"
            dir="ltr"
            placeholder={tokenLabel}
            value={draft.contextLength}
            aria-invalid={error === 'context'}
            onChange={(event) => setField('contextLength', event.target.value)}
          />
        </label>

        <label className="flex flex-col gap-1.5">
          <span className="flex items-center justify-between text-xs font-semibold text-[var(--text-secondary)]">
            <span>{outputLabel}</span>
            <span className="font-mono text-[10px] text-[var(--text-muted)]">Tokens</span>
          </span>
          <input
            className={cn(
              'min-h-10 w-full rounded-xl border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3 text-end font-mono-tabular text-xs text-[var(--text-primary)] transition-colors placeholder:text-[var(--text-muted)] focus:border-[var(--accent)] focus:outline-none',
              NO_SPINNER
            )}
            type="number"
            min={1}
            step={1}
            inputMode="numeric"
            dir="ltr"
            placeholder={fa ? 'مثلاً 8192' : 'e.g. 8192'}
            value={draft.maxOutputTokens}
            aria-invalid={error === 'output' || error === 'limit'}
            onChange={(event) => setField('maxOutputTokens', event.target.value)}
          />
        </label>
      </div>

      {/* Reasoning Effort Toggle Chips (ZERO Checkboxes) */}
      <div className="space-y-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)]/60 p-3.5">
        <div className="flex items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[var(--text-primary)]">
            <Brain className="h-3.5 w-3.5 text-[var(--accent)]" />
            <span>{effortsLabel}</span>
          </span>
          <button
            type="button"
            onClick={() =>
              setField(
                'efforts',
                draft.efforts.length === REASONING_EFFORTS.length ? [] : [...REASONING_EFFORTS]
              )
            }
            className="text-[11px] font-semibold text-[var(--accent)] hover:underline"
          >
            {draft.efforts.length === REASONING_EFFORTS.length
              ? fa
                ? 'پاک‌کردن همه'
                : 'Clear all'
              : fa
                ? 'انتخاب همه'
                : 'Select all'}
          </button>
        </div>

        <div className="flex flex-wrap gap-1.5" role="group" aria-label={effortsLabel}>
          {REASONING_EFFORTS.map((effort) => {
            const active = draft.efforts.includes(effort);
            return (
              <motion.button
                key={effort}
                type="button"
                whileTap={{ scale: 0.95 }}
                onClick={() => toggleEffort(effort)}
                aria-pressed={active}
                className={cn(
                  'inline-flex min-h-[32px] cursor-pointer items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold transition-all duration-200',
                  active
                    ? 'border-violet-500/70 bg-gradient-to-r from-indigo-500/20 to-violet-500/20 text-[var(--text-primary)] shadow-[0_0_16px_rgba(124,92,255,0.22)]'
                    : 'border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-[var(--text-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]'
                )}
              >
                {active && <Check className="h-3 w-3 text-violet-400" strokeWidth={2.5} />}
                <bdi>{fa ? EFFORT_LABELS[effort].fa : EFFORT_LABELS[effort].en}</bdi>
              </motion.button>
            );
          })}
        </div>
        <p className="text-[11px] leading-relaxed text-[var(--text-muted)]">
          {fa
            ? 'سطوح استدلالی که این مدل پشتیبانی می‌کند را با کلیک روی هر چیپ فعال یا غیرفعال کن.'
            : 'Click chips to toggle reasoning effort levels supported by this model.'}
        </p>
      </div>

      {/* Allowed Inputs Toggle Chips (ZERO Checkboxes) */}
      <div className="space-y-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)]/60 p-3.5">
        <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[var(--text-primary)]">
          <Sparkles className="h-3.5 w-3.5 text-[var(--accent)]" />
          <span>{acceptsLabel}</span>
        </span>
        <div className="flex flex-wrap gap-2" role="group" aria-label={acceptsLabel}>
          <span className="inline-flex min-h-[34px] items-center gap-1.5 rounded-full border border-emerald-500/40 bg-emerald-500/12 px-3.5 py-1 text-xs font-semibold text-emerald-400">
            <Type className="h-3.5 w-3.5" />
            <span>{fa ? 'متن (همیشه فعال)' : 'Text (Always On)'}</span>
          </span>

          <motion.button
            type="button"
            whileTap={{ scale: 0.95 }}
            aria-pressed={draft.vision}
            onClick={() => setField('vision', !draft.vision)}
            className={cn(
              'inline-flex min-h-[34px] cursor-pointer items-center gap-1.5 rounded-full border px-3.5 py-1 text-xs font-semibold transition-all duration-200',
              draft.vision
                ? 'border-violet-500/70 bg-gradient-to-r from-indigo-500/20 to-violet-500/20 text-[var(--text-primary)] shadow-[0_0_16px_rgba(124,92,255,0.22)]'
                : 'border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-[var(--text-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]'
            )}
          >
            <ImageIcon className={cn('h-3.5 w-3.5', draft.vision ? 'text-violet-400' : 'text-[var(--text-muted)]')} />
            <span>{fa ? 'تصویر (Vision)' : 'Images (Vision)'}</span>
            {draft.vision && <Check className="h-3 w-3 text-violet-400" strokeWidth={2.5} />}
          </motion.button>

          <motion.button
            type="button"
            whileTap={{ scale: 0.95 }}
            aria-pressed={draft.pdf}
            onClick={() => setField('pdf', !draft.pdf)}
            className={cn(
              'inline-flex min-h-[34px] cursor-pointer items-center gap-1.5 rounded-full border px-3.5 py-1 text-xs font-semibold transition-all duration-200',
              draft.pdf
                ? 'border-violet-500/70 bg-gradient-to-r from-indigo-500/20 to-violet-500/20 text-[var(--text-primary)] shadow-[0_0_16px_rgba(124,92,255,0.22)]'
                : 'border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-[var(--text-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]'
            )}
          >
            <FileText className={cn('h-3.5 w-3.5', draft.pdf ? 'text-violet-400' : 'text-[var(--text-muted)]')} />
            <span>PDF</span>
            {draft.pdf && <Check className="h-3 w-3 text-violet-400" strokeWidth={2.5} />}
          </motion.button>
        </div>
      </div>

      {error && (
        <p className="rounded-xl border border-rose-500/35 bg-rose-500/10 px-3 py-2 text-xs font-medium text-rose-400" role="alert">
          {errors[error]}
        </p>
      )}

      <div className="flex items-center justify-end gap-2 border-t border-[var(--border-subtle)] pt-3">
        <button
          type="button"
          onClick={onCancel}
          className="min-h-9 rounded-xl border border-[var(--border-strong)] bg-[var(--bg-surface)] px-4 text-xs font-semibold text-[var(--text-secondary)] transition-colors hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)]"
        >
          {t.cancel}
        </button>
        <button
          type="submit"
          className="min-h-9 rounded-xl bg-[var(--accent-cta)] px-5 text-xs font-bold text-[var(--accent-cta-fg)] shadow-sm transition-opacity hover:opacity-95"
        >
          {model ? t.save : t.addModelBtn}
        </button>
      </div>
    </motion.form>
  );
}
