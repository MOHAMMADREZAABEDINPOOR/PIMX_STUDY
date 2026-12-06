'use client';

import { useState } from 'react';
import { MessageSquarePlus, Sparkles } from 'lucide-react';
import type { AppSettings } from '@/lib/types';
import { AGENTS, AGENT_IDS, type AgentId } from '@/lib/agents';
import { DEFAULT_AVATARS, saveAvatarStyleMap } from '@/lib/avatars';
import { getTranslations } from '@/lib/i18n';
import { Slider, Switch } from '@/components/ui/animate-primitives';

interface BehaviorTabProps {
  settings: AppSettings;
  onUpdateSettings: (patch: Partial<AppSettings>) => void;
}

const TONES = [
  { id: 'standard' as const, fa: 'متعادل', en: 'Balanced' },
  { id: 'concise' as const, fa: 'فشرده و مستقیم', en: 'Concise' },
  { id: 'detailed' as const, fa: 'تشریحی عمیق', en: 'Deep Detail' },
  { id: 'socratic' as const, fa: 'سقراطی پرسش‌محور', en: 'Socratic Hints' },
];

function SwitchCard({
  label,
  description,
  checked,
  onChange,
}: {
  label: string;
  description: string;
  checked: boolean;
  onChange: (next: boolean) => void;
}) {
  return (
    <div className="flex items-start justify-between gap-4 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-4">
      <div className="min-w-0 space-y-1">
        <p className="text-sm font-medium text-[var(--text-primary)]">{label}</p>
        <p className="text-xs leading-relaxed text-[var(--text-secondary)]">{description}</p>
      </div>
      <Switch
        checked={checked}
        onCheckedChange={onChange}
        aria-label={label}
        className="mt-0.5"
      />
    </div>
  );
}

export function BehaviorTab({ settings, onUpdateSettings }: BehaviorTabProps) {
  const t = getTranslations(settings.language);
  const fa = settings.language === 'fa';
  const [toneAgent, setToneAgent] = useState<AgentId>('discrete');

  const currentTone = settings.agentCustomization?.[toneAgent]?.tone ?? 'standard';

  const setAgentTone = (tone: 'standard' | 'concise' | 'detailed' | 'socratic') => {
    const prev = settings.agentCustomization?.[toneAgent] ?? DEFAULT_AVATARS[toneAgent];
    const nextMap = {
      ...DEFAULT_AVATARS,
      ...settings.agentCustomization,
      [toneAgent]: { ...prev, tone },
    };
    saveAvatarStyleMap(nextMap);
    onUpdateSettings({ agentCustomization: nextMap });
  };

  const tempLabel =
    settings.temperature <= 0.3
      ? t.tempPrecise
      : settings.temperature <= 0.7
        ? t.tempBalanced
        : t.tempCreative;

  return (
    <div className="space-y-5">
      <div>
        <h3 className="text-base font-semibold text-[var(--text-primary)]">{t.behaviorHeading}</h3>
        <p className="mt-1 text-xs leading-relaxed text-[var(--text-secondary)]">
          {t.behaviorSubtitle}
        </p>
      </div>

      {/* Per-Agent Teaching Tone */}
      <div className="space-y-3 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Sparkles className="h-4 w-4 text-[var(--accent)]" />
            <p className="text-sm font-medium text-[var(--text-primary)]">
              {fa ? 'لحن اختصاصی پاسخ‌گویی دستیار' : 'Tutor Response Tone'}
            </p>
          </div>
          <div className="inline-flex rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-1">
            {AGENT_IDS.map((aid) => (
              <button
                key={aid}
                type="button"
                onClick={() => setToneAgent(aid)}
                className={`min-h-[30px] rounded-lg px-2.5 text-xs font-medium ${
                  toneAgent === aid
                    ? 'bg-[var(--accent-cta)] text-[var(--accent-cta-fg)]'
                    : 'text-[var(--text-secondary)]'
                }`}
              >
                {AGENTS[aid].name[settings.language]}
              </button>
            ))}
          </div>
        </div>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          {TONES.map((tone) => {
            const active = currentTone === tone.id;
            return (
              <button
                key={tone.id}
                type="button"
                onClick={() => setAgentTone(tone.id)}
                className={`min-h-[36px] rounded-xl border px-2.5 text-xs font-medium transition-colors ${
                  active
                    ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]'
                    : 'border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                {fa ? tone.fa : tone.en}
              </button>
            );
          })}
        </div>
      </div>

      {/* Custom System Persona Prompt Addendum */}
      <div className="space-y-2 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-4">
        <div className="flex items-center gap-2">
          <MessageSquarePlus className="h-4 w-4 text-[var(--accent)]" />
          <label htmlFor="custom-system-prompt" className="text-sm font-medium text-[var(--text-primary)]">
            {fa ? 'دستورالعمل اختصاصی چت‌بات (System Addendum)' : 'Custom Bot Persona Instructions'}
          </label>
        </div>
        <p className="text-xs leading-relaxed text-[var(--text-secondary)]">
          {fa
            ? 'قانون دلخواهی که می‌خواهی مدل همیشه رعایت کند بنویس (مثلاً: «همیشه آخر جواب ۲ تمرین تستی بده» یا «فقط با نماد کتاب روزن حل کن»).'
            : 'Persistent rule appended to your study assistant (e.g. "End answers with 1 quick practice check" or preferred notation).'}
        </p>
        <textarea
          id="custom-system-prompt"
          rows={3}
          maxLength={800}
          value={settings.customSystemPrompt ?? ''}
          onChange={(e) => onUpdateSettings({ customSystemPrompt: e.target.value })}
          placeholder={fa ? 'قوانین شخصی مطالعهٔ خودت را اینجا بنویس…' : 'Enter optional custom study instructions…'}
          className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-3 text-xs leading-relaxed text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent)] focus:outline-none"
        />
      </div>

      <SwitchCard
        label={t.streamingLabel}
        description={t.streamingDesc}
        checked={settings.streamingEnabled}
        onChange={(streamingEnabled) => onUpdateSettings({ streamingEnabled })}
      />

      {/* Temperature / Creativity Slider */}
      <div className="space-y-3 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-4">
        <div className="flex items-start justify-between gap-3">
          <div className="space-y-1">
            <label
              htmlFor="darsai-temp-slider"
              className="block text-sm font-medium text-[var(--text-primary)]"
            >
              {t.temperatureLabel}
            </label>
            <p className="text-xs leading-relaxed text-[var(--text-secondary)]">
              {t.temperatureDesc}
            </p>
          </div>
          <span className="shrink-0 font-mono-tabular text-xs font-semibold text-[var(--accent)]">
            {tempLabel} ({settings.temperature.toFixed(1)})
          </span>
        </div>

        <Slider
          id="darsai-temp-slider"
          aria-label={t.temperatureLabel}
          min={0}
          max={1.2}
          step={0.1}
          value={settings.temperature}
          onValueChange={(next) => {
            const val = Array.isArray(next) ? next[0] : next;
            if (typeof val === 'number') onUpdateSettings({ temperature: Number(val.toFixed(1)) });
          }}
        />

        <div dir="ltr" className="flex justify-between text-[11px] text-[var(--text-muted)]">
          <span>{t.tempPrecise} (0.0)</span>
          <span>{t.tempBalanced} (0.5)</span>
          <span>{t.tempCreative} (1.2)</span>
        </div>
      </div>

      {/* Max History Context Slider */}
      <div className="space-y-3 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-4">
        <div className="flex items-start justify-between gap-3">
          <div className="space-y-1">
            <label
              htmlFor="darsai-history-slider"
              className="block text-sm font-medium text-[var(--text-primary)]"
            >
              {t.maxHistoryLabel}
            </label>
            <p className="text-xs leading-relaxed text-[var(--text-secondary)]">
              {t.maxHistoryDesc}
            </p>
          </div>
          <span className="shrink-0 font-mono-tabular text-xs font-semibold text-[var(--accent)]">
            {settings.maxHistoryMessages}
          </span>
        </div>

        <Slider
          id="darsai-history-slider"
          aria-label={t.maxHistoryLabel}
          min={4}
          max={40}
          step={2}
          value={settings.maxHistoryMessages}
          onValueChange={(next) => {
            const val = Array.isArray(next) ? next[0] : next;
            if (typeof val === 'number') onUpdateSettings({ maxHistoryMessages: Math.round(val) });
          }}
        />
      </div>

      <SwitchCard
        label={t.renderLatexLabel}
        description={t.renderLatexDesc}
        checked={settings.renderLatex}
        onChange={(renderLatex) => onUpdateSettings({ renderLatex })}
      />

      <SwitchCard
        label={t.compressImagesLabel}
        description={t.compressImagesDesc}
        checked={settings.compressImages}
        onChange={(compressImages) => onUpdateSettings({ compressImages })}
      />

      <SwitchCard
        label={fa ? 'نمایش پیشنهادهای شروع در صفحهٔ خالی' : 'Show Starter Prompt Chips'}
        description={
          fa
            ? 'کارت‌های نمونه پرسش در ابتدای گفتگوی جدید نمایش داده شوند.'
            : 'Show quick academic starter questions on an empty chat canvas.'
        }
        checked={settings.showStarterPrompts ?? true}
        onChange={(showStarterPrompts) => onUpdateSettings({ showStarterPrompts })}
      />

      <SwitchCard
        label={fa ? 'اسکرول خودکار هنگام پخش پاسخ' : 'Auto-Scroll While Streaming'}
        description={
          fa
            ? 'صفحه حین دریافت توکن‌های جدید خودکار به پایین هدایت شود.'
            : 'Automatically follow the bottom of the chat while the model is streaming.'
        }
        checked={settings.autoScrollStreaming ?? true}
        onChange={(autoScrollStreaming) => onUpdateSettings({ autoScrollStreaming })}
      />
    </div>
  );
}
