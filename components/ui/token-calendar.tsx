'use client';

import React, { useMemo, useState } from 'react';
import { motion } from 'motion/react';
import {
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  Coins,
  Cpu,
  Layers,
  X,
} from 'lucide-react';
import type { UsageRecord } from '@/lib/usage';
import {
  GREGORIAN_WEEKDAYS_SHORT_EN,
  GREGORIAN_WEEKDAYS_SHORT_FA,
  JALALI_MONTHS_EN,
  JALALI_MONTHS_FA,
  JALALI_WEEKDAYS_SHORT_EN,
  JALALI_WEEKDAYS_SHORT_FA,
  gregorianToJalali,
  jalaliMonthLength,
  jalaliToGregorian,
  jalaliWeekdaySaturdayFirst,
  timestampToGregorianKey,
  toGregorianDateKey,
} from '@/lib/jalali';
import { ProviderLogo } from '@/components/ProviderLogo';
import { cn } from '@/lib/utils';

export type CalendarMode = 'jalali' | 'gregorian';

export interface TokenCalendarProps {
  records: readonly UsageRecord[];
  language: 'fa' | 'en';
  onClose?: () => void;
  embedded?: boolean;
  className?: string;
}

interface DayProviderStat {
  providerId: string;
  providerName: string;
  totalTokens: number;
  inputTokens: number;
  outputTokens: number;
  requests: number;
  models: Array<{ modelName: string; tokens: number; requests: number }>;
}

interface DayBucket {
  dateKey: string;
  inputTokens: number;
  outputTokens: number;
  totalTokens: number;
  requests: number;
  usd: number;
  providers: DayProviderStat[];
}

const GREGORIAN_MONTHS_SHORT_EN = [
  'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec',
] as const;

function formatCompact(n: number): string {
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1)}M`;
  if (n >= 1_000) return `${(n / 1_000).toFixed(1)}k`;
  return String(n);
}

export function TokenCalendar({
  records,
  language,
  onClose,
  embedded = false,
  className,
}: TokenCalendarProps) {
  const fa = language === 'fa';
  const todayG = useMemo(() => {
    const d = new Date();
    return { gy: d.getFullYear(), gm: d.getMonth() + 1, gd: d.getDate() };
  }, []);
  const todayJ = useMemo(() => gregorianToJalali(todayG.gy, todayG.gm, todayG.gd), [todayG]);
  const todayKey = toGregorianDateKey(todayG.gy, todayG.gm, todayG.gd);

  const [calMode, setCalMode] = useState<CalendarMode>(fa ? 'jalali' : 'gregorian');
  const [gCursor, setGCursor] = useState({ year: todayG.gy, month: todayG.gm }); // month 1..12
  const [jCursor, setJCursor] = useState({ year: todayJ.jy, month: todayJ.jm }); // month 1..12
  const [selectedKey, setSelectedKey] = useState<string>(todayKey);

  // Aggregate daily records by YYYY-MM-DD local date key + per-provider + per-model
  const { buckets, maxDayTokens } = useMemo(() => {
    const rawMap = new Map<
      string,
      {
        inputTokens: number;
        outputTokens: number;
        totalTokens: number;
        requests: number;
        usd: number;
        providersMap: Map<
          string,
          {
            providerId: string;
            providerName: string;
            totalTokens: number;
            inputTokens: number;
            outputTokens: number;
            requests: number;
            modelsMap: Map<string, { modelName: string; tokens: number; requests: number }>;
          }
        >;
      }
    >();

    for (const rec of records) {
      const key = timestampToGregorianKey(rec.createdAt);
      const input = rec.usage?.inputTokens ?? 0;
      const output = rec.usage?.outputTokens ?? 0;
      const total = rec.usage?.totalTokens ?? input + output;
      const usd = rec.cost?.usd ?? 0;

      let day = rawMap.get(key);
      if (!day) {
        day = { inputTokens: 0, outputTokens: 0, totalTokens: 0, requests: 0, usd: 0, providersMap: new Map() };
        rawMap.set(key, day);
      }
      day.inputTokens += input;
      day.outputTokens += output;
      day.totalTokens += total;
      day.requests += 1;
      day.usd += usd;

      const pid = rec.providerId || 'unknown';
      const pname = rec.providerName || pid;
      let prov = day.providersMap.get(pid);
      if (!prov) {
        prov = {
          providerId: pid,
          providerName: pname,
          totalTokens: 0,
          inputTokens: 0,
          outputTokens: 0,
          requests: 0,
          modelsMap: new Map(),
        };
        day.providersMap.set(pid, prov);
      }
      prov.totalTokens += total;
      prov.inputTokens += input;
      prov.outputTokens += output;
      prov.requests += 1;

      const mName = rec.modelName || rec.modelId || 'Model';
      const mod = prov.modelsMap.get(mName) ?? { modelName: mName, tokens: 0, requests: 0 };
      mod.tokens += total;
      mod.requests += 1;
      prov.modelsMap.set(mName, mod);
    }

    const finalMap = new Map<string, DayBucket>();
    let peak = 0;
    for (const [k, d] of rawMap.entries()) {
      if (d.totalTokens > peak) peak = d.totalTokens;
      const providers: DayProviderStat[] = [...d.providersMap.values()]
        .map((p) => ({
          providerId: p.providerId,
          providerName: p.providerName,
          totalTokens: p.totalTokens,
          inputTokens: p.inputTokens,
          outputTokens: p.outputTokens,
          requests: p.requests,
          models: [...p.modelsMap.values()].sort((a, b) => b.tokens - a.tokens),
        }))
        .sort((a, b) => b.totalTokens - a.totalTokens || b.requests - a.requests);

      finalMap.set(k, {
        dateKey: k,
        inputTokens: d.inputTokens,
        outputTokens: d.outputTokens,
        totalTokens: d.totalTokens,
        requests: d.requests,
        usd: d.usd,
        providers,
      });
    }
    return { buckets: finalMap, maxDayTokens: Math.max(1, peak) };
  }, [records]);

  const monthCells = useMemo(() => {
    const cells: Array<{
      day: number | null;
      dateKey: string | null;
      gy?: number;
      gm?: number;
      gd?: number;
      jy?: number;
      jm?: number;
      jd?: number;
    }> = [];
    if (calMode === 'jalali') {
      const lead = jalaliWeekdaySaturdayFirst(jCursor.year, jCursor.month, 1);
      const len = jalaliMonthLength(jCursor.year, jCursor.month);
      for (let i = 0; i < lead; i++) cells.push({ day: null, dateKey: null });
      for (let d = 1; d <= len; d++) {
        const g = jalaliToGregorian(jCursor.year, jCursor.month, d);
        cells.push({
          day: d,
          dateKey: toGregorianDateKey(g.gy, g.gm, g.gd),
          gy: g.gy,
          gm: g.gm,
          gd: g.gd,
          jy: jCursor.year,
          jm: jCursor.month,
          jd: d,
        });
      }
      return cells;
    }

    const firstWeekday = new Date(gCursor.year, gCursor.month - 1, 1).getDay(); // 0=Sun..6=Sat
    const len = new Date(gCursor.year, gCursor.month, 0).getDate();
    for (let i = 0; i < firstWeekday; i++) cells.push({ day: null, dateKey: null });
    for (let d = 1; d <= len; d++) {
      const j = gregorianToJalali(gCursor.year, gCursor.month, d);
      cells.push({
        day: d,
        dateKey: toGregorianDateKey(gCursor.year, gCursor.month, d),
        gy: gCursor.year,
        gm: gCursor.month,
        gd: d,
        jy: j.jy,
        jm: j.jm,
        jd: j.jd,
      });
    }
    return cells;
  }, [calMode, gCursor, jCursor]);

  const weekdays =
    calMode === 'jalali'
      ? fa
        ? JALALI_WEEKDAYS_SHORT_FA
        : JALALI_WEEKDAYS_SHORT_EN
      : fa
        ? GREGORIAN_WEEKDAYS_SHORT_FA
        : GREGORIAN_WEEKDAYS_SHORT_EN;

  const { monthHeading, secondaryMonthHeading } = useMemo(() => {
    const populated = monthCells.filter((c) => c.day !== null);
    const first = populated[0];
    const last = populated[populated.length - 1];

    if (calMode === 'jalali') {
      const mName = fa ? JALALI_MONTHS_FA[jCursor.month - 1] : JALALI_MONTHS_EN[jCursor.month - 1];
      const yr = fa ? jCursor.year.toLocaleString('fa-IR', { useGrouping: false }) : String(jCursor.year);
      let sec = '';
      if (first?.gy && first?.gm && last?.gy && last?.gm) {
        const m1 = GREGORIAN_MONTHS_SHORT_EN[first.gm - 1];
        const m2 = GREGORIAN_MONTHS_SHORT_EN[last.gm - 1];
        sec =
          first.gy === last.gy
            ? first.gm === last.gm
              ? `${m1} ${first.gy}`
              : `${m1} – ${m2} ${first.gy}`
            : `${m1} ${first.gy} – ${m2} ${last.gy}`;
      }
      return { monthHeading: `${mName} ${yr}`, secondaryMonthHeading: sec };
    }

    const primary = new Intl.DateTimeFormat(fa ? 'fa-IR-u-ca-gregory' : 'en-US', {
      year: 'numeric',
      month: 'long',
    }).format(new Date(gCursor.year, gCursor.month - 1, 1));
    return { monthHeading: primary, secondaryMonthHeading: '' };
  }, [calMode, fa, jCursor, gCursor, monthCells]);

  const monthTotals = useMemo(() => {
    let tokens = 0;
    let requests = 0;
    for (const c of monthCells) {
      if (!c.dateKey) continue;
      const b = buckets.get(c.dateKey);
      if (b) {
        tokens += b.totalTokens;
        requests += b.requests;
      }
    }
    return { tokens, requests };
  }, [monthCells, buckets]);

  const selectedBucket = buckets.get(selectedKey);
  const { selectedJalaliLabel, selectedGregorianLabel } = useMemo(() => {
    const [gy, gm, gd] = selectedKey.split('-').map(Number);
    if (!gy || !gm || !gd) {
      return { selectedJalaliLabel: selectedKey, selectedGregorianLabel: selectedKey };
    }
    const j = gregorianToJalali(gy, gm, gd);
    const mName = fa ? JALALI_MONTHS_FA[j.jm - 1] : JALALI_MONTHS_EN[j.jm - 1];
    const dayStr = fa ? j.jd.toLocaleString('fa-IR') : String(j.jd);
    const yrStr = fa ? j.jy.toLocaleString('fa-IR', { useGrouping: false }) : String(j.jy);
    const gStr = new Intl.DateTimeFormat('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    }).format(new Date(gy, gm - 1, gd));
    return {
      selectedJalaliLabel: `${dayStr} ${mName} ${yrStr}`,
      selectedGregorianLabel: gStr,
    };
  }, [selectedKey, fa]);

  const shiftMonth = (delta: number) => {
    if (calMode === 'jalali') {
      setJCursor((prev) => {
        let m = prev.month + delta;
        let y = prev.year;
        while (m < 1) {
          m += 12;
          y -= 1;
        }
        while (m > 12) {
          m -= 12;
          y += 1;
        }
        return { year: y, month: m };
      });
    } else {
      setGCursor((prev) => {
        const d = new Date(prev.year, prev.month - 1 + delta, 1);
        return { year: d.getFullYear(), month: d.getMonth() + 1 };
      });
    }
  };

  const jumpToToday = () => {
    setJCursor({ year: todayJ.jy, month: todayJ.jm });
    setGCursor({ year: todayG.gy, month: todayG.gm });
    setSelectedKey(todayKey);
  };

  const PrevIcon = fa ? ChevronRight : ChevronLeft;
  const NextIcon = fa ? ChevronLeft : ChevronRight;

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      dir={fa ? 'rtl' : 'ltr'}
      className={cn(
        'w-full rounded-3xl border border-[var(--border-strong)] bg-[var(--bg-surface)]/95 p-4 text-[var(--text-primary)] backdrop-blur-xl sm:p-5',
        !embedded && 'shadow-[0_24px_80px_rgba(0,0,0,0.45)] max-w-lg',
        className
      )}
    >
      {/* Top Header + Calendar Mode Switcher */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border-subtle)] pb-3.5">
        <div className="flex items-center gap-2.5">
          <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-[var(--accent-soft)] text-[var(--accent)]">
            <CalendarDays className="h-4 w-4" />
          </span>
          <div>
            <h3 className="text-sm font-bold text-[var(--text-primary)]">
              {fa ? 'تقویم مصرف روزانهٔ توکن' : 'Daily Token Calendar'}
            </h3>
            <p className="text-[11px] text-[var(--text-secondary)]">
              {fa
                ? `این ماه: ${formatCompact(monthTotals.tokens)} توکن (${monthTotals.requests.toLocaleString('fa-IR')} درخواست)`
                : `Month total: ${formatCompact(monthTotals.tokens)} tokens (${monthTotals.requests} reqs)`}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {/* Dual Jalali <-> Gregorian Switcher */}
          <div
            role="group"
            aria-label={fa ? 'انتخاب نوع تقویم' : 'Calendar system'}
            className="inline-flex rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-1 text-[11px] font-bold"
          >
            <button
              type="button"
              onClick={() => setCalMode('jalali')}
              className={cn(
                'rounded-lg px-2.5 py-1 transition-all',
                calMode === 'jalali'
                  ? 'bg-[var(--accent-cta)] text-[var(--accent-cta-fg)] shadow-xs'
                  : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              )}
            >
              {fa ? 'شمسی (جلالی)' : 'Jalali'}
            </button>
            <button
              type="button"
              onClick={() => setCalMode('gregorian')}
              className={cn(
                'rounded-lg px-2.5 py-1 transition-all',
                calMode === 'gregorian'
                  ? 'bg-[var(--accent-cta)] text-[var(--accent-cta-fg)] shadow-xs'
                  : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              )}
            >
              {fa ? 'میلادی' : 'Gregorian'}
            </button>
          </div>

          {onClose && (
            <button
              type="button"
              onClick={onClose}
              aria-label="Close"
              className="rounded-xl border border-[var(--border-subtle)] p-1.5 text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>
      </div>

      {/* Month Navigator */}
      <div className="mt-3.5 flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => shiftMonth(-1)}
            aria-label={fa ? 'ماه قبل' : 'Previous month'}
            className="flex h-8 w-8 items-center justify-center rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
          >
            <PrevIcon className="h-4 w-4" />
          </button>
          <div className="min-w-[140px] text-center">
            <span className="block text-sm font-extrabold text-[var(--text-primary)]">
              {monthHeading}
            </span>
            {secondaryMonthHeading && (
              <span
                dir={calMode === 'jalali' ? 'ltr' : fa ? 'rtl' : 'ltr'}
                className="block font-mono text-[10px] font-medium text-[var(--text-muted)]"
              >
                {secondaryMonthHeading}
              </span>
            )}
          </div>
          <button
            type="button"
            onClick={() => shiftMonth(1)}
            aria-label={fa ? 'ماه بعد' : 'Next month'}
            className="flex h-8 w-8 items-center justify-center rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
          >
            <NextIcon className="h-4 w-4" />
          </button>
        </div>

        <button
          type="button"
          onClick={jumpToToday}
          className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-1 text-[11px] font-bold text-[var(--accent)] hover:border-[var(--accent)]"
        >
          {fa ? 'امروز' : 'Today'}
        </button>
      </div>

      {/* Weekday Headers */}
      <div
        dir={calMode === 'jalali' ? 'rtl' : fa ? 'rtl' : 'ltr'}
        className="mt-3 grid grid-cols-7 gap-1.5 text-center text-[11px] font-bold text-[var(--text-muted)]"
      >
        {weekdays.map((w) => (
          <div key={w} className="py-1">
            {w}
          </div>
        ))}
      </div>

      {/* Interactive Monthly Heatmap Grid */}
      <div
        dir={calMode === 'jalali' ? 'rtl' : fa ? 'rtl' : 'ltr'}
        className="mt-1 grid grid-cols-7 gap-1.5"
      >
        {monthCells.map((cell, idx) => {
          if (!cell.day || !cell.dateKey) {
            return <div key={`empty-${idx}`} className="h-14 sm:h-[58px]" />;
          }

          const bucket = buckets.get(cell.dateKey);
          const isSelected = selectedKey === cell.dateKey;
          const isToday = todayKey === cell.dateKey;
          const ratio = bucket ? bucket.totalTokens / maxDayTokens : 0;
          const heatClass =
            !bucket || bucket.totalTokens === 0
              ? 'border-[var(--border-subtle)] bg-[var(--bg-canvas)]/60 text-[var(--text-secondary)] hover:border-[var(--border-strong)]'
              : ratio >= 0.7
                ? 'border-violet-500/60 bg-violet-500/25 text-[var(--text-primary)]'
                : ratio >= 0.35
                  ? 'border-indigo-500/50 bg-indigo-500/20 text-[var(--text-primary)]'
                  : 'border-emerald-500/40 bg-emerald-500/15 text-[var(--text-primary)]';

          const secondaryCorner =
            calMode === 'jalali'
              ? cell.gd
                ? cell.gd === 1 && cell.gm
                  ? `1 ${GREGORIAN_MONTHS_SHORT_EN[cell.gm - 1]}`
                  : String(cell.gd)
                : ''
              : '';

          return (
            <button
              key={cell.dateKey}
              type="button"
              onClick={() => setSelectedKey(cell.dateKey!)}
              className={cn(
                'relative flex h-14 flex-col items-center justify-center rounded-xl border px-1 pt-2 text-xs transition-all sm:h-[58px]',
                isSelected
                  ? 'border-[var(--accent)] bg-[var(--accent-cta)] text-[var(--accent-cta-fg)] shadow-[0_0_16px_var(--accent-glow)] scale-[1.03]'
                  : heatClass
              )}
            >
              {isToday && (
                <span
                  className={cn(
                    'absolute start-1.5 top-1.5 h-1.5 w-1.5 rounded-full',
                    isSelected ? 'bg-[var(--accent-cta-fg)]' : 'bg-[var(--accent)]'
                  )}
                />
              )}
              {secondaryCorner && (
                <span
                  dir={calMode === 'jalali' ? 'ltr' : fa ? 'rtl' : 'ltr'}
                  className={cn(
                    'absolute end-1.5 top-1 font-mono text-[8.5px] leading-none',
                    isSelected ? 'text-[var(--accent-cta-fg)]/80' : 'text-[var(--text-muted)]'
                  )}
                >
                  {secondaryCorner}
                </span>
              )}
              <span className="text-[13px] font-extrabold leading-none">
                {fa && calMode === 'jalali' ? cell.day.toLocaleString('fa-IR') : cell.day}
              </span>
              <span
                dir="ltr"
                className={cn(
                  'mt-1 font-mono text-[9px] leading-none',
                  isSelected
                    ? 'text-[var(--accent-cta-fg)]/90 font-semibold'
                    : bucket
                      ? 'font-bold text-[var(--accent)]'
                      : 'text-[var(--text-muted)]'
                )}
              >
                {bucket ? formatCompact(bucket.totalTokens) : '·'}
              </span>
            </button>
          );
        })}
      </div>

      {/* Selected Day Provider & Model Breakdown Panel */}
      <div className="mt-4 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3.5 text-xs sm:p-4">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-subtle)] pb-2.5">
          <div>
            <p className="font-extrabold text-[var(--text-primary)]">
              {calMode === 'jalali' ? selectedJalaliLabel : selectedGregorianLabel}
            </p>
            <p
              dir={calMode === 'jalali' ? 'ltr' : fa ? 'rtl' : 'ltr'}
              className="text-start font-mono text-[10px] text-[var(--text-muted)]"
            >
              {calMode === 'jalali' ? `${selectedGregorianLabel} (${selectedKey})` : selectedKey}
            </p>
          </div>
          <span className="rounded-full bg-[var(--accent-soft)] px-2.5 py-0.5 font-mono text-[11px] font-bold text-[var(--accent)]">
            {selectedBucket
              ? `${formatCompact(selectedBucket.totalTokens)} ${fa ? 'توکن' : 'tokens'} · ${selectedBucket.requests} ${fa ? 'درخواست' : 'reqs'}`
              : fa
                ? 'بدون مصرف'
                : 'No activity'}
          </span>
        </div>

        {selectedBucket ? (
          <div className="mt-3 space-y-3">
            <div className="grid grid-cols-3 gap-2 text-center">
              <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-2">
                <span className="flex items-center justify-center gap-1 text-[10px] text-[var(--text-muted)]">
                  <Layers className="h-3 w-3 text-[var(--accent)]" />
                  {fa ? 'کل' : 'Total'}
                </span>
                <p dir="ltr" className="mt-0.5 font-mono text-xs font-black text-[var(--text-primary)]">
                  {selectedBucket.totalTokens.toLocaleString(fa ? 'fa-IR' : 'en-US')}
                </p>
              </div>
              <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-2">
                <span className="text-[10px] text-[var(--text-muted)]">{fa ? 'ورودی / خروجی' : 'In / Out'}</span>
                <p dir="ltr" className="mt-0.5 font-mono text-xs font-bold text-[var(--text-secondary)]">
                  {formatCompact(selectedBucket.inputTokens)} / {formatCompact(selectedBucket.outputTokens)}
                </p>
              </div>
              <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-2">
                <span className="flex items-center justify-center gap-1 text-[10px] text-[var(--text-muted)]">
                  <Coins className="h-3 w-3 text-emerald-400" />
                  USD
                </span>
                <p dir="ltr" className="mt-0.5 font-mono text-xs font-bold text-emerald-400">
                  {selectedBucket.usd > 0 ? `$${selectedBucket.usd.toFixed(4)}` : '$0.00'}
                </p>
              </div>
            </div>

            <div className="space-y-2">
              <p className="text-[11px] font-bold text-[var(--text-secondary)]">
                {fa ? 'سرویس‌ها و مدل‌های مصرف‌شده در این روز:' : 'Providers & Models used on this date:'}
              </p>
              {selectedBucket.providers.map((prov) => (
                <div
                  key={prov.providerId}
                  className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)]/80 px-3 py-2"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 font-bold text-[var(--text-primary)]">
                      <ProviderLogo
                        providerId={prov.providerId}
                        name={prov.providerName}
                        size={14}
                        frameClassName="h-4 w-4 rounded-xs"
                      />
                      <span>{prov.providerName}</span>
                    </span>
                    <span dir="ltr" className="font-mono text-[11px] font-bold text-[var(--accent)]">
                      {formatCompact(prov.totalTokens)} ({prov.requests} req)
                    </span>
                  </div>
                  <div className="mt-1.5 flex flex-wrap gap-1.5">
                    {prov.models.map((mod) => (
                      <span
                        key={mod.modelName}
                        className="inline-flex items-center gap-1 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-2 py-0.5 font-mono text-[10px] text-[var(--text-secondary)]"
                      >
                        <Cpu className="h-2.5 w-2.5 text-[var(--text-muted)]" />
                        <bdi>{mod.modelName}</bdi>
                        <span className="text-[var(--accent)]">· {formatCompact(mod.tokens)}</span>
                      </span>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>
        ) : (
          <p className="py-4 text-center text-xs text-[var(--text-muted)]">
            {fa
              ? 'در این تاریخ درخواستی ثبت نشده است. روز دیگری با نشانگر توکن را انتخاب کن.'
              : 'No usage recorded for this day. Select another highlighted day to inspect details.'}
          </p>
        )}
      </div>
    </motion.div>
  );
}

export default TokenCalendar;
