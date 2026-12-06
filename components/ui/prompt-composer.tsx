'use client';

import React from 'react';
import { motion } from 'motion/react';
import { cn } from '@/lib/utils';

export interface PromptComposerProps {
  children: React.ReactNode;
  isStreaming?: boolean;
  className?: string;
  shortcutLabel?: string;
}

export function PromptComposer({
  children,
  isStreaming = false,
  className,
  shortcutLabel,
}: PromptComposerProps) {
  return (
    <div className={cn('relative w-full', className)}>
      {/* Animated streaming line indicator on top edge */}
      {isStreaming ? (
        <motion.div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-4 top-0 z-20 h-[2px] overflow-hidden rounded-full"
        >
          <motion.div
            className="h-full w-1/2 bg-gradient-to-r from-transparent via-indigo-400 to-cyan-400"
            animate={{ x: ['-60%', '220%'] }}
            transition={{ duration: 1.25, repeat: Infinity, ease: 'easeInOut' }}
          />
        </motion.div>
      ) : null}

      {children}

      {shortcutLabel ? (
        <div className="mt-1.5 flex items-center justify-end px-2 text-[10px] text-slate-400/80 select-none">
          <span>{shortcutLabel}</span>
        </div>
      ) : null}
    </div>
  );
}

export default PromptComposer;
