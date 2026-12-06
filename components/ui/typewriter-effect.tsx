'use client';

import * as React from 'react';
import { motion, useInView, useReducedMotion } from 'motion/react';
import { cn } from '@/lib/utils';

const HAS_ARABIC_SCRIPT = /[\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF]/;

export interface TypewriterWord {
  text: string;
  className?: string;
}

export interface TypewriterEffectProps {
  words: TypewriterWord[];
  className?: string;
  cursorClassName?: string;
  once?: boolean;
}

/**
 * TypewriterEffect (Aceternity UI style) with strict Persian RTL ligature safety:
 * Persian/Arabic words animate word-by-word instead of character-by-character so cursive letters never disconnect.
 * Bidirectional: replays smoothly when scrolling back into view.
 */
export function TypewriterEffect({
  words,
  className,
  cursorClassName,
  once = false,
}: TypewriterEffectProps) {
  const containerRef = React.useRef<HTMLDivElement>(null);
  const isInView = useInView(containerRef, { once, amount: 0.25 });
  const reduce = useReducedMotion();

  const tokenizedWords = React.useMemo(() => {
    let idx = 0;
    return words.map((word) => {
      const isRtl = HAS_ARABIC_SCRIPT.test(word.text);
      const rawUnits = isRtl ? [word.text] : Array.from(word.text);
      const units = rawUnits.map((unit) => {
        const delay = Math.min(idx * (isRtl ? 0.06 : 0.03), 1.4);
        idx += 1;
        return { text: unit, delay };
      });
      return { ...word, isRtl, units };
    });
  }, [words]);

  if (reduce) {
    return (
      <div className={cn('font-bold leading-snug', className)}>
        {words.map((w, i) => (
          <span key={`tw-r-${i}`} className={cn(w.className)}>
            {w.text}
            {i < words.length - 1 ? ' ' : ''}
          </span>
        ))}
      </div>
    );
  }

  return (
    <div
      ref={containerRef}
      className={cn('inline-flex flex-wrap items-baseline gap-x-1.5 font-bold', className)}
    >
      {tokenizedWords.map((word, wIdx) => (
        <span key={`word-${wIdx}`} className="inline-flex items-baseline">
          {word.units.map((unit, uIdx) => (
              <motion.span
                key={`u-${wIdx}-${uIdx}`}
                initial={{ opacity: 0, y: 4, filter: 'blur(3px)' }}
                animate={
                  isInView
                    ? { opacity: 1, y: 0, filter: 'blur(0px)' }
                    : { opacity: 0, y: 4, filter: 'blur(3px)' }
                }
                transition={{
                  duration: 0.24,
                  delay: unit.delay,
                  ease: [0.22, 1, 0.36, 1],
                }}
                className={cn('inline-block', word.className)}
              >
                {unit.text}
              </motion.span>
          ))}
        </span>
      ))}
      <motion.span
        aria-hidden="true"
        animate={{ opacity: [1, 0, 1] }}
        transition={{ duration: 0.85, repeat: Infinity, ease: 'linear' }}
        className={cn(
          'inline-block h-[1.05em] w-[2.5px] translate-y-[0.14em] rounded-full bg-[var(--accent)]',
          cursorClassName,
        )}
      />
    </div>
  );
}

/**
 * TypewriterEffectSmooth (Aceternity UI style smooth width-clip reveal).
 * Works cleanly for both RTL Persian and LTR English via logical clip-path wipe.
 */
export function TypewriterEffectSmooth({
  words,
  className,
  cursorClassName,
  once = false,
}: TypewriterEffectProps) {
  const containerRef = React.useRef<HTMLDivElement>(null);
  const isInView = useInView(containerRef, { once, amount: 0.25 });
  const reduce = useReducedMotion();

  const fullText = words.map((w) => w.text).join(' ');
  const isRtl = HAS_ARABIC_SCRIPT.test(fullText);

  if (reduce) {
    return (
      <div className={cn('font-bold', className)}>
        {words.map((w, i) => (
          <span key={`tws-r-${i}`} className={cn(w.className)}>
            {w.text}
            {i < words.length - 1 ? ' ' : ''}
          </span>
        ))}
      </div>
    );
  }

  return (
    <div
      ref={containerRef}
      dir={isRtl ? 'rtl' : 'ltr'}
      className={cn('inline-flex items-center gap-1.5', className)}
    >
      <motion.div
        className="overflow-hidden"
        initial={{
          clipPath: isRtl ? 'inset(0 0 0 100%)' : 'inset(0 100% 0 0)',
          opacity: 0.3,
        }}
        animate={
          isInView
            ? { clipPath: 'inset(0 0% 0 0%)', opacity: 1 }
            : {
                clipPath: isRtl ? 'inset(0 0 0 100%)' : 'inset(0 100% 0 0)',
                opacity: 0.3,
              }
        }
        transition={{
          duration: 1.05,
          ease: [0.22, 1, 0.36, 1],
          delay: 0.08,
        }}
      >
        <span className="inline-flex flex-wrap items-baseline gap-x-1.5 font-bold">
          {words.map((word, idx) => (
            <span key={`tws-${idx}`} className={cn('inline-block', word.className)}>
              {word.text}
            </span>
          ))}
        </span>
      </motion.div>
      <motion.span
        aria-hidden="true"
        animate={{ opacity: [1, 0, 1] }}
        transition={{ duration: 0.8, repeat: Infinity, ease: 'linear' }}
        className={cn(
          'inline-block h-[1.15em] w-[3px] shrink-0 rounded-full bg-[var(--accent)]',
          cursorClassName,
        )}
      />
    </div>
  );
}
