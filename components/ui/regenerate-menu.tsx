'use client';

import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { ChevronDown, Sparkles } from 'lucide-react';
import type { Language, ProviderConfig } from '@/lib/types';

export interface RegenerateMenuProps {
  providers: ProviderConfig[];
  currentModelId?: string;
  currentProviderId?: string;
  onPickModel: (providerId: string, modelId: string) => void;
  language: Language;
}

export function RegenerateMenu({
  providers,
  currentModelId,
  currentProviderId,
  onPickModel,
  language,
}: RegenerateMenuProps) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const fa = language === 'fa';

  const options = providers.flatMap((p) =>
    p.models
      .filter((m) => m.enabled)
      .map((m) => ({
        providerId: p.id,
        providerName: p.name,
        modelId: m.id,
        label: m.name || m.id,
        isCurrent: m.id === currentModelId && p.id === currentProviderId,
      }))
  );

  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', onDown);
    window.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDown);
      window.removeEventListener('keydown', onKey);
    };
  }, [open]);

  if (options.length < 2) return null;

  return (
    <div ref={rootRef} data-slot="regenerate-menu" className="relative">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        aria-label={fa ? 'تولید مجدد با مدل دیگر' : 'Regenerate with a different model'}
        className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs text-[var(--text-muted)] transition-colors hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)]"
      >
        <Sparkles className="h-3 w-3 text-[var(--accent)]" />
        <span>{fa ? 'با مدل دیگر' : 'Try model'}</span>
        <ChevronDown className={`h-3 w-3 transition-transform ${open ? 'rotate-180' : ''}`} />
      </button>

      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: 6, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 4, scale: 0.96 }}
            transition={{ duration: 0.16, ease: [0.22, 1, 0.36, 1] }}
            className="darsai-scroll absolute bottom-full start-0 z-50 mb-1.5 max-h-60 w-64 overflow-y-auto rounded-2xl border border-[var(--border-strong)] bg-[var(--bg-surface)] p-1.5 shadow-[var(--shadow-soft)] backdrop-blur-xl"
          >
            {options.map((opt) => (
              <button
                key={`${opt.providerId}:${opt.modelId}`}
                type="button"
                onClick={() => {
                  setOpen(false);
                  onPickModel(opt.providerId, opt.modelId);
                }}
                className={`flex w-full items-center justify-between gap-2 rounded-xl px-2.5 py-2 text-start text-xs transition-colors ${
                  opt.isCurrent
                    ? 'bg-[var(--accent-soft)] font-semibold text-[var(--accent)]'
                    : 'text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)]'
                }`}
              >
                <span className="truncate">{opt.label}</span>
                <span className="shrink-0 text-[10px] text-[var(--text-muted)]">
                  {opt.isCurrent ? (fa ? 'فعلی' : 'current') : opt.providerName}
                </span>
              </button>
            ))}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
