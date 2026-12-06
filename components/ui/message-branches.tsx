'use client';

import { ChevronLeft, ChevronRight } from 'lucide-react';
import type { Language } from '@/lib/types';

export interface MessageBranchesProps {
  activeBranch: number;
  branchCount: number;
  onSelectBranch: (index: number) => void;
  language: Language;
}

export function MessageBranches({
  activeBranch,
  branchCount,
  onSelectBranch,
  language,
}: MessageBranchesProps) {
  if (branchCount <= 1) return null;
  const fa = language === 'fa';
  const PrevIcon = fa ? ChevronRight : ChevronLeft;
  const NextIcon = fa ? ChevronLeft : ChevronRight;

  return (
    <div
      data-slot="message-branches"
      className="inline-flex items-center gap-0.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-1 py-0.5 text-xs"
    >
      <button
        type="button"
        disabled={activeBranch <= 0}
        onClick={() => onSelectBranch(Math.max(0, activeBranch - 1))}
        aria-label={fa ? 'پاسخ قبلی' : 'Show previous response'}
        className="flex h-6 w-6 items-center justify-center rounded-md text-[var(--text-secondary)] transition-colors hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)] disabled:pointer-events-none disabled:opacity-35"
      >
        <PrevIcon className="h-3.5 w-3.5" />
      </button>
      <span className="font-mono-tabular px-1.5 text-[11px] font-semibold tabular-nums text-[var(--text-secondary)]">
        {activeBranch + 1} / {branchCount}
      </span>
      <button
        type="button"
        disabled={activeBranch >= branchCount - 1}
        onClick={() => onSelectBranch(Math.min(branchCount - 1, activeBranch + 1))}
        aria-label={fa ? 'پاسخ بعدی' : 'Show next response'}
        className="flex h-6 w-6 items-center justify-center rounded-md text-[var(--text-secondary)] transition-colors hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)] disabled:pointer-events-none disabled:opacity-35"
      >
        <NextIcon className="h-3.5 w-3.5" />
      </button>
    </div>
  );
}
