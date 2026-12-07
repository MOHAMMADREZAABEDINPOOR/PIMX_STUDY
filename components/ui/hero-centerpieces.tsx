'use client';

import React, { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Atom, BookOpenCheck, CheckCircle2, Cpu, Download, KeyRound, ShieldCheck, Sparkles, Terminal, Zap } from 'lucide-react';
import { RollingText } from '@/components/ui/rolling-text';
import { TypewriterEffectSmooth } from '@/components/ui/typewriter-effect';
import { TypingText, TypingTextCursor } from '@/components/ui/motion-primitives';
import ShinyText from '@/components/react-bits/ShinyText';
import { ProviderLogo } from '@/components/ProviderLogo';
import { cn } from '@/lib/utils';

/* -------------------------------------------------------------------------- */
/* Reusable Animated 5x5 MotionGrid + RotatingText + MorphingText             */
/* -------------------------------------------------------------------------- */

const GRID_PATTERNS: number[][] = [
  [1, 0, 1, 0, 1, 0, 1, 1, 1, 0, 1, 1, 1, 1, 1, 0, 1, 1, 1, 0, 1, 0, 1, 0, 1],
  [0, 1, 1, 1, 0, 1, 0, 0, 0, 1, 1, 0, 1, 0, 1, 1, 0, 0, 0, 1, 0, 1, 1, 1, 0],
  [1, 1, 0, 1, 1, 1, 0, 1, 0, 1, 0, 1, 1, 1, 0, 1, 0, 1, 0, 1, 1, 1, 0, 1, 1],
  [0, 0, 1, 0, 0, 0, 1, 1, 1, 0, 1, 1, 1, 1, 1, 0, 1, 1, 1, 0, 0, 0, 1, 0, 0],
];

export function MotionGrid({ className }: { className?: string }) {
  const [step, setStep] = useState(0);
  useEffect(() => {
    const id = window.setInterval(() => setStep((s) => (s + 1) % GRID_PATTERNS.length), 1500);
    return () => window.clearInterval(id);
  }, []);

  const cells = GRID_PATTERNS[step];
  return (
    <div
      className={cn('grid grid-cols-5 gap-1.5 rounded-2xl border border-[var(--border-strong)] bg-[var(--bg-canvas)]/75 p-3 backdrop-blur-md', className)}
      aria-hidden="true"
    >
      {cells.map((active, i) => (
        <motion.span
          key={i}
          animate={{
            scale: active ? 1 : 0.72,
            opacity: active ? 1 : 0.2,
          }}
          transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
          className={cn(
            'h-3.5 w-3.5 rounded-[5px] transition-colors sm:h-4 sm:w-4',
            active
              ? 'bg-[var(--accent)] shadow-[0_0_12px_var(--accent)]'
              : 'bg-[var(--border-strong)]'
          )}
        />
      ))}
    </div>
  );
}

export function RotatingText({
  items,
  className,
}: {
  items: string[];
  className?: string;
}) {
  const [index, setIndex] = useState(0);
  useEffect(() => {
    if (items.length <= 1) return;
    const id = window.setInterval(() => setIndex((i) => (i + 1) % items.length), 2100);
    return () => window.clearInterval(id);
  }, [items.length]);

  return (
    <span className={cn('relative inline-flex h-[1.45em] min-w-[10ch] items-center overflow-hidden', className)}>
      <AnimatePresence mode="wait">
        <motion.span
          key={items[index]}
          initial={{ y: 18, opacity: 0, filter: 'blur(4px)' }}
          animate={{ y: 0, opacity: 1, filter: 'blur(0px)' }}
          exit={{ y: -18, opacity: 0, filter: 'blur(4px)' }}
          transition={{ duration: 0.32, ease: [0.22, 1, 0.36, 1] }}
          className="inline-block whitespace-nowrap"
        >
          {items[index]}
        </motion.span>
      </AnimatePresence>
    </span>
  );
}

export function MorphingText({
  words,
  className,
}: {
  words: string[];
  className?: string;
}) {
  const [index, setIndex] = useState(0);
  useEffect(() => {
    if (words.length <= 1) return;
    const id = window.setInterval(() => setIndex((i) => (i + 1) % words.length), 2000);
    return () => window.clearInterval(id);
  }, [words.length]);

  return (
    <div className={cn('relative flex min-h-[3.5rem] items-center justify-center', className)}>
      <AnimatePresence mode="wait">
        <motion.span
          key={words[index]}
          initial={{ opacity: 0, scale: 0.88, filter: 'blur(8px)', letterSpacing: '0.16em' }}
          animate={{ opacity: 1, scale: 1, filter: 'blur(0px)', letterSpacing: '0.06em' }}
          exit={{ opacity: 0, scale: 1.08, filter: 'blur(8px)', letterSpacing: '0.16em' }}
          transition={{ duration: 0.42, ease: [0.22, 1, 0.36, 1] }}
          className="bg-gradient-to-r from-[var(--text-primary)] via-[var(--accent)] to-[var(--text-primary)] bg-clip-text font-mono text-4xl font-black text-transparent sm:text-5xl"
        >
          {words[index]}
        </motion.span>
      </AnimatePresence>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* Page-Specific Unique Hero Centerpieces                                     */
/* -------------------------------------------------------------------------- */

/** /about: Wavy Motion spring characters + Dual-Core Architecture Orbit */
export function AboutHeroCenterpiece({ fa }: { fa: boolean }) {
  const letters = 'DUAL CORE'.split('');
  return (
    <div
      dir="ltr"
      className="relative flex w-full max-w-[440px] flex-col items-center justify-center gap-4 overflow-hidden rounded-3xl border border-[var(--border-strong)] bg-[var(--bg-surface)]/80 px-6 py-7 backdrop-blur-xl shadow-[0_24px_64px_rgba(0,0,0,0.22)]"
    >
      <div className="flex items-center gap-2 rounded-full border border-[var(--accent)]/35 bg-[var(--accent-soft)] px-3 py-1 text-[11px] font-bold text-[var(--accent)]">
        <Cpu className="h-3.5 w-3.5" />
        <span>{fa ? 'معماری دو دستیار مستقل' : 'ISOLATED DUAL-AGENT ARCHITECTURE'}</span>
      </div>

      <div className="flex flex-wrap items-center justify-center gap-0.5 font-mono text-3xl font-black tracking-tight sm:text-4xl">
        {letters.map((ch, idx) =>
          ch === ' ' ? (
            <span key={idx} className="w-3" />
          ) : (
            <motion.span
              key={idx}
              animate={{ y: [0, -6, 0] }}
              transition={{
                duration: 2.2,
                repeat: Infinity,
                delay: idx * 0.11,
                ease: 'easeInOut',
              }}
              className={cn(
                'inline-block',
                idx < 4 ? 'text-[var(--accent)]' : 'text-[var(--text-primary)]'
              )}
            >
              {ch}
            </motion.span>
          )
        )}
      </div>

      <div className="grid w-full grid-cols-2 gap-2.5 text-xs">
        <div className="flex items-center gap-2 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)]/90 px-3 py-2.5">
          <BookOpenCheck className="h-4 w-4 shrink-0 text-[var(--accent)]" />
          <div className="min-w-0">
            <p className="truncate font-bold text-[var(--text-primary)]">Discrete Math</p>
            <p className="truncate font-mono text-[10px] text-[var(--text-muted)]">Proof · Induction</p>
          </div>
        </div>
        <div className="flex items-center gap-2 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)]/90 px-3 py-2.5">
          <Atom className="h-4 w-4 shrink-0 text-[var(--success)]" />
          <div className="min-w-0">
            <p className="truncate font-bold text-[var(--text-primary)]">Physics I</p>
            <p className="truncate font-mono text-[10px] text-[var(--text-muted)]">SI · Vectors</p>
          </div>
        </div>
      </div>

      <div className="font-mono text-[11px] font-bold tracking-widest text-[var(--text-secondary)]">
        <RollingText text="3-AGENT VERIFICATION · 500-WORD MEMORY" />
      </div>
    </div>
  );
}

/** /guide: Bold Kinetic TypewriterEffectSmooth inside high-contrast HoloMosaic HUD */
export function GuideHeroCenterpiece({ fa }: { fa: boolean }) {
  return (
    <div
      dir="ltr"
      className="relative flex w-full max-w-[450px] flex-col items-center justify-center gap-4 overflow-hidden rounded-3xl border border-[var(--border-strong)] bg-[var(--bg-surface)]/92 px-6 py-7 backdrop-blur-2xl shadow-[0_24px_64px_rgba(0,0,0,0.34)]"
    >
      <div className="flex w-full items-center justify-between border-b border-[var(--border-subtle)] pb-3 text-[11px] font-bold">
        <span className="inline-flex items-center gap-1.5 text-[var(--accent)]">
          <Sparkles className="h-3.5 w-3.5" />
          <span>{fa ? 'پلی‌بوک تعاملی مطالعه' : 'INTERACTIVE PLAYBOOK HUD'}</span>
        </span>
        <span className="rounded-md bg-[var(--accent-soft)] px-2 py-0.5 font-mono text-[10px] text-[var(--accent)]">
          v2.4 LIVE
        </span>
      </div>

      <div className="py-1 text-center">
        <TypewriterEffectSmooth
          words={[
            { text: 'STUDY', className: 'text-2xl sm:text-3xl font-black text-[var(--text-primary)]' },
            { text: 'PLAYBOOK', className: 'text-2xl sm:text-3xl font-black text-[var(--accent)]' },
          ]}
          cursorClassName="bg-[var(--accent)]"
        />
      </div>

      <div className="grid w-full grid-cols-3 gap-2 text-center">
        <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)]/90 px-2.5 py-2.5">
          <p className="font-mono text-lg font-black text-[var(--accent)]">9</p>
          <p className="text-[10px] font-semibold text-[var(--text-secondary)]">{fa ? 'حالت مطالعه' : 'Modes'}</p>
        </div>
        <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)]/90 px-2.5 py-2.5">
          <p className="font-mono text-lg font-black text-[var(--success)]">7</p>
          <p className="text-[10px] font-semibold text-[var(--text-secondary)]">{fa ? 'سطح تفکر' : 'Efforts'}</p>
        </div>
        <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)]/90 px-2.5 py-2.5">
          <p className="font-mono text-lg font-black text-amber-400">8</p>
          <p className="text-[10px] font-semibold text-[var(--text-secondary)]">{fa ? 'دایره خطا' : 'Diagnostics'}</p>
        </div>
      </div>
    </div>
  );
}

/** /providers & /services: 5x5 Animated MotionGrid + RotatingText live status showcase */
export function ServicesHeroCenterpiece({ fa }: { fa: boolean }) {
  return (
    <div
      dir="ltr"
      className="relative flex w-full max-w-[450px] flex-col items-center justify-center gap-4 overflow-hidden rounded-3xl border border-[var(--border-strong)] bg-[var(--bg-surface)]/85 px-6 py-7 backdrop-blur-xl shadow-[0_24px_64px_rgba(0,0,0,0.22)]"
    >
      <div className="flex w-full items-center gap-4">
        <MotionGrid className="shrink-0" />
        <div className="min-w-0 flex-1 space-y-2">
          <div className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-0.5 text-[10px] font-bold text-emerald-400">
            <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-emerald-400" />
            <span>{fa ? 'مسیریاب هوشمند فعال' : 'ACTIVE ROUTER MESH'}</span>
          </div>
          <div className="font-mono text-xl font-black text-[var(--text-primary)] sm:text-2xl">
            <RotatingText
              items={['15+ PROVIDERS', '429 AUTO-ROTATE', '5 PROTOCOLS', 'LOCAL OLLAMA']}
            />
          </div>
          <p className="text-xs leading-relaxed text-[var(--text-secondary)]">
            {fa ? 'چرخش کلید چندگانه و پروکسی محدود HTTPS' : 'Multi-key failover pools & CORS proxy routing'}
          </p>
        </div>
      </div>

      <div className="flex w-full items-center justify-between border-t border-[var(--border-subtle)] pt-3 font-mono text-[11px] font-bold text-[var(--text-muted)]">
        <span>BYOK DIRECT</span>
        <span className="text-[var(--accent)]">· ZERO LOCK-IN ·</span>
        <span>FALLBACK CHAIN</span>
      </div>
    </div>
  );
}

/** /api & /api-sources: MorphingText + ShinyText cycling through live provider names */
const MORPH_PROVIDERS = [
  { id: 'gemini', label: 'GEMINI', quota: 'FREE 1M CTX' },
  { id: 'anthropic', label: 'CLAUDE', quota: 'SONNET · OPUS' },
  { id: 'deepseek', label: 'DEEPSEEK', quota: 'R1 · V3' },
  { id: 'openrouter', label: 'OPENROUTER', quota: '200+ MODELS' },
  { id: 'ollama', label: 'OLLAMA', quota: '100% LOCAL' },
];

export function ApiSourcesHeroCenterpiece({ fa }: { fa: boolean }) {
  const [tick, setTick] = useState(0);
  useEffect(() => {
    const id = window.setInterval(() => setTick((t) => (t + 1) % MORPH_PROVIDERS.length), 2000);
    return () => window.clearInterval(id);
  }, []);

  const current = MORPH_PROVIDERS[tick];
  return (
    <div
      dir="ltr"
      className="relative flex w-full max-w-[450px] flex-col items-center justify-center gap-4 overflow-hidden rounded-3xl border border-[var(--border-strong)] bg-[var(--bg-surface)]/85 px-6 py-7 backdrop-blur-xl shadow-[0_24px_64px_rgba(0,0,0,0.22)]"
    >
      <div className="flex w-full items-center justify-between text-[11px] font-bold">
        <span className="inline-flex items-center gap-1.5 text-[var(--accent)]">
          <KeyRound className="h-3.5 w-3.5" />
          <ShinyText text={fa ? 'فهرست زنده کلیدهای رایگان' : 'LIVE PROVIDER STREAM'} speed={2.6} />
        </span>
        <span className="rounded-full border border-[var(--border-strong)] bg-[var(--bg-canvas)] px-2.5 py-0.5 font-mono text-[10px] text-[var(--text-primary)]">
          {current.quota}
        </span>
      </div>

      <div className="relative flex min-h-[3.25rem] items-center justify-center overflow-hidden">
        <AnimatePresence mode="wait">
          <motion.div
            key={current.label}
            initial={{ opacity: 0, y: 8, filter: 'blur(4px)' }}
            animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
            exit={{ opacity: 0, y: -8, filter: 'blur(4px)' }}
            transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
            dir="ltr"
            className="bg-gradient-to-r from-[var(--text-primary)] via-[var(--accent)] to-[var(--text-primary)] bg-clip-text text-3xl font-black tracking-[0.08em] text-transparent sm:text-4xl"
          >
            {current.label}
          </motion.div>
        </AnimatePresence>
      </div>

      <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
        {MORPH_PROVIDERS.map((p, idx) => {
          const active = idx === tick;
          return (
            <button
              key={p.id}
              type="button"
              onClick={() => setTick(idx)}
              className={cn(
                'inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-bold transition-all',
                active
                  ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)] scale-105'
                  : 'border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-[var(--text-muted)] hover:text-[var(--text-primary)]'
              )}
            >
              <ProviderLogo providerId={p.id} name={p.label} size={13} frameClassName="h-4 w-4 rounded-sm" />
              <span>{p.label}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

/** /install: Interactive TypingText PWA terminal snippet badge */
export function InstallTypingBadge({ fa }: { fa: boolean }) {
  return (
    <div
      dir="ltr"
      className="mt-5 inline-flex max-w-full items-center gap-2.5 rounded-2xl border border-[var(--border-strong)] bg-[var(--bg-surface)]/85 px-4 py-2.5 font-mono text-xs backdrop-blur-md"
    >
      <Terminal className="h-3.5 w-3.5 shrink-0 text-[var(--accent)]" />
      <span className="text-[var(--text-muted)]">$</span>
      <TypingText
        text={[
          'pwa install --manifest=/manifest.webmanifest',
          'service-worker status: offline-ready',
          'icons: 192px · 512px · apple-touch-icon',
        ]}
        duration={45}
        delay={80}
        holdDelay={1800}
        loop
        className="font-semibold text-[var(--text-primary)]"
      >
        <TypingTextCursor className="ms-1 inline-block h-[1em] w-[2px] translate-y-[0.12em] rounded-full bg-[var(--accent)]" />
      </TypingText>
    </div>
  );
}

/** /plans: Sleek Tier Matrix & Key Lock-In Free Badge */
export function PlansHeroCenterpiece({ fa }: { fa: boolean }) {
  return (
    <div
      dir="ltr"
      className="relative flex w-full max-w-[440px] flex-col items-center justify-center gap-4 overflow-hidden rounded-3xl border border-[var(--border-strong)] bg-[var(--bg-surface)]/85 px-6 py-7 backdrop-blur-xl shadow-[0_24px_64px_rgba(0,0,0,0.22)]"
    >
      <div className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/35 bg-emerald-500/10 px-3 py-1 text-[11px] font-bold text-emerald-400">
        <ShieldCheck className="h-3.5 w-3.5" />
        <span>{fa ? 'بدون اشتراک اجباری' : 'ZERO SUBSCRIPTION LOCK-IN'}</span>
      </div>
      <div className="font-mono text-3xl font-black tracking-tight text-[var(--text-primary)] sm:text-4xl">
        <RollingText text="FREE · BYOK · CLOUD" />
      </div>
      <div className="grid w-full grid-cols-2 gap-2.5 text-xs">
        <div className="flex items-center gap-2 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)]/90 px-3 py-2.5">
          <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" />
          <span className="font-semibold text-[var(--text-primary)]">{fa ? 'کلید رایگان شخصی' : 'Own Free Keys'}</span>
        </div>
        <div className="flex items-center gap-2 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)]/90 px-3 py-2.5">
          <Download className="h-4 w-4 shrink-0 text-[var(--accent)]" />
          <span className="font-semibold text-[var(--text-primary)]">{fa ? 'حافظه محلی ۵۰۰ کلمه' : 'Local 500w Memory'}</span>
        </div>
      </div>
    </div>
  );
}
