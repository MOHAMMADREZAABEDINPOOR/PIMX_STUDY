'use client';

import React, { useMemo, useRef } from 'react';
import { motion, useInView, useReducedMotion, type Variants } from 'motion/react';
import { cn } from '@/lib/utils';

export type TextAnimateType =
  | 'rollIn'
  | 'whipIn'
  | 'fadeIn'
  | 'popIn'
  | 'fadeInUp'
  | 'shiftInUp'
  | 'whipInUp'
  | 'calmInUp';

export type TextAnimatePreset =
  | 'blurIn'
  | 'slideUp'
  | 'scaleUp'
  | 'fadeIn'
  | 'slideLeft'
  | 'blurInUp'
  | 'wavy';

export type TextAnimateBy = 'character' | 'word' | 'line' | 'text';

export const WAVY_MOTION_VARIANTS: Variants = {
  hidden: { opacity: 0, y: 30, rotate: 45, scale: 0.5 },
  show: (i: number) => ({
    opacity: 1,
    y: 0,
    rotate: 0,
    scale: 1,
    transition: {
      delay: Math.min(i, 18) * 0.06,
      duration: 0.4,
      y: { type: 'spring', damping: 12, stiffness: 200, mass: 0.8 },
      rotate: { type: 'spring', damping: 8, stiffness: 150 },
      scale: { type: 'spring', damping: 10, stiffness: 300 },
    },
  }),
  exit: (i: number) => ({
    opacity: 0,
    y: 30,
    rotate: 45,
    scale: 0.5,
    transition: { delay: Math.min(i, 12) * 0.05, duration: 0.3 },
  }),
};

export interface TextAnimateProps {
  text?: string;
  children?: React.ReactNode;
  type?: TextAnimateType;
  animation?: TextAnimatePreset;
  by?: TextAnimateBy;
  variants?: Variants;
  as?: 'h1' | 'h2' | 'h3' | 'h4' | 'p' | 'span' | 'div';
  className?: string;
  delay?: number;
  duration?: number;
  stagger?: number;
  once?: boolean;
}

const HAS_ARABIC_SCRIPT = /[\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF]/;

const LEGACY_VARIANTS: Record<TextAnimateType, Variants> = {
  rollIn: {
    hidden: { opacity: 0, y: 18, rotateX: -75 },
    show: {
      opacity: 1,
      y: 0,
      rotateX: 0,
      transition: { type: 'spring', damping: 16, stiffness: 210 },
    },
  },
  whipIn: {
    hidden: { opacity: 0, x: -18, skewX: 12 },
    show: {
      opacity: 1,
      x: 0,
      skewX: 0,
      transition: { type: 'spring', damping: 14, stiffness: 260 },
    },
  },
  fadeIn: {
    hidden: { opacity: 0 },
    show: {
      opacity: 1,
      transition: { duration: 0.45, ease: [0.22, 1, 0.36, 1] },
    },
  },
  popIn: {
    hidden: { opacity: 0, scale: 0.72 },
    show: {
      opacity: 1,
      scale: 1,
      transition: { type: 'spring', damping: 12, stiffness: 320 },
    },
  },
  fadeInUp: {
    hidden: { opacity: 0, y: 20 },
    show: {
      opacity: 1,
      y: 0,
      transition: { duration: 0.48, ease: [0.22, 1, 0.36, 1] },
    },
  },
  shiftInUp: {
    hidden: { opacity: 0, y: '100%' },
    show: {
      opacity: 1,
      y: '0%',
      transition: { duration: 0.5, ease: [0.16, 1, 0.3, 1] },
    },
  },
  whipInUp: {
    hidden: { opacity: 0, y: 28, rotate: 4 },
    show: {
      opacity: 1,
      y: 0,
      rotate: 0,
      transition: { type: 'spring', damping: 14, stiffness: 280 },
    },
  },
  calmInUp: {
    hidden: { opacity: 0, y: 12, filter: 'blur(4px)' },
    show: {
      opacity: 1,
      y: 0,
      filter: 'blur(0px)',
      transition: { duration: 0.65, ease: [0.25, 0.8, 0.25, 1] },
    },
  },
};

function getPresetVariants(preset: TextAnimatePreset, duration = 0.52): Variants {
  switch (preset) {
    case 'blurIn':
      return {
        hidden: { opacity: 0, filter: 'blur(10px)' },
        show: {
          opacity: 1,
          filter: 'blur(0px)',
          transition: { duration, ease: [0.22, 1, 0.36, 1] },
        },
      };
    case 'blurInUp':
      return {
        hidden: { opacity: 0, y: 18, filter: 'blur(9px)' },
        show: {
          opacity: 1,
          y: 0,
          filter: 'blur(0px)',
          transition: { duration, ease: [0.22, 1, 0.36, 1] },
        },
      };
    case 'slideUp':
      return {
        hidden: { opacity: 0, y: 22 },
        show: {
          opacity: 1,
          y: 0,
          transition: { duration, ease: [0.22, 1, 0.36, 1] },
        },
      };
    case 'slideLeft':
      return {
        hidden: { opacity: 0, x: 24 },
        show: {
          opacity: 1,
          x: 0,
          transition: { duration, ease: [0.22, 1, 0.36, 1] },
        },
      };
    case 'scaleUp':
      return {
        hidden: { opacity: 0, scale: 0.84 },
        show: {
          opacity: 1,
          scale: 1,
          transition: { duration, ease: [0.22, 1, 0.36, 1] },
        },
      };
    case 'wavy':
      return WAVY_MOTION_VARIANTS;
    case 'fadeIn':
    default:
      return {
        hidden: { opacity: 0, y: 6 },
        show: {
          opacity: 1,
          y: 0,
          transition: { duration, ease: [0.22, 1, 0.36, 1] },
        },
      };
  }
}

export function TextAnimate({
  text,
  children,
  type = 'calmInUp',
  animation,
  by,
  variants,
  as = 'p',
  className,
  delay = 0,
  duration = 0.55,
  stagger,
  once = false,
}: TextAnimateProps) {
  const ref = useRef<HTMLElement>(null);
  const inView = useInView(ref, { once, amount: 'some' });
  const reduce = useReducedMotion();

  const rawText = typeof children === 'string' ? children : text ?? '';
  const isPersian = useMemo(() => HAS_ARABIC_SCRIPT.test(rawText), [rawText]);

  // CRITICAL RTL SAFETY: Never split Persian/Arabic script by character!
  const effectiveBy: TextAnimateBy = useMemo(() => {
    if (by) {
      if (isPersian && by === 'character') return 'word';
      return by;
    }
    if (isPersian || rawText.length > 48) return 'word';
    return 'character';
  }, [by, isPersian, rawText.length]);

  const tokens = useMemo(() => {
    if (!rawText) return [];
    if (effectiveBy === 'text') return [rawText];
    if (effectiveBy === 'line') return rawText.split('\n');
    if (effectiveBy === 'word') return rawText.split(/(\s+)/);
    return Array.from(rawText);
  }, [rawText, effectiveBy]);

  const defaultStagger =
    effectiveBy === 'text'
      ? 0
      : effectiveBy === 'line'
        ? 0.08
        : effectiveBy === 'word'
          ? 0.032
          : 0.022;
  const effectiveStagger = stagger ?? defaultStagger;

  const itemVariant = useMemo(() => {
    if (variants) return variants;
    if (animation) return getPresetVariants(animation, duration);
    return LEGACY_VARIANTS[type];
  }, [variants, animation, duration, type]);

  if (reduce || !rawText) {
    const PlainTag = as;
    return <PlainTag className={className}>{children ?? rawText}</PlainTag>;
  }

  const MotionTag = motion[as];

  return (
    <MotionTag
      ref={ref as never}
      className={cn(effectiveBy === 'line' ? 'block' : 'inline-block', className)}
      initial="hidden"
      animate={inView ? 'show' : 'hidden'}
      variants={{
        hidden: {},
        show: {
          transition: {
            delayChildren: delay,
            staggerChildren: variants ? 0 : effectiveStagger,
          },
        },
      }}
      style={{ perspective: type === 'rollIn' ? 600 : undefined }}
    >
      {tokens.map((token, idx) => {
        if (effectiveBy === 'word' && /^\s+$/.test(token)) {
          return <span key={`sp-${idx}`}>{token}</span>;
        }
        if (effectiveBy === 'character' && token === ' ') {
          return <span key={`spc-${idx}`}>&nbsp;</span>;
        }
        return (
          <span
            key={`tk-${idx}`}
            className={cn(
              effectiveBy === 'line' ? 'block' : 'inline-block align-baseline',
              type === 'shiftInUp' && !animation && !variants && 'overflow-hidden',
            )}
          >
            <motion.span
              custom={idx}
              className={effectiveBy === 'line' ? 'block' : 'inline-block'}
              variants={itemVariant}
            >
              {token}
            </motion.span>
          </span>
        );
      })}
    </MotionTag>
  );
}

export default TextAnimate;
