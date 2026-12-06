'use client';

import React, { useEffect, useState } from 'react';
import { Loader2, Sparkles } from 'lucide-react';

export type AiLoaderVariant = 'shimmer-text' | 'dots' | 'loading-line' | 'spinner' | 'pulse-ring';

export interface AiLoaderProps {
  variant?: AiLoaderVariant;
  text?: string;
  className?: string;
}

export function AiLoader({
  variant = 'shimmer-text',
  text = 'Processing...',
  className = '',
}: AiLoaderProps) {
  if (variant === 'shimmer-text') {
    return (
      <div className={`inline-flex items-center gap-2 ${className}`}>
        <Sparkles className="h-4 w-4 shrink-0 text-[var(--accent)] animate-pulse" />
        <span className="animate-shimmer-loader bg-gradient-to-r from-[var(--text-muted)] via-[var(--text-primary)] to-[var(--text-muted)] bg-clip-text font-medium tracking-wide text-transparent">
          {text}
        </span>
      </div>
    );
  }

  if (variant === 'dots') {
    return (
      <div
        className={`inline-flex w-fit items-center justify-center gap-1.5 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/85 px-3 py-1.5 backdrop-blur-md ${className}`}
      >
        <div
          className="h-1.5 w-1.5 rounded-full bg-[var(--accent)] animate-[ai-dots-think_1.4s_ease-in-out_infinite]"
          style={{ animationDelay: '0ms' }}
        />
        <div
          className="h-1.5 w-1.5 rounded-full bg-[var(--accent)] animate-[ai-dots-think_1.4s_ease-in-out_infinite]"
          style={{ animationDelay: '160ms' }}
        />
        <div
          className="h-1.5 w-1.5 rounded-full bg-[var(--accent)] animate-[ai-dots-think_1.4s_ease-in-out_infinite]"
          style={{ animationDelay: '320ms' }}
        />
      </div>
    );
  }

  if (variant === 'loading-line') {
    return (
      <div
        className={`relative h-[3px] w-full overflow-hidden rounded-full bg-[var(--border-subtle)] backdrop-blur-sm ${className}`}
      >
        <div className="animate-[ai-loading-line-sweep_2s_cubic-bezier(0.4,0,0.2,1)_infinite] absolute bottom-0 -left-full top-0 w-full">
          <div className="absolute inset-0 bg-gradient-to-r from-transparent via-[var(--accent)] to-transparent opacity-90" />
          <div className="absolute bottom-0 left-1/2 top-0 w-14 -translate-x-1/2 rounded-full bg-white/80 blur-[1px]" />
        </div>
      </div>
    );
  }

  if (variant === 'spinner') {
    return (
      <div className={`inline-flex items-center justify-center ${className}`}>
        <Loader2 className="h-5 w-5 animate-spin text-[var(--accent)]" />
      </div>
    );
  }

  if (variant === 'pulse-ring') {
    return (
      <div className={`relative flex h-7 w-7 items-center justify-center ${className}`}>
        <div className="absolute inset-0 rounded-full border-[2.5px] border-[var(--border-subtle)]" />
        <svg className="h-full w-full animate-[spin_2s_linear_infinite]" viewBox="0 0 50 50">
          <circle
            className="fill-none stroke-[var(--accent)] stroke-[4] animate-[ai-loading-ring_1.5s_ease-in-out_infinite] drop-shadow-[0_0_6px_var(--accent-glow)]"
            strokeLinecap="round"
            cx="25"
            cy="25"
            r="20"
          />
        </svg>
      </div>
    );
  }

  return null;
}

export interface RevealAnimationProps {
  children: React.ReactNode;
  delay?: number;
  className?: string;
}

export function RevealAnimation({ children, delay = 0, className = '' }: RevealAnimationProps) {
  const [isVisible, setIsVisible] = useState(false);

  useEffect(() => {
    const timer = window.setTimeout(() => setIsVisible(true), delay);
    return () => window.clearTimeout(timer);
  }, [delay]);

  return (
    <div
      className={`transition-all duration-700 ease-out ${
        isVisible ? 'translate-y-0 opacity-100' : 'translate-y-4 opacity-0'
      } ${className}`}
    >
      {children}
    </div>
  );
}

export function AiSkeleton({ className = '' }: { className?: string }) {
  return <div className={`animate-pulse rounded-md bg-[var(--bg-elevated)] ${className}`} />;
}
