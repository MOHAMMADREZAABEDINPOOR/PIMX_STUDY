'use client';

import { Play, Trash2 } from 'lucide-react';
import type { Language } from '@/lib/types';

export interface StoppedRunProps {
  reason?: string;
  onContinue: () => void;
  onDiscard: () => void;
  language: Language;
}

export function StoppedRun({ reason, onContinue, onDiscard, language }: StoppedRunProps) {
  const fa = language === 'fa';
  const label = reason ?? (fa ? 'متوقف‌شده توسط شما' : 'stopped by you');

  return (
    <div
      data-slot="stopped-run"
      className="mt-2 flex flex-wrap items-center gap-2 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/75 px-3 py-2 text-xs"
    >
      <span className="inline-flex items-center gap-1.5 rounded-full border border-[var(--warning)]/35 bg-[var(--warning-soft)] px-2.5 py-0.5 text-[11px] font-semibold text-[var(--warning)]">
        <span className="inline-block h-2 w-2 rounded-xs bg-current" aria-hidden="true" />
        <span>{label}</span>
      </span>

      <div className="ms-auto flex items-center gap-1.5">
        <button
          type="button"
          onClick={onContinue}
          className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--accent-cta)] px-3 py-1 text-xs font-semibold text-[var(--accent-cta-fg)] hover:opacity-95"
        >
          <Play className="h-3 w-3" />
          <span>{fa ? 'ادامه' : 'Continue'}</span>
        </button>
        <button
          type="button"
          onClick={onDiscard}
          className="inline-flex items-center gap-1 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-1 text-xs font-medium text-[var(--text-secondary)] hover:border-[var(--danger)]/45 hover:text-[var(--danger)]"
        >
          <Trash2 className="h-3 w-3" />
          <span>{fa ? 'حذف' : 'Discard'}</span>
        </button>
      </div>
    </div>
  );
}
