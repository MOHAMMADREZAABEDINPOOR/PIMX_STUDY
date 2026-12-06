'use client';

import React, { createContext, useContext, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Brain, Check, ChevronDown, Loader2, type LucideIcon } from 'lucide-react';
import { cn } from '@/lib/utils';

interface ChainOfThoughtContextValue {
  open: boolean;
  setOpen: (next: boolean) => void;
}

const ChainOfThoughtContext = createContext<ChainOfThoughtContextValue | null>(null);

function useChainOfThought() {
  const ctx = useContext(ChainOfThoughtContext);
  if (!ctx) {
    throw new Error('ChainOfThought components must be used within <ChainOfThought>');
  }
  return ctx;
}

export function ChainOfThought({
  defaultOpen = false,
  open: controlledOpen,
  onOpenChange,
  className,
  children,
}: {
  defaultOpen?: boolean;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  className?: string;
  children: React.ReactNode;
}) {
  const [uncontrolledOpen, setUncontrolledOpen] = useState(defaultOpen);
  const isControlled = controlledOpen !== undefined;
  const open = isControlled ? controlledOpen : uncontrolledOpen;
  const setOpen = (next: boolean) => {
    if (!isControlled) setUncontrolledOpen(next);
    onOpenChange?.(next);
  };

  return (
    <ChainOfThoughtContext.Provider value={{ open, setOpen }}>
      <div
        className={cn(
          'w-full overflow-hidden rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)]/85 backdrop-blur-md transition-colors hover:border-[var(--border-strong)]',
          className,
        )}
      >
        {children}
      </div>
    </ChainOfThoughtContext.Provider>
  );
}

export function ChainOfThoughtHeader({
  children,
  shimmer = false,
  badge,
  icon: Icon = Brain,
  className,
}: {
  children?: React.ReactNode;
  shimmer?: boolean;
  badge?: React.ReactNode;
  icon?: LucideIcon;
  className?: string;
}) {
  const { open, setOpen } = useChainOfThought();

  return (
    <button
      type="button"
      aria-expanded={open}
      onClick={() => setOpen(!open)}
      className={cn(
        'flex w-full cursor-pointer items-center justify-between gap-2.5 px-3.5 py-2.5 text-start text-xs transition-colors hover:bg-[var(--bg-elevated)]/60',
        className,
      )}
    >
      <span className="flex min-w-0 flex-1 items-center gap-2.5">
        <span
          className={cn(
            'flex h-6 w-6 shrink-0 items-center justify-center rounded-lg border border-[var(--border-subtle)] bg-[var(--accent-soft)] text-[var(--accent)]',
            shimmer && 'animate-pulse',
          )}
        >
          <Icon className="h-3.5 w-3.5" strokeWidth={1.85} />
        </span>
        <span
          className={cn(
            'min-w-0 truncate font-semibold',
            shimmer
              ? 'bg-gradient-to-r from-[var(--text-primary)] via-[var(--accent)] to-[var(--text-primary)] bg-[length:200%_100%] bg-clip-text text-transparent animate-[shimmer_2.2s_linear_infinite]'
              : 'text-[var(--text-secondary)]',
          )}
        >
          {children || 'Chain of Thought'}
        </span>
      </span>

      <span className="flex shrink-0 items-center gap-2">
        {badge}
        <ChevronDown
          className={cn(
            'h-3.5 w-3.5 text-[var(--text-muted)] transition-transform duration-200',
            open && 'rotate-180',
          )}
          strokeWidth={1.85}
        />
      </span>
    </button>
  );
}

export function ChainOfThoughtContent({
  className,
  children,
}: {
  className?: string;
  children: React.ReactNode;
}) {
  const { open } = useChainOfThought();

  return (
    <AnimatePresence initial={false}>
      {open && (
        <motion.div
          initial={{ height: 0, opacity: 0 }}
          animate={{ height: 'auto', opacity: 1 }}
          exit={{ height: 0, opacity: 0 }}
          transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
          className="overflow-hidden border-t border-[var(--border-subtle)]/80"
        >
          <div className={cn('space-y-3 px-4 py-3', className)}>{children}</div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

export function ChainOfThoughtStep({
  icon: Icon,
  label,
  status = 'complete',
  isLast = false,
  children,
  className,
}: {
  icon?: LucideIcon;
  label: React.ReactNode;
  status?: 'complete' | 'active' | 'pending';
  isLast?: boolean;
  children?: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={cn('relative flex gap-3 text-xs', className)}>
      <div className="relative flex flex-col items-center">
        <span
          className={cn(
            'flex h-5 w-5 shrink-0 items-center justify-center rounded-full border text-[10px]',
            status === 'active'
              ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]'
              : status === 'complete'
                ? 'border-emerald-500/40 bg-emerald-500/15 text-emerald-400'
                : 'border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-[var(--text-muted)]',
          )}
        >
          {status === 'active' ? (
            <Loader2 className="h-3 w-3 animate-spin" strokeWidth={2} />
          ) : Icon ? (
            <Icon className="h-3 w-3" strokeWidth={1.85} />
          ) : (
            <Check className="h-3 w-3" strokeWidth={2.2} />
          )}
        </span>
        {!isLast && (
          <span className="mt-1 w-px flex-1 bg-[var(--border-subtle)]" aria-hidden="true" />
        )}
      </div>

      <div className={cn('min-w-0 flex-1', !isLast && 'pb-2')}>
        <p
          dir="auto"
          className={cn(
            'leading-relaxed',
            status === 'active'
              ? 'font-semibold text-[var(--text-primary)]'
              : status === 'complete'
                ? 'font-medium text-[var(--text-secondary)]'
                : 'text-[var(--text-muted)]',
          )}
        >
          {label}
        </p>
        {children && <div className="mt-2">{children}</div>}
      </div>
    </div>
  );
}

export function ChainOfThoughtSearchResults({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return <div className={cn('flex flex-wrap gap-1.5', className)}>{children}</div>;
}

export function ChainOfThoughtSearchResult({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <span
      className={cn(
        'inline-flex items-center rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-2 py-0.5 text-[11px] font-medium text-[var(--text-secondary)]',
        className,
      )}
    >
      {children}
    </span>
  );
}

export function ChainOfThoughtImage({
  caption,
  children,
  className,
}: {
  caption?: string;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <figure className={cn('space-y-1.5', className)}>
      <div className="overflow-hidden rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-1.5">
        {children}
      </div>
      {caption && <figcaption className="text-[11px] text-[var(--text-muted)]">{caption}</figcaption>}
    </figure>
  );
}
