'use client';

import React from 'react';
import { cn } from '@/lib/utils';

export interface PromptComposerProps {
  children: React.ReactNode;
  isStreaming?: boolean;
  className?: string;
  shortcutLabel?: string;
}

export function PromptComposer({
  children,
  className,
  shortcutLabel,
}: PromptComposerProps) {
  return (
    <div className={cn('relative w-full', className)}>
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
