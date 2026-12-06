'use client';

import { useEffect, useRef } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import {
  ArrowRight,
  ArrowUpLeft,
  ChevronDown,
  Compass,
  RefreshCw,
  ShieldAlert,
  WifiOff,
  type LucideIcon,
} from 'lucide-react';
import { PimxLogo } from './PimxLogo';
import { StudyLoader } from './site/StudyLoader';
import { useOptionalSitePrefs } from './site/SiteContext';

export interface SiteStatusProps {
  title: string;
  titleEn?: string;
  text: string;
  textEn?: string;
  code?: string;
  loading?: boolean;
  notFound?: boolean;
  offline?: boolean;
  errorDigest?: string;
  retry?: () => void;
  home?: string;
  icon?: LucideIcon;
}

export function SiteStatus({
  title,
  titleEn,
  text,
  textEn,
  code,
  loading = false,
  notFound = false,
  offline = false,
  errorDigest,
  retry,
  home = '/',
  icon,
}: SiteStatusProps) {
  const heading = useRef<HTMLHeadingElement>(null);
  const reducedMotion = useReducedMotion();
  const prefs = useOptionalSitePrefs();
  const language = prefs?.language ?? 'fa';
  const fa = language === 'fa';
  useEffect(() => { if (!loading) heading.current?.focus({ preventScroll: true }); }, [loading]);

  const resolvedCode =
    code ?? (loading ? 'SYNC' : notFound ? '404' : offline ? 'OFFLINE' : '500');

  const Icon = icon ?? (notFound ? Compass : offline ? WifiOff : ShieldAlert);

  if (loading) {
    return (
      <StudyLoader
        code={resolvedCode}
        title={title}
        titleEn={titleEn}
        text={text}
        textEn={textEn}
        language={language}
      />
    );
  }

  const resolvedTitle = fa ? title : titleEn || title;
  const resolvedText = fa ? text : textEn || text;

  return (
    <main
      lang={language}
      dir={fa ? 'rtl' : 'ltr'}
      className="relative flex min-h-[100svh] w-full flex-col items-center justify-center overflow-hidden bg-[var(--bg-canvas)] px-5 py-12 text-[var(--text-primary)]"
    >
      {/* Ambient Amber radial atmosphere */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(640px_circle_at_50%_38%,var(--accent-soft),transparent_70%)]"
      />

      {/* Subtle architectural grid backdrop */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-25"
        style={{
          backgroundImage:
            'linear-gradient(rgba(148,163,184,0.12) 1px, transparent 1px), linear-gradient(90deg, rgba(148,163,184,0.12) 1px, transparent 1px)',
          backgroundSize: '48px 48px',
          maskImage: 'radial-gradient(ellipse at center, black 20%, transparent 72%)',
        }}
      />

      {/* Top brand bar */}
      <div className="absolute top-6 z-10">
        <a href="/" aria-label="PIMXSTUDY" className="inline-flex items-center">
          <PimxLogo size={34} wordmarkClassName="text-base text-white" />
        </a>
      </div>

      {/* Main status stage */}
      <motion.div
        initial={reducedMotion ? false : { opacity: 1, y: 12 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
        className="relative z-10 flex w-full max-w-xl flex-col items-center text-center"
      >
        {/* Animated Orbital Emblem */}
        <div className="relative mb-8 flex h-36 w-36 items-center justify-center">
          <span
            aria-hidden="true"
            className="pimx-orbit-ring-outer absolute inset-0 rounded-full border border-dashed border-[var(--accent)]/40"
          />
          <span
            aria-hidden="true"
            className="pimx-orbit-ring-inner absolute inset-3 rounded-full border border-[var(--accent)]/25 border-t-[var(--accent)] border-e-[var(--success)]"
          />
          <div className="relative flex h-20 w-20 items-center justify-center rounded-2xl border border-[var(--border-strong)] bg-[var(--bg-surface)] text-[var(--accent)] shadow-[var(--shadow-soft)]">
            <Icon className="h-9 w-9" strokeWidth={1.65} aria-hidden="true" />
          </div>
        </div>

        {/* Clean Unboxed Typographic Status Code */}
        <div
          dir="ltr"
          className="mb-3 flex items-center gap-2.5 font-mono-tabular text-xs font-bold tracking-[0.22em] text-[var(--accent)]"
        >
          <span>{resolvedCode}</span>
          <span aria-hidden="true">·</span>
          <span>PIMXSTUDY</span>
        </div>

        <h1 ref={heading} tabIndex={-1} className="text-balance text-3xl font-black leading-tight tracking-tight text-[var(--text-primary)] outline-none sm:text-5xl">
          {resolvedTitle}
        </h1>

        <p className="mt-4 max-w-md text-sm leading-[1.9] text-[var(--text-secondary)] sm:text-base">
          {resolvedText}
        </p>

        {/* Recovery Actions */}
        <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
          {retry && (
            <button type="button" onClick={retry} className="pimx-cta-primary">
              <RefreshCw aria-hidden="true" className="h-4 w-4" />
              <span>{fa ? 'تلاش دوباره' : 'Retry'}</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="pimx-cta-secondary"
          >
            <RefreshCw aria-hidden="true" className="h-4 w-4" />
            <span>{fa ? 'بارگذاری مجدد' : 'Reload'}</span>
          </button>
          <a href={home} className={retry ? 'pimx-cta-secondary' : 'pimx-cta-primary'}>
            <ArrowRight aria-hidden="true" className="h-4 w-4 rtl:rotate-0 ltr:rotate-180" />
            <span>
              {home === '/chat'
                ? fa
                  ? 'بارگذاری دوبارهٔ چت'
                  : 'Reload Study Chat'
                : fa
                  ? 'صفحهٔ اصلی'
                  : 'Home Page'}
            </span>
          </a>
          {home !== '/chat' && (
            <a href="/chat" className="pimx-cta-secondary">
              <span>{fa ? 'ورود به چت درسی' : 'Open Study Chat'}</span>
              <ArrowUpLeft aria-hidden="true" className="h-4 w-4 rtl:rotate-0 ltr:rotate-90" />
            </a>
          )}
        </div>

        {/* Optional Diagnostic Details */}
        {errorDigest && (
          <details className="group mt-7 text-sm text-[var(--text-secondary)]">
            <summary className="flex cursor-pointer list-none items-center justify-center gap-1.5">
              شناسهٔ خطا
              <ChevronDown aria-hidden="true" className="h-4 w-4 group-open:rotate-180" />
            </summary>
            <p className="mt-2"><bdi>{errorDigest}</bdi></p>
          </details>
        )}

        {/* Helpful quick links for 404 */}
        {notFound && (
          <nav
            aria-label="مسیرهای پیشنهادی"
            className="mt-10 flex flex-wrap items-center justify-center gap-x-6 gap-y-2 border-t border-[var(--border-subtle)] pt-6 text-xs text-[var(--text-muted)]"
          >
            <a href="/about" className="hover:text-[var(--accent)]">
              دربارهٔ PIMXSTUDY
            </a>
            <a href="/guide" className="hover:text-[var(--accent)]">
              راهنمای ابزارها و خطاها
            </a>
            <a href="/providers" className="hover:text-[var(--accent)]">
              اتصال سرویس مدل
            </a>
            <a href="/install" className="hover:text-[var(--accent)]">
              نصب وب‌اپ
            </a>
          </nav>
        )}
      </motion.div>
    </main>
  );
}
