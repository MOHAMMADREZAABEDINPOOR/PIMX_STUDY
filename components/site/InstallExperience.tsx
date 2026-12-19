'use client';

import Image from 'next/image';
import { useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  AlertCircle,
  Check,
  Copy,
  Download,
  Globe,
  HardDrive,
  Laptop,
  RefreshCw,
  Smartphone,
  Tablet,
  Wifi,
  WifiOff,
} from 'lucide-react';
import { ChatLink, SiteFrame } from '@/components/SiteFrame';
import { InstallControl } from '@/components/SiteControls';
import { ScrollProgressBar } from '@/components/landing/MotionPrimitives';
import { useSitePrefs } from './SiteContext';
import { ScrollReveal, SculptedCard } from './ScrollMotion';
import PixelBlast from '@/components/react-bits/PixelBlast';
import PatternWaves from '@/components/react-bits/PatternWaves';
import SoftAurora from '@/components/react-bits/SoftAurora';
import { DotField } from '@/components/ui/dot-field';
import { TextAnimate } from '@/components/ui/text-animate';
import { RollingText } from '@/components/ui/rolling-text';
import { TextGenerateEffect } from '@/components/ui/text-generate-effect';
import { TypewriterEffectSmooth } from '@/components/ui/typewriter-effect';
import { InstallTypingBadge } from '@/components/ui/hero-centerpieces';
import { BubbleBackground } from '@/components/ui/motion-primitives';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/animate-primitives';
import { useOnlineStatus, usePWAInstall } from '@/hooks/use-pwa';

type PlatformId = 'android' | 'ios' | 'desktop' | 'mac';

const PLATFORMS: Record<
  PlatformId,
  {
    fa: string;
    en: string;
    browser: string;
    stepsFa: string[];
    stepsEn: string[];
  }
> = {
  android: {
    fa: 'اندروید',
    en: 'Android',
    browser: 'Chrome / Edge',
    stepsFa: [
      'سایت را مستقیم در Google Chrome باز کن (نه داخل مرورگر تلگرام یا اینستاگرام). اگر قبلاً میانبر با لوگوی کوچک کروم ساختی، اول آن را حذف کن.',
      'دکمهٔ «نصب وب‌اپ با لوگوی اصلی» را بزن، یا از سه‌نقطهٔ Chrome گزینهٔ «نصب برنامه / Install app» را انتخاب کن (اگر «افزودن به صفحهٔ اصلی» را زدی حتماً «نصب / Install» را بزن، نه «ایجاد میانبر»).',
      'چند ثانیه صبر کن تا اندروید بستهٔ واقعی وب‌اپ (WebAPK) را بدون لوگوی کروم در لیست برنامه‌های گوشی (App Drawer) نصب کند.',
    ],
    stepsEn: [
      'Open directly in Google Chrome (not inside Telegram/Instagram). If you previously created a Chrome-badged shortcut, remove it first.',
      'Tap "Install Web App" above, or open Chrome 3-dot menu → "Install app" (if using "Add to Home screen", pick "Install", NOT "Create shortcut").',
      'Wait a few seconds while Android installs the native WebAPK into your App Drawer with the clean PIMXSTUDY icon and no Chrome badge.',
    ],
  },
  ios: {
    fa: 'آیفون و آیپد',
    en: 'iOS / iPadOS',
    browser: 'Safari (Mandatory)',
    stepsFa: [
      'نشانی را فقط در مرورگر Safari باز کن.',
      'دکمهٔ اشتراک‌گذاری (Share) را در نوار پایین یا بالا بزن.',
      'گزینهٔ «Add to Home Screen» و سپس Add را انتخاب کن.',
    ],
    stepsEn: [
      'Open the site directly in Safari.',
      'Tap the Share icon on the browser toolbar.',
      'Scroll to "Add to Home Screen" and tap Add.',
    ],
  },
  desktop: {
    fa: 'ویندوز و لینوکس',
    en: 'Windows & Linux',
    browser: 'Chrome / Edge / Brave',
    stepsFa: [
      'در Chrome یا Edge به آیکون نصب داخل انتهای نوار آدرس نگاه کن.',
      'یا از منوی مرورگر «Install PIMXSTUDY» را بزن.',
      'میان‌بر روی Taskbar یا دسکتاپ با لوگوی اصلی ساخته می‌شود.',
    ],
    stepsEn: [
      'Click the Install icon at the edge of your Chrome/Edge address bar.',
      'Or pick "Install PIMXSTUDY" from the Apps / Save & Share menu.',
      'Pin to your taskbar or desktop with full brand icon.',
    ],
  },
  mac: {
    fa: 'مک (macOS)',
    en: 'macOS',
    browser: 'Safari Sonoma+ / Chrome',
    stepsFa: [
      'در Safari از نوار منو گزینهٔ File → Add to Dock را بزن.',
      'در Chrome/Edge نیز دکمهٔ نصب نوار آدرس اپ را به Applications می‌افزاید.',
      'تجربهٔ تمام‌صفحه با لوگوی اختصاصی در Dock.',
    ],
    stepsEn: [
      'In Safari (Sonoma+), choose File → Add to Dock.',
      'In Chrome/Edge, click the address-bar Install icon to add to Applications.',
      'Launch full-screen directly from your Dock with the brand icon.',
    ],
  },
};

export function InstallExperience() {
  const { fa, isDark, paletteConfig } = useSitePrefs();
  const [platform, setPlatform] = useState<PlatformId>('android');
  const [urlCopied, setUrlCopied] = useState(false);
  const online = useOnlineStatus();
  const { isInstalled, isInstallable, isIOS } = usePWAInstall();

  const cur = PLATFORMS[platform];

  const handleCopyUrl = async () => {
    try {
      const target = typeof window !== 'undefined' ? window.location.origin : '';
      if (!target) return;
      await navigator.clipboard.writeText(target);
      setUrlCopied(true);
      window.setTimeout(() => setUrlCopied(false), 1800);
    } catch {
      // Ignore clipboard failure
    }
  };

  return (
    <SiteFrame active="/install">
      <ScrollProgressBar />

      {/* Hero over DotField + PixelBlast */}
      <section className="relative overflow-hidden border-b border-[var(--border-subtle)] bg-[var(--bg-canvas)] py-14 sm:py-20">
        <DotField className="opacity-55" />
        <div className="pointer-events-none absolute inset-0">
          <PixelBlast
            variant="circle"
            pixelSize={3}
            color={paletteConfig.primary}
            accentColor={paletteConfig.accent}
            patternScale={2}
            patternDensity={1}
            softness={0.65}
            glow={0.45}
            twinkle={0.25}
            drift={0.2}
            hoverEffect="reveal"
            enableRipples
            edgeFade={0.25}
            lightMode={!isDark}
          />
        </div>
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_60%_45%,transparent_0%,var(--bg-canvas)_94%)] opacity-85"
        />

        <div className="relative z-10 mx-auto w-full max-w-[1280px] px-5 sm:px-8">
          <div className="grid items-center gap-10 lg:grid-cols-12">
            <div className="lg:col-span-7">
              <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-[var(--border-strong)] bg-[var(--bg-surface)]/80 px-3.5 py-1 text-xs font-bold text-[var(--accent)] backdrop-blur-md">
                <RollingText text="INSTALL PWA · OFFLINE READY" />
              </div>

              <TextAnimate
                as="h1"
                animation="blurIn"
                by="word"
                text={
                  fa
                    ? 'نصب وب‌اپ PIMXSTUDY با لوگوی اصلی برند'
                    : 'Install PIMXSTUDY Web App with Official Brand Icon'
                }
                className="text-balance text-3xl font-black leading-[1.22] text-[var(--text-primary)] sm:text-5xl"
              />
              <TextGenerateEffect
                as="p"
                delay={0.08}
                stagger={0.018}
                words={
                  fa
                    ? 'در مرورگرهای پشتیبانی‌شده، PIMXSTUDY را روی صفحهٔ اصلی گوشی یا Dock کامپیوتر بگذار و مستقیم وارد فضای مطالعه شو. با آیکون رسمی برند، پشتیبانی کامل آفلاین و اتصال سریع به مدل‌های ابری یا محلی.'
                    : 'On supported browsers, add PIMXSTUDY to your home screen or Dock to open the study workspace directly with official branding and offline resilience.'
                }
                className="mt-4 max-w-2xl text-base leading-[1.95] text-[var(--text-secondary)] sm:text-lg"
              />

              <InstallTypingBadge fa={fa} />

              <div className="mt-5">
                <InstallControl detailed={true} />
              </div>
            </div>

            {/* Card Section #1 (ONLY Card Section on /install): App Icon Verification & Live Telemetry */}
            <div className="lg:col-span-5">
              <SculptedCard className="p-6">
                <div className="flex items-center gap-4 border-b border-[var(--border-subtle)] pb-4">
                  <div className="relative h-16 w-16 shrink-0 overflow-hidden rounded-2xl border border-[var(--accent)]/40">
                    <Image
                      src="/pwa-192x192.png"
                      alt="PIMXSTUDY App Icon"
                      width={64}
                      height={64}
                      className="h-full w-full object-cover"
                    />
                  </div>
                  <div>
                    <p className="text-sm font-extrabold text-[var(--text-primary)]">PIMXSTUDY</p>
                    <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
                      {fa
                        ? 'آیکون نصبی دستگاه (192px / 512px / Apple Touch)'
                        : 'Device home icon (192px / 512px / Apple Touch)'}
                    </p>
                  </div>
                </div>

                <dl className="mt-4 divide-y divide-[var(--border-subtle)]/70 text-xs">
                  <div className="flex items-center justify-between py-2.5">
                    <dt className="flex items-center gap-2 text-[var(--text-secondary)]">
                      {online ? <Wifi className="h-4 w-4 text-[var(--success)]" /> : <WifiOff className="h-4 w-4 text-[var(--warning)]" />}
                      <span>{fa ? 'اتصال شبکه' : 'Network'}</span>
                    </dt>
                    <dd className={`font-bold ${online ? 'text-[var(--success)]' : 'text-[var(--warning)]'}`}>
                      {online ? (fa ? 'آنلاین' : 'Online') : fa ? 'آفلاین' : 'Offline'}
                    </dd>
                  </div>

                  <div className="flex items-center justify-between py-2.5">
                    <dt className="flex items-center gap-2 text-[var(--text-secondary)]">
                      <Download className="h-4 w-4 text-[var(--accent)]" />
                      <span>{fa ? 'وضعیت نصب' : 'Install status'}</span>
                    </dt>
                    <dd className="font-bold text-[var(--text-primary)]">
                      {isInstalled
                        ? fa
                          ? 'نصب‌شده'
                          : 'Installed'
                        : isInstallable
                          ? fa
                            ? 'آماده نصب فوری'
                            : 'Ready'
                          : isIOS
                            ? 'Safari Manual'
                            : fa
                              ? 'منوی مرورگر'
                              : 'Browser Menu'}
                    </dd>
                  </div>
                </dl>

                <div className="mt-4 border-s-2 border-[var(--warning)] ps-3.5 text-xs leading-relaxed text-[var(--text-primary)]">
                  <div className="flex items-start gap-2">
                    <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-[var(--warning)]" />
                    <span>
                      {fa
                        ? 'اگر داخل تلگرام/اینستاگرام هستی، لینک را کپی و در Chrome یا Safari باز کن:'
                        : 'Inside in-app browsers, copy the link and open in Chrome/Safari:'}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => void handleCopyUrl()}
                    className="mt-2.5 inline-flex min-h-[32px] items-center gap-1.5 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 text-xs font-bold text-[var(--text-primary)] hover:border-[var(--accent)]"
                  >
                    {urlCopied ? <Check className="h-3.5 w-3.5 text-[var(--success)]" /> : <Copy className="h-3.5 w-3.5" />}
                    <span>{urlCopied ? (fa ? 'کپی شد' : 'Copied') : fa ? 'کپی آدرس سایت' : 'Copy URL'}</span>
                  </button>
                </div>
              </SculptedCard>
            </div>
          </div>
        </div>
      </section>

      {/* Borderless 3-Column PWA Cache & Offline Spec Strip */}
      <section className="relative z-10 border-b border-[var(--border-subtle)] bg-[var(--bg-canvas)] py-12 sm:py-14">
        <ScrollReveal
          variant="clipMask"
          className="mx-auto grid w-full max-w-[1280px] divide-y divide-[var(--border-subtle)] px-5 sm:grid-cols-3 sm:divide-x sm:divide-y-0 sm:px-8 rtl:sm:divide-x-reverse"
        >
          <div className="py-5 sm:pe-8 sm:py-2">
            <Globe className="h-5 w-5 text-[var(--accent)]" />
            <h2 className="mt-3 text-base font-extrabold text-[var(--text-primary)]">
              {fa ? 'اجرای مستقل با آیکون رسمی' : 'Standalone Window & Brand Icon'}
            </h2>
            <p className="mt-2 text-xs leading-[1.85] text-[var(--text-secondary)]">
              {fa
                ? 'پس از نصب، چت در پنجرهٔ اختصاصی بدون نوار آدرس مرورگر و با آیکون رسمی PIMXSTUDY باز می‌شود.'
                : 'Opens in its own standalone window without browser chrome, pinned with the official PIMXSTUDY icon.'}
            </p>
          </div>

          <div className="py-5 sm:px-8 sm:py-2">
            <WifiOff className="h-5 w-5 text-[var(--success)]" />
            <h2 className="mt-3 text-base font-extrabold text-[var(--text-primary)]">
              {fa ? 'راهنمای آفلاین و کش هوشمند' : 'Offline Fallback & Smart Cache'}
            </h2>
            <p className="mt-2 text-xs leading-[1.85] text-[var(--text-secondary)]">
              {fa
                ? 'در صورت قطع اینترنت، تاریخچهٔ گفتگوها و حافظهٔ محلی محفوظ می‌ماند و صفحهٔ وضعیت آفلاین نمایش داده می‌شود.'
                : 'When offline, your local history and study memory remain readable and the offline help screen activates cleanly.'}
            </p>
          </div>

          <div className="py-5 sm:ps-8 sm:py-2">
            <HardDrive className="h-5 w-5 text-[var(--accent)]" />
            <h2 className="mt-3 text-base font-extrabold text-[var(--text-primary)]">
              {fa ? 'اتصال چندمدله و پایدار ابری' : 'Resilient Multi-Provider Cloud Routing'}
            </h2>
            <p className="mt-2 text-xs leading-[1.85] text-[var(--text-secondary)]">
              {fa
                ? 'با اتصال به سرویس‌های ابری مثل Gemini، OpenAI، OpenRouter، Groq و Ollama Cloud، با چرخش هوشمند کلیدها مطالعهٔ بدون وقفه داشته باش.'
                : 'Connect cloud providers like Gemini, OpenAI, OpenRouter, Groq, and Ollama Cloud with automatic key failover.'}
            </p>
          </div>
        </ScrollReveal>
      </section>

      {/* Borderless Interactive 4-Platform Connected Pipeline over SoftAurora + BubbleBackground */}
      <section className="relative overflow-hidden bg-[var(--bg-surface)] py-16 sm:py-20">
        <BubbleBackground className="opacity-70" />
        <div className="pointer-events-none absolute inset-0">
          <SoftAurora
            speed={0.48}
            scale={1.4}
            color1={paletteConfig.accent}
            color2={paletteConfig.primary}
            spectrum={0.22}
            bandHeight={0.5}
            lightMode={!isDark}
            opacity={isDark ? 0.45 : 0.35}
          />
        </div>
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-[linear-gradient(to_bottom,var(--bg-surface)_0%,transparent_20%,transparent_80%,var(--bg-surface)_100%)]"
        />
        <div className="relative z-10 mx-auto w-full max-w-[1280px] px-5 sm:px-8">
          <ScrollReveal variant="splitStart">
            <TextAnimate
              as="h2"
              animation="wavy"
              by="word"
              text={fa ? 'آموزش نصب روی ۴ سیستم‌عامل' : 'Step-by-Step Guide Across 4 OSes'}
              className="text-2xl font-black text-[var(--text-primary)] sm:text-3xl"
            />
          </ScrollReveal>

          <Tabs
            value={platform}
            onValueChange={(next) => setPlatform(next as PlatformId)}
            className="mt-6 border-b border-[var(--border-subtle)] pb-4"
          >
            <TabsList className="flex-wrap">
              {[
                { id: 'android' as const, fa: 'اندروید', en: 'Android', Icon: Smartphone },
                { id: 'ios' as const, fa: 'آیفون و آیپد', en: 'iOS / iPadOS', Icon: Tablet },
                { id: 'desktop' as const, fa: 'ویندوز و لینوکس', en: 'Windows & Linux', Icon: Laptop },
                { id: 'mac' as const, fa: 'مک', en: 'macOS', Icon: Globe },
              ].map((item) => {
                const Icon = item.Icon;
                return (
                  <TabsTrigger key={item.id} value={item.id}>
                    <Icon className="h-4 w-4" />
                    <span>{fa ? item.fa : item.en}</span>
                  </TabsTrigger>
                );
              })}
            </TabsList>
          </Tabs>

          <AnimatePresence mode="wait">
            <motion.div
              key={platform}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.22 }}
              className="border-b border-[var(--border-subtle)] py-8"
            >
              <div className="flex flex-wrap items-center justify-between gap-2 pb-6">
                <h3 className="text-xl font-black text-[var(--text-primary)] sm:text-2xl">
                  {fa ? cur.fa : cur.en}
                </h3>
                <span dir="ltr" className="font-mono text-xs font-bold text-[var(--accent)]">
                  {cur.browser}
                </span>
              </div>

              <ol className="grid divide-y divide-[var(--border-subtle)] md:grid-cols-3 md:divide-x md:divide-y-0 rtl:md:divide-x-reverse">
                {(fa ? cur.stepsFa : cur.stepsEn).map((step, i) => (
                  <li key={step} className="py-4 md:px-6 md:first:ps-0 md:last:pe-0">
                    <div className="flex items-center gap-3">
                      <span className="flex h-8 w-8 items-center justify-center rounded-full border border-[var(--accent)] font-mono text-xs font-black text-[var(--accent)]">
                        0{i + 1}
                      </span>
                      <span className="h-[1px] flex-1 bg-gradient-to-r from-[var(--accent)]/40 to-transparent" />
                    </div>
                    <p className="mt-4 text-xs leading-[1.95] text-[var(--text-secondary)] sm:text-sm">{step}</p>
                  </li>
                ))}
              </ol>
            </motion.div>
          </AnimatePresence>
        </div>
      </section>

      {/* Borderless PatternWaves Offline & OTA Split */}
      <section className="relative overflow-hidden bg-[var(--bg-canvas)] py-16 sm:py-20">
        <div className="pointer-events-none absolute inset-0">
          <PatternWaves
            preset="lines"
            color={paletteConfig.accent}
            backgroundColor={paletteConfig.bg}
            opacity={0.78}
            shine={1.2}
            fade="edges"
            fadeSize={0.4}
            speed={0.4}
          />
        </div>
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_center,var(--bg-canvas)_18%,transparent_94%)] opacity-88"
        />

        <ScrollReveal
          variant="blurFocus"
          className="relative z-10 mx-auto grid w-full max-w-[1280px] gap-10 px-5 sm:px-8 lg:grid-cols-2 lg:gap-0 lg:divide-x lg:divide-[var(--border-subtle)] rtl:lg:divide-x-reverse"
        >
          <div className="lg:pe-10">
            <div className="flex items-center gap-3">
              <HardDrive className="h-5 w-5 text-[var(--success)]" />
              <h2 className="text-lg font-extrabold text-[var(--text-primary)]">
                {fa ? 'وقتی اینترنت قطع می‌شود' : 'When the connection drops'}
              </h2>
            </div>
            <ul className="mt-5 divide-y divide-[var(--border-subtle)]/70 text-sm leading-relaxed text-[var(--text-secondary)]">
              <li className="py-3">{fa ? 'اگر صفحهٔ تازه باز نشود، راهنمای آفلاین نمایش داده می‌شود.' : 'If a fresh page cannot load, the offline help page appears.'}</li>
              <li className="py-3">{fa ? 'قطع اینترنت تاریخچهٔ ذخیره‌شده در مرورگر را پاک نمی‌کند.' : 'Losing the connection does not erase saved browser history.'}</li>
              <li className="py-3">{fa ? 'حساب کاربری و پاسخ مدل‌های ابری به اتصال نیاز دارند.' : 'Accounts and cloud model replies require a connection.'}</li>
            </ul>
          </div>

          <div className="lg:ps-10">
            <div className="flex items-center gap-3">
              <RefreshCw className="h-5 w-5 text-[var(--accent)]" />
              <TypewriterEffectSmooth
                words={(fa ? ['به‌روزرسانی خودکار', 'بدون دست‌زدن به داده‌ها'] : ['Automatic', 'OTA Updates'])
                  .map((w) => ({ text: w, className: 'text-lg font-extrabold text-[var(--text-primary)]' }))}
                once={false}
              />
            </div>
            <p className="mt-4 text-sm leading-[1.95] text-[var(--text-secondary)]">
              {fa
                ? 'سرویس‌کار (sw.js) فقط پوستهٔ وب‌اپ را در پس‌زمینه آپدیت می‌کند و کوچک‌ترین تغییری در تاریخچه، کلیدهای API یا تنظیمات شخصی آواتارهایت نمی‌دهد.'
                : 'Service Worker (sw.js) refreshes app assets cleanly in the background while keeping your API keys, chats, and avatars untouched.'}
            </p>
            <div className="mt-6">
              <ChatLink>{fa ? 'ورود به فضای چت' : 'Open Chat Workspace'}</ChatLink>
            </div>
          </div>
        </ScrollReveal>
      </section>
    </SiteFrame>
  );
}
