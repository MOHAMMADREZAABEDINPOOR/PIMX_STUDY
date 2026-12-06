'use client';

import { useMemo } from 'react';

export interface StreamingTextProps {
  text: string;
  streaming: boolean;
  className?: string;
}

/**
 * Assistant-UI inspired word-by-word StreamingText:
 * Newest two revealed words arrive softly tinted in `--accent` / `--mode-c1` and smoothly
 * settle into normal ink over 700ms; trailing caret renders only while actively streaming.
 */
export function StreamingText({ text, streaming, className = '' }: StreamingTextProps) {
  const words = useMemo(() => {
    const clean = text.trim();
    if (!clean) return [];
    return clean.split(/\s+/);
  }, [text]);

  if (words.length === 0) return null;

  const freshThreshold = Math.max(0, words.length - 2);

  return (
    <p
      dir="auto"
      data-slot="streaming-text"
      className={`text-[15px] leading-[1.85] text-[var(--text-primary)] whitespace-pre-wrap [overflow-wrap:anywhere] ${className}`}
    >
      {words.map((word, idx) => {
        const isFresh = streaming && idx >= freshThreshold;
        return (
          <span
            key={idx}
            className="transition-colors duration-700 ease-out"
            style={{
              color: isFresh ? 'var(--accent)' : 'inherit',
            }}
          >
            {word}
            {idx < words.length - 1 ? ' ' : ''}
          </span>
        );
      })}
      {streaming && words.length > 0 && (
        <span
          aria-hidden="true"
          className="ms-1 inline-block h-[1em] w-[2.5px] translate-y-[2px] animate-pulse rounded-full bg-[var(--accent)] align-baseline shadow-[0_0_8px_var(--accent-glow)]"
        />
      )}
    </p>
  );
}
