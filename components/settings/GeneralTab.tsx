'use client';

import { useState } from 'react';
import { Check, Monitor, Moon, Sparkles, Sun } from 'lucide-react';
import type {
  AppSettings,
  ChatFontSize,
  Language,
  ThemePreference,
} from '@/lib/types';
import { AGENTS, AGENT_IDS, type AgentId } from '@/lib/agents';
import {
  DEFAULT_AVATARS,
  saveAvatarStyleMap,
  useAgentAvatarSelection,
  type AgentAvatarSelection,
} from '@/lib/avatars';
import { flowAvatars, getFlowAvatarAsset, type FlowAvatarId } from '@/lib/flow-avatars';
import { LiveStudyAvatar } from '@/components/LiveStudyAvatar';
import { getTranslations } from '@/lib/i18n';
import { Switch } from '@/components/ui/animate-primitives';
import SwitchButton from '@/components/ui/switch-button';

interface GeneralTabProps {
  settings: AppSettings;
  onUpdateSettings: (patch: Partial<AppSettings>) => void;
  isAdmin?: boolean;
  onPublishAgentDefaults?: () => Promise<boolean> | boolean | void;
}

function ToggleRow({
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

export function GeneralTab({ settings, onUpdateSettings, isAdmin = false, onPublishAgentDefaults }: GeneralTabProps) {
  const t = getTranslations(settings.language);
  const fa = settings.language === 'fa';
  const [studioAgent, setStudioAgent] = useState<AgentId>('discrete');
  const [previewWorking, setPreviewWorking] = useState(false);
  const [publishing, setPublishing] = useState(false);
  const [published, setPublished] = useState(false);

  const currentAvatar = useAgentAvatarSelection(studioAgent);

  const updateStudioAgent = (patch: Partial<AgentAvatarSelection>) => {
    const nextAgentCfg = {
      ...DEFAULT_AVATARS[studioAgent],
      ...currentAvatar,
      ...patch,
    };
    const nextMap: Record<AgentId, AgentAvatarSelection> = {
      ...DEFAULT_AVATARS,
      ...settings.agentCustomization,
      [studioAgent]: nextAgentCfg,
    };

    saveAvatarStyleMap(nextMap);
    onUpdateSettings({ agentCustomization: nextMap });
  };

  return (
    <div className="space-y-6">
      <div>
        <h3 className="text-base font-semibold text-[var(--text-primary)]">{t.generalHeading}</h3>
        <p className="mt-1 text-xs leading-relaxed text-[var(--text-secondary)]">
          {t.generalSubtitle}
        </p>
      </div>

      <div className="space-y-4 rounded-2xl border border-[var(--border-strong)] bg-[var(--bg-canvas)] p-4 sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Sparkles className="h-4 w-4 text-[var(--accent)]" />
            <h4 className="text-sm font-semibold text-[var(--text-primary)]">
              {fa ? 'استودیو آواتار دستیار' : 'Assistant Avatar Studio'}
            </h4>
          </div>

          <div className="flex flex-wrap gap-1 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-1">
            {AGENT_IDS.map((aid) => {
              const active = studioAgent === aid;
              return (
                <button
                  key={aid}
                  type="button"
                  onClick={() => setStudioAgent(aid)}
                  aria-pressed={active}
                  className={`min-h-[32px] rounded-lg px-3 text-xs font-medium transition-colors ${
                    active
                      ? 'bg-[var(--accent-cta)] text-[var(--accent-cta-fg)]'
                      : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  {AGENTS[aid].name[settings.language]}
                </button>
              );
            })}
          </div>
        </div>

        {/* Live Interactive Preview Stage */}
        <div className="flex flex-col items-center gap-4 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 sm:flex-row">
          <button
            type="button"
            onClick={() => setPreviewWorking((v) => !v)}
            aria-label={fa ? 'پیش‌نمایش حرکت دستیار' : 'Preview assistant motion'}
            aria-pressed={previewWorking}
            className="group relative flex h-24 w-24 shrink-0 items-center justify-center rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] transition-colors hover:border-[var(--accent)]"
          >
            <LiveStudyAvatar agent={studioAgent} size={70} working={previewWorking} animate />
          </button>

          <div className="w-full min-w-0 flex-1 space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <label htmlFor="agent-custom-name" className="text-xs font-medium text-[var(--text-primary)]">
                {fa ? 'نام نمایشی دلخواه دستیار' : 'Custom Assistant Name'}
              </label>
            </div>
            <input
              id="agent-custom-name"
              type="text"
              maxLength={40}
              value={currentAvatar.customName ?? ''}
              onChange={(e) => updateStudioAgent({ customName: e.target.value })}
              placeholder={AGENTS[studioAgent].name[settings.language]}
              className="min-h-[38px] w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent)] focus:outline-none"
            />
            <p className="text-[11px] text-[var(--text-muted)]">
              {fa
                 ? 'حرکت را اینجا ببین. آواتار در صفحهٔ آغاز چت و هنگام پاسخ‌دهی هم متحرک است.'
                 : 'Preview the motion here. The avatar also animates on the chat welcome screen and while replying.'}
            </p>
          </div>
        </div>

        <div>
          <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
            <p className="text-xs font-semibold text-[var(--text-primary)]">
              {fa ? 'آواتار زندهٔ دستیار (۲۰ شخصیت متحرک)' : 'Live assistant avatars (20 animated characters)'}
            </p>
            <span className="rounded-full border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-1 text-[10px] text-[var(--text-muted)]">
              {fa ? 'حرکت واقعی، بدون حلقهٔ محسوس' : 'Real motion, seamless loop'}
            </span>
          </div>
          <div className="grid grid-cols-5 gap-2 sm:grid-cols-10">
            {flowAvatars.map((avatar) => {
              const selected = currentAvatar.flowId === avatar.id;
              return (
                <button
                  key={avatar.id}
                  type="button"
                  onClick={() => updateStudioAgent({ flowId: avatar.id as FlowAvatarId })}
                  title={fa ? avatar.fa : avatar.en}
                  aria-label={fa ? avatar.fa : avatar.en}
                  aria-pressed={selected}
                  className={`group flex flex-col items-center gap-1 rounded-xl border p-1 transition-colors ${
                    selected
                      ? 'border-[var(--accent)] bg-[var(--accent-soft)]'
                      : 'border-[var(--border-subtle)] bg-[var(--bg-surface)] hover:border-[var(--border-strong)]'
                  }`}
                >
                  <span
                    className="relative block aspect-square w-full overflow-hidden rounded-lg bg-[var(--bg-canvas)]"
                    style={{ boxShadow: selected ? `0 0 0 2px ${avatar.hex}` : undefined }}
                  >
                    <video
                      src={getFlowAvatarAsset(avatar.id as FlowAvatarId, 'mp4')}
                      poster={getFlowAvatarAsset(avatar.id as FlowAvatarId, 'webp')}
                      autoPlay
                      loop
                      muted
                      playsInline
                      preload="metadata"
                      aria-hidden="true"
                      className="h-full w-full object-cover transition-transform duration-150 group-hover:scale-105"
                    />
                    {selected && (
                      <span className="absolute -top-1 -end-1 flex h-4 w-4 items-center justify-center rounded-full bg-[var(--accent)] text-[var(--accent-cta-fg)] shadow">
                        <Check className="h-2.5 w-2.5 stroke-[3]" />
                      </span>
                    )}
                  </span>
                  <span className="w-full truncate text-center text-[9px] font-medium text-[var(--text-secondary)]">
                    {fa ? avatar.fa : avatar.en}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {isAdmin && (
        <div className="flex flex-col gap-3 rounded-2xl border border-[var(--accent)]/35 bg-[var(--accent-soft)] p-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="min-w-0">
            <p className="text-sm font-semibold text-[var(--text-primary)]">
              {fa ? 'اعمال تغییرات روی همهٔ حساب‌ها' : 'Apply changes to all accounts'}
            </p>
            <p className="mt-1 text-xs leading-relaxed text-[var(--text-secondary)]">
              {fa
                ? 'آواتار و نام نمایشی هر سه ایجنت را برای همهٔ دانشجوها منتشر کن. تغییرات بعدی تا انتشار دوباره روی حساب‌ها نمی‌رود.'
                : 'Publish the avatar and display name of all three agents to every student. Later edits stay local until you publish again.'}
            </p>
          </div>
          <button
            type="button"
            disabled={publishing}
            onClick={async () => {
              if (!onPublishAgentDefaults) return;
              setPublishing(true);
              setPublished(false);
              try {
                const ok = await onPublishAgentDefaults();
                if (ok !== false) setPublished(true);
              } finally {
                setPublishing(false);
              }
            }}
            className="shrink-0 rounded-xl bg-[var(--accent-cta)] px-4 py-2 text-xs font-bold text-[var(--accent-cta-fg)] transition-opacity hover:opacity-90 disabled:opacity-60"
          >
            {publishing
              ? fa
                ? 'در حال انتشار…'
                : 'Publishing…'
              : published
                ? fa
                  ? 'منتشر شد ✓'
                  : 'Published ✓'
                : fa
                  ? 'اعمال برای همه'
                  : 'Apply to all'}
          </button>
        </div>
      )}

      {/* Language */}
      <div className="flex flex-col justify-between gap-3 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-4 sm:flex-row sm:items-center">
        <div className="min-w-0 space-y-1">
          <p className="text-sm font-medium text-[var(--text-primary)]">{t.languageLabel}</p>
          <p className="text-xs leading-relaxed text-[var(--text-secondary)]">{t.languageDesc}</p>
        </div>
        <div
          role="group"
          aria-label={t.languageLabel}
          className="inline-flex shrink-0 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-1"
        >
          {(
            [
              { id: 'en', label: 'English' },
              { id: 'fa', label: 'فارسی' },
            ] as Array<{ id: Language; label: string }>
          ).map((item) => {
            const active = settings.language === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onUpdateSettings({ language: item.id })}
                aria-pressed={active}
                className={`min-h-[34px] whitespace-nowrap rounded-lg px-3.5 text-xs font-medium transition-colors ${
                  active
                    ? 'bg-[var(--accent-cta)] text-[var(--accent-cta-fg)]'
                    : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Theme: SwitchButton Circular Reveal + Light / Dark / System */}
      <div className="flex flex-col justify-between gap-3 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-4 sm:flex-row sm:items-center">
        <div className="min-w-0 space-y-1">
          <p className="text-sm font-medium text-[var(--text-primary)]">{t.themeLabel}</p>
          <p className="text-xs leading-relaxed text-[var(--text-secondary)]">{t.themeDesc}</p>
        </div>
        <div
          role="group"
          aria-label={t.themeLabel}
          className="inline-flex shrink-0 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-1"
        >
          {(
            [
              { id: 'light', label: t.lightMode, Icon: Sun },
              { id: 'dark', label: t.darkMode, Icon: Moon },
              { id: 'system', label: t.systemMode, Icon: Monitor },
            ] as Array<{ id: ThemePreference; label: string; Icon: typeof Sun }>
          ).map(({ id, label, Icon }) => {
            const active = settings.theme === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => onUpdateSettings({ theme: id })}
                aria-pressed={active}
                className={`inline-flex min-h-[34px] items-center gap-1.5 whitespace-nowrap rounded-lg px-3 text-xs font-medium transition-colors ${
                  active
                    ? 'bg-[var(--accent-cta)] text-[var(--accent-cta-fg)]'
                    : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                <Icon className="h-3.5 w-3.5 shrink-0" strokeWidth={1.75} />
                <span>{label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Font Size */}
      <div className="flex flex-col justify-between gap-3 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-4 sm:flex-row sm:items-center">
        <div className="min-w-0 space-y-1">
          <p className="text-sm font-medium text-[var(--text-primary)]">{t.fontSizeLabel}</p>
          <p className="text-xs leading-relaxed text-[var(--text-secondary)]">{t.fontSizeDesc}</p>
        </div>
        <div
          role="group"
          aria-label={t.fontSizeLabel}
          className="inline-flex shrink-0 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-1"
        >
          {(
            [
              { id: 'sm', label: t.fontSmall },
              { id: 'md', label: t.fontMedium },
              { id: 'lg', label: t.fontLarge },
            ] as Array<{ id: ChatFontSize; label: string }>
          ).map((item) => {
            const active = settings.fontSize === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onUpdateSettings({ fontSize: item.id })}
                aria-pressed={active}
                className={`min-h-[34px] whitespace-nowrap rounded-lg px-3 text-xs font-medium transition-colors ${
                  active
                    ? 'bg-[var(--accent-cta)] text-[var(--accent-cta-fg)]'
                    : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </div>
      </div>

      <ToggleRow
        label={t.sendWithEnterLabel}
        description={t.sendWithEnterDesc}
        checked={settings.sendWithEnter}
        onChange={(sendWithEnter) => onUpdateSettings({ sendWithEnter })}
      />

      <ToggleRow
        label={t.reducedMotionLabel}
        description={t.reducedMotionDesc}
        checked={settings.reducedMotion}
        onChange={(reducedMotion) => onUpdateSettings({ reducedMotion })}
      />
    </div>
  );
}
