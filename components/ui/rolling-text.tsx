'use client';

import * as React from 'react';
import { motion, useInView, useReducedMotion, type Transition } from 'motion/react';
import { cn } from '@/lib/utils';

const HAS_ARABIC_SCRIPT = /[\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF]/;

const ENTRY_TRANSITION: Transition = {
  duration: 0.52,
  delay: 0.08,
  ease: [0.22, 1, 0.36, 1],
};

const EXIT_TRANSITION: Transition = {
  duration: 0.45,
  delay: 0.12,
  ease: [0.22, 1, 0.36, 1],
};

export interface RollingTextProps {
  text: string;
  className?: string;
  transition?: Transition;
  delay?: number;
  once?: boolean;
}

/**
 * 3D letter-roll text effect inspired by Animate UI.
 * Automatically falls back to word-level rolling if Persian/Arabic script is passed.
 */
export function RollingText({
  text,
  className,
  transition = ENTRY_TRANSITION,
  delay = 0,
  once = false,
}: RollingTextProps) {
  const ref = React.useRef<HTMLSpanElement>(null);
  const inView = useInView(ref, { once, amount: 0.25 });
  const reduce = useReducedMotion();
  const [hovered, setHovered] = React.useState(false);

  const isPersian = React.useMemo(() => HAS_ARABIC_SCRIPT.test(text), [text]);
  const parts = React.useMemo(
    () => (isPersian ? text.split(/(\s+)/) : text.split('')),
    [text, isPersian],
  );

  if (reduce) {
    return <span className={className}>{text}</span>;
  }

  return (
    <span
      ref={ref}
      dir={isPersian ? 'rtl' : 'ltr'}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      className={cn('inline-flex flex-wrap items-baseline align-baseline', className)}
      aria-label={text}
    >
      {parts.map((part, idx) => {
        if (/^\s+$/.test(part) || part === ' ') {
          return (
            <span key={`sp-${idx}`} aria-hidden="true">
              {part === ' ' ? '\u00A0' : part}
            </span>
          );
        }

        const charDelay = delay + idx * (isPersian ? 0.055 : 0.032);
        const active = inView;

        return (
          <span
            key={`rl-${idx}-${part}`}
            aria-hidden="true"
            className="relative inline-block overflow-hidden align-baseline [perspective:600px] [transform-style:preserve-3d]"
          >
            <motion.span
              className="inline-block origin-[50%_25%] [backface-visibility:hidden]"
              initial={{ rotateX: 0 }}
              animate={
                active
                  ? hovered
                    ? { rotateX: 90, opacity: 0.2 }
                    : { rotateX: 90 }
                  : { rotateX: 0 }
              }
              transition={{
                ...transition,
                delay: hovered ? idx * 0.018 : charDelay,
              }}
            >
              {part}
            </motion.span>
            <motion.span
              className="absolute inset-0 inline-block origin-[50%_100%] [backface-visibility:hidden]"
              initial={{ rotateX: 90, opacity: 0 }}
              animate={
                active
                  ? hovered
                    ? { rotateX: 0, opacity: 1 }
                    : { rotateX: 0, opacity: 1 }
                  : { rotateX: 90, opacity: 0 }
              }
              transition={{
                ...EXIT_TRANSITION,
                delay: hovered ? idx * 0.02 + 0.05 : charDelay + 0.05,
              }}
            >
              {part}
            </motion.span>
            <span className="invisible inline-block select-none">{part}</span>
          </span>
        );
      })}
    </span>
  );
}

export default RollingText;
