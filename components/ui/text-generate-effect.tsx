'use client';

import * as React from 'react';
import { motion, useInView, useReducedMotion } from 'motion/react';
import { cn } from '@/lib/utils';

export interface TextGenerateEffectProps {
  words: string;
  className?: string;
  filter?: boolean;
  duration?: number;
  stagger?: number;
  delay?: number;
  once?: boolean;
  as?: 'p' | 'div' | 'span' | 'h2' | 'h3';
}

/**
 * Word-by-word fade & blur reveal (Aceternity UI style).
 * Bidirectional: re-animates smoothly on scroll down AND scroll up.
 * Strictly splits by word so Persian RTL ligatures remain intact.
 */
function buildTextTokens(words: string, delay: number, stagger: number) {
  let idxCounter = 0;
  return words.split(/(\s+)/).map((token) => {
    if (/^\s+$/.test(token)) {
      return { token, isSpace: true as const, delay: 0 };
    }
    const d = delay + Math.min(idxCounter, 24) * stagger;
    idxCounter += 1;
    return { token, isSpace: false as const, delay: d };
  });
}

export function TextGenerateEffect({
  words,
  className,
  filter = true,
  duration = 0.42,
  stagger = 0.032,
  delay = 0,
  once = false,
  as: Tag = 'p',
}: TextGenerateEffectProps) {
  const ref = React.useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { once, amount: 'some' });
  const reduce = useReducedMotion();

  const tokens = React.useMemo(
    () => buildTextTokens(words, delay, stagger),
    [words, delay, stagger]
  );

  if (reduce) {
    return <Tag className={className}>{words}</Tag>;
  }

  return (
    <Tag ref={ref as never} className={cn('leading-relaxed', className)}>
      {tokens.map((entry, idx) => {
        if (entry.isSpace) {
          return <span key={`tg-sp-${idx}`}>{entry.token}</span>;
        }
        const currentDelay = entry.delay;

        return (
          <motion.span
            key={`tg-w-${idx}`}
            className="inline-block"
            initial={{
              opacity: 0,
              y: 6,
              filter: filter ? 'blur(7px)' : 'none',
            }}
            animate={
              inView
                ? {
                    opacity: 1,
                    y: 0,
                    filter: filter ? 'blur(0px)' : 'none',
                  }
                : {
                    opacity: 0,
                    y: 6,
                    filter: filter ? 'blur(7px)' : 'none',
                  }
            }
            transition={{
              duration,
              delay: currentDelay,
              ease: [0.22, 1, 0.36, 1],
            }}
          >
            {entry.token}
          </motion.span>
        );
      })}
    </Tag>
  );
}

export default TextGenerateEffect;
