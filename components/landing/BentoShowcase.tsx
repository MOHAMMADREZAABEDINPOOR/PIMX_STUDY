'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { AnimatePresence, motion } from 'motion/react';
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Brain,
  CheckCircle2,
  Download,
  KeyRound,
  RefreshCw,
  ShieldAlert,
  Smartphone,
  Sparkles,
} from 'lucide-react';
import type { Language, StudyMode } from '@/lib/types';
import { getTranslations } from '@/lib/i18n';
import { ProviderLogo } from '../ProviderLogo';

const BUTTERLY_EASE: [number, number, number, number] = [0.22, 1, 0.36, 1];
const SPRING_EASE: [number, number, number, number] = [0.34, 1.56, 0.64, 1];

interface BentoShowcaseProps {
  language: Language;
  onInstallClick: () => void;
}

export function BentoShowcase({ language, onInstallClick }: BentoShowcaseProps) {
  const t = getTranslations(language);
  const isRtl = language === 'fa';
  const DirectionalArrow = isRtl ? ArrowLeft : ArrowRight;

  // Card 1: Live Auto-Failover state (0 = Key #1 active, 1 = 429 triggered -> Key #2 active)
  const [failoverActive, setFailoverActive] = useState(false);

  // Card 2: Living Study Composer interactive mode
  const [activeMode, setActiveMode] = useState<StudyMode>('step-by-step');

  // Card 3: Smart Memory interactive chip toggles
  const [disabledChips, setDisabledChips] = useState<Record<string, boolean>>({});

  useEffect(() => {
    const timer = window.setInterval(() => {
      setFailoverActive((prev) => !prev);
    }, 4200);
    return () => window.clearInterval(timer);
  }, []);

  const handleSpotlightMove = (e: React.MouseEvent<HTMLElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    e.currentTarget.style.setProperty('--spot-x', `${e.clientX - rect.left}px`);
    e.currentTarget.style.setProperty('--spot-y', `${e.clientY - rect.top}px`);
  };

  const activeComposerItem =
    t.landing.bento.composerModes.find((m) => m.mode === activeMode) ??
    t.landing.bento.composerModes[0];

  const toggleChip = (id: string) => {
    setDisabledChips((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  return (
    <section
      id="features"
      className="relative scroll-mt-24 border-b border-[var(--border-subtle)]"
    >
      <div className="mx-auto max-w-6xl px-5 py-20 sm:px-8 sm:py-28">
        <motion.div
          initial={{ opacity: 0, y: 26, filter: 'blur(8px)' }}
          whileInView={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
          viewport={{ once: true, amount: 0.25 }}
          transition={{ duration: 0.85, ease: BUTTERLY_EASE }}
          className="max-w-2xl"
        >
          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[var(--accent)]">
            {t.landing.navFeatures}
          </p>
          <h2 className="mt-3 text-2xl font-bold tracking-tight text-[var(--text-primary)] sm:text-4xl">
            {t.landing.featuresTitle}
          </h2>
          <p className="mt-3 text-sm leading-relaxed text-[var(--text-secondary)] sm:text-base">
            {t.landing.featuresSubtitle}
          </p>
        </motion.div>

        {/* Asymmetric Bento Grid */}
        <div className="mt-12 grid grid-cols-1 gap-5 lg:grid-cols-12">
          {/* ================= CARD 1: MULTI-KEY AUTO-FAILOVER (WIDE) ================= */}
          <motion.article
            initial={{ opacity: 0, y: 26, filter: 'blur(8px)' }}
            whileInView={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
            viewport={{ once: true, amount: 0.15 }}
            transition={{ duration: 0.85, ease: BUTTERLY_EASE }}
            onMouseMove={handleSpotlightMove}
            className="spotlight-card flex flex-col justify-between rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 shadow-[var(--shadow-card)] transition-colors hover:border-[var(--border-strong)] sm:p-7 lg:col-span-7"
          >
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div className="max-w-md">
                <div className="inline-flex h-10 w-10 items-center justify-center rounded-2xl bg-[var(--accent-soft)] text-[var(--accent)]">
                  <KeyRound className="h-5 w-5" strokeWidth={1.75} />
                </div>
                <h3 className="mt-4 text-lg font-semibold tracking-tight text-[var(--text-primary)]">
                  {t.landing.bento.failoverTitle}
                </h3>
                <p className="mt-2 text-xs leading-relaxed text-[var(--text-secondary)] sm:text-[13.5px]">
                  {t.landing.bento.failoverDesc}
                </p>
              </div>
              <button
                type="button"
                data-testid="bento-simulate-failover"
                onClick={() => setFailoverActive((v) => !v)}
                className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-[var(--border-strong)] bg-[var(--bg-canvas)] px-3.5 py-1.5 text-xs font-medium text-[var(--text-primary)] transition-colors hover:border-[var(--accent)]/60 hover:text-[var(--accent)]"
              >
                <RefreshCw className="h-3.5 w-3.5" strokeWidth={1.8} />
                <span>{t.landing.bento.failoverSimulateBtn}</span>
              </button>
            </div>

            {/* Interactive Failover Pipeline Visualization */}
            <div className="mt-6 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-4">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                {/* Key #1 Node */}
                <div
                  className={`flex flex-col gap-2.5 rounded-xl border p-3.5 transition-all duration-300 ${
                    failoverActive
                      ? 'border-[var(--warning)]/45 bg-[var(--warning-soft)]'
                      : 'border-[var(--success)]/45 bg-[var(--success-soft)]'
                  }`}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <ProviderLogo
                      providerId="google-gemini"
                      slug="gemini-color.svg"
                      name="Google Gemini"
                      size={20}
                      framed={false}
                    />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-xs font-semibold text-[var(--text-primary)]">
                        {t.landing.bento.failoverKey1}
                      </p>
                      <p dir="ltr" className="font-mono-tabular text-[10px] text-[var(--text-muted)] rtl:text-right ltr:text-left">
                        AIza••••8f2K
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center justify-between border-t border-[var(--border-subtle)]/60 pt-2">
                    <span className="text-[10px] font-medium text-[var(--text-muted)]">
                      Google Gemini
                    </span>
                    <span
                      className={`inline-flex shrink-0 items-center gap-1 rounded-full px-2 py-0.5 font-mono-tabular text-[10px] font-semibold ${
                        failoverActive
                          ? 'bg-[var(--warning)]/20 text-[var(--warning)]'
                          : 'bg-[var(--success)]/20 text-[var(--success)]'
                      }`}
                    >
                      {failoverActive ? (
                        <>
                          <ShieldAlert className="h-3 w-3" />
                          <span>{t.landing.bento.failoverLimit}</span>
                        </>
                      ) : (
                        <>
                          <CheckCircle2 className="h-3 w-3" />
                          <span>{t.landing.bento.failoverHealthy}</span>
                        </>
                      )}
                    </span>
                  </div>
                </div>

                {/* Key #2 Node */}
                <div
                  className={`flex flex-col gap-2.5 rounded-xl border p-3.5 transition-all duration-300 ${
                    failoverActive
                      ? 'border-[var(--success)]/50 bg-[var(--success-soft)] shadow-xs'
                      : 'border-[var(--border-subtle)] bg-[var(--bg-surface)] opacity-80'
                  }`}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <ProviderLogo
                      providerId="deepseek"
                      slug="deepseek-color.svg"
                      name="DeepSeek"
                      size={20}
                      framed={false}
                    />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-xs font-semibold text-[var(--text-primary)]">
                        {t.landing.bento.failoverKey2}
                      </p>
                      <p dir="ltr" className="font-mono-tabular text-[10px] text-[var(--text-muted)] rtl:text-right ltr:text-left">
                        sk-ds••••91cQ
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center justify-between border-t border-[var(--border-subtle)]/60 pt-2">
                    <span className="text-[10px] font-medium text-[var(--text-muted)]">
                      DeepSeek
                    </span>
                    <span
                      className={`inline-flex shrink-0 items-center gap-1 rounded-full px-2 py-0.5 font-mono-tabular text-[10px] font-semibold ${
                        failoverActive
                          ? 'bg-[var(--success)]/20 text-[var(--success)]'
                          : 'bg-[var(--bg-elevated)] text-[var(--text-muted)]'
                      }`}
                    >
                      <CheckCircle2 className="h-3 w-3" />
                      <span>
                        {failoverActive
                          ? t.landing.bento.failoverHealthy
                          : language === 'fa'
                            ? 'آماده‌به‌کار'
                            : 'Standby'}
                      </span>
                    </span>
                  </div>
                </div>
              </div>

              {/* Uninterrupted Output Stream Bar */}
              <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3.5 py-2.5">
                <div className="flex items-center gap-2 text-xs text-[var(--text-secondary)]">
                  <span className="h-2 w-2 rounded-full bg-[var(--success)]" />
                  <span dir="ltr" className="font-mono-tabular text-[11px] text-[var(--text-primary)]">
                    {t.landing.bento.failoverStreamText}
                  </span>
                </div>
                <span className="font-mono-tabular text-[10px] font-medium text-[var(--accent)]">
                  {failoverActive
                    ? language === 'fa'
                      ? 'جایگزینی در 0ms'
                      : 'Switched in 0ms'
                    : language === 'fa'
                      ? 'استریم پایدار'
                      : 'Streaming live'}
                </span>
              </div>
            </div>
          </motion.article>

          {/* ================= CARD 2: LIVING STUDY COMPOSER ================= */}
          <motion.article
            initial={{ opacity: 0, y: 26, filter: 'blur(8px)' }}
            whileInView={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
            viewport={{ once: true, amount: 0.15 }}
            transition={{ duration: 0.85, delay: 0.08, ease: BUTTERLY_EASE }}
            onMouseMove={handleSpotlightMove}
            className="spotlight-card flex flex-col justify-between rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 shadow-[var(--shadow-card)] transition-colors hover:border-[var(--border-strong)] sm:p-7 lg:col-span-5"
          >
            <div>
              <div className="inline-flex h-10 w-10 items-center justify-center rounded-2xl bg-[var(--accent-soft)] text-[var(--accent)]">
                <Sparkles className="h-5 w-5" strokeWidth={1.75} />
              </div>
              <h3 className="mt-4 text-lg font-semibold tracking-tight text-[var(--text-primary)]">
                {t.landing.bento.composerTitle}
              </h3>
              <p className="mt-2 text-xs leading-relaxed text-[var(--text-secondary)] sm:text-[13.5px]">
                {t.landing.bento.composerDesc}
              </p>
            </div>

            {/* Interactive Mode Selector + Living Glowing Composer Beam */}
            <div className="mt-6 space-y-3">
              <div
                role="tablist"
                aria-label={t.studyModeLabel}
                className="flex flex-wrap gap-1.5"
              >
                {t.landing.bento.composerModes.map((item) => {
                  const isActive = item.mode === activeMode;
                  return (
                    <button
                      key={item.mode}
                      type="button"
                      role="tab"
                      aria-selected={isActive}
                      data-testid={`bento-mode-${item.mode}`}
                      onClick={() => setActiveMode(item.mode)}
                      className={`rounded-full px-3 py-1.5 text-[11px] font-semibold transition-all ${
                        isActive
                          ? 'bg-[var(--accent-cta)] text-[var(--accent-cta-fg)] shadow-xs'
                          : 'border border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-[var(--text-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]'
                      }`}
                    >
                      {item.label}
                    </button>
                  );
                })}
              </div>

              <div
                data-testid="bento-composer-beam"
                data-study-mode={activeMode}
                data-active="true"
                className="composer-beam-wrap"
              >
                <div className="relative rounded-[20px] bg-[var(--bg-canvas)] p-4">
                  <AnimatePresence mode="wait">
                    <motion.div
                      key={activeComposerItem.mode}
                      initial={{ opacity: 0, y: 6 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -4 }}
                      transition={{ duration: 0.2, ease: BUTTERLY_EASE }}
                      className="space-y-2"
                    >
                      <p className="text-xs font-semibold text-[var(--text-primary)]">
                        {activeComposerItem.prompt}
                      </p>
                      <p className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2 text-[11.5px] leading-relaxed text-[var(--text-secondary)]">
                        {activeComposerItem.output}
                      </p>
                    </motion.div>
                  </AnimatePresence>
                </div>
              </div>
            </div>
          </motion.article>

          {/* ================= CARD 3: SMART STUDENT MEMORY ================= */}
          <motion.article
            initial={{ opacity: 0, y: 26, filter: 'blur(8px)' }}
            whileInView={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
            viewport={{ once: true, amount: 0.15 }}
            transition={{ duration: 0.85, delay: 0.12, ease: BUTTERLY_EASE }}
            onMouseMove={handleSpotlightMove}
            className="spotlight-card flex flex-col justify-between rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 shadow-[var(--shadow-card)] transition-colors hover:border-[var(--border-strong)] sm:p-7 lg:col-span-5"
          >
            <div>
              <div className="inline-flex h-10 w-10 items-center justify-center rounded-2xl bg-[var(--accent-soft)] text-[var(--accent)]">
                <Brain className="h-5 w-5" strokeWidth={1.75} />
              </div>
              <h3 className="mt-4 text-lg font-semibold tracking-tight text-[var(--text-primary)]">
                {t.landing.bento.memoryTitle}
              </h3>
              <p className="mt-2 text-xs leading-relaxed text-[var(--text-secondary)] sm:text-[13.5px]">
                {t.landing.bento.memoryDesc}
              </p>
            </div>

            {/* Staggered Spring Pop-In Interactive Memory Chips */}
            <div className="mt-6 space-y-2">
              {t.landing.bento.memoryChips.map((chip, idx) => {
                const enabled = !disabledChips[chip.id];
                return (
                  <motion.button
                    key={chip.id}
                    type="button"
                    role="switch"
                    aria-checked={enabled}
                    onClick={() => toggleChip(chip.id)}
                    initial={{ opacity: 0, scale: 0.92, y: 10 }}
                    whileInView={{ opacity: 1, scale: 1, y: 0 }}
                    viewport={{ once: true, amount: 0.2 }}
                    transition={{
                      duration: 0.45,
                      delay: 0.07 * idx,
                      ease: SPRING_EASE,
                    }}
                    className={`flex w-full items-center justify-between gap-3 rounded-2xl border px-3.5 py-2.5 text-start transition-all ${
                      enabled
                        ? 'border-[var(--accent)]/35 bg-[var(--bg-canvas)] text-[var(--text-primary)]'
                        : 'border-[var(--border-subtle)] bg-[var(--bg-canvas)]/45 text-[var(--text-muted)] opacity-65'
                    }`}
                  >
                    <div className="min-w-0">
                      <p className="truncate text-xs font-semibold">{chip.label}</p>
                      <p className="text-[10.5px] text-[var(--text-muted)]">{chip.category}</p>
                    </div>
                    <span
                      className={`relative inline-flex h-5 w-9 shrink-0 items-center rounded-full transition-colors ${
                        enabled ? 'bg-[var(--accent-cta)]' : 'bg-[var(--border-strong)]'
                      }`}
                    >
                      <span
                        className={`inline-block h-3.5 w-3.5 transform rounded-full bg-white transition-transform ${
                          enabled
                            ? 'translate-x-4.5 rtl:-translate-x-4.5'
                            : 'translate-x-0.5 rtl:-translate-x-0.5'
                        }`}
                      />
                    </span>
                  </motion.button>
                );
              })}
            </div>
          </motion.article>

          {/* ================= CARD 4: INSTALLABLE PWA EVERYWHERE (WIDE) ================= */}
          <motion.article
            initial={{ opacity: 0, y: 26, filter: 'blur(8px)' }}
            whileInView={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
            viewport={{ once: true, amount: 0.15 }}
            transition={{ duration: 0.85, delay: 0.16, ease: BUTTERLY_EASE }}
            onMouseMove={handleSpotlightMove}
            className="spotlight-card flex flex-col justify-between overflow-hidden rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 shadow-[var(--shadow-card)] transition-colors hover:border-[var(--border-strong)] sm:p-7 lg:col-span-7"
          >
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div className="max-w-md">
                <div className="inline-flex h-10 w-10 items-center justify-center rounded-2xl bg-[var(--accent-soft)] text-[var(--accent)]">
                  <Smartphone className="h-5 w-5" strokeWidth={1.75} />
                </div>
                <h3 className="mt-4 text-lg font-semibold tracking-tight text-[var(--text-primary)]">
                  {t.landing.bento.pwaTitle}
                </h3>
                <p className="mt-2 text-xs leading-relaxed text-[var(--text-secondary)] sm:text-[13.5px]">
                  {t.landing.bento.pwaDesc}
                </p>
              </div>
              <button
                type="button"
                onClick={onInstallClick}
                className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-[var(--accent-soft)] px-3.5 py-1.5 text-xs font-semibold text-[var(--accent)] transition-opacity hover:opacity-90"
              >
                <Download className="h-3.5 w-3.5" strokeWidth={1.85} />
                <span>{t.landing.heroInstallCta}</span>
              </button>
            </div>

            {/* Floating Desktop + Mobile PWA Device Preview */}
            <div className="mt-6 grid grid-cols-1 items-end gap-4 sm:grid-cols-12">
              {/* Desktop App Window */}
              <div className="rounded-2xl border border-[var(--border-strong)] bg-[var(--bg-canvas)] p-3.5 shadow-sm sm:col-span-7">
                <div className="flex items-center justify-between border-b border-[var(--border-subtle)] pb-2.5">
                  <div className="flex items-center gap-1.5">
                    <span className="h-2 w-2 rounded-full bg-[var(--border-strong)]" />
                    <span className="h-2 w-2 rounded-full bg-[var(--border-strong)]" />
                    <span className="h-2 w-2 rounded-full bg-[var(--border-strong)]" />
                  </div>
                  <span className="rounded-full bg-[var(--accent-soft)] px-2 py-0.5 font-mono-tabular text-[10px] font-medium text-[var(--accent)]">
                    {t.landing.bento.pwaDirectBadge}
                  </span>
                </div>
                <div className="mt-3 space-y-2.5">
                  <div className="flex items-center gap-2">
                    <ProviderLogo
                      providerId="anthropic-claude"
                      slug="claude-color.svg"
                      name="Anthropic Claude"
                      size={16}
                      framed={false}
                    />
                    <span dir="ltr" className="font-mono-tabular text-[11px] font-medium text-[var(--text-primary)]">
                      Claude · Step-by-Step
                    </span>
                    <span className="h-1.5 w-1.5 rounded-full bg-[var(--success)]" />
                  </div>
                  <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2 text-[11px] leading-relaxed text-[var(--text-secondary)]">
                    {language === 'fa'
                      ? 'خلاصه فصل الکتریسیته ساکن آماده شد — بدون تبلیغ، آفلاین و تمام‌صفحه.'
                      : 'Electrostatics summary ready — zero browser chrome, offline-capable.'}
                  </div>
                  <Link
                    href="/chat"
                    className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-[var(--accent)] hover:underline"
                  >
                    <span>{t.landing.navOpenChat}</span>
                    <DirectionalArrow className="h-3 w-3" />
                  </Link>
                </div>
              </div>

              {/* Mobile Home Screen & Standalone Icon Preview */}
              <div className="rounded-2xl border border-[var(--border-strong)] bg-[var(--bg-canvas)] p-3.5 shadow-sm sm:col-span-5">
                <div className="mx-auto mb-3 h-1 w-10 rounded-full bg-[var(--border-strong)]" />
                <div className="flex items-center gap-3">
                  <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-[var(--accent-cta)] text-[var(--accent-cta-fg)] shadow-sm">
                    <BookOpen className="h-5 w-5" strokeWidth={1.9} />
                  </div>
                  <div className="min-w-0">
                    <p className="truncate text-xs font-semibold text-[var(--text-primary)]">
                      {t.appName}
                    </p>
                    <p className="text-[10.5px] text-[var(--text-muted)]">
                      {t.landing.bento.pwaInstallHint}
                    </p>
                  </div>
                </div>
                <div className="mt-3 flex items-center justify-between rounded-xl bg-[var(--bg-surface)] px-2.5 py-1.5 font-mono-tabular text-[10px] text-[var(--text-secondary)]">
                  <span>iOS · Android</span>
                  <span className="text-[var(--success)]">PWA Ready</span>
                </div>
              </div>
            </div>
          </motion.article>
        </div>
      </div>
    </section>
  );
}
