'use client';

import { motion } from 'motion/react';
import { Brain, X } from 'lucide-react';
import type { Language, MemoryCategory } from '@/lib/types';

export interface MemoryChipItem {
  id: string;
  text: string;
  category?: MemoryCategory;
  change: 'added' | 'updated';
}

export interface MemoryChipsProps {
  chips: MemoryChipItem[];
  onForget?: (id: string) => void;
  onOpenMemory?: () => void;
  language: Language;
}

export function MemoryChips({ chips, onForget, onOpenMemory, language }: MemoryChipsProps) {
  if (chips.length === 0) return null;
  const fa = language === 'fa';

  return (
    <div data-slot="memory-chips" className="my-1.5 space-y-1.5 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)]/80 px-3 py-2.5">
      <button
        type="button"
        onClick={onOpenMemory}
        className="flex items-center gap-1.5 text-[11px] font-bold text-[var(--accent)] hover:underline"
      >
        <Brain className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
        <span>
          {fa ? `در حافظه ذخیره شد (${chips.length})` : `remembered ${chips.length}`}
        </span>
      </button>

      <div className="flex flex-wrap gap-1.5">
        {chips.map((chip) => (
          <motion.span
            key={chip.id}
            initial={{ opacity: 0, scale: 0.94 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.25 }}
            className="inline-flex items-center gap-1.5 rounded-full border border-[var(--accent)]/30 bg-[var(--accent-soft)] px-2.5 py-1 text-[11px] font-medium text-[var(--text-primary)]"
          >
            <span className="max-w-[260px] truncate">{chip.text}</span>
            {onForget && (
              <button
                type="button"
                onClick={() => onForget(chip.id)}
                aria-label={fa ? `فراموش کردن "${chip.text}"` : `Forget "${chip.text}"`}
                className="flex h-4 w-4 items-center justify-center rounded-full text-[var(--text-muted)] hover:bg-black/15 hover:text-[var(--danger)] dark:hover:bg-white/15"
              >
                <X className="h-3 w-3" />
              </button>
            )}
          </motion.span>
        ))}
      </div>
    </div>
  );
}
