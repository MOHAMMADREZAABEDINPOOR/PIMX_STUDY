'use client';

import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Brain } from 'lucide-react';

export interface ThinkingIndicatorProps {
  words?: string[];
  interval?: number;
  className?: string;
}

export function ThinkingIndicator({
  words = ['Thinking', 'Reasoning', 'Planning'],
  interval = 2800,
  className = '',
}: ThinkingIndicatorProps) {
  const [index, setIndex] = useState(0);

  useEffect(() => {
    if (words.length <= 1) return;
    const id = window.setInterval(() => {
      setIndex((prev) => (prev + 1) % words.length);
    }, Math.max(800, interval));
    return () => window.clearInterval(id);
  }, [words, interval]);

  const activeWord = words[index % Math.max(1, words.length)] ?? 'Thinking';

  return (
    <div className={`inline-flex items-center gap-2 text-xs font-medium ${className}`}>
      <Brain className="h-3.5 w-3.5 shrink-0 text-[var(--accent)] animate-pulse" strokeWidth={1.85} />
      <div className="relative h-5 min-w-[140px] overflow-hidden">
        <AnimatePresence mode="wait">
          <motion.span
            key={activeWord}
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
            className="animate-shimmer-loader block truncate bg-gradient-to-r from-[var(--text-secondary)] via-[var(--text-primary)] to-[var(--accent)] bg-clip-text font-semibold text-transparent"
          >
            {activeWord}
          </motion.span>
        </AnimatePresence>
      </div>
    </div>
  );
}
