'use client';

import React from 'react';
import { motion } from 'motion/react';
import { cn } from '@/lib/utils';

export interface ReasoningEffortLevel {
  key: string;
  label: string;
  budget: number;
}

export interface ReasoningEffortProps {
  levels: readonly ReasoningEffortLevel[];
  selectedKey: string;
  onSelect: (key: string) => void;
  label?: string;
  subtitle?: string;
  locale?: 'fa' | 'en';
  disabled?: boolean;
  className?: string;
}

/**
 * Standalone assistant-ui compatible ReasoningEffort element:
 * Displays the selected level and an interactive effort slider.
 */
export function ReasoningEffortControl({
  levels,
  selectedKey,
  onSelect,
  label,
  subtitle,
  locale = 'en',
  disabled = false,
  className,
}: ReasoningEffortProps) {
  const activeIdx = Math.max(
    0,
    levels.findIndex((lvl) => lvl.key === selectedKey),
  );
  const activeLevel = levels[activeIdx] ?? levels[0];
  const sliderPct =
    levels.length > 1 ? (activeIdx / (levels.length - 1)) * 100 : 100;

  return (
    <div
      data-slot="reasoning-effort"
      dir={locale === 'fa' ? 'rtl' : 'ltr'}
      className={cn(
        'flex flex-col gap-3 text-[var(--text-primary)]',
        className,
      )}
    >
      <div className="flex items-center justify-between gap-3">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <p className="text-xs font-extrabold tracking-tight text-[var(--text-primary)]">
              {label ?? (locale === 'fa' ? 'میزان تفکر' : 'Thinking')}
            </p>
            {activeLevel && (
              <span className="rounded-md bg-[var(--accent-soft)] px-1.5 py-0.5 text-[10px] font-bold text-[var(--accent)]">
                {activeLevel.label}
              </span>
            )}
          </div>
          {subtitle && (
            <p className="mt-0.5 text-[11px] leading-snug text-[var(--text-muted)]">
              {subtitle}
            </p>
          )}
        </div>
      </div>

      {/* 2. Interactive horizontal slider bar with clickable step ticks */}
      <div
        role="group"
        aria-label={label ?? (locale === 'fa' ? 'سطح تفکر' : 'Thinking effort')}
        className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2.5"
      >
        <div className="relative flex h-6 items-center">
          <div className="h-2 w-full overflow-hidden rounded-full bg-[var(--border-subtle)]">
            <motion.div
              initial={false}
              animate={{ width: `${sliderPct}%` }}
              transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
              className="h-full rounded-full bg-gradient-to-r from-[var(--accent)] to-cyan-400 shadow-[0_0_12px_var(--accent-glow)]"
            />
          </div>
          <input
            type="range"
            min={0}
            max={Math.max(0, levels.length - 1)}
            step={1}
            disabled={disabled || levels.length <= 1}
            value={activeIdx}
            aria-label={label ?? (locale === 'fa' ? 'نوار میزان تفکر' : 'Thinking effort slider')}
            aria-valuetext={activeLevel?.label}
            onChange={(e) => {
              const next = levels[Number(e.target.value)];
              if (next) onSelect(next.key);
            }}
            className="absolute inset-0 h-full w-full cursor-pointer opacity-0 disabled:cursor-not-allowed"
          />
          <motion.span
            aria-hidden="true"
            initial={false}
            animate={{ insetInlineStart: `calc(${sliderPct}% - 8px)` }}
            transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
            className="pointer-events-none absolute top-1/2 h-4 w-4 -translate-y-1/2 rounded-full border-2 border-white bg-[var(--accent)] shadow-[0_0_10px_var(--accent-glow)]"
          />
        </div>

        <div className="mt-1.5 flex items-center justify-between gap-1">
          {levels.map((level) => {
            const active = level.key === selectedKey;
            return (
              <button
                key={level.key}
                type="button"
                disabled={disabled}
                aria-pressed={active}
                onClick={() => onSelect(level.key)}
                className={cn(
                  'min-w-0 flex-1 cursor-pointer truncate rounded-md py-0.5 text-center text-[10px] font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-50',
                  active
                    ? 'font-extrabold text-[var(--accent)]'
                    : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]',
                )}
              >
                {level.label}
              </button>
            );
          })}
        </div>
      </div>

    </div>
  );
}
