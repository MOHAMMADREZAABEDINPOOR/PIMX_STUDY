'use client';

import { useState } from 'react';
import { ArrowLeftRight, Brain, CheckCircle2, Sparkles, Users } from 'lucide-react';
import { AGENTS, AGENT_IDS, type AgentId } from '@/lib/agents';
import { modelRouteKey } from '@/lib/study-routing';
import { TEAM_ROLES } from '@/lib/study-team';
import { REASONING_EFFORTS, type AppSettings, type CourseTeam, type ProviderConfig, type ReasoningEffort } from '@/lib/types';
import { AnimatedSelect } from '../ui/AnimatedSelect';
import { Switch } from '@/components/ui/animate-primitives';

const empty: CourseTeam = { enabled: false, collaborate: true, roles: {} };
const effortLabels: Record<ReasoningEffort, string> = {
  none: 'بدون تفکر',
  minimal: 'حداقلی',
  low: 'کم',
  medium: 'متوسط',
  high: 'زیاد',
  xhigh: 'خیلی زیاد',
  max: 'حداکثر',
};

export function TeamTab({
  settings,
  providers,
  onChange,
}: {
  settings: AppSettings;
  providers: ProviderConfig[];
  onChange: (patch: Partial<AppSettings>) => void;
}) {
  const fa = settings.language === 'fa';
  const [agent, setAgent] = useState<AgentId>('discrete');
  const team = settings.courseTeams?.[agent] ?? empty;
  const models = providers.flatMap((provider) =>
    provider.models
      .filter((m) => m.enabled)
      .map((model) => ({ provider, model, key: modelRouteKey(provider.id, model.id) }))
  );
  const next = (value: CourseTeam) =>
    onChange({ courseTeams: { ...settings.courseTeams, [agent]: value } });

  const roleMeta = fa
    ? {
        solver: { title: '۱. حل‌گر مستقل', desc: 'راه‌حل و فرمول‌ها را از ابتدا می‌سازد.' },
        reviewer: { title: '۲. بازبین مستقل', desc: 'جداگانه حل می‌کند و واحد/علامت را می‌سنجد.' },
        synthesis: { title: '۳. جمع‌بندی نهایی', desc: 'نتیجهٔ تعامل ایجنت‌ها را یکپارچه تحویل می‌دهد.' },
      }
    : {
        solver: { title: '1. Independent Solver', desc: 'Builds a complete derivation from scratch.' },
        reviewer: { title: '2. Independent Reviewer', desc: 'Checks signs, units, and counterexamples.' },
        synthesis: { title: '3. Final Synthesis', desc: 'Reconciles all agent findings into one answer.' },
      };

  const target = settings.activeTarget;
  const picked =
    target?.type === 'model'
      ? models.find(({ provider, model }) => provider.id === target.providerId && model.id === target.modelId)
      : undefined;

  const pickedEfforts =
    picked?.model.reasoningEfforts && picked.model.reasoningEfforts.length > 0
      ? picked.model.reasoningEfforts
      : REASONING_EFFORTS;

  return (
    <section className="space-y-5">
      <header className="space-y-1.5">
        <div className="flex items-center gap-2">
          <Users className="h-4 w-4 text-[var(--accent)]" />
          <h3 className="text-base font-semibold text-[var(--text-primary)]">
            {fa ? 'تیم حل تعاملی و میزان تفکر' : 'Collaborative study team & reasoning'}
          </h3>
        </div>
        <p className="text-xs leading-relaxed text-[var(--text-secondary)]">
          {fa
            ? 'حل‌گر و بازبین هم‌زمان مسئله را حل می‌کنند، سپس در دور تعامل اختلاف‌ها را بررسی می‌کنند و مدل جمع‌بندی پاسخ نهایی را می‌نویسد.'
            : 'The solver and reviewer work concurrently, cross-verify any discrepancies, and the synthesis model produces the final verified answer.'}
        </p>
      </header>

      {/* Course Selector */}
      <div className="flex flex-wrap gap-2">
        {AGENT_IDS.map((id) => (
          <button
            type="button"
            key={id}
            onClick={() => setAgent(id)}
            aria-pressed={agent === id}
            className={`rounded-xl border px-3.5 py-2 text-xs font-medium transition-colors ${
              agent === id
                ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]'
                : 'border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
            }`}
          >
            {AGENTS[id].name[settings.language]}
          </button>
        ))}
      </div>

      {/* Team Enable + Collaboration Toggles */}
      <div className="space-y-3 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-4">
        <div className="flex items-center justify-between gap-3">
          <span className="flex items-center gap-2 text-sm font-medium text-[var(--text-primary)]">
            <Sparkles className="h-4 w-4 text-[var(--accent)]" />
            {fa ? 'فعال‌کردن تیم چندایجنته برای این درس' : 'Enable multi-agent team for this course'}
          </span>
          <Switch
            checked={team.enabled}
            onCheckedChange={(checked) => next({ ...team, enabled: checked, collaborate: team.collaborate ?? true })}
            aria-label={fa ? 'فعال‌کردن تیم چندایجنته برای این درس' : 'Enable multi-agent team for this course'}
          />
        </div>

        {team.enabled && (
          <div className="flex items-center justify-between gap-3 border-t border-[var(--border-subtle)] pt-3 text-xs text-[var(--text-secondary)]">
            <span className="flex items-center gap-2">
              <ArrowLeftRight className="h-3.5 w-3.5 text-[var(--accent)]" />
              {fa ? 'دور تعامل و نقد متقابل بین حل‌گر و بازبین پیش از جمع‌بندی' : 'Cross-agent verification round before synthesis'}
            </span>
            <Switch
              checked={team.collaborate !== false}
              onCheckedChange={(checked) => next({ ...team, collaborate: checked })}
              aria-label={fa ? 'دور تعامل و نقد متقابل' : 'Cross-agent verification round'}
            />
          </div>
        )}
      </div>

      {/* Pipeline Roles */}
      {team.enabled && (
        <div className="space-y-3">
          <div className="flex items-center justify-between gap-2">
            <span className="flex items-center gap-1.5 text-xs font-medium text-[var(--text-secondary)]">
              <CheckCircle2 className="h-3.5 w-3.5 text-[var(--success)]" />
              {fa ? 'خط لولهٔ همکاری ایجنت‌ها' : 'Agent collaboration pipeline'}
            </span>
            <button
              type="button"
              onClick={() => next({ ...team, roles: {} })}
              className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-2.5 py-1 text-[11px] font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
            >
              {fa ? 'همه از مدل فعلی چت استفاده کنند' : 'Use chat model for all'}
            </button>
          </div>

          <div className="space-y-2.5">
            {TEAM_ROLES.map((role) => {
              const cfg = team.roles[role] ?? {};
              const key = cfg.providerId && cfg.modelId ? modelRouteKey(cfg.providerId, cfg.modelId) : '';
              const selected = models.find((row) => row.key === key) ?? (!key ? picked : undefined);
              const efforts =
                selected?.model.reasoningEfforts && selected.model.reasoningEfforts.length > 0
                  ? selected.model.reasoningEfforts
                  : REASONING_EFFORTS;

              return (
                <div
                  key={role}
                  className="grid gap-3 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3.5 sm:grid-cols-[minmax(8.5rem,1fr)_minmax(0,1.7fr)_minmax(0,1fr)] sm:items-center"
                >
                  <div>
                    <strong className="block text-xs font-semibold text-[var(--text-primary)]">
                      {roleMeta[role].title}
                    </strong>
                    <span className="mt-0.5 block text-[11px] leading-snug text-[var(--text-muted)]">
                      {roleMeta[role].desc}
                    </span>
                  </div>

                  <AnimatedSelect
                    ariaLabel={`${roleMeta[role].title} · ${fa ? 'مدل' : 'model'}`}
                    value={key}
                    onChange={(nextKey) => {
                      const row = models.find((item) => item.key === nextKey);
                      next({
                        ...team,
                        roles: {
                          ...team.roles,
                          [role]: row ? { ...cfg, providerId: row.provider.id, modelId: row.model.id } : { effort: cfg.effort },
                        },
                      });
                    }}
                    options={[
                      { value: '', label: fa ? 'مدل انتخاب‌شده در چت' : 'Chat selection' },
                      ...(key && !selected ? [{ value: key, label: fa ? 'مدل دیگر فعال نیست' : 'Model no longer active' }] : []),
                      ...models.map((row) => ({ value: row.key, label: `${row.provider.name} / ${row.model.name}` })),
                    ]}
                  />

                  <AnimatedSelect
                    ariaLabel={`${roleMeta[role].title} · ${fa ? 'میزان تفکر' : 'reasoning effort'}`}
                    value={cfg.effort ?? ''}
                    onChange={(nextVal) =>
                      next({
                        ...team,
                        roles: {
                          ...team.roles,
                          [role]: {
                            ...cfg,
                            effort: (nextVal || undefined) as ReasoningEffort | undefined,
                          },
                        },
                      })
                    }
                    options={[
                      { value: '', label: fa ? 'تفکر: پیش‌فرض' : 'Effort: Default' },
                      ...efforts.map((level) => ({ value: level, label: fa ? effortLabels[level] : level })),
                    ]}
                  />
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Default Reasoning Effort for Active Chat Model */}
      <div className="space-y-2 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-4">
        <div className="flex items-center gap-2 text-xs font-semibold text-[var(--text-primary)]">
          <Brain className="h-4 w-4 text-[var(--accent)]" />
          <span>
            {fa ? 'میزان تفکر پیش‌فرض در چت' : 'Default chat thinking effort'}
            {picked ? ` · ${picked.model.name}` : ''}
          </span>
        </div>
        <AnimatedSelect
          ariaLabel={fa ? 'میزان تفکر پیش‌فرض در چت' : 'Default chat thinking effort'}
          value={(picked ? settings.modelEfforts?.[picked.key] : undefined) ?? settings.chatReasoningEffort ?? ''}
          onChange={(nextVal) => {
            const val = (nextVal || undefined) as ReasoningEffort | undefined;
            if (picked) {
              const nextEfforts = { ...settings.modelEfforts };
              if (val) nextEfforts[picked.key] = val;
              else delete nextEfforts[picked.key];
              onChange({ modelEfforts: nextEfforts, chatReasoningEffort: val });
            } else {
              onChange({ chatReasoningEffort: val });
            }
          }}
          options={[
            { value: '', label: fa ? 'پیش‌فرض سرویس (خودکار)' : 'Provider default (Auto)' },
            ...pickedEfforts.map((level) => ({ value: level, label: fa ? effortLabels[level] : level })),
          ]}
        />
        <p className="text-[11px] leading-relaxed text-[var(--text-muted)]">
          {fa
            ? 'می‌توانی مقدار تفکر را هم از اینجا و هم مستقیماً از نوار پایین چت تغییر دهی.'
            : 'You can change thinking effort here or directly from the chat composer bar.'}
        </p>
      </div>
    </section>
  );
}
