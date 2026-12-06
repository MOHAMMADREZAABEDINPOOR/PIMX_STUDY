'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { AlertCircle, CheckCircle2, Info, X } from 'lucide-react';
import { cn } from '@/lib/utils';

export type NotificationTone = 'info' | 'success' | 'warning' | 'error';

export interface StackNotification {
  id: string;
  title: string;
  description?: string;
  tone?: NotificationTone;
  durationMs?: number;
}

const EVENT_NAME = 'pimx-notify';

export function pushSiteNotification(input: Omit<StackNotification, 'id'> & { id?: string }) {
  if (typeof window === 'undefined') return;
  const detail: StackNotification = {
    id: input.id || `n-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    tone: input.tone || 'info',
    durationMs: input.durationMs ?? 4500,
    title: input.title,
    description: input.description,
  };
  window.dispatchEvent(new CustomEvent<StackNotification>(EVENT_NAME, { detail }));
}

export interface NotificationStackProps {
  items?: StackNotification[];
  onDismiss?: (id: string) => void;
  className?: string;
  maxVisible?: number;
}

const TONE_STYLES: Record<NotificationTone, { border: string; icon: React.ReactNode }> = {
  info: {
    border: 'border-indigo-400/35 bg-slate-950/90 text-slate-100',
    icon: <Info className="h-4 w-4 text-indigo-400 shrink-0" />,
  },
  success: {
    border: 'border-emerald-400/35 bg-slate-950/90 text-slate-100',
    icon: <CheckCircle2 className="h-4 w-4 text-emerald-400 shrink-0" />,
  },
  warning: {
    border: 'border-amber-400/40 bg-slate-950/90 text-slate-100',
    icon: <AlertCircle className="h-4 w-4 text-amber-400 shrink-0" />,
  },
  error: {
    border: 'border-rose-400/40 bg-slate-950/90 text-slate-100',
    icon: <AlertCircle className="h-4 w-4 text-rose-400 shrink-0" />,
  },
};

export function NotificationStack({
  items,
  onDismiss,
  className,
  maxVisible = 4,
}: NotificationStackProps) {
  const [internalItems, setInternalItems] = useState<StackNotification[]>([]);
  const activeItems = items ?? internalItems;

  const dismiss = useCallback(
    (id: string) => {
      if (onDismiss) {
        onDismiss(id);
      } else {
        setInternalItems((prev) => prev.filter((item) => item.id !== id));
      }
    },
    [onDismiss],
  );

  useEffect(() => {
    if (items !== undefined) return;
    const handler = (ev: Event) => {
      const detail = (ev as CustomEvent<StackNotification>).detail;
      if (!detail) return;
      setInternalItems((prev) => [detail, ...prev].slice(0, maxVisible + 2));
      const ms = detail.durationMs ?? 4500;
      if (ms > 0) {
        window.setTimeout(() => {
          setInternalItems((prev) => prev.filter((item) => item.id !== detail.id));
        }, ms);
      }
    };
    window.addEventListener(EVENT_NAME, handler);
    return () => window.removeEventListener(EVENT_NAME, handler);
  }, [items, maxVisible]);

  const visible = activeItems.slice(0, maxVisible);

  return (
    <div
      aria-live="polite"
      aria-atomic="false"
      className={cn(
        'pointer-events-none fixed top-4 left-1/2 z-[9999] flex w-[calc(100%-2rem)] max-w-sm -translate-x-1/2 flex-col gap-2',
        className,
      )}
    >
      <AnimatePresence initial={false} mode="popLayout">
        {visible.map((item, idx) => {
          const style = TONE_STYLES[item.tone || 'info'];
          return (
            <motion.div
              key={item.id}
              layout
              initial={{ opacity: 0, y: -22, scale: 0.94 }}
              animate={{
                opacity: 1 - idx * 0.08,
                y: 0,
                scale: 1 - idx * 0.025,
              }}
              exit={{ opacity: 0, y: -16, scale: 0.92 }}
              transition={{ type: 'spring', stiffness: 380, damping: 28 }}
              className={cn(
                'pointer-events-auto origin-top flex items-start gap-2.5 rounded-2xl border px-3.5 py-3 shadow-2xl backdrop-blur-xl',
                style.border,
              )}
              role="status"
            >
              <div className="mt-0.5">{style.icon}</div>
              <div className="min-w-0 flex-1 text-xs leading-relaxed">
                <p className="font-semibold text-white">{item.title}</p>
                {item.description ? (
                  <p className="mt-0.5 text-slate-300">{item.description}</p>
                ) : null}
              </div>
              <button
                type="button"
                onClick={() => dismiss(item.id)}
                aria-label="Dismiss notification"
                className="rounded-lg p-1 text-slate-400 transition hover:bg-white/10 hover:text-white"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </motion.div>
          );
        })}
      </AnimatePresence>
    </div>
  );
}

export default NotificationStack;
