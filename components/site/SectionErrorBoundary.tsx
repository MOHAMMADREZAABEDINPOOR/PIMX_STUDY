'use client';

import React from 'react';
import { AlertTriangle, RefreshCw } from 'lucide-react';
import type { Language } from '@/lib/types';

interface Props {
  children: React.ReactNode;
  language?: Language;
  sectionName?: string;
}

interface State {
  hasError: boolean;
}

/**
 * Lightweight React Error Boundary for isolating failures in chat/modals/visual sections
 * without crashing the entire workspace, with a 1-click Recover / Reload action.
 */
export class SectionErrorBoundary extends React.Component<Props, State> {
  state: State = { hasError: false };

  static getDerivedStateFromError(): State {
    return { hasError: true };
  }

  render() {
    if (!this.state.hasError) return this.props.children;
    const fa = (this.props.language ?? 'fa') === 'fa';

    return (
      <div
        dir={fa ? 'rtl' : 'ltr'}
        role="alert"
        className="m-4 flex flex-col items-center justify-center rounded-3xl border border-rose-500/35 bg-[var(--bg-surface)]/95 p-6 text-center shadow-lg"
      >
        <span className="mb-3 flex h-11 w-11 items-center justify-center rounded-2xl bg-rose-500/15 text-rose-400">
          <AlertTriangle className="h-5 w-5" />
        </span>
        <h3 className="text-sm font-bold text-[var(--text-primary)]">
          {fa ? 'خطای غیرمنتظره در نمایش این بخش' : 'Unexpected display error in this section'}
        </h3>
        <p className="mt-1.5 max-w-md text-xs leading-relaxed text-[var(--text-secondary)]">
          {fa
            ? 'اطلاعات و گفت‌وگوهای شما در مرورگر محفوظ است. می‌توانید این بخش را فوراً بازیابی کنید.'
            : 'Your chats and settings remain safely stored in your browser. Click below to recover.'}
        </p>
        <div className="mt-4 flex flex-wrap justify-center gap-2">
          <button
            type="button"
            onClick={() => this.setState({ hasError: false })}
            className="inline-flex min-h-9 items-center gap-1.5 rounded-xl bg-[var(--accent-cta)] px-4 py-1.5 text-xs font-bold text-[var(--accent-cta-fg)] hover:opacity-95"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            <span>{fa ? 'بازیابی بخش' : 'Recover Section'}</span>
          </button>
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="inline-flex min-h-9 items-center gap-1.5 rounded-xl border border-[var(--border-strong)] bg-[var(--bg-canvas)] px-4 py-1.5 text-xs font-semibold text-[var(--text-primary)] hover:bg-[var(--bg-elevated)]"
          >
            <span>{fa ? 'بارگذاری مجدد صفحه' : 'Reload Page'}</span>
          </button>
        </div>
      </div>
    );
  }
}
