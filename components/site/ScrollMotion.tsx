'use client';

import { useRef, type ReactNode } from 'react';
import { motion, useInView, useReducedMotion } from 'motion/react';
import { SpotlightCard } from '@/components/landing/MotionPrimitives';

const SCROLL_EASE = [0.22, 1, 0.36, 1] as const;

export type ScrollRevealVariant =
  | 'fadeUp'
  | 'clipMask'
  | 'tilt3d'
  | 'splitStart'
  | 'splitEnd'
  | 'blurFocus'
  | 'scalePop';

const VARIANT_HIDDEN: Record<ScrollRevealVariant, Record<string, string | number>> = {
  fadeUp: { opacity: 0, y: 28, scale: 0.98 },
  clipMask: { opacity: 0, y: 18, clipPath: 'inset(0% 0% 100% 0%)' },
  tilt3d: { opacity: 0, y: 26, rotateX: 9, scale: 0.96 },
  splitStart: { opacity: 0, x: -34 },
  splitEnd: { opacity: 0, x: 34 },
  blurFocus: { opacity: 0, scale: 0.94, filter: 'blur(8px)' },
  scalePop: { opacity: 0, scale: 0.9 },
};

const VARIANT_VISIBLE: Record<ScrollRevealVariant, Record<string, string | number>> = {
  fadeUp: { opacity: 1, y: 0, scale: 1 },
  clipMask: { opacity: 1, y: 0, clipPath: 'inset(0% 0% 0% 0%)' },
  tilt3d: { opacity: 1, y: 0, rotateX: 0, scale: 1 },
  splitStart: { opacity: 1, x: 0 },
  splitEnd: { opacity: 1, x: 0 },
  blurFocus: { opacity: 1, scale: 1, filter: 'blur(0px)' },
  scalePop: { opacity: 1, scale: 1 },
};

/**
 * Bidirectional scroll-triggered reveal.
 * Re-animates smoothly both when scrolling DOWN into view and scrolling back UP into view.
 */
export function ScrollReveal({
  children,
  className = '',
  delay = 0,
  y,
  variant = 'fadeUp',
  once = false,
}: {
  children: ReactNode;
  className?: string;
  delay?: number;
  y?: number;
  variant?: ScrollRevealVariant;
  once?: boolean;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { once, amount: 'some' });
  const reduce = useReducedMotion();

  if (reduce) {
    return <div className={className}>{children}</div>;
  }

  const hiddenState =
    y !== undefined && variant === 'fadeUp'
      ? { opacity: 0, y, scale: 0.98 }
      : VARIANT_HIDDEN[variant];

  return (
    <motion.div
      ref={ref}
      data-motion-reveal="true"
      initial={hiddenState}
      animate={inView ? VARIANT_VISIBLE[variant] : hiddenState}
      transition={{ duration: 0.56, delay, ease: SCROLL_EASE }}
      style={variant === 'tilt3d' ? { transformPerspective: 1100 } : undefined}
      className={className}
    >
      {children}
    </motion.div>
  );
}

/**
 * Bidirectional word-by-word text reveal (strictly safe for Persian RTL ligatures).
 */
export function ScrollTextReveal({
  text,
  className = '',
  as: Tag = 'p',
  delay = 0,
  stagger = 0.024,
  once = false,
}: {
  text: string;
  className?: string;
  as?: 'h1' | 'h2' | 'h3' | 'p' | 'span' | 'div';
  delay?: number;
  stagger?: number;
  once?: boolean;
}) {
  const ref = useRef<HTMLElement>(null);
  const inView = useInView(ref, { once, amount: 0.2 });
  const reduce = useReducedMotion();
  const words = text.split(' ').filter(Boolean);

  if (reduce || words.length === 0) {
    return <Tag className={className}>{text}</Tag>;
  }

  return (
    <Tag ref={ref as never} className={className}>
      {words.map((word, index) => (
        <motion.span
          key={`${word}-${index}`}
          initial={{ opacity: 0, y: 10, filter: 'blur(4px)' }}
          animate={
            inView
              ? { opacity: 1, y: 0, filter: 'blur(0px)' }
              : { opacity: 0, y: 10, filter: 'blur(4px)' }
          }
          transition={{
            duration: 0.38,
            delay: delay + Math.min(index, 20) * stagger,
            ease: SCROLL_EASE,
          }}
          className="inline-block"
        >
          {word}
          {index < words.length - 1 ? '\u00A0' : ''}
        </motion.span>
      ))}
    </Tag>
  );
}

export function SculptedCard({
  children,
  className = '',
  delay = 0,
  accentTone = 'amber',
  once = false,
}: {
  children: ReactNode;
  className?: string;
  delay?: number;
  accentTone?: 'amber' | 'emerald' | 'rose' | 'copper';
  once?: boolean;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { once, amount: 'some' });
  const reduce = useReducedMotion();

  const tokens = className.split(/\s+/).filter(Boolean);
  const stretchHeight = !tokens.includes('h-auto');
  const outerClasses = tokens
    .filter((cls) => /(?:^|:)(?:col|row)-span-/.test(cls) || cls === 'w-full')
    .join(' ');
  const innerClasses = tokens
    .filter((cls) => !/(?:^|:)(?:col|row)-span-/.test(cls) && cls !== 'h-auto')
    .join(' ');

  const useSecondary = accentTone === 'emerald' || accentTone === 'rose';
  const heightCls = stretchHeight ? 'h-full' : 'h-auto';

  return (
    <motion.div
      ref={ref}
      data-motion-reveal="true"
      initial={reduce ? false : { opacity: 0, y: 24, scale: 0.97 }}
      animate={
        reduce
          ? undefined
          : inView
            ? { opacity: 1, y: 0, scale: 1 }
            : { opacity: 0, y: 24, scale: 0.97 }
      }
      transition={{ duration: 0.5, delay, ease: SCROLL_EASE }}
      whileHover={reduce ? undefined : { y: -4, scale: 1.008 }}
      className={`${heightCls} w-full min-w-0 ${outerClasses}`.trim()}
    >
      <div className={`pimx-live-card ${heightCls} w-full shadow-[var(--shadow-soft)]`}>
        <div className="pimx-live-card-clip" aria-hidden="true" />
        <SpotlightCard
          className={`pimx-live-card-inner relative ${heightCls} w-full overflow-hidden border border-[var(--border-subtle)] bg-[var(--bg-surface)] ${innerClasses}`}
        >
          <span
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-6 top-0 h-[1.5px]"
            style={{
              background: `linear-gradient(90deg, transparent, ${useSecondary ? 'var(--secondary-accent, var(--accent))' : 'var(--accent)'}, transparent)`,
              opacity: 0.75,
            }}
          />
          <span
            aria-hidden="true"
            className="pointer-events-none absolute -end-10 -top-10 h-28 w-28 rounded-full bg-[var(--accent-soft)] opacity-55 blur-2xl"
          />
          <div className={`relative z-10 ${heightCls}`}>{children}</div>
        </SpotlightCard>
      </div>
    </motion.div>
  );
}
