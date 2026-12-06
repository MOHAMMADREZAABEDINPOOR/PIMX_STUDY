'use client';

import { useEffect, useId, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Check, ChevronDown } from 'lucide-react';

export interface AnimatedSelectOption {
  value: string;
  label: string;
}

interface AnimatedSelectProps {
  value: string;
  onChange: (value: string) => void;
  options: ReadonlyArray<AnimatedSelectOption>;
  placeholder?: string;
  ariaLabel?: string;
  ariaDescribedBy?: string;
  dir?: 'ltr' | 'rtl' | 'auto';
  className?: string;
  disabled?: boolean;
}

export function AnimatedSelect({
  value,
  onChange,
  options,
  placeholder,
  ariaLabel,
  ariaDescribedBy,
  dir = 'auto',
  className = '',
  disabled = false,
}: AnimatedSelectProps) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const listboxId = useId();

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (e: PointerEvent) => {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('pointerdown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('pointerdown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [open]);

  const activeOption = options.find((opt) => opt.value === value);
  const displayLabel = activeOption?.label ?? placeholder ?? '';

  return (
    <div ref={rootRef} className={`relative ${className}`}>
      <button
        type="button"
        disabled={disabled}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={listboxId}
        aria-label={ariaLabel}
        aria-describedby={ariaDescribedBy}
        onClick={() => !disabled && setOpen((v) => !v)}
        className={`flex min-h-[42px] w-full items-center justify-between gap-2.5 rounded-xl border px-3.5 py-2 text-start text-xs font-medium transition-colors ${
          open
            ? 'border-[var(--accent)] bg-[var(--bg-elevated)] text-[var(--text-primary)]'
            : 'border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-primary)] hover:border-[var(--border-strong)]'
        } disabled:cursor-not-allowed disabled:opacity-50`}
      >
        <span dir={dir} className="min-w-0 flex-1 truncate">
          {displayLabel}
        </span>
        <ChevronDown
          className={`h-4 w-4 shrink-0 text-[var(--text-muted)] transition-transform duration-200 ${
            open ? 'rotate-180 text-[var(--accent)]' : ''
          }`}
          strokeWidth={1.9}
        />
      </button>

      <AnimatePresence>
        {open && (
          <motion.ul
            id={listboxId}
            role="listbox"
            initial={{ opacity: 0, y: -6, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -4, scale: 0.97 }}
            transition={{ duration: 0.16, ease: [0.22, 1, 0.36, 1] }}
            className="darsai-scroll absolute inset-x-0 top-[calc(100%+6px)] z-50 max-h-60 min-w-[180px] overflow-y-auto rounded-2xl border border-[var(--border-strong)] bg-[var(--bg-surface)] p-1.5 shadow-[var(--shadow-soft)]"
          >
            {options.map((opt, idx) => {
              const selected = opt.value === value;
              return (
                <motion.li
                  key={`${opt.value}-${idx}`}
                  role="option"
                  aria-selected={selected}
                  initial={{ opacity: 0, x: -6 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: Math.min(idx * 0.02, 0.14), duration: 0.16 }}
                >
                  <button
                    type="button"
                    onClick={() => {
                      onChange(opt.value);
                      setOpen(false);
                    }}
                    className={`flex min-h-[36px] w-full items-center justify-between gap-2 rounded-xl px-3 py-1.5 text-start text-xs transition-colors ${
                      selected
                        ? 'bg-[var(--accent-soft)] font-bold text-[var(--accent)]'
                        : 'text-[var(--text-primary)] hover:bg-[var(--bg-elevated)]'
                    }`}
                  >
                    <span dir={dir} className="min-w-0 flex-1 truncate">
                      {opt.label}
                    </span>
                    {selected && <Check className="h-3.5 w-3.5 shrink-0 text-[var(--accent)]" strokeWidth={2.2} />}
                  </button>
                </motion.li>
              );
            })}
          </motion.ul>
        )}
      </AnimatePresence>
    </div>
  );
}
