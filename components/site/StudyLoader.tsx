'use client';

import { motion, useReducedMotion } from 'motion/react';
import { Loader } from '@/components/ui/loader';
import type { Language } from '@/lib/types';

export interface StudyLoaderProps {
  title?: string;
  titleEn?: string;
  text?: string;
  textEn?: string;
  code?: string;
  language?: Language;
  overlay?: boolean;
  immediate?: boolean;
}

export function StudyLoader({
  title = 'در حال آماده‌سازی PIMXSTUDY',
  titleEn = 'Preparing PIMXSTUDY',
  text = 'فضای مطالعهٔ هوشمند در حال همگام‌سازی است.',
  textEn = 'Syncing your intelligent study workspace.',
  language = 'fa',
  overlay = false,
  immediate = false,
}: StudyLoaderProps) {
  const reducedMotion = useReducedMotion();
  const fa = language === 'fa';

  return (
    <motion.div
      dir={fa ? 'rtl' : 'ltr'}
      lang={language}
      role="status"
      aria-live="polite"
      initial={immediate || reducedMotion ? false : { opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={
        reducedMotion
          ? { opacity: 0, transition: { duration: 0.15 } }
          : {
              opacity: 0,
              scale: 1.015,
              filter: 'blur(8px)',
              transition: { duration: 0.38, ease: [0.22, 1, 0.36, 1] },
            }
      }
      transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
      className={`${
        overlay
          ? 'fixed inset-0 z-[9999] backdrop-blur-2xl'
          : 'relative min-h-[100svh] w-full'
      } flex flex-col items-center justify-center overflow-hidden bg-[var(--bg-canvas)] px-6 py-12 text-center text-[var(--text-primary)]`}
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            'radial-gradient(520px circle at 50% 42%, var(--accent-soft), transparent 72%)',
        }}
      />

      <motion.div
        initial={immediate || reducedMotion ? false : { opacity: 0, scale: 0.96, y: 8 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={reducedMotion ? undefined : { opacity: 0, y: -6, scale: 0.98 }}
        transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
        className="relative z-10 flex w-full max-w-sm flex-col items-center rounded-3xl border border-[var(--border-subtle)]/80 bg-[var(--bg-surface)]/55 px-6 py-8 shadow-[var(--shadow-soft)] backdrop-blur-xl"
      >
        <Loader
          size="lg"
          title={fa ? title : titleEn}
          subtitle={fa ? text : textEn}
        />
      </motion.div>
    </motion.div>
  );
}
