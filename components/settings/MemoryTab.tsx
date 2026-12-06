'use client';

import { useId, useMemo, useState } from 'react';
import {
  Brain,
  Check,
  Pencil,
  Plus,
  Search,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import type { AppSettings, MemoryCategory, MemoryItem } from '@/lib/types';
import { getTranslations } from '@/lib/i18n';
import { resolveComposerDir } from '@/lib/utils';
import { AGENTS, DEFAULT_AGENT, type AgentId } from '@/lib/agents';
import { AnimatedSelect } from '../ui/AnimatedSelect';
import { Checkbox, Switch } from '@/components/ui/animate-primitives';
import {
  getAgentMemorySettings,
  memoriesForAgent,
  memorySlotsForAgent,
  MEMORY_BUDGET_MAX,
  MEMORY_REVIEW_INTERVAL_MAX,
  selectAgentMemories,
  type AgentMemorySettings,
  type AgentMemorySettingsMap,
  type AgentMemoryReviewState,
  type ScopedMemoryItem,
} from '@/lib/memory-engine';

interface MemoryTabProps {
  settings: AppSettings & { agentMemorySettings?: AgentMemorySettingsMap };
  agentId?: AgentId;
  memoryReview?: AgentMemoryReviewState;
  memories: ScopedMemoryItem[];
  onUpdateSettings: (patch: Partial<AppSettings> & { agentMemorySettings?: AgentMemorySettingsMap }) => void;
  onAddMemory: (content: string, category: MemoryCategory) => void | Promise<boolean>;
  onUpdateMemory: (item: MemoryItem) => void;
  onDeleteMemory: (id: string) => void;
  onClearAllMemories: () => void;
}

const CATEGORIES: MemoryCategory[] = ['profile', 'academic', 'weaknesses', 'preferences'];

function MemoryNumberSetting({ label, help, value, max, fa, onSave }: {
  label: string;
  help: string;
  value: number;
  max: number;
  fa: boolean;
  onSave: (value: number) => void;
}) {
  const id = useId();
  const [draft, setDraft] = useState<string | null>(null);
  const normalized = (draft ?? String(value)).trim().replace(/[۰-۹٠-٩]/g, (digit) => String(digit.charCodeAt(0) & 15));
  const valid = /^\d{1,3}$/.test(normalized) && Number(normalized) <= max;
  const commit = () => {
    if (draft === null || !valid) return;
    if (Number(normalized) !== value) onSave(Number(normalized));
    setDraft(null);
  };
  return (
    <div className="flex items-start justify-between gap-3 py-3">
      <div className="min-w-0 space-y-1">
        <label htmlFor={id} className="text-sm font-medium text-[var(--text-primary)]">{label}</label>
        <p id={`${id}-help`} className="text-xs leading-relaxed text-[var(--text-secondary)]">{help}</p>
        {!valid && <p id={`${id}-error`} className="text-xs text-[var(--danger)]" role="status">
          {fa ? `یک عدد صحیح از ۰ تا ${max.toLocaleString('fa-IR')} وارد کن.` : `Enter a whole number from 0 to ${max}.`}
        </p>}
      </div>
      <input
        id={id}
        aria-describedby={`${id}-help${valid ? '' : ` ${id}-error`}`}
        aria-invalid={!valid}
        type="text"
        inputMode="numeric"
        value={draft ?? value.toLocaleString(fa ? 'fa-IR' : 'en')}
        onChange={(e) => setDraft(e.target.value)}
        onBlur={commit}
        onKeyDown={(e) => {
          if (e.key === 'Enter') e.currentTarget.blur();
          if (e.key === 'Escape' && draft !== null) { e.stopPropagation(); setDraft(null); }
        }}
        className="min-h-11 w-20 shrink-0 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 text-sm tabular-nums text-[var(--text-primary)] focus-visible:outline-2 focus-visible:outline-[var(--accent)]"
      />
    </div>
  );
}

export function MemoryTab({
  settings,
  agentId = DEFAULT_AGENT,
  memoryReview,
  memories,
  onUpdateSettings,
  onAddMemory,
  onUpdateMemory,
  onDeleteMemory,
  onClearAllMemories,
}: MemoryTabProps) {
  const t = getTranslations(settings.language);
  const fa = settings.language === 'fa';
  const agentSettings = getAgentMemorySettings(settings.agentMemorySettings, agentId);
  const updateAgent = (patch: Partial<AgentMemorySettings>) => onUpdateSettings({
    agentMemorySettings: { ...settings.agentMemorySettings, [agentId]: { ...agentSettings, ...patch } },
  });
  const visible = useMemo(() => memoriesForAgent(memories, agentId), [memories, agentId]);
  const slots = memorySlotsForAgent(memories, agentId, agentSettings.budget);
  const inUse = settings.memoryEnabled ? selectAgentMemories(memories, agentId, agentSettings.budget).length : 0;
  const formatNum = new Intl.NumberFormat(fa ? 'fa-IR' : 'en');
  const [adding, setAdding] = useState(false);
  const [addError, setAddError] = useState(false);
  const [newContent, setNewContent] = useState('');
  const [newCategory, setNewCategory] = useState<MemoryCategory>('academic');
  const [search, setSearch] = useState('');
  const [filterCat, setFilterCat] = useState<'all' | MemoryCategory>('all');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editingText, setEditingText] = useState('');
  const [editingCat, setEditingCat] = useState<MemoryCategory>('academic');
  const [confirmClear, setConfirmClear] = useState(false);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return visible.filter((m) => {
      if (filterCat !== 'all' && m.category !== filterCat) return false;
      if (q && !m.content.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [visible, search, filterCat]);

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    const clean = newContent.trim();
    if (!clean || !slots || adding) return;
    setAdding(true);
    setAddError(false);
    try {
      if (await onAddMemory(clean, newCategory) === false) setAddError(true);
      else setNewContent('');
    } catch {
      setAddError(true);
    } finally {
      setAdding(false);
    }
  };

  return (
    <div className="space-y-5">
      <div>
        <h3 className="text-base font-semibold text-[var(--text-primary)]">{t.memoryHeading}</h3>
        <p className="mt-1 text-xs leading-relaxed text-[var(--text-secondary)]">
          {fa ? 'نام، سن و اطلاعات عمومی پروفایل بین دستیارهای همین حساب مشترک است. نقاط قوت، ضعف و ترجیح‌های آموزشی فقط در دستیار مربوطه می‌مانند. حافظه روی همین مرورگر ذخیره می‌شود.' : 'Name, age, and general profile facts are shared by your tutors on this account. Study strengths, gaps, and preferences stay with their tutor. Memory is stored in this browser.'}
        </p>
        <p className="mt-1 text-xs leading-relaxed text-[var(--text-secondary)]">
          {fa ? 'با حذف یا ویرایش حافظه، متن قبلی در چت می‌ماند ولی دوباره به مدل فرستاده نمی‌شود.' : 'After editing or deleting memory, earlier messages stay visible but are no longer sent to the model.'}
        </p>
      </div>

      {/* Global Smart Memory & Auto-Save Switches */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <div className="flex items-start justify-between gap-3 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-4">
          <div className="min-w-0 space-y-1">
            <p className="text-sm font-medium text-[var(--text-primary)]">
              {t.memoryGlobalToggle}
            </p>
            <p className="text-xs leading-relaxed text-[var(--text-secondary)]">
              {fa ? 'هر دستیار فقط از حافظه‌های فعالِ خودش و حافظه‌های مشترک، در محدودهٔ سقف تعیین‌شده، استفاده می‌کند.' : 'Each tutor uses its own enabled memories and shared memories, up to its budget.'}
            </p>
          </div>
          <Switch
            checked={settings.memoryEnabled}
            onCheckedChange={(memoryEnabled) => onUpdateSettings({ memoryEnabled })}
            aria-label={t.memoryGlobalToggle}
            className="mt-0.5"
          />
        </div>

        <div className="flex items-start justify-between gap-3 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-4">
          <div className="min-w-0 space-y-1">
            <p className="text-sm font-medium text-[var(--text-primary)]">
              {t.memoryAutoSaveToggle}
            </p>
            <p className="text-xs leading-relaxed text-[var(--text-secondary)]">
              {t.memoryAutoSaveDesc}
            </p>
          </div>
          <Switch
            checked={settings.memoryAutoSave}
            disabled={!settings.memoryEnabled}
            onCheckedChange={(memoryAutoSave) => onUpdateSettings({ memoryAutoSave })}
            aria-label={t.memoryAutoSaveToggle}
            className="mt-0.5"
          />
        </div>
      </div>

      <section aria-label={fa ? 'تنظیمات حافظهٔ این دستیار' : 'Memory settings for this agent'} className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-4 py-3">
        <h4 className="text-sm font-semibold text-[var(--text-primary)]">{AGENTS[agentId].name[settings.language]}</h4>
        <p className="mt-1 text-xs leading-relaxed text-[var(--text-secondary)]">
          {fa ? `${formatNum.format(visible.length)} حافظهٔ ذخیره‌شده · ${formatNum.format(inUse)} در حال استفاده` : `${formatNum.format(visible.length)} saved · ${formatNum.format(inUse)} in use`}
        </p>
        <div className="mt-2 divide-y divide-[var(--border-subtle)]">
          <MemoryNumberSetting
            key={`${agentId}-budget`}
            label={fa ? 'سقف حافظه‌های ذخیره‌شده' : 'Retained memory budget'}
            help={fa ? `۰ تا ${MEMORY_BUDGET_MAX.toLocaleString('fa-IR')}. حافظه‌های بلندمدت، نقاط ضعف تکرارشونده و ترجیح‌های درسی را پوشش می‌دهد. کاهش سقف چیزی را پاک نمی‌کند.` : `0–${MEMORY_BUDGET_MAX}. Covers long-term history, recurring weaknesses, and study preferences. Lowering the budget keeps existing memories.`}
            value={agentSettings.budget}
            max={MEMORY_BUDGET_MAX}
            fa={fa}
            onSave={(budget) => updateAgent({ budget })}
          />
          <MemoryNumberSetting
            key={`${agentId}-review`}
            label={fa ? 'بازبینی خودکار پس از چند پاسخ؟' : 'Review after how many successful replies?'}
            help={fa ? '۰ یعنی خاموش. بازبینی روی همین دستگاه وضعیت حافظه‌ها را بررسی می‌کند و چیزی را پاک نمی‌کند.' : '0 turns it off. Review checks which memories are used, without deleting anything or making a network request.'}
            value={agentSettings.reviewEvery}
            max={MEMORY_REVIEW_INTERVAL_MAX}
            fa={fa}
            onSave={(reviewEvery) => updateAgent({ reviewEvery })}
          />
          <div className="space-y-1 py-3 text-xs leading-relaxed text-[var(--text-secondary)]" aria-live="polite">
            {settings.memoryEnabled && agentSettings.reviewEvery > 0 && (
              <p>{fa ? `${formatNum.format(memoryReview?.turnsSinceReview ?? 0)} از ${formatNum.format(agentSettings.reviewEvery)} پاسخ موفق از آخرین بازبینی` : `${formatNum.format(memoryReview?.turnsSinceReview ?? 0)} of ${formatNum.format(agentSettings.reviewEvery)} successful replies since review`}</p>
            )}
            {memoryReview?.lastReview && (() => {
              const { reviewedAt, inUse, saved, disabled, duplicates, outsideBudget } = memoryReview.lastReview;
              const date = new Intl.DateTimeFormat(fa ? 'fa-IR' : 'en', { dateStyle: 'medium', timeStyle: 'short' }).format(reviewedAt);
              return <p>{fa ? `آخرین بازبینی: ${date}؛ ${formatNum.format(inUse)} از ${formatNum.format(saved)} حافظه در استفاده، ${formatNum.format(disabled)} غیرفعال، ${formatNum.format(duplicates)} تکراری، ${formatNum.format(outsideBudget)} خارج از سقف.` : `Last review: ${date}. ${inUse} of ${saved} used; ${disabled} disabled, ${duplicates} duplicate, ${outsideBudget} over budget.`}</p>;
            })()}
            <div className="flex min-h-11 items-center gap-2.5 text-sm font-medium text-[var(--text-primary)]">
              <Checkbox
                checked={agentSettings.learnSkills}
                disabled={!settings.memoryEnabled}
                onCheckedChange={(checked) => updateAgent({ learnSkills: checked })}
                label={fa ? 'یادگیری شیوهٔ توضیح از گفت‌وگو' : 'Learn teaching style from chat'}
              />
            </div>
            <p>{fa ? 'فقط ترجیح‌های صریح برای پاسخ کوتاه، توضیح مرحله‌به‌مرحله یا مثال را روی همین دستگاه یاد می‌گیرد. نمونه: «ترجیح می‌دهم با مثال توضیح بدهی».' : 'Learns only explicit preferences for short answers, numbered steps, or examples on this device. Try: “I prefer explanations with examples”.'}</p>
            {settings.memoryEnabled && agentSettings.learnSkills && memoryReview?.skill && (
              <p>{fa ? `شیوهٔ فعلی: ${{ concise: 'پاسخ کوتاه', steps: 'مرحله‌به‌مرحله', examples: 'همراه مثال' }[memoryReview.skill]}` : `Current style: ${{ concise: 'Short answers', steps: 'Numbered steps', examples: 'Worked examples' }[memoryReview.skill]}`}</p>
            )}
          </div>
          <div className="pt-3 text-xs leading-relaxed text-[var(--text-secondary)]">
            <p className="font-medium text-[var(--text-primary)]">{fa ? 'یادگیری از مرور وب: در دسترس نیست' : 'Learn from browsing: Unavailable'}</p>
            <p>{fa ? 'PIMXSTUDY به مرورگر یا تاریخچهٔ مرور دسترسی ندارد.' : 'PIMXSTUDY cannot control your browser or read your browsing history.'}</p>
          </div>
        </div>
      </section>

      {/* Add Manual Memory Form */}
      <form
        noValidate
        onSubmit={handleAdd}
        className="space-y-3 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-4"
      >
        <p className="text-xs font-semibold text-[var(--text-primary)]">{t.memoryAddTitle}</p>
        <div className="flex flex-col gap-2 sm:flex-row">
          <input
            type="text"
            dir={resolveComposerDir(newContent, settings.language)}
            value={newContent}
            maxLength={480}
            disabled={adding}
            onChange={(e) => { setNewContent(e.target.value); setAddError(false); }}
            placeholder={t.memoryAddPlaceholder}
            aria-label={t.memoryAddPlaceholder}
            className="flex-1 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3.5 py-2.5 text-start text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent)] focus:outline-none"
          />
          <AnimatedSelect
            value={newCategory}
            onChange={(val) => setNewCategory(val as MemoryCategory)}
            ariaLabel="Memory category"
            className="sm:w-44"
            options={CATEGORIES.map((cat) => ({ value: cat, label: t.memoryCategories[cat] }))}
          />
          <button
            type="submit"
            disabled={!newContent.trim() || !slots || adding}
            className="inline-flex min-h-[38px] items-center justify-center gap-1.5 whitespace-nowrap rounded-xl bg-[var(--accent-cta)] px-4 text-xs font-medium text-[var(--accent-cta-fg)] hover:opacity-95 disabled:opacity-40"
          >
            <Plus className="h-3.5 w-3.5" strokeWidth={2} />
            <span>{t.memoryAddBtn}</span>
          </button>
        </div>
        {!slots && <p className="text-xs text-[var(--text-secondary)]">{fa ? 'ظرفیت پر است. سقف را بالا ببر یا یکی از حافظه‌ها را حذف کن.' : 'The budget is full. Raise it or delete a memory to make room.'}</p>}
        {addError && <p role="alert" className="text-xs text-[var(--danger)]">{fa ? 'حافظه ذخیره نشد. ظرفیت را بررسی کن و دوباره تلاش کن.' : 'Memory not saved. Check the budget and try again.'}</p>}
      </form>

      {/* Search & Category Filters */}
      <div className="space-y-3">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <div className="relative flex-1">
            <Search
              className="pointer-events-none absolute start-3.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[var(--text-muted)]"
              strokeWidth={1.75}
            />
            <input
              type="text"
              dir={resolveComposerDir(search, settings.language)}
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={t.memorySearchPlaceholder}
              aria-label={t.memorySearchPlaceholder}
              className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] py-2 pe-4 ps-10 text-start text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent)] focus:outline-none"
            />
          </div>

          {(memories.length > 0 || memoryReview?.skill || memoryReview?.lastReview || Boolean(memoryReview?.turnsSinceReview)) && (
            <div className="shrink-0">
              {confirmClear ? (
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      onClearAllMemories();
                      setConfirmClear(false);
                    }}
                    className="rounded-xl bg-[var(--danger)] px-3 py-1.5 text-xs font-medium text-white"
                  >
                    {fa ? 'حذف حافظه‌های هر دو دستیار' : 'Clear both agents’ memories'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmClear(false)}
                    className="rounded-xl border border-[var(--border-subtle)] px-3 py-1.5 text-xs text-[var(--text-secondary)]"
                  >
                    {t.cancel}
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setConfirmClear(true)}
                  className="inline-flex min-h-[34px] items-center gap-1.5 rounded-xl border border-[var(--danger)]/30 bg-[var(--danger-soft)] px-3 text-xs font-medium text-[var(--danger)] hover:opacity-90"
                >
                  <Trash2 className="h-3.5 w-3.5" strokeWidth={1.75} />
                  <span>{t.memoryClearAll}</span>
                </button>
              )}
            </div>
          )}
        </div>

        {/* Category Filter Buttons */}
        <div className="flex flex-wrap gap-1.5">
          {(['all', ...CATEGORIES] as const).map((cat) => {
            const active = filterCat === cat;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => setFilterCat(cat)}
                className={`rounded-xl border px-3 py-1.5 text-xs font-medium transition-colors ${
                  active
                    ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]'
                    : 'border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                {cat === 'all' ? t.memoryAllFilter : t.memoryCategories[cat]}
              </button>
            );
          })}
        </div>
      </div>

      {/* Memory Items List */}
      <div className="space-y-2">
        {filtered.length === 0 ? (
          <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-[var(--border-strong)] p-8 text-center">
            <Brain className="mb-2.5 h-6 w-6 text-[var(--text-muted)]" strokeWidth={1.6} />
            <p className="max-w-sm text-xs leading-relaxed text-[var(--text-muted)]">
              {t.memoryEmpty}
            </p>
          </div>
        ) : (
          filtered.map((mem) => {
            const isEditing = editingId === mem.id;
            return (
              <div
                key={mem.id}
                className={`rounded-2xl border p-3.5 transition-colors ${
                  mem.enabled
                    ? 'border-[var(--border-subtle)] bg-[var(--bg-canvas)]'
                    : 'border-[var(--border-subtle)] bg-[var(--bg-canvas)]/50 opacity-65'
                }`}
              >
                {isEditing ? (
                  <div className="space-y-2.5">
                    <input
                      type="text"
                      dir={resolveComposerDir(editingText, settings.language)}
                      value={editingText}
                      onChange={(e) => setEditingText(e.target.value)}
                      aria-label={t.edit}
                      className="w-full rounded-xl border border-[var(--accent)] bg-[var(--bg-surface)] px-3 py-2 text-start text-xs text-[var(--text-primary)] focus:outline-none"
                    />
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <AnimatedSelect
                        value={editingCat}
                        onChange={(val) => setEditingCat(val as MemoryCategory)}
                        className="w-40"
                        options={CATEGORIES.map((cat) => ({ value: cat, label: t.memoryCategories[cat] }))}
                      />
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => setEditingId(null)}
                          className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)]"
                        >
                          <X className="h-3.5 w-3.5" />
                          <span>{t.cancel}</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            if (editingText.trim()) {
                              onUpdateMemory({
                                ...mem,
                                content: editingText.trim(),
                                category: editingCat,
                                updatedAt: Date.now(),
                              });
                            }
                            setEditingId(null);
                          }}
                          className="inline-flex items-center gap-1 rounded-lg bg-[var(--accent-cta)] px-3 py-1.5 text-xs font-medium text-[var(--accent-cta-fg)]"
                        >
                          <Check className="h-3.5 w-3.5" />
                          <span>{t.save}</span>
                        </button>
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex min-w-0 items-start gap-3">
                      <button
                        type="button"
                        role="switch"
                        aria-checked={mem.enabled}
                        aria-label={`Toggle memory: ${mem.content}`}
                        onClick={() =>
                          onUpdateMemory({ ...mem, enabled: !mem.enabled, updatedAt: Date.now() })
                        }
                        className={`relative mt-0.5 inline-flex h-5 w-9 shrink-0 items-center rounded-full transition-colors ${
                          mem.enabled ? 'bg-[var(--accent-cta)]' : 'bg-[var(--border-strong)]'
                        }`}
                      >
                        <span
                          className={`inline-block h-3.5 w-3.5 transform rounded-full bg-white transition-transform ${
                            mem.enabled
                              ? 'translate-x-4.5 rtl:-translate-x-4.5'
                              : 'translate-x-0.5 rtl:-translate-x-0.5'
                          }`}
                        />
                      </button>

                      <div className="min-w-0 space-y-1">
                        <p className="break-words text-xs leading-relaxed text-[var(--text-primary)]">
                          {mem.content}
                        </p>
                        <div className="flex flex-wrap items-center gap-2 text-[11px] text-[var(--text-muted)]">
                          <span>{t.memoryCategories[mem.category]}</span>
                          {!mem.agentId && <span>{fa ? 'مشترک' : 'Shared'}</span>}
                          <span aria-hidden="true">·</span>
                          <span className="inline-flex items-center gap-1">
                            {mem.source === 'auto' && (
                              <Sparkles className="h-3 w-3 text-[var(--accent)]" />
                            )}
                            {mem.source === 'auto' ? t.memorySourceAuto : t.memorySourceManual}
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="flex shrink-0 items-center gap-1">
                      <button
                        type="button"
                        onClick={() => {
                          setEditingId(mem.id);
                          setEditingText(mem.content);
                          setEditingCat(mem.category);
                        }}
                        aria-label={`${t.edit} "${mem.content}"`}
                        className="flex h-7 w-7 items-center justify-center rounded-lg text-[var(--text-muted)] hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)]"
                      >
                        <Pencil className="h-3.5 w-3.5" strokeWidth={1.75} />
                      </button>
                      <button
                        type="button"
                        onClick={() => onDeleteMemory(mem.id)}
                        aria-label={`${t.delete} "${mem.content}"`}
                        className="flex h-7 w-7 items-center justify-center rounded-lg text-[var(--text-muted)] hover:bg-[var(--danger-soft)] hover:text-[var(--danger)]"
                      >
                        <Trash2 className="h-3.5 w-3.5" strokeWidth={1.75} />
                      </button>
                    </div>
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
