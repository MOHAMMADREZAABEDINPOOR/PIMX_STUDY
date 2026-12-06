'use client';

import {
  ArrowUpLeft,
  CheckCircle2,
  Crown,
  KeyRound,
  ShieldCheck,
  Sparkles,
  Zap,
} from 'lucide-react';
import { ChatLink, SiteFrame } from '@/components/SiteFrame';
import { ScrollProgressBar } from '@/components/landing/MotionPrimitives';
import { useSitePrefs } from './SiteContext';
import { ScrollReveal, SculptedCard } from './ScrollMotion';
import Dither from '@/components/react-bits/Dither';
import { ShaderGradient } from '@/components/ui/shader-gradient';
import { TextAnimate } from '@/components/ui/text-animate';
import { RollingText } from '@/components/ui/rolling-text';
import { TextGenerateEffect } from '@/components/ui/text-generate-effect';
import { PlansHeroCenterpiece } from '@/components/ui/hero-centerpieces';
import { BubbleBackground } from '@/components/ui/motion-primitives';
import { ChromeButton } from '@/components/ui/animated-buttons';

export function PlansExperience() {
  const { fa, isDark, paletteConfig } = useSitePrefs();

  const freeFeatures = fa
    ? [
        'دسترسی کامل به دستیار ریاضی گسسته و فیزیک ۱',
        '۹ حالت تخصصی مطالعه (آزمون، حل گام‌به‌گام، نکته و...)',
        '۷ سطح تفکر انیمیشنی و راستی‌آزمایی ۳‌مرحله‌ای',
        'اتصال کلید API شخصی از ۱۵+ سرویس‌دهنده یا Ollama محلی',
        'ذخیره‌سازی محلی تاریخچه، حافظهٔ درسی و تنظیمات روی مرورگر',
      ]
    : [
        'Full access to Discrete Math & Physics 1 AI tutors',
        '9 specialized study modes (Exam Prep, Step-by-Step, etc.)',
        '7 animated reasoning levels & 3-role verification',
        'Connect personal API keys from 15+ providers or local Ollama',
        'Local browser storage for chat history, memory & settings',
      ];

  const plusFeatures = fa
    ? [
        'سهمیهٔ اختصاصی مدل‌های ابری بدون نیاز به کلید شخصی',
        'همگام‌سازی امن تاریخچه و جزوه‌ها بین دستگاه‌ها',
        'اولویت در پردازش و مدل‌های استدلالی پیشرفته',
        'پشتیبانی اختصاصی و امکانات تیمی به‌زودی',
      ]
    : [
        'Dedicated cloud model quota without personal API keys',
        'Encrypted cross-device sync for chats and study notes',
        'Priority processing and advanced reasoning models',
        'Dedicated support & upcoming study team tools',
      ];

  return (
    <SiteFrame active="/plans">
      <ScrollProgressBar />

      {/* Hero over ShaderGradient (waterPlane) + Interactive Dither */}
      <section className="relative overflow-hidden border-b border-[var(--border-subtle)] bg-[var(--bg-canvas)] py-14 sm:py-20">
        <ShaderGradient type="waterPlane" className="opacity-30" />
        <div className="pointer-events-none absolute inset-0 opacity-65">
          <Dither
            waveColor={paletteConfig.primary}
            backgroundColor={isDark ? '#09090b' : '#faf8f5'}
            ditherMode="bayer"
            colorNum={4}
            pixelSize={2}
            waveSpeed={0.045}
            waveFrequency={3}
            waveAmplitude={0.3}
            mouseEffect="reveal"
            mouseRadius={0.3}
          />
        </div>
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_65%_45%,transparent_0%,var(--bg-canvas)_95%)] opacity-85"
        />

        <div className="relative z-10 mx-auto grid w-full max-w-[1280px] items-center gap-8 px-5 sm:px-8 lg:grid-cols-12">
          <div className="lg:col-span-7">
            <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-[var(--border-strong)] bg-[var(--bg-surface)]/80 px-3.5 py-1 text-xs font-bold text-[var(--accent)] backdrop-blur-md">
              <Sparkles className="h-3.5 w-3.5" />
              <RollingText text="PIMXSTUDY STUDY PLANS" />
            </div>

            <TextAnimate
              as="h1"
              animation="blurInUp"
              by="word"
              text={fa ? 'شفاف، رایگان برای شروع' : 'Transparent & Free to Start'}
              className="text-balance text-3xl font-black leading-[1.22] text-[var(--text-primary)] sm:text-5xl"
            />

            <TextGenerateEffect
              as="p"
              delay={0.08}
              stagger={0.02}
              words={
                fa
                  ? 'هر حساب تازه با پلن رایگان شروع می‌کند. می‌توانید با کلید رایگان سرویس‌دهنده‌ها یا مدل‌های اختصاص‌یافته مطالعه کنید.'
                  : 'Every new account starts on the Free plan. Study with free provider keys or admin-assigned models.'
              }
              className="mt-4 max-w-2xl text-base leading-[1.9] text-[var(--text-secondary)] sm:text-lg"
            />
          </div>

          <div className="flex flex-col items-center justify-center lg:col-span-5">
            <PlansHeroCenterpiece fa={fa} />
          </div>
        </div>
      </section>

      {/* Card Section #1 (ONLY Card Section on /plans): Plans Grid + BubbleBackground */}
      <section className="relative mx-auto max-w-[1140px] overflow-hidden px-5 py-12 sm:px-8 sm:py-16">
        <BubbleBackground className="opacity-70" />
        <div className="grid gap-8 md:grid-cols-2">
          <SculptedCard className="flex h-full flex-col justify-between p-7 sm:p-9">
            <div>
              <div className="flex items-center justify-between gap-3">
                <span className="inline-flex items-center gap-2 rounded-full bg-[var(--accent-soft)] px-3.5 py-1 text-xs font-bold text-[var(--accent)]">
                  <Zap className="h-3.5 w-3.5" />
                  {fa ? 'فعال و در دسترس' : 'Active Now'}
                </span>
                <span className="font-mono text-2xl font-black text-[var(--text-primary)]">
                  {fa ? 'رایگان' : '$0'}
                </span>
              </div>

              <TextAnimate
                as="h2"
                animation="slideUp"
                by="word"
                text={fa ? 'پلن رایگان (Free)' : 'Free Plan'}
                className="mt-5 text-2xl font-black text-[var(--text-primary)]"
              />
              <p className="mt-2 text-sm leading-relaxed text-[var(--text-secondary)]">
                {fa
                  ? 'تمامی ابزارهای مطالعهٔ ریاضی گسسته و فیزیک ۱ با اتصال کلید شخصی یا سرویس اختصاص‌یافته.'
                  : 'All Discrete Math & Physics 1 study tools with your own API key or managed access.'}
              </p>

              <ul className="mt-6 space-y-3">
                {freeFeatures.map((feat) => (
                  <li key={feat} className="flex items-start gap-2.5 text-sm text-[var(--text-primary)]">
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />
                    <span>{feat}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="mt-8 flex flex-wrap gap-3 border-t border-[var(--border-subtle)] pt-6">
              <ChatLink>{fa ? 'شروع با پلن رایگان' : 'Start Free'}</ChatLink>
              <a href="/api-sources" className="pimx-cta-secondary">
                <KeyRound className="h-4 w-4 text-[var(--accent)]" />
                <span>{fa ? 'منابع API رایگان' : 'Free APIs'}</span>
              </a>
            </div>
          </SculptedCard>

          <SculptedCard delay={0.08} accentTone="emerald" className="flex h-full flex-col justify-between p-7 sm:p-9">
            <div>
              <div className="flex items-center justify-between gap-3">
                <span className="inline-flex items-center gap-2 rounded-full border border-[var(--border-strong)] bg-[var(--bg-elevated)] px-3.5 py-1 text-xs font-bold text-[var(--text-secondary)]">
                  <Crown className="h-3.5 w-3.5 text-[var(--accent)]" />
                  {fa ? 'به‌زودی' : 'Coming Soon'}
                </span>
                <span className="font-mono text-sm font-bold text-[var(--text-muted)]">
                  {fa ? 'در حال آماده‌سازی' : 'TBA'}
                </span>
              </div>

              <h2 className="mt-5 text-2xl font-black text-[var(--text-primary)]">
                {fa ? 'پلن پلاس (Plus)' : 'Plus Plan'}
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-[var(--text-secondary)]">
                {fa
                  ? 'فروش و امکانات پلاس هنوز فعال نشده است؛ پس از فعال‌سازی از طریق حساب کاربری اطلاع‌رسانی می‌شود.'
                  : 'Plus tier billing is not active yet. Updates will appear in your account dashboard.'}
              </p>

              <ul className="mt-6 space-y-3">
                {plusFeatures.map((feat) => (
                  <li key={feat} className="flex items-start gap-2.5 text-sm text-[var(--text-secondary)]">
                    <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[var(--accent)] opacity-80" />
                    <span>{feat}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="mt-8 border-t border-[var(--border-subtle)] pt-6">
              <ChromeButton href="/register" className="w-full justify-center">
                <span>{fa ? 'ساخت حساب و دریافت اطلاع‌رسانی' : 'Create Account for Updates'}</span>
                <ArrowUpLeft className="h-4 w-4 rtl:rotate-0 ltr:rotate-90" />
              </ChromeButton>
            </div>
          </SculptedCard>
        </div>

        {/* Borderless Editorial Comparison Matrix */}
        <ScrollReveal variant="clipMask" className="mt-16 border-y border-[var(--border-subtle)] py-10">
          <TextAnimate
            as="h2"
            animation="scaleUp"
            by="text"
            text={fa ? 'مقایسهٔ جامع امکانات پلن‌ها و روش‌های اتصال' : 'Complete Plan & Connectivity Comparison'}
            className="text-xl font-black text-[var(--text-primary)] sm:text-2xl"
          />
          <p className="mt-2 text-xs leading-relaxed text-[var(--text-secondary)] sm:text-sm">
            {fa
              ? 'چه از کلید رایگان شخصی (BYOK) استفاده کنید و چه از سرویس‌های اختصاص‌یافته توسط مدیر، تمام امکانات آموزشی چت به‌صورت کامل فعال هستند.'
              : 'Whether you bring your own free API keys (BYOK) or use admin-assigned endpoints, all core study features are unlocked.'}
          </p>

          <div className="mt-6 overflow-x-auto">
            <table className="w-full min-w-[560px] text-start text-xs sm:text-sm">
              <thead>
                <tr className="border-b border-[var(--border-strong)] text-[var(--text-muted)]">
                  <th className="py-3 pe-4 text-start font-bold">{fa ? 'ویژگی' : 'Feature'}</th>
                  <th className="px-4 py-3 text-start font-bold text-[var(--accent)]">{fa ? 'رایگان (BYOK)' : 'Free (BYOK)'}</th>
                  <th className="px-4 py-3 text-start font-bold">{fa ? 'پلاس (به‌زودی)' : 'Plus (Soon)'}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-subtle)] text-[var(--text-secondary)]">
                <tr>
                  <td className="py-3.5 pe-4 font-semibold text-[var(--text-primary)]">{fa ? 'تعداد دستیار تخصصی و آواتارها' : 'Specialized Tutors & Avatars'}</td>
                  <td className="px-4 py-3.5">{fa ? '۲ دستیار مجزا + ۲۲ آواتار' : '2 Courses + 22 Mascots'}</td>
                  <td className="px-4 py-3.5">{fa ? 'کامل + تم‌های اختصاصی' : 'Full + Custom Packs'}</td>
                </tr>
                <tr>
                  <td className="py-3.5 pe-4 font-semibold text-[var(--text-primary)]">{fa ? 'تیم ۳‌مرحله‌ای راستی‌آزمایی' : '3-Role Team Verification'}</td>
                  <td className="px-4 py-3.5">{fa ? 'فعال (با مدل‌های منتخب)' : 'Included (User models)'}</td>
                  <td className="px-4 py-3.5">{fa ? 'مدل‌های پیش‌فرض آماده' : 'Managed Reasoning Pool'}</td>
                </tr>
                <tr>
                  <td className="py-3.5 pe-4 font-semibold text-[var(--text-primary)]">{fa ? 'حافظهٔ درسی ۵۰۰ کلمه‌ای و جزوه PDF' : '500-Word Memory & PDF'}</td>
                  <td className="px-4 py-3.5">{fa ? 'ذخیره محلی در مرورگر' : 'Local IndexedDB'}</td>
                  <td className="px-4 py-3.5">{fa ? 'محلی + همگام‌سازی ابری رمزنگاری‌شده' : 'Local + Encrypted Cloud Sync'}</td>
                </tr>
                <tr>
                  <td className="py-3.5 pe-4 font-semibold text-[var(--text-primary)]">{fa ? 'مدل‌های محلی Ollama و اتصال آفلاین' : 'Local Ollama & Offline PWA'}</td>
                  <td className="px-4 py-3.5">{fa ? 'نامحدود و رایگان' : 'Unlimited & Free'}</td>
                  <td className="px-4 py-3.5">{fa ? 'نامحدود و رایگان' : 'Unlimited & Free'}</td>
                </tr>
              </tbody>
            </table>
          </div>
        </ScrollReveal>
      </section>
    </SiteFrame>
  );
}
