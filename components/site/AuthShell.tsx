'use client';

import type { ReactNode } from 'react';
import Link from 'next/link';
import { motion } from 'motion/react';
import { Atom, Cpu, ShieldCheck, Sparkles } from 'lucide-react';
import { SiteFrame } from '@/components/SiteFrame';
import { PimxLogo } from '@/components/PimxLogo';
import { useSitePrefs } from './SiteContext';
import ParticleText from '@/components/react-bits/ParticleText';

interface AuthShellProps {
  active: string;
  backdrop: ReactNode;
  headlineStartFa: string;
  headlineHighlightFa: string;
  headlineStartEn: string;
  headlineHighlightEn: string;
  particleWord?: string;
  topPromptFa: string;
  topPromptEn: string;
  topLinkLabelFa: string;
  topLinkLabelEn: string;
  topLinkHref: string;
  cardTitleFa: string;
  cardTitleEn: string;
  cardSubtitleFa: string;
  cardSubtitleEn: string;
  children: ReactNode;
}

const revealEase = [0.22, 1, 0.36, 1] as const;

export function AuthShell({
  active,
  backdrop,
  headlineStartFa,
  headlineHighlightFa,
  headlineStartEn,
  headlineHighlightEn,
  particleWord = 'PIMXSTUDY',
  topPromptFa,
  topPromptEn,
  topLinkLabelFa,
  topLinkLabelEn,
  topLinkHref,
  cardTitleFa,
  cardTitleEn,
  cardSubtitleFa,
  cardSubtitleEn,
  children,
}: AuthShellProps) {
  const { fa, isDark, palette, paletteConfig } = useSitePrefs();

  const floatingBadges =
    active === '/register'
      ? [
          {
            Icon: Sparkles,
            titleFa: 'شروع کاملاً رایگان',
            titleEn: 'Free Starter Plan',
            subFa: 'دسترسی فوری به ۶ دستیار درسی',
            subEn: 'Instant access to 6 study tutors',
            pos: 'lg:start-4 xl:start-10 lg:top-8',
            delay: 0.1,
          },
          {
            Icon: ShieldCheck,
            titleFa: 'تأیید آنی با کد ایمیل',
            titleEn: 'Instant Email Code',
            subFa: 'ساخت امن حساب در کمتر از ۳۰ ثانیه',
            subEn: 'Secure signup in under 30s',
            pos: 'lg:start-8 xl:start-16 lg:bottom-10',
            delay: 0.2,
          },
          {
            Icon: Cpu,
            titleFa: 'آواتار و پروفایل اختصاصی',
            titleEn: 'Custom Avatar & Profile',
            subFa: 'شخصی‌سازی کامل محیط مطالعه',
            subEn: 'Personalize your study identity',
            pos: 'lg:end-4 xl:end-10 lg:top-16',
            delay: 0.15,
          },
          {
            Icon: Atom,
            titleFa: 'تقویم مصرف توکن',
            titleEn: 'Token Usage Calendar',
            subFa: 'پایش دقیق مصرف روزانه در چت',
            subEn: 'Track daily tokens inside chat',
            pos: 'lg:end-8 xl:end-16 lg:bottom-8',
            delay: 0.25,
          },
        ]
      : [
          {
            Icon: ShieldCheck,
            titleFa: 'ورود و تأیید امن',
            titleEn: 'Secure Verification',
            subFa: 'رمزنگاری ۲۵۶ بیتی و کد ایمیل',
            subEn: '256-bit encryption & Email OTP',
            pos: 'lg:start-4 xl:start-10 lg:top-8',
            delay: 0.1,
          },
          {
            Icon: Cpu,
            titleFa: '۱۵+ سرویس API',
            titleEn: '15+ AI Providers',
            subFa: 'مدل‌های رایگان و شخصی',
            subEn: 'Free tiers & BYOK routing',
            pos: 'lg:start-8 xl:start-16 lg:bottom-10',
            delay: 0.2,
          },
          {
            Icon: Atom,
            titleFa: '۶ دستیار تخصصی',
            titleEn: '6 Study Tutors',
            subFa: 'ریاضی، فیزیک، فارسی، کامپیوتر و زبان',
            subEn: 'Math, Physics, Persian, CS & English',
            pos: 'lg:end-4 xl:end-10 lg:top-16',
            delay: 0.15,
          },
          {
            Icon: Sparkles,
            titleFa: '۹ حالت مطالعه',
            titleEn: '9 Study Modes',
            subFa: 'حل گام‌به‌گام و آمادگی آزمون',
            subEn: 'Step-by-step & Exam Prep',
            pos: 'lg:end-8 xl:end-16 lg:bottom-8',
            delay: 0.25,
          },
        ];

  return (
    <SiteFrame active={active} sticky={false}>
      <section className="relative min-h-[calc(100svh-72px)] w-full overflow-hidden bg-[var(--bg-canvas)] py-8 sm:py-12">
        {/* Interactive React Bits WebGL2 Backdrop */}
        <div className="pointer-events-none absolute inset-0 opacity-75">
          {backdrop}
        </div>

        {/* Soft Theme-Aware Radial Scrim for Readability */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0"
          style={{
            background: isDark
              ? 'radial-gradient(ellipse at 50% 42%, rgba(9,9,11,0.35) 0%, var(--bg-canvas) 92%)'
              : 'radial-gradient(ellipse at 50% 42%, rgba(250,248,245,0.45) 0%, var(--bg-canvas) 94%)',
          }}
        />

        <div className="relative z-10 mx-auto max-w-[1280px] px-5 sm:px-8">
          {/* Top Sub-Header Strip (matching screenshot top prompt) */}
          <div className="mb-6 flex flex-wrap items-center justify-between gap-3 text-xs sm:text-sm">
            <div className="inline-flex items-center gap-2 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-surface)]/80 px-3.5 py-1.5 backdrop-blur-md">
              <span className="h-2 w-2 rounded-full bg-[var(--success)]" />
              <span className="font-semibold text-[var(--text-secondary)]">
                {fa ? 'فضای مطالعهٔ هوشمند PIMXSTUDY' : 'PIMXSTUDY Intelligent Study'}
              </span>
            </div>
          </div>

          {/* Hero Headline + ParticleText Effect */}
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45, ease: revealEase }}
            className="mx-auto mb-8 max-w-2xl text-center"
          >
            <div className="mx-auto mb-1 h-[66px] w-full max-w-[360px]" dir="ltr">
              <ParticleText
                key={`${palette}-${particleWord}`}
                text={particleWord}
                particleSize={1.8}
                density={3}
                color={paletteConfig.textSecondary}
                highlightColor={paletteConfig.primary}
                highlightMode="motion"
                shape="circle"
                intro="gather"
                scatter={90}
                gatherDuration={1200}
                stagger={260}
                clickBurst
                pointerRepel={28}
                repelRadius={90}
                idleDrift={0.45}
                trigger="hover"
                fontSize={36}
                fontWeight={900}
                glow
                style={{ minHeight: 66 }}
              />
            </div>

            <h1 className="text-balance text-3xl font-black tracking-tight text-[var(--text-primary)] sm:text-5xl">
              <span>{fa ? headlineStartFa : headlineStartEn} </span>
              <span className="relative inline-block">
                <span className="relative z-10">{fa ? headlineHighlightFa : headlineHighlightEn}</span>
                {/* Hand-drawn Accent Underline like the screenshot */}
                <svg
                  aria-hidden="true"
                  viewBox="0 0 180 14"
                  fill="none"
                  className="pointer-events-none absolute -bottom-2 start-0 h-3 w-full text-[var(--success)]"
                  preserveAspectRatio="none"
                >
                  <motion.path
                    d="M3 10C48 3 128 2 177 8"
                    stroke="currentColor"
                    strokeWidth="4"
                    strokeLinecap="round"
                    initial={{ pathLength: 0 }}
                    animate={{ pathLength: 1 }}
                    transition={{ duration: 0.7, delay: 0.25, ease: revealEase }}
                  />
                </svg>
              </span>
            </h1>
          </motion.div>

          {/* Main Centered Auth Stage + Floating Badges */}
          <div className="relative mx-auto flex max-w-[1100px] items-center justify-center py-2">
            {/* Desktop Floating Badges */}
            {floatingBadges.map((badge, i) => {
              const Icon = badge.Icon;
              return (
                <motion.div
                  key={badge.titleEn}
                  initial={{ opacity: 0, scale: 0.92, y: 12 }}
                  animate={{ opacity: 1, scale: 1, y: [0, i % 2 === 0 ? -10 : 10, 0] }}
                  transition={{
                    opacity: { duration: 0.45, delay: badge.delay },
                    scale: { duration: 0.45, delay: badge.delay },
                    y: { duration: 4.2 + i * 0.55, repeat: Infinity, ease: 'easeInOut' },
                  }}
                  className={`pointer-events-none absolute z-10 hidden items-center gap-3 rounded-2xl border border-[var(--border-strong)] bg-[var(--bg-surface)]/90 px-4 py-3 shadow-[var(--shadow-soft)] backdrop-blur-xl lg:flex ${badge.pos}`}
                >
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[var(--accent-soft)] text-[var(--accent)]">
                    <Icon className="h-5 w-5" />
                  </span>
                  <div className="text-start">
                    <p className="text-xs font-extrabold text-[var(--text-primary)]">
                      {fa ? badge.titleFa : badge.titleEn}
                    </p>
                    <p className="text-[11px] text-[var(--text-secondary)]">
                      {fa ? badge.subFa : badge.subEn}
                    </p>
                  </div>
                </motion.div>
              );
            })}

            {/* Centered Auth Card with Live Rotating Border */}
            <motion.div
              initial={{ opacity: 0, y: 18, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              transition={{ duration: 0.4, ease: revealEase }}
              className="pimx-live-card relative z-20 w-full max-w-[444px] shadow-[0_24px_70px_-15px_rgba(0,0,0,0.45)]"
            >
              <div className="pimx-live-card-clip" aria-hidden="true" />
              <div className="pimx-live-card-inner border border-[var(--border-strong)] bg-[var(--bg-surface)]/95 p-6 backdrop-blur-2xl sm:p-8">
                <div className="mb-6 flex flex-col items-center text-center">
                  <PimxLogo size={40} wordmarkClassName="text-lg" />
                  <h2 className="mt-4 text-xl font-black text-[var(--text-primary)]">
                    {fa ? cardTitleFa : cardTitleEn}
                  </h2>
                  <p className="mt-1.5 text-xs leading-relaxed text-[var(--text-secondary)] sm:text-sm">
                    {fa ? cardSubtitleFa : cardSubtitleEn}
                  </p>
                </div>

                {children}
              </div>
            </motion.div>
          </div>

          {/* Mobile/Tablet Feature Strip (shown below card on <lg) */}
          <div className="mx-auto mt-8 grid max-w-2xl grid-cols-2 gap-3 lg:hidden">
            {floatingBadges.map((badge) => {
              const Icon = badge.Icon;
              return (
                <div
                  key={badge.titleEn}
                  className="flex items-center gap-2.5 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)]/85 p-3 backdrop-blur-md"
                >
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-[var(--accent-soft)] text-[var(--accent)]">
                    <Icon className="h-4 w-4" />
                  </span>
                  <div className="min-w-0">
                    <p className="truncate text-[11px] font-bold text-[var(--text-primary)]">
                      {fa ? badge.titleFa : badge.titleEn}
                    </p>
                    <p className="truncate text-[10px] text-[var(--text-muted)]">
                      {fa ? badge.subFa : badge.subEn}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>
    </SiteFrame>
  );
}
