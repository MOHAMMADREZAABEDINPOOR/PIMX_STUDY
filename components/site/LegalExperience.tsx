'use client';

import {
  ArrowUpLeft,
  BookOpenCheck,
  Database,
  FileWarning,
  HardDrive,
  KeyRound,
  Lock,
  MailCheck,
  Scale,
  ShieldCheck,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { ChatLink, SiteFrame } from '@/components/SiteFrame';
import { ScrollProgressBar } from '@/components/landing/MotionPrimitives';
import { useSitePrefs } from './SiteContext';
import { ScrollReveal } from './ScrollMotion';
import DarkVeil from '@/components/react-bits/DarkVeil';
import Waves from '@/components/react-bits/Waves';
import { BackgroundPaths } from '@/components/ui/background-paths';
import { TextAnimate } from '@/components/ui/text-animate';
import { RollingText } from '@/components/ui/rolling-text';
import { TextGenerateEffect } from '@/components/ui/text-generate-effect';

export function LegalExperience({
  section,
  analyticsEnabled = false,
}: {
  section: 'privacy' | 'terms';
  analyticsEnabled?: boolean;
}) {
  const { fa, isDark, paletteConfig } = useSitePrefs();
  const isPrivacy = section === 'privacy';

  const privacyClauses = [
    {
      Icon: HardDrive,
      titleFa: 'داده‌هایی که روی دستگاه خودت می‌مانند',
      titleEn: 'Data Stored Locally on Your Device',
      bodyFa:
        'تنظیمات، تاریخچهٔ گفت‌وگوها، کلیدهای API، آمار مصرف، شخصی‌سازی آواتارها و حافظهٔ درسی در فضای ذخیره‌سازی همین مرورگر (IndexedDB / localStorage) نگهداری می‌شوند و بین دستگاه‌ها همگام نمی‌شوند.',
      bodyEn:
        'Settings, chat history, personal API keys, usage stats, avatar customizations, and study memory are stored strictly in your browser (IndexedDB / localStorage) and are not synced across devices.',
    },
    {
      Icon: Lock,
      titleFa: 'داده‌های حساب و هشدارهای امنیتی',
      titleEn: 'Account Data & Security Alerts',
      bodyFa:
        'برای حساب واردشده، نام کاربری، ایمیل، رمز هش‌شده، پلن، زمان فعالیت تقریبی و نوع مرورگر/دستگاه نگهداری می‌شود. مدیر به متن چت، حافظه یا کلیدهای شخصی مرورگر دسترسی ندارد.',
      bodyEn:
        'For signed-in accounts, we store your username, email, hashed password, plan, approximate active time, and browser/device label. Admins never have access to your chat content or personal browser keys.',
    },
    {
      Icon: MailCheck,
      titleFa: 'استفاده از ایمیل و حذف حساب',
      titleEn: 'Email Usage & Account Deletion',
      bodyFa:
        'ایمیل صرفاً برای تأیید حساب (کد ۶ رقمی)، بازیابی رمز یا هشدار ورود از دستگاه تازه استفاده می‌شود. برای پیگیری حذف کامل حساب سرور می‌توانید با مدیر تماس بگیرید.',
      bodyEn:
        'Your email is used solely for 6-digit OTP verification, password recovery, or new-device login alerts. Contact the administrator to request full server-side account deletion.',
    },
    {
      Icon: Database,
      titleFa: 'داده‌های ارسالی برای تولید پاسخ',
      titleEn: 'Data Sent for AI Responses',
      bodyFa:
        'برای دریافت پاسخ، کلید و داده‌های ضروری گفت‌وگو (متن، تاریخچهٔ انتخابی و پیوست‌های سازگار) به سرویس مدل منتخب شما فرستاده می‌شوند. سیاست نگهداری و هزینه تابع قوانین همان سرویس‌دهنده است.',
      bodyEn:
        'To generate answers, your chosen key and necessary conversation context are sent to your selected model provider, governed by that provider’s privacy and pricing terms.',
    },
    {
      Icon: ShieldCheck,
      titleFa: 'تحلیل بازدید',
      titleEn: 'Visit Analytics',
      bodyFa: analyticsEnabled
        ? 'فقط در صورت رضایت شما، نام مسیرهای عمومی جهت شمارش بازدید ثبت می‌شود؛ هیچ کلید، فایل یا متن چتی هرگز ارسال نمی‌شود.'
        : 'در این نسخه تحلیل بازدید فعال نیست و انتخابتان صرفاً روی همین مرورگر ذخیره می‌شود.',
      bodyEn: analyticsEnabled
        ? 'Only with your consent, public route names may be counted; no keys, files, or chat messages are ever sent.'
        : 'Visit analytics are disabled in this build, and your preference is saved locally.',
    },
    {
      Icon: Trash2,
      titleFa: 'پاک‌سازی کامل داده‌ها',
      titleEn: 'Complete Data Erasure',
      bodyFa:
        'هر زمان بخواهید می‌توانید تاریخچه و حافظه را از داخل تنظیمات چت پاک کنید یا کل داده‌های سایت را از تنظیمات مرورگر حذف نمایید.',
      bodyEn:
        'You can clear chat history and study memory anytime from Chat Settings or wipe all site storage via your browser settings.',
    },
  ];

  const termsClauses = [
    {
      Icon: BookOpenCheck,
      titleFa: 'استفادهٔ آموزشی و بررسی علمی',
      titleEn: 'Educational Use & Scientific Verification',
      bodyFa:
        'پاسخ‌های PIMXSTUDY برای کمک به درک عمیق و تمرین طراحی شده‌اند و جایگزین مطالعهٔ منبع اصلی نیستند. برای تکالیف و امتحانات، قوانین درس را رعایت کنید و استدلال، محاسبات و واحدها را خودتان کنترل کنید.',
      bodyEn:
        'PIMXSTUDY responses are designed to support deep understanding and practice, not replace primary textbooks. Always verify derivations, calculations, and units and follow your course honor code.',
    },
    {
      Icon: KeyRound,
      titleFa: 'سرویس‌های شخص ثالث و کلید API',
      titleEn: 'Third-Party Providers & API Keys',
      bodyFa:
        'مسئولیت استفاده از کلیدهای API، هزینه‌ها و رعایت شرایط سرویس‌دهندهٔ منتخب بر عهدهٔ صاحب کلید است. تنها فایل‌ها و جزوه‌هایی را بارگذاری کنید که مجاز به استفاده از آن‌ها هستید.',
      bodyEn:
        'You are responsible for your API keys, any associated provider charges, and complying with the chosen provider’s terms. Only upload lecture notes or files you are authorized to use.',
    },
    {
      Icon: FileWarning,
      titleFa: 'استفادهٔ مجاز و امنیت',
      titleEn: 'Acceptable Use & Security',
      bodyFa:
        'از این وب‌اپ برای سوءاستفاده از سرویس‌ها، ارسال درخواست‌های خودکار مخرب یا دور زدن محدودیت‌های دسترسی استفاده نکنید.',
      bodyEn:
        'Do not use this web app to abuse external APIs, send automated malicious traffic, or bypass access controls.',
    },
    {
      Icon: Scale,
      titleFa: 'سهمیه‌ها و دسترسی‌های مدیریت‌شده',
      titleEn: 'Quotas & Managed Access',
      bodyFa:
        'سقف درخواست و مدل‌های رایگان در منابع معرفی‌شده توسط همان سرویس‌دهنده تعیین می‌شود و ممکن است تغییر کند.',
      bodyEn:
        'Free tier limits and available models listed in the API directory are determined by each third-party provider and may change over time.',
    },
  ];

  const clauses = isPrivacy ? privacyClauses : termsClauses;

  return (
    <SiteFrame active={`/${section}`}>
      <ScrollProgressBar />

      {/* Unique Hero: DarkVeil for Privacy, Waves for Terms */}
      <section className="relative overflow-hidden border-b border-[var(--border-subtle)] bg-[var(--bg-canvas)] py-14 sm:py-20">
        <BackgroundPaths className="opacity-45" />
        <div className="pointer-events-none absolute inset-0 opacity-70">
          {isPrivacy ? (
            <DarkVeil
              color={paletteConfig.primary}
              speed={0.45}
              glow={0.45}
              grain={0.03}
              lightMode={!isDark}
            />
          ) : (
            <Waves
              lineColor={paletteConfig.primary}
              accentColor={paletteConfig.accent}
              spacing={14}
              amplitude={28}
              twist={1}
              speed={0.7}
              lightMode={!isDark}
            />
          )}
        </div>
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_50%_40%,transparent_0%,var(--bg-canvas)_95%)] opacity-85"
        />
        <div className="relative z-10 mx-auto max-w-[1280px] px-5 sm:px-8">
          <ScrollReveal variant="blurFocus" className="mx-auto max-w-3xl text-center">
            <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-[var(--border-strong)] bg-[var(--bg-surface)]/80 px-4 py-1.5 text-xs font-bold text-[var(--accent)] backdrop-blur-md">
              <Sparkles className="h-3.5 w-3.5" />
              <RollingText text={isPrivacy ? 'PRIVACY & DATA SECURITY' : 'TERMS OF USE'} />
            </div>

            <TextAnimate
              as="h1"
              animation="blurIn"
              by="word"
              text={
                isPrivacy
                  ? fa
                    ? 'حریم خصوصی و امنیت در PIMXSTUDY'
                    : 'Privacy & Security at PIMXSTUDY'
                  : fa
                    ? 'شرایط استفاده از PIMXSTUDY'
                    : 'PIMXSTUDY Terms of Use'
              }
              className="text-balance text-3xl font-black tracking-tight text-[var(--text-primary)] sm:text-5xl"
            />

            <TextGenerateEffect
              as="p"
              delay={0.08}
              stagger={0.018}
              words={
                isPrivacy
                  ? fa
                    ? 'شفافیت کامل دربارهٔ اینکه چه داده‌هایی در مرورگر خودتان می‌ماند و چه اطلاعاتی برای امنیت حساب یا دریافت پاسخ ارسال می‌شود.'
                    : 'Full transparency on what stays in your browser and what is sent for account security or AI responses.'
                  : fa
                    ? 'حدود استفادهٔ آموزشی، مسئولیت کلیدهای سرویس مدل و راستی‌آزمایی علمی پاسخ‌ها.'
                    : 'Guidelines for educational use, API key responsibility, and scientific verification.'
              }
              className="mx-auto mt-4 max-w-2xl text-sm leading-[1.95] text-[var(--text-secondary)] sm:text-base"
            />
          </ScrollReveal>
        </div>
      </section>

      {/* Borderless Editorial Legal Specification List */}
      <section className="mx-auto max-w-[1040px] px-5 py-12 sm:px-8 sm:py-16">
        <div className="divide-y divide-[var(--border-subtle)] border-y border-[var(--border-subtle)]">
          {clauses.map((clause, idx) => {
            const Icon = clause.Icon;
            return (
              <ScrollReveal
                key={clause.titleEn}
                variant={idx % 2 === 0 ? 'splitStart' : 'splitEnd'}
                delay={idx * 0.04}
                className="grid items-start gap-6 py-8 md:grid-cols-12"
              >
                <div className="flex items-center gap-3.5 md:col-span-5">
                  <span dir="ltr" className="font-mono text-xs font-bold text-[var(--text-muted)]">
                    {String(idx + 1).padStart(2, '0')}
                  </span>
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-[var(--border-subtle)] text-[var(--accent)]">
                    <Icon className="h-4 w-4" />
                  </span>
                  <h2 className="text-base font-extrabold text-[var(--text-primary)] sm:text-lg">
                    {fa ? clause.titleFa : clause.titleEn}
                  </h2>
                </div>
                <p className="border-s border-[var(--border-subtle)] ps-5 text-sm leading-[1.95] text-[var(--text-secondary)] md:col-span-7">
                  {fa ? clause.bodyFa : clause.bodyEn}
                </p>
              </ScrollReveal>
            );
          })}
        </div>

        <div className="mt-10 flex flex-wrap items-center justify-center gap-4">
          <ChatLink />
          <a
            href={isPrivacy ? '/terms' : '/privacy'}
            className="pimx-cta-secondary"
          >
            <span>
              {isPrivacy
                ? fa
                  ? 'مشاهده شرایط استفاده'
                  : 'View Terms of Use'
                : fa
                  ? 'مشاهده حریم خصوصی'
                  : 'View Privacy Policy'}
            </span>
            <ArrowUpLeft className="h-4 w-4 rtl:rotate-0 ltr:rotate-90" />
          </a>
        </div>
      </section>
    </SiteFrame>
  );
}
