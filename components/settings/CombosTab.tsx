'use client';

import { useMemo, useState } from 'react';
import { ArrowDown, ArrowUp, Layers, Trash2, X } from 'lucide-react';
import type { ActiveTarget, ComboStep, FallbackCombo, Language, ProviderConfig } from '@/lib/types';
import { getTranslations } from '@/lib/i18n';
import { reorderComboSteps } from '@/lib/model-operations';
import { resolveComposerDir } from '@/lib/utils';
import { ProviderLogo } from '../ProviderLogo';
import { SearchableCombobox } from '@/components/ui/animate-primitives';

interface CombosTabProps {
  language: Language;
  providers: ProviderConfig[];
  combos: FallbackCombo[];
  onSaveCombo: (combo: FallbackCombo) => void;
  onDeleteCombo: (comboId: string) => void;
  onSelectTarget: (target: ActiveTarget) => void;
  onCloseModal: () => void;
  onToast: (msg: string, tone?: 'info' | 'success' | 'warning' | 'danger') => void;
}

export function CombosTab({
  language,
  providers,
  combos,
  onSaveCombo,
  onDeleteCombo,
  onSelectTarget,
  onCloseModal,
  onToast,
}: CombosTabProps) {
  const t = getTranslations(language);
  const [comboName, setComboName] = useState('');
  const [comboSteps, setComboSteps] = useState<ComboStep[]>([]);
  const [selectedStepChoice, setSelectedStepChoice] = useState('');

  const allEnabledModelChoices = useMemo(() => {
    const out: Array<{ value: string; label: string; providerId: string; modelId: string }> = [];
    for (const p of providers) {
      for (const m of p.models) {
        if (m.enabled) {
          out.push({
            value: `${p.id}:::${m.id}`,
            label: `${p.name} — ${m.name}`,
            providerId: p.id,
            modelId: m.id,
          });
        }
      }
    }
    return out;
  }, [providers]);

  const handleSave = () => {
    const name = comboName.trim();
    if (!name || comboSteps.length === 0) return;
    const now = Date.now();
    onSaveCombo({
      id: `combo-${now}`,
      name,
      steps: comboSteps,
      createdAt: now,
      updatedAt: now,
    });
    setComboName('');
    setComboSteps([]);
    onToast(t.saveComboBtn, 'success');
  };

  return (
    <div className="space-y-6">
      <div>
        <h3 className="text-base font-semibold text-[var(--text-primary)]">{t.combosHeading}</h3>
        <p className="mt-1 text-xs leading-relaxed text-[var(--text-secondary)]">
          {t.combosSubtitle}
        </p>
      </div>

      {/* Create Combo Form */}
      <div className="space-y-4 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-4">
        <p className="text-sm font-semibold text-[var(--text-primary)]">{t.createComboTitle}</p>

        <input
          type="text"
          dir={resolveComposerDir(comboName, language)}
          value={comboName}
          onChange={(e) => setComboName(e.target.value)}
          placeholder={t.comboNamePlaceholder}
          aria-label={t.comboNamePlaceholder}
          className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3.5 py-2.5 text-start text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent)] focus:outline-none"
        />

        <div className="flex flex-col gap-2 sm:flex-row">
          <div className="flex-1">
            <SearchableCombobox
              dir={language === 'fa' ? 'rtl' : 'ltr'}
              value={selectedStepChoice}
              onValueChange={setSelectedStepChoice}
              placeholder={`${t.addStepLabel}...`}
              searchPlaceholder={language === 'fa' ? 'جستجوی مدل…' : 'Search enabled models…'}
              emptyLabel={language === 'fa' ? 'مدلی یافت نشد' : 'No models found'}
              ariaLabel={t.addStepLabel}
              items={allEnabledModelChoices.map((c) => ({
                value: c.value,
                label: c.label,
                icon: (
                  <ProviderLogo
                    providerId={c.providerId}
                    name={c.label}
                    size={16}
                    frameClassName="h-5 w-5 shrink-0 rounded-md"
                  />
                ),
              }))}
            />
          </div>
          <button
            type="button"
            disabled={!selectedStepChoice}
            onClick={() => {
              const found = allEnabledModelChoices.find((c) => c.value === selectedStepChoice);
              if (found) {
                setComboSteps((prev) => [
                  ...prev,
                  { providerId: found.providerId, modelId: found.modelId },
                ]);
                setSelectedStepChoice('');
              }
            }}
            className="min-h-[38px] whitespace-nowrap rounded-xl border border-[var(--border-strong)] bg-[var(--bg-surface)] px-4 text-xs font-medium text-[var(--text-primary)] hover:bg-[var(--bg-elevated)] disabled:opacity-40"
          >
            + {t.addStepLabel}
          </button>
        </div>

        {comboSteps.length > 0 && (
          <div className="space-y-1.5">
            {comboSteps.map((step, idx) => {
              const p = providers.find((item) => item.id === step.providerId);
              const m = p?.models.find((item) => item.id === step.modelId);
              return (
                <div
                  key={`${step.providerId}-${step.modelId}-${idx}`}
                  className="flex items-center justify-between gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2 text-xs"
                >
                  <div className="flex min-w-0 items-center gap-2.5">
                    <span className="font-mono-tabular font-semibold text-[var(--accent)]">
                      {idx + 1}.
                    </span>
                    <ProviderLogo
                      providerId={p?.id}
                      slug={p?.logoSlug}
                      fallbackSlug={p?.fallbackLogoSlug}
                      invertInDark={p?.invertLogoInDark}
                      name={p?.name ?? step.providerId}
                      size={16}
                      framed={false}
                    />
                    <span dir="ltr" className="truncate font-medium text-[var(--text-primary)]">
                      {p?.name} / {m?.name ?? step.modelId}
                    </span>
                  </div>
                  <div className="flex shrink-0 items-center gap-1">
                    <button
                      type="button"
                      disabled={idx === 0}
                      onClick={() => setComboSteps((prev) => reorderComboSteps(prev, idx, idx - 1))}
                      aria-label="Move step up"
                      className="flex h-7 w-7 items-center justify-center rounded-lg text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)] disabled:opacity-30"
                    >
                      <ArrowUp className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      disabled={idx === comboSteps.length - 1}
                      onClick={() => setComboSteps((prev) => reorderComboSteps(prev, idx, idx + 1))}
                      aria-label="Move step down"
                      className="flex h-7 w-7 items-center justify-center rounded-lg text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)] disabled:opacity-30"
                    >
                      <ArrowDown className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setComboSteps((prev) => prev.filter((_, i) => i !== idx))}
                      aria-label="Remove step"
                      className="flex h-7 w-7 items-center justify-center rounded-lg text-[var(--text-muted)] hover:text-[var(--danger)]"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        <button
          type="button"
          disabled={!comboName.trim() || comboSteps.length === 0}
          onClick={handleSave}
          className="inline-flex min-h-[38px] items-center gap-2 rounded-xl bg-[var(--accent-cta)] px-4 py-2 text-xs font-medium text-[var(--accent-cta-fg)] hover:opacity-95 disabled:opacity-40"
        >
          <Layers className="h-3.5 w-3.5" strokeWidth={1.75} />
          <span>{t.saveComboBtn}</span>
        </button>
      </div>

      {/* Existing Combos */}
      <div className="space-y-2.5">
        {combos.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-[var(--border-strong)] p-8 text-center text-xs text-[var(--text-muted)]">
            {t.noCombosYet}
          </div>
        ) : (
          combos.map((combo) => (
            <div
              key={combo.id}
              className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-4"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Layers className="h-4 w-4 text-[var(--accent)]" strokeWidth={1.75} />
                  <h4 className="text-sm font-semibold text-[var(--text-primary)]">{combo.name}</h4>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      onSelectTarget({ type: 'combo', comboId: combo.id });
                      onCloseModal();
                    }}
                    className="rounded-xl bg-[var(--accent-soft)] px-3 py-1.5 text-xs font-medium text-[var(--accent)] hover:opacity-90"
                  >
                    {t.activateComboBtn}
                  </button>
                  <button
                    type="button"
                    onClick={() => onDeleteCombo(combo.id)}
                    aria-label={`${t.delete} ${combo.name}`}
                    className="flex h-8 w-8 items-center justify-center rounded-lg text-[var(--text-muted)] hover:bg-[var(--danger-soft)] hover:text-[var(--danger)]"
                  >
                    <Trash2 className="h-3.5 w-3.5" strokeWidth={1.75} />
                  </button>
                </div>
              </div>
              <ol className="mt-3 space-y-1 text-xs text-[var(--text-secondary)]">
                {combo.steps.map((s, idx) => {
                  const p = providers.find((item) => item.id === s.providerId);
                  const m = p?.models.find((item) => item.id === s.modelId);
                  return (
                    <li key={`${s.providerId}-${s.modelId}-${idx}`} className="flex items-center gap-2">
                      <span className="font-mono-tabular text-[var(--text-muted)]">{idx + 1}.</span>
                      <ProviderLogo
                        providerId={p?.id}
                        slug={p?.logoSlug}
                        fallbackSlug={p?.fallbackLogoSlug}
                        invertInDark={p?.invertLogoInDark}
                        name={p?.name ?? s.providerId}
                        size={15}
                        framed={false}
                      />
                      <span dir="ltr" className="truncate">
                        {p?.name ?? s.providerId} · {m?.name ?? s.modelId}
                      </span>
                    </li>
                  );
                })}
              </ol>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
