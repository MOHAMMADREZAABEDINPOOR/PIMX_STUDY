'use client';

import React, { useEffect, useRef, useState } from 'react';
import { motion, useScroll, useSpring, AnimatePresence } from 'motion/react';
import {
  Atom,
  CheckCircle2,
  GitFork,
  Play,
  RotateCcw,
} from 'lucide-react';
import ThoughtLine from '@/components/react-bits/ThoughtLine';
import { useSitePrefs } from '@/components/site/SiteContext';

export function ScrollProgressBar() {
  const { scrollYProgress } = useScroll();
  const scaleX = useSpring(scrollYProgress, {
    stiffness: 180,
    damping: 28,
    restDelta: 0.001,
  });

  return (
    <motion.div
      aria-hidden="true"
      style={{ scaleX }}
      className="fixed inset-x-0 top-0 z-50 h-[3px] origin-right ltr:origin-left bg-gradient-to-r from-[var(--accent)] via-amber-300 to-[var(--success)]"
    />
  );
}

interface SpotlightCardProps {
  children: React.ReactNode;
  className?: string;
}

export function SpotlightCard({ children, className = '' }: SpotlightCardProps) {
  const ref = useRef<HTMLDivElement>(null);

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const el = ref.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    el.style.setProperty('--spot-x', `${x}px`);
    el.style.setProperty('--spot-y', `${y}px`);
  };

  return (
    <div ref={ref} onMouseMove={handleMouseMove} className={`spotlight-card ${className}`}>
      {children}
    </div>
  );
}

const DEMO_SCENARIOS = {
  physics: {
    questionFa: 'جسمی به جرم ۴ کیلوگرم روی سطح شیب‌دار ۳۰ درجه رها می‌شود. شتاب آن چقدر است؟',
    questionEn: 'A 4 kg block is released on a 30° inclined plane. What is its acceleration?',
    clarificationFa: 'آیا سطح را بدون اصطکاک فرض کنیم یا ضریب اصطکاک جنبشی (μk) مشخص است؟',
    clarificationEn: 'Should we assume a frictionless plane or apply kinetic friction (μk)?',
    optionsFa: ['بدون اصطکاک (μk = 0)', 'با اصطکاک جنبشی μk = 0.2'],
    optionsEn: ['Frictionless (μk = 0)', 'With friction (μk = 0.2)'],
    tracesFa: [
      '۱. استخراج داده‌ها: جرم m = 4 kg، زاویهٔ سطح شیب‌دار θ = 30°.',
      '۲. انتخاب محور مختصات هم‌راستا با سطح شیب‌دار رو به پایین.',
      '۳. تجزیهٔ وزن: mg·sin(30°) موازی سطح، mg·cos(30°) عمود بر سطح.',
      '۴. کنترل دیمانسیون واحدها در سیستم SI (m/s²)...',
    ],
    tracesEn: [
      '1. Parse givens: mass m = 4 kg, incline angle θ = 30°.',
      '2. Align x-axis parallel to the inclined plane downward.',
      '3. Decompose gravity into mg·sin(30°) and normal force mg·cos(30°).',
      '4. Verify dimensional consistency in SI units (m/s²)...',
    ],
    answersFa: [
      'در حالت بدون اصطکاک، نیروی خالص mg·sin(30°) است؛ جرم ساده می‌شود و شتاب a = g·sin(30°) ≈ 4.9 m/s² به دست می‌آید.',
      'با اصطکاک μk = 0.2، نیروی اصطکاک μk·mg·cos(30°) کم می‌شود و شتاب a ≈ 3.20 m/s² خواهد بود.',
    ],
    answersEn: [
      'Without friction, net force is mg·sin(30°); mass cancels cleanly to give a = g·sin(30°) ≈ 4.9 m/s².',
      'With μk = 0.2, kinetic friction opposes motion so a = g(sin30° − 0.2·cos30°) ≈ 3.20 m/s².',
    ],
  },
  discrete: {
    questionFa: 'آیا گراف ساده‌ای با ۶ رأس وجود دارد که درجهٔ همهٔ رأس‌ها برابر ۳ باشد؟',
    questionEn: 'Does a simple graph with 6 vertices exist where every vertex has degree 3?',
    clarificationFa: 'آیا فقط شرط لازم را بررسی کنیم یا اثبات با لم دست‌دادن + نمونه می‌خواهی؟',
    clarificationEn: 'Do you want only the existence check or a handshake-lemma proof plus example?',
    optionsFa: ['اثبات با لم دست‌دادن + نمونه', 'فقط بررسی شرط لازم'],
    optionsEn: ['Handshake lemma proof + example', 'Necessary condition check only'],
    tracesFa: [
      '۱. مجموع درجات = ۶ × ۳ = ۱۸ (زوج است؛ شرط لم دست‌دادن برقرار).',
      '۲. بررسی حداکثر درجهٔ مجاز در گراف ساده: n − 1 = 5 ≥ 3.',
      '۳. ساخت یک نمونهٔ معتبر ۳-منتظم: گراف دوگانهٔ کامل K3,3 با ۹ یال.',
      '۴. کنترل نبود طوقه و یال چندگانه تأیید شد.',
    ],
    tracesEn: [
      '1. Degree sum = 6 × 3 = 18 (even; satisfies Handshake Lemma).',
      '2. Simple graph degree bound check: n − 1 = 5 ≥ 3.',
      '3. Construct 3-regular witness: complete bipartite graph K3,3 (9 edges).',
      '4. Confirm zero self-loops or parallel edges.',
    ],
    answersFa: [
      'بله! مجموع درجات ۱۸ (زوج) است و گراف دوگانهٔ کامل K3,3 یک نمونهٔ سادهٔ ۶ رأسی ۳-منتظم با ۹ یال است.',
      'بله، شرط لازم برقرار است چون مجموع درجات ۱۸ عدد زوج بوده و ۳ ≤ ۵ است.',
    ],
    answersEn: [
      'Yes! Degree sum is 18 (even) and complete bipartite K3,3 provides a valid simple 6-vertex 3-regular graph.',
      'Yes, necessary conditions hold cleanly since 6 × 3 = 18 is even and 3 ≤ 5.',
    ],
  },
} as const;

export function InteractiveThinkingDemo() {
  const { fa } = useSitePrefs();
  const [subject, setSubject] = useState<'physics' | 'discrete'>('physics');
  const [selectedOption, setSelectedOption] = useState<number | null>(null);
  const [phase, setPhase] = useState<'idle' | 'thinking' | 'done'>('idle');
  const [visibleSteps, setVisibleSteps] = useState(0);
  const [elapsed, setElapsed] = useState(0);

  const scenario = DEMO_SCENARIOS[subject];
  const traces = fa ? scenario.tracesFa : scenario.tracesEn;
  const options = fa ? scenario.optionsFa : scenario.optionsEn;
  const answers = fa ? scenario.answersFa : scenario.answersEn;

  const resetDemo = (nextSubject?: 'physics' | 'discrete') => {
    if (nextSubject) setSubject(nextSubject);
    setSelectedOption(null);
    setPhase('idle');
    setVisibleSteps(0);
    setElapsed(0);
  };

  const runSimulation = (optIndex: number) => {
    setSelectedOption(optIndex);
    setPhase('thinking');
    setVisibleSteps(1);
    setElapsed(0);
  };

  useEffect(() => {
    if (phase !== 'thinking') return;
    const start = Date.now();
    const timer = window.setInterval(() => {
      const ms = Date.now() - start;
      setElapsed(ms);
      const step = Math.min(traces.length, Math.floor(ms / 520) + 1);
      setVisibleSteps(step);
      if (ms >= 2300) {
        setPhase('done');
        clearInterval(timer);
      }
    }, 80);
    return () => clearInterval(timer);
  }, [phase, traces.length]);

  return (
    <div
      data-ui
      className="rounded-3xl border border-[var(--border-strong)] bg-[var(--bg-surface)] p-5 shadow-[var(--shadow-soft)] sm:p-6"
    >
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border-subtle)] pb-4">
        <div className="flex items-center gap-1.5 rounded-xl bg-[var(--bg-elevated)] p-1">
          <button
            type="button"
            onClick={() => resetDemo('physics')}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition-colors whitespace-nowrap ${
              subject === 'physics'
                ? 'bg-[var(--accent-cta)] text-[var(--accent-cta-fg)]'
                : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
            }`}
          >
            <Atom className="h-3.5 w-3.5" />
            <span>{fa ? 'فیزیک ۱' : 'Physics I'}</span>
          </button>
          <button
            type="button"
            onClick={() => resetDemo('discrete')}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition-colors whitespace-nowrap ${
              subject === 'discrete'
                ? 'bg-[var(--accent-cta)] text-[var(--accent-cta-fg)]'
                : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
            }`}
          >
            <GitFork className="h-3.5 w-3.5" />
            <span>{fa ? 'ریاضی گسسته' : 'Discrete Math'}</span>
          </button>
        </div>

        <button
          type="button"
          onClick={() => resetDemo()}
          className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-2.5 py-1.5 text-xs font-medium text-[var(--text-secondary)] transition-colors hover:border-[var(--accent)] hover:text-[var(--text-primary)]"
        >
          <RotateCcw className="h-3.5 w-3.5" />
          <span>{fa ? 'بازنشانی دمو' : 'Reset'}</span>
        </button>
      </div>

      {/* Student Message */}
      <div className="mb-4 flex justify-end">
        <div className="max-w-[90%] rounded-2xl rounded-te-sm bg-[var(--bg-elevated)] px-4 py-3 text-sm leading-relaxed text-[var(--text-primary)]">
          {fa ? scenario.questionFa : scenario.questionEn}
        </div>
      </div>

      {/* Clarification Card */}
      <div className="mb-4 rounded-2xl border border-[var(--accent)]/35 bg-[var(--bg-canvas)] p-4">
        <p className="text-xs font-bold text-[var(--accent)]">
          {fa ? 'رفع ابهام پیش از حل' : 'Pre-solve clarification'}
        </p>
        <p className="mt-1.5 text-sm font-semibold text-[var(--text-primary)]">
          {fa ? scenario.clarificationFa : scenario.clarificationEn}
        </p>
        <div className="mt-3 flex flex-wrap gap-2">
          {options.map((opt, idx) => {
            const active = selectedOption === idx;
            return (
              <button
                key={opt}
                type="button"
                onClick={() => runSimulation(idx)}
                className={`inline-flex items-center gap-2 rounded-xl border px-3.5 py-2 text-xs font-bold transition-transform active:scale-[0.97] ${
                  active
                    ? 'border-[var(--accent)] bg-[var(--accent-cta)] text-[var(--accent-cta-fg)]'
                    : 'border-[var(--border-strong)] bg-[var(--bg-surface)] text-[var(--text-primary)] hover:border-[var(--accent)]'
                }`}
              >
                <Play className="h-3 w-3" />
                <span>{opt}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Live ThoughtLine Thinking Bar */}
      <AnimatePresence mode="wait">
        {phase !== 'idle' && (
          <motion.div
            key={`${subject}-${selectedOption}`}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
            className="space-y-3"
          >
            <div className="pimx-thinking-shell" data-thinking={phase === 'thinking' ? 'true' : 'false'}>
              <div className="relative overflow-hidden rounded-[15px] bg-[var(--bg-canvas)] px-4 py-3.5">
                <ThoughtLine
                  label={fa ? 'در حال استدلال مرحله‌به‌مرحله و بررسی واحدها…' : 'Deriving step-by-step & checking units…'}
                  doneLabel={fa ? 'تحلیل منطقی کامل شد در' : 'Verified reasoning in'}
                  steps={traces.slice(0, visibleSteps)}
                  working={phase === 'thinking'}
                  elapsed={elapsed / 1000}
                  collapsible={true}
                  collapseOnSettle={false}
                  glyph="sparkle"
                  color="var(--text-primary)"
                  glyphColor="var(--accent)"
                  fontSize={13.5}
                  shimmer={true}
                  shimmerDuration={1.8}
                />
                {phase === 'thinking' && <div className="pimx-thinking-progress" />}
              </div>
            </div>

            {phase === 'done' && selectedOption !== null && (
              <motion.div
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                className="flex items-start gap-2.5 rounded-xl border border-[var(--success)]/35 bg-[var(--success-soft)] p-3.5 text-xs leading-relaxed text-[var(--text-primary)]"
              >
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[var(--success)]" />
                <p>{answers[selectedOption]}</p>
              </motion.div>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
