'use client';

import { useId, useMemo, useState, type FormEvent } from 'react';
import {
  Activity,
  ChartNoAxesColumn,
  Coins,
  Cpu,
  Layers,
  Server,
} from 'lucide-react';
import { AGENTS, isAgentId } from '@/lib/agents';
import type { Language, ProviderConfig } from '@/lib/types';
import {
  filterUsageByDays,
  isValidPricing,
  parseUsdRate,
  summarizeUsage,
  summarizeUsageByProvider,
  type ModelPricing,
  type UsageGroup,
  type UsageRecord,
  type UsageTotals,
} from '@/lib/usage';
import { ProviderLogo } from '@/components/ProviderLogo';
import { TokenCalendar } from '@/components/ui/token-calendar';
import { AnimatedSelect } from '../ui/AnimatedSelect';

export interface UsageTabProps {
  language: Language;
  records: readonly UsageRecord[];
  providers: readonly ProviderConfig[];
  loading?: boolean;
  loadError?: boolean;
  getPricing: (providerId: string, modelId: string) => ModelPricing | undefined;
  onSavePricing: (providerId: string, modelId: string, pricing: ModelPricing | undefined) => void | Promise<void>;
}

const inputClass =
  'min-h-10 w-full min-w-0 rounded-xl border border-[var(--border-strong)] bg-[var(--bg-canvas)] px-3 text-xs text-[var(--text-primary)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-cta)]';
const buttonClass =
  'min-h-10 rounded-xl border border-[var(--border-strong)] px-3.5 text-xs font-semibold hover:bg-[var(--bg-canvas)] disabled:opacity-50';
const muted = 'text-[var(--text-secondary)]';
const rule = 'border-[var(--border-subtle)]';
const rates = [
  'inputUsdPerMillion',
  'outputUsdPerMillion',
  'cacheReadUsdPerMillion',
  'cacheWriteUsdPerMillion',
  'requestUsd',
] as const;

const copy = {
  en: {
    title: 'Usage, Providers & Calendar',
    range: 'Date range',
    today: 'Today',
    week: 'Last 7 days',
    month: 'This month (30d)',
    all: 'All time',
    note: 'Usage is stored locally per device and aggregated to your account while signed in.',
    empty: 'No usage was recorded in this date range.',
    loading: 'Loading usage…',
    loadError: 'Usage could not be loaded.',
    requests: 'Requests',
    tokens: 'Total tokens',
    input: 'Input',
    output: 'Output',
    reads: 'Cache reads',
    writes: 'Cache writes',
    reported: 'Provider-reported USD',
    estimate: 'Estimated USD',
    withoutUsage: 'No token report',
    withoutTokens: 'No token total',
    unknownCost: 'Unknown cost',
    byProvider: 'Token usage by AI provider',
    daily: 'By day',
    models: 'By model',
    agents: 'By study assistant',
    unknownAgent: 'Unassigned',
    allRows: 'Show all',
    fewerRows: 'Show fewer',
    prices: 'Model prices & overrides',
    priceNote: 'USD per million tokens, except per-request fee. Leave unknown rates blank; use 0 only for verified free rates.',
    noModels: 'Add or discover a model in Providers to view or enter a rate.',
    select: 'Model to price',
    unknownPrice: 'No saved rate for this model.',
    provider: 'Provider catalog',
    manual: 'Manual rate',
    incomplete: 'This catalog rate cannot price every part of a request.',
    edit: 'Enter manual rates',
    source: 'Source (URL or reference)',
    date: 'Date checked',
    fee: 'USD per request (optional)',
    save: 'Save manual rate',
    reset: 'Remove manual rate',
    saved: 'Rate saved.',
    removed: 'Manual rate removed.',
    failed: 'Could not save the rate. Try again.',
    invalid: 'Enter valid input and output rates, a source, and the date you checked it.',
  },
  fa: {
    title: 'مصرف توکن، تفکیک سرویس و تقویم',
    range: 'بازهٔ زمانی',
    today: 'امروز',
    week: '۷ روز اخیر',
    month: 'این ماه (۳۰ روز)',
    all: 'همهٔ زمان‌ها',
    note: 'آمار مصرف روی این دستگاه ذخیره شده و هنگام ورود به حساب در داشبورد نیز تجمیع می‌شود.',
    empty: 'در این بازه مصرفی ثبت نشده است.',
    loading: 'در حال بارگیری مصرف…',
    loadError: 'بارگیری مصرف ممکن نشد.',
    requests: 'درخواست‌ها',
    tokens: 'کل توکن‌ها',
    input: 'ورودی',
    output: 'خروجی',
    reads: 'خواندن از کش',
    writes: 'نوشتن در کش',
    reported: 'هزینهٔ گزارش‌شده (دلار)',
    estimate: 'هزینهٔ برآوردی (دلار)',
    withoutUsage: 'بدون گزارش توکن',
    withoutTokens: 'بدون تعداد کل توکن',
    unknownCost: 'هزینهٔ نامشخص',
    byProvider: 'مصرف توکن به تفکیک سرویس‌دهنده هوش مصنوعی',
    daily: 'به تفکیک روز',
    models: 'به تفکیک مدل',
    agents: 'به تفکیک دستیار درسی',
    unknownAgent: 'بدون دستیار مشخص',
    allRows: 'نمایش همه',
    fewerRows: 'نمایش کمتر',
    prices: 'تعرفهٔ مدل‌ها',
    priceNote: 'نرخ‌ها به دلار برای هر میلیون توکن‌اند، به‌جز هزینهٔ هر درخواست. نرخ نامشخص را خالی بگذارید؛ صفر فقط برای نرخ رایگان است.',
    noModels: 'برای ثبت تعرفه، در بخش ارائه‌دهندگان مدلی اضافه یا دریافت کنید.',
    select: 'انتخاب مدل',
    unknownPrice: 'برای این مدل نرخی ذخیره نشده است.',
    provider: 'فهرست ارائه‌دهنده',
    manual: 'نرخ دستی',
    incomplete: 'این تعرفه برای برآورد همهٔ اجزای یک درخواست کافی نیست.',
    edit: 'ثبت دستی تعرفه',
    source: 'منبع (نشانی یا مرجع)',
    date: 'تاریخ بررسی',
    fee: 'دلار برای هر درخواست (اختیاری)',
    save: 'ذخیرهٔ نرخ دستی',
    reset: 'حذف نرخ دستی',
    saved: 'نرخ ذخیره شد.',
    removed: 'نرخ دستی حذف شد.',
    failed: 'نرخ ذخیره نشد. دوباره تلاش کنید.',
    invalid: 'نرخ معتبر ورودی و خروجی، منبع و تاریخ بررسی را وارد کنید.',
  },
};

type Copy = (typeof copy)[Language];
function makeFormatters(language: Language) {
  return {
    number: new Intl.NumberFormat(language === 'fa' ? 'fa-IR' : 'en-US'),
    money: new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', minimumFractionDigits: 2, maximumFractionDigits: 6 }),
    date: new Intl.DateTimeFormat(language === 'fa' ? 'fa-IR' : 'en-US', { dateStyle: 'medium', timeZone: 'UTC' }),
  };
}
type Formatters = ReturnType<typeof makeFormatters>;
const numeric = (n: number | undefined, fmt: Intl.NumberFormat) => (n === undefined ? '—' : fmt.format(n));
function usd(n: number | undefined, fmt: Intl.NumberFormat) {
  return n !== undefined && n > 0 && n < 0.000001 ? '< $0.000001' : numeric(n, fmt);
}
function compactTok(n: number | undefined, fmt: Intl.NumberFormat) {
  if (n === undefined) return '—';
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(2)}M`;
  if (n >= 1_000) return `${(n / 1_000).toFixed(1)}k`;
  return fmt.format(n);
}

function Ledger({
  title,
  rows,
  label,
  text,
  fmt,
  language,
}: {
  title: string;
  rows: UsageGroup[];
  label: (row: UsageGroup) => string;
  text: Copy;
  fmt: Formatters;
  language: Language;
}) {
  const [expanded, setExpanded] = useState(false);
  const id = useId();
  const cols: [keyof UsageTotals, string][] = [
    ['requests', text.requests],
    ['totalTokens', text.tokens],
    ['inputTokens', text.input],
    ['outputTokens', text.output],
    ['reportedUsd', text.reported],
    ['estimatedUsd', text.estimate],
  ];
  return (
    <section aria-labelledby={id} className={`min-w-0 rounded-2xl border ${rule} bg-[var(--bg-canvas)] p-4 sm:p-5`}>
      <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2 border-b border-[var(--border-subtle)] pb-3">
        <h4 id={id} className="text-sm font-bold text-[var(--text-primary)]">{title}</h4>
        {rows.length > 5 && (
          <button
            type="button"
            className={`rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-1 text-[11px] font-semibold transition-colors hover:border-[var(--border-strong)] hover:text-[var(--text-primary)] ${muted}`}
            aria-expanded={expanded}
            aria-controls={`${id}-rows`}
            onClick={() => setExpanded(!expanded)}
          >
            {expanded ? text.fewerRows : text.allRows} ({fmt.number.format(rows.length)})
          </button>
        )}
      </div>
      <ul id={`${id}-rows`} className="mt-3 space-y-2.5">
        {(expanded ? rows : rows.slice(0, 5)).map((row) => (
          <li
            key={row.key}
            className="rounded-xl border border-[var(--border-subtle)]/80 bg-[var(--bg-surface)]/70 p-3 transition-colors hover:border-[var(--border-strong)]"
          >
            <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
              <bdi className="min-w-0 break-words text-xs font-bold text-[var(--text-primary)]">
                {label(row)}
              </bdi>
              {row.detail && (
                <span className={`text-[11px] font-medium ${muted}`}>
                  <bdi>{row.detail}</bdi>
                </span>
              )}
            </div>
            <dl className="mt-2.5 grid grid-cols-2 gap-2 text-[11px] sm:grid-cols-4">
              {cols.map(([key, name]) => {
                const money = key === 'reportedUsd' || key === 'estimatedUsd';
                const n = row[key];
                if (money && n === undefined) return null;
                return (
                  <div
                    key={key}
                    className="flex flex-col gap-0.5 rounded-lg border border-[var(--border-subtle)]/60 bg-[var(--bg-canvas)]/70 px-2.5 py-1.5"
                  >
                    <dt className={`truncate text-[10px] ${muted}`}>{name}</dt>
                    <dd
                      dir={money ? 'ltr' : language === 'fa' ? 'rtl' : 'ltr'}
                      className="truncate text-xs font-bold tabular-nums text-[var(--text-primary)]"
                    >
                      {money ? usd(n, fmt.money) : numeric(n, fmt.number)}
                    </dd>
                  </div>
                );
              })}
            </dl>
          </li>
        ))}
      </ul>
    </section>
  );
}

function RateForm({
  pricing,
  save,
  text,
}: {
  pricing?: ModelPricing;
  save: (next: ModelPricing | undefined) => void | Promise<void>;
  text: Copy;
}) {
  const [status, setStatus] = useState<{ type: 'success' | 'error'; text: string }>();
  const [pending, setPending] = useState(false);
  const [open, setOpen] = useState(false);
  const labels = [text.input, text.output, text.reads, text.writes, text.fee];

  async function persist(next: ModelPricing | undefined) {
    setPending(true);
    setStatus(undefined);
    try {
      await save(next);
      setStatus({ type: 'success', text: next ? text.saved : text.removed });
      setOpen(false);
    } catch {
      setStatus({ type: 'error', text: text.failed });
    } finally {
      setPending(false);
    }
  }

  function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const data = new FormData(e.currentTarget);
    const rate = (key: string) => String(data.get(key) ?? '').trim();
    const next: ModelPricing = {
      origin: 'manual',
      source: rate('source'),
      checkedAt: rate('checkedAt'),
      inputUsdPerMillion: parseUsdRate(rate('inputUsdPerMillion')) ?? NaN,
      outputUsdPerMillion: parseUsdRate(rate('outputUsdPerMillion')) ?? NaN,
      cacheReadUsdPerMillion: rate('cacheReadUsdPerMillion') ? parseUsdRate(rate('cacheReadUsdPerMillion')) ?? NaN : undefined,
      cacheWriteUsdPerMillion: rate('cacheWriteUsdPerMillion') ? parseUsdRate(rate('cacheWriteUsdPerMillion')) ?? NaN : undefined,
      requestUsd: rate('requestUsd') ? parseUsdRate(rate('requestUsd')) ?? NaN : undefined,
    };
    if (!isValidPricing(next)) return setStatus({ type: 'error', text: text.invalid });
    void persist(next);
  }

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap gap-2">
        <button type="button" className={buttonClass} aria-expanded={open} disabled={pending} onClick={() => { setOpen(!open); setStatus(undefined); }}>
          {text.edit}
        </button>
        {pricing?.origin === 'manual' && (
          <button type="button" className={buttonClass} disabled={pending} onClick={() => void persist(undefined)}>
            {text.reset}
          </button>
        )}
      </div>
      {open && (
        <form noValidate onSubmit={submit} className="space-y-3 pt-2">
          <fieldset disabled={pending} className="grid min-w-0 grid-cols-1 gap-3 sm:grid-cols-2">
            <legend className="sr-only">{text.edit}</legend>
            {rates.map((key, i) => (
              <label key={key} className="grid gap-1 text-xs">
                <span className={muted}>{labels[i]}</span>
                <input name={key} inputMode="decimal" dir="ltr" defaultValue={pricing?.[key] ?? ''} className={inputClass} />
              </label>
            ))}
            <label className="grid gap-1 text-xs">
              <span className={muted}>{text.date}</span>
              <input name="checkedAt" type="date" dir="ltr" defaultValue={pricing?.checkedAt ?? new Date().toISOString().slice(0, 10)} className={inputClass} />
            </label>
            <label className="grid gap-1 text-xs sm:col-span-2">
              <span className={muted}>{text.source}</span>
              <input name="source" dir="auto" defaultValue={pricing?.source ?? ''} className={inputClass} />
            </label>
          </fieldset>
          <button type="submit" disabled={pending} className={`${buttonClass} bg-[var(--accent-cta)] text-[var(--accent-cta-fg)] border-transparent`}>
            {text.save}
          </button>
        </form>
      )}
      {status && (
        <p role="status" className={status.type === 'error' ? 'text-xs text-[var(--danger)]' : 'text-xs text-[var(--success)]'}>
          {status.text}
        </p>
      )}
    </div>
  );
}

export function UsageTab({ language, records, providers, loading, loadError, getPricing, onSavePricing }: UsageTabProps) {
  const [days, setDays] = useState<number | null>(30);
  const models = useMemo(
    () =>
      providers.flatMap((provider) =>
        provider.models.map((model) => ({
          key: JSON.stringify([provider.id, model.id]),
          providerId: provider.id,
          modelId: model.id,
          label: `${provider.name} / ${model.name}`,
        }))
      ),
    [providers]
  );
  const [selected, setSelected] = useState('');
  const text = copy[language];
  const fa = language === 'fa';
  const fmt = useMemo(() => makeFormatters(language), [language]);
  const filtered = useMemo(() => filterUsageByDays(records, days), [records, days]);
  const summary = useMemo(() => summarizeUsage(filtered), [filtered]);
  const providerRows = useMemo(() => summarizeUsageByProvider(filtered), [filtered]);
  const maxProviderTokens = useMemo(
    () => Math.max(1, ...providerRows.map((p) => p.totalTokens ?? 0)),
    [providerRows]
  );

  const chosen = models.find((m) => m.key === selected) ?? models[0];
  const pricing = chosen && getPricing(chosen.providerId, chosen.modelId);
  const ranges: [number | null, string][] = [
    [1, text.today],
    [7, text.week],
    [30, text.month],
    [null, text.all],
  ];

  const totalCost = (summary.totals.reportedUsd ?? 0) + (summary.totals.estimatedUsd ?? 0);

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h3 className="text-base font-bold text-[var(--text-primary)]">{text.title}</h3>
          <p className={`mt-1 text-xs leading-relaxed ${muted}`}>{text.note}</p>
        </div>
        <div role="group" aria-label={text.range} className="inline-flex flex-wrap gap-1 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-1">
          {ranges.map(([value, label]) => (
            <button
              key={label}
              type="button"
              aria-pressed={days === value}
              onClick={() => setDays(value)}
              className={`min-h-8 rounded-lg px-2.5 text-xs font-semibold transition-colors ${
                days === value
                  ? 'bg-[var(--accent-cta)] text-[var(--accent-cta-fg)]'
                  : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </header>

      {/* Top KPI Cards */}
      {loading ? (
        <p className={`text-sm ${muted}`}>{text.loading}</p>
      ) : loadError ? (
        <p className="text-sm text-[var(--danger)]">{text.loadError}</p>
      ) : (
        <>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3.5">
              <span className="flex items-center gap-1.5 text-[11px] font-semibold text-[var(--text-secondary)]">
                <Activity className="h-3.5 w-3.5 text-[var(--accent)]" />
                {text.requests}
              </span>
              <p dir="ltr" className="mt-1.5 font-mono text-xl font-black text-[var(--text-primary)] text-start">
                {numeric(summary.totals.requests, fmt.number)}
              </p>
            </div>
            <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3.5">
              <span className="flex items-center gap-1.5 text-[11px] font-semibold text-[var(--text-secondary)]">
                <Layers className="h-3.5 w-3.5 text-violet-400" />
                {text.tokens}
              </span>
              <p dir="ltr" className="mt-1.5 font-mono text-xl font-black text-[var(--accent)] text-start">
                {compactTok(summary.totals.totalTokens, fmt.number)}
              </p>
            </div>
            <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3.5">
              <span className="flex items-center gap-1.5 text-[11px] font-semibold text-[var(--text-secondary)]">
                <Cpu className="h-3.5 w-3.5 text-sky-400" />
                {fa ? 'ورودی / خروجی' : 'In / Out'}
              </span>
              <p dir="ltr" className="mt-1.5 font-mono text-sm font-bold text-[var(--text-primary)] text-start">
                {compactTok(summary.totals.inputTokens, fmt.number)} / {compactTok(summary.totals.outputTokens, fmt.number)}
              </p>
            </div>
            <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3.5">
              <span className="flex items-center gap-1.5 text-[11px] font-semibold text-[var(--text-secondary)]">
                <Coins className="h-3.5 w-3.5 text-emerald-400" />
                USD
              </span>
              <p dir="ltr" className="mt-1.5 font-mono text-lg font-black text-emerald-400 text-start">
                {usd(totalCost, fmt.money)}
              </p>
            </div>
          </div>

          {/* 1. Token Usage by AI Provider */}
          <section className="space-y-3 rounded-2xl border border-[var(--border-strong)] bg-[var(--bg-canvas)] p-4 sm:p-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Server className="h-4 w-4 text-[var(--accent)]" />
                <h4 className="text-sm font-bold text-[var(--text-primary)]">{text.byProvider}</h4>
              </div>
              <span className="text-[11px] font-semibold text-[var(--text-muted)]">
                {providerRows.length} {fa ? 'سرویس فعال' : 'active providers'}
              </span>
            </div>

            {providerRows.length === 0 ? (
              <p className={`py-4 text-center text-xs ${muted}`}>{text.empty}</p>
            ) : (
              <div className="space-y-3">
                {providerRows.map((row) => {
                  const pct = Math.max(4, Math.round(((row.totalTokens ?? 0) / maxProviderTokens) * 100));
                  return (
                    <div
                      key={row.key}
                      className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)]/80 p-3"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                        <div className="flex items-center gap-2">
                          <ProviderLogo
                            providerId={row.key}
                            name={row.label}
                            size={16}
                            frameClassName="h-6 w-6 rounded-lg"
                          />
                          <span className="font-bold text-[var(--text-primary)]">{row.label}</span>
                          <span className="rounded-md bg-[var(--bg-canvas)] px-1.5 py-0.5 font-mono text-[10px] text-[var(--text-muted)]">
                            {row.requests} {fa ? 'درخواست' : 'req'}
                          </span>
                        </div>
                        <div className="flex items-center gap-3 font-mono text-[11px]">
                          <span className="text-[var(--text-secondary)]">
                            In: <strong className="text-[var(--text-primary)]">{compactTok(row.inputTokens, fmt.number)}</strong>
                          </span>
                          <span className="text-[var(--text-secondary)]">
                            Out: <strong className="text-[var(--text-primary)]">{compactTok(row.outputTokens, fmt.number)}</strong>
                          </span>
                          <span className="font-black text-[var(--accent)]">
                            {compactTok(row.totalTokens, fmt.number)}
                          </span>
                        </div>
                      </div>
                      <div className="mt-2 h-2 overflow-hidden rounded-full bg-[var(--bg-canvas)]">
                        <div
                          className="h-full rounded-full bg-gradient-to-r from-indigo-500 via-[var(--accent)] to-violet-500 transition-all duration-500"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>

          {/* 2. Dual Jalali (Shamsi) & Gregorian Daily Token Calendar */}
          <TokenCalendar records={records} language={language} embedded />

          {/* 3. Model & Assistant Breakdowns */}
          {filtered.length > 0 && (
            <div className="grid gap-4 lg:grid-cols-2">
              <Ledger title={text.models} rows={summary.byModel} label={(row) => row.label} text={text} fmt={fmt} language={language} />
              <Ledger
                title={text.agents}
                rows={summary.byAgent}
                label={(row) => (isAgentId(row.key) ? AGENTS[row.key].name[language] : text.unknownAgent)}
                text={text}
                fmt={fmt}
                language={language}
              />
            </div>
          )}
        </>
      )}

      {/* 4. Model Pricing Overrides */}
      <section className={`space-y-3 rounded-2xl border ${rule} bg-[var(--bg-canvas)] p-4`}>
        <div className="flex items-center gap-2">
          <ChartNoAxesColumn className="h-4 w-4 text-[var(--accent)]" />
          <h4 className="text-sm font-bold text-[var(--text-primary)]">{text.prices}</h4>
        </div>
        <p className={`text-xs leading-relaxed ${muted}`}>{text.priceNote}</p>
        {!chosen ? (
          <p className={`text-xs ${muted}`}>{text.noModels}</p>
        ) : (
          <div className="space-y-3">
            <label className="block space-y-1.5 text-xs">
              <span className={muted}>{text.select}</span>
              <AnimatedSelect
                value={chosen.key}
                onChange={setSelected}
                dir={fa ? 'rtl' : 'ltr'}
                ariaLabel={text.select}
                options={models.map((m) => ({ value: m.key, label: m.label }))}
              />
            </label>
            {pricing ? (
              <dl className="grid grid-cols-2 gap-x-4 gap-y-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-3 text-xs sm:grid-cols-3">
                {[
                  [text.input, usd(pricing.inputUsdPerMillion, fmt.money)],
                  [text.output, usd(pricing.outputUsdPerMillion, fmt.money)],
                  [text.reads, usd(pricing.cacheReadUsdPerMillion, fmt.money)],
                  [text.writes, usd(pricing.cacheWriteUsdPerMillion, fmt.money)],
                  [text.fee, usd(pricing.requestUsd, fmt.money)],
                  [text.date, fmt.date.format(new Date(`${pricing.checkedAt}T00:00:00Z`))],
                ].map(([label, value]) => (
                  <div key={label}>
                    <dt className="text-[10px] text-[var(--text-muted)]">{label}</dt>
                    <dd className="mt-0.5 font-mono font-semibold text-[var(--text-primary)]" dir="ltr">
                      {value}
                    </dd>
                  </div>
                ))}
              </dl>
            ) : (
              <p className={`text-xs ${muted}`}>{text.unknownPrice}</p>
            )}
            <RateForm key={chosen.key} pricing={pricing} save={(next) => onSavePricing(chosen.providerId, chosen.modelId, next)} text={text} />
          </div>
        )}
      </section>
    </div>
  );
}
