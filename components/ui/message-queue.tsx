'use client';

import { AnimatePresence, motion } from 'motion/react';
import { ArrowUp, X } from 'lucide-react';
import type { AttachmentItem, Language } from '@/lib/types';

export interface QueuedMessageItem {
  id: string;
  text: string;
  attachments: AttachmentItem[];
}

export interface MessageQueueProps {
  runningText?: string;
  items: QueuedMessageItem[];
  onRemove: (id: string) => void;
  language: Language;
}

export function MessageQueue({ runningText, items, onRemove, language }: MessageQueueProps) {
  if (items.length === 0) return null;
  const fa = language === 'fa';

  return (
    <div data-slot="message-queue" className="mx-auto mb-2 max-w-[780px] space-y-1.5 px-1">
      {runningText && (
        <div className="flex items-center gap-2 rounded-xl border border-[var(--accent)]/30 bg-[var(--accent-soft)] px-3 py-1.5 text-xs">
          <span className="h-2 w-2 shrink-0 rounded-full bg-[var(--accent)] animate-pulse" />
          <span className="min-w-0 flex-1 truncate font-medium text-[var(--text-primary)]">
            {runningText}
          </span>
          <span className="shrink-0 font-mono-tabular text-[10px] font-bold text-[var(--accent)]">
            {fa ? 'در حال اجرا' : 'running'}
          </span>
        </div>
      )}

      <div className="flex items-center justify-between px-1 text-[11px] text-[var(--text-muted)]">
        <span className="font-semibold">
          {fa ? `${items.length} پیام در صف` : `${items.length} queued`}
        </span>
        <span>{fa ? 'پس از پایان پاسخ فعلی ارسال می‌شود' : 'sends when this finishes'}</span>
      </div>

      <ul className="space-y-1.5">
        <AnimatePresence initial={false}>
          {items.map((item, idx) => (
            <motion.li
              key={item.id}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, x: fa ? 12 : -12 }}
              transition={{ duration: 0.18 }}
              className="flex items-center gap-2.5 rounded-2xl border border-[var(--border-strong)] bg-[var(--bg-surface)] py-2 pe-2 ps-3 text-xs shadow-xs"
            >
              <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[var(--bg-elevated)] font-mono-tabular text-[10px] font-bold text-[var(--accent)]">
                {idx + 1}
              </span>
              <span className="min-w-0 flex-1 truncate text-[var(--text-primary)]">
                {item.text || item.attachments.map((a) => a.name).join(', ')}
              </span>
              <ArrowUp className="h-3.5 w-3.5 shrink-0 text-[var(--text-muted)]" />
              <button
                type="button"
                onClick={() => onRemove(item.id)}
                aria-label={fa ? 'حذف از صف' : 'Remove from queue'}
                className="flex h-6 w-6 shrink-0 items-center justify-center rounded-lg text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)] hover:text-[var(--danger)]"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </motion.li>
          ))}
        </AnimatePresence>
      </ul>
    </div>
  );
}
