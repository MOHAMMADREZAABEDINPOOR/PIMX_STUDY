'use client';

import { useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Brain,
  CheckCircle2,
  Cpu,
  Database,
  FileText,
  KeyRound,
  Layers,
  Lock,
  ShieldCheck,
  Sparkles,
  Users,
} from 'lucide-react';
import { ChatLink, SiteFrame } from '@/components/SiteFrame';
import { ScrollProgressBar } from '@/components/landing/MotionPrimitives';
import { useSitePrefs } from './SiteContext';
import { ScrollReveal, SculptedCard } from './ScrollMotion';
import MicroSlats from '@/components/react-bits/MicroSlats';
import ThoughtLine from '@/components/react-bits/ThoughtLine';
import GradientASCII from '@/components/react-bits/GradientASCII';
import GhostFibers from '@/components/react-bits/GhostFibers';
import PixelBlast from '@/components/react-bits/PixelBlast';
import { TextAnimate } from '@/components/ui/text-animate';
import { RollingText } from '@/components/ui/rolling-text';
import { TextGenerateEffect } from '@/components/ui/text-generate-effect';
import { TypewriterEffectSmooth } from '@/components/ui/typewriter-effect';
import { AboutHeroCenterpiece } from '@/components/ui/hero-centerpieces';
import { Effects, GlyphBackground } from '@/components/ui/motion-primitives';
import { StudyCarousel } from '@/components/ui/animate-primitives';
import { LiquidButton, GlowButton } from '@/components/ui/animated-buttons';

const TEAM_STAGES = [
  {
    id: 'round1',
    tabFa: 'دور اول: حل هم‌زمان',
    tabEn: 'Round 1: Parallel',
    titleFa: 'اجرای موازی حل‌گر و بازبین مستقل (سقف ۶۵ ثانیه)',
    titleEn: 'Concurrent Solver & Independent Reviewer (65s cap)',
    descFa:
      'حل‌گر مسیر گام‌به‌گام کامل را می‌سازد و هم‌زمان بازبین مستقل صورت مسئله، دیمانسیون، علامت‌ها و مثال نقض را بدون دیدن جواب حل‌گر کنترل می‌کند.',
    descEn:
      'Solver writes the full derivation while Reviewer independently inspects constraints, units, signs, and counterexamples.',
    stepsFa: ['حل‌گر: استخراج مفروضات و ساختار اثبات', 'بازبین: چک کردن شرایط مرزی و واحد SI', 'مقایسهٔ نتایج دو مسیر مجزا'],
    stepsEn: ['Solver: draft complete steps', 'Reviewer: verify boundary constraints & SI units', 'Compare independent derivations'],
  },
  {
    id: 'round2',
    tabFa: 'دور اختیاری: نقد متقابل',
    tabEn: 'Optional: Cross-Critique',
    titleFa: 'تبادل ایرادها بین ایجنت‌ها پیش از سنتز (سقف ۴۵ ثانیه)',
    titleEn: 'Cross-Agent Debate & Critique (45s cap)',
    descFa:
      'اگر گزینهٔ همکاری تیمی روشن باشد، دو نقش پیش‌نویس یکدیگر را نقد می‌کنند تا جبر اشتباه یا فرض پنهان به مرحلهٔ جمع‌بندی نرسد.',
    descEn:
      'When collaborate mode is enabled, agents critique each other before synthesis to catch hidden algebra errors.',
    stepsFa: ['ارسال پیش‌نویس به بازبین برای ثبت ایراد دقیق', 'پاسخ حل‌گر به نقدها و اصلاح گام', 'تثبیت نکات معتبر برای جمع‌بندی'],
    stepsEn: ['Submit draft to reviewer for critique', 'Revise disputed steps', 'Finalize verified claims'],
  },
  {
    id: 'synthesis',
    tabFa: 'دور نهایی: سنتز یکپارچه',
    tabEn: 'Final: Synthesis',
    titleFa: 'تلفیق نهایی خروجی تأییدشده برای دانشجو',
    titleEn: 'Final Unified Verified Answer',
    descFa:
      'مدل جمع‌بندی با ترکیب بهترین بخش‌های راه‌حل و تمام اصلاحات بازبین، پاسخ مرتب و علمی را تحویل می‌دهد.',
    descEn:
      'Synthesis merges verified derivations and reviewer fixes into one crisp final response.',
    stepsFa: ['یکپارچه‌سازی فرمول‌ها و رفع ابهام‌ها', 'کنترل نهایی واحد SI و مثال مرزی', 'ارائهٔ پاسخ نهایی شفاف'],
    stepsEn: ['Unify formulas & clear ambiguities', 'Final SI & edge-case check', 'Stream clean answer'],
  },
] as const;

const MEMORY_CATEGORIES = [
  {
    nameFa: 'پروفایل یادگیرنده',
    nameEn: 'Profile',
    tag: 'profile',
    words: 95,
    descFa: 'سطح پایه و زبان مورد ترجیح تو.',
    descEn: 'Your baseline background & language.',
    sampleFa: 'دانشجوی مهندسی کامپیوتر ترم ۲؛ مسلط به ریاضی پایه؛ ترجیح توضیحات به فارسی همراه با معادل انگلیسی اصطلاحات.',
    sampleEn: 'CS undergrad semester 2; solid algebra foundation; prefers explanations in English with concise notation.',
    aiUseFa: 'لحن مقدمه و عمق تعاریف پایه در ابتدای هر جلسه با سطح پروفایل تنظیم می‌شود.',
    aiUseEn: 'Adapts intro pacing and prerequisite definitions at the start of every session.',
  },
  {
    nameFa: 'پیشینهٔ درسی',
    nameEn: 'Academic',
    tag: 'academic',
    words: 120,
    descFa: 'فصل‌های جاری و منابع همراه‌ت.',
    descEn: 'Current chapters and uploaded notes.',
    sampleFa: 'ریاضی گسسته: فصل گراف و استقرای قوی تا تمرین ۴؛ فیزیک ۱: دینامیک ذرات و کار و انرژی روی سطح شیب‌دار.',
    sampleEn: 'Discrete Math: Strong induction & graph trees; Physics I: Inclined-plane dynamics and work-energy theorem.',
    aiUseFa: 'مثال‌ها و تست‌ها دقیقاً روی مباحث فعلی جزوه متمرکز می‌شوند.',
    aiUseEn: 'Targets worked examples and quiz drills directly at your active chapters.',
  },
  {
    nameFa: 'نقاط ضعف تکرارشونده',
    nameEn: 'Weaknesses',
    tag: 'weaknesses',
    words: 75,
    descFa: 'خطاهای پرتکرار مثل علامت نیرو یا پایهٔ استقرا.',
    descEn: 'Recurring traps spotted across exercises.',
    sampleFa: 'دقت بیشتر در چک کردن حالت پایه n=0 در استقرا و فراموش نشدن جهت منفی نیروی اصطکاک روی محور موازی سطح.',
    sampleEn: 'Often skips base case n=0 verification in induction proofs and drops minus sign on friction vector projections.',
    aiUseFa: 'ایجنت هنگام بررسی راه‌حل تو، پیش از تأیید نهایی دقیقاً همین خطاهای تکراری را هشدار می‌دهد.',
    aiUseEn: 'Reviewer flags these exact recurring traps automatically when auditing your derivation.',
  },
  {
    nameFa: 'ترجیحات تدریس',
    nameEn: 'Preferences',
    tag: 'preferences',
    words: 50,
    descFa: 'خلاصه، گام‌به‌گام یا مثال‌محور بودن پاسخ.',
    descEn: 'Concise, stepped, or example-heavy output.',
    sampleFa: 'حل شماره‌گذاری‌شده همراه با بررسی دیمانسیون SI در انتهای هر تمرین و بدون پرش در مراحل جبری.',
    sampleEn: 'Numbered algebraic steps without skipping intermediate cancellations plus final SI unit check.',
    aiUseFa: 'ساختار تمام پاسخ‌ها به‌صورت خودکار مطابق الگوی تدریس دلخواهت چیده می‌شود.',
    aiUseEn: 'Formats every derivation output automatically to match your preferred pedagogy.',
  },
] as const;

const ARCH_CAROUSEL_CARDS = [
  {
    num: '01',
    Icon: Users,
    accent: '#f59e0b',
    badgeFa: 'دور ۱ · حل هم‌زمان',
    badgeEn: 'Round 1 · Solver',
    titleFa: 'حل‌گر مستقل فرمول‌ها',
    titleEn: 'Independent Solver',
    descFa: 'تولید راه‌حل گام‌به‌گام کامل با تثبیت مفروضات اولیه پیش از جبر.',
    descEn: 'Drafts the full step-by-step derivation from explicit givens without skipping steps.',
  },
  {
    num: '02',
    Icon: ShieldCheck,
    accent: '#10b981',
    badgeFa: 'دور ۲ · ممیزی علمی',
    badgeEn: 'Round 2 · Reviewer',
    titleFa: 'بازبین کنترل واحد و علامت',
    titleEn: 'Sign & Unit Auditor',
    descFa: 'راستی‌آزمایی مستقل دستگاه مختصات، دیمانسیون SI و یافتن مثال نقض.',
    descEn: 'Independently checks coordinate signs, SI dimensions, and boundary counterexamples.',
  },
  {
    num: '03',
    Icon: Sparkles,
    accent: '#38bdf8',
    badgeFa: 'دور نهایی · سنتز',
    badgeEn: 'Final · Synthesis',
    titleFa: 'تلفیق خروجی تأییدشده',
    titleEn: 'Verified Synthesis',
    descFa: 'یکپارچه‌سازی بهترین گام‌های حل‌گر و اصلاحات بازبین در یک پاسخ تمیز.',
    descEn: 'Merges solver clarity and reviewer corrections into one verified response.',
  },
  {
    num: '04',
    Icon: BookOpen,
    accent: '#a855f7',
    badgeFa: 'لایه ۱ · رفع ابهام',
    badgeEn: 'Layer 1 · Clarify',
    titleFa: 'پرسش پیش از محاسبه',
    titleEn: 'Pre-Solve Clarification',
    descFa: 'جلوگیری از حدس زدن با پرسیدن داده‌های جامانده مثل ضریب اصطکاک.',
    descEn: 'Asks a compact clarification card whenever critical givens are omitted.',
  },
  {
    num: '05',
    Icon: Brain,
    accent: '#f59e0b',
    badgeFa: 'لایه ۴ · حافظه درس',
    badgeEn: 'Layer 4 · Memory',
    titleFa: 'حافظهٔ ۵۰۰ کلمه‌ای هر درس',
    titleEn: '500-Word Course Memory',
    descFa: 'جداسازی کامل حافظه ریاضی گسسته و فیزیک ۱ بدون تداخل بین دروس.',
    descEn: 'Isolated per-course memory tracking strengths, recurring traps, and study style.',
  },
  {
    num: '06',
    Icon: KeyRound,
    accent: '#10b981',
    badgeFa: 'اتصال · چرخش کلید',
    badgeEn: 'Network · 429 Rotate',
    titleFa: 'چرخش خودکار کلیدهای BYOK',
    titleEn: 'Automatic Key Failover',
    descFa: 'عبور آنی از محدودیت 429 با جابه‌جایی بین کلیدها و ترکیب‌های جایگزین.',
    descEn: 'Rotates seamlessly across key pools and fallback combos on HTTP 429 rate limits.',
  },
  {
    num: '07',
    Icon: Database,
    accent: '#38bdf8',
    badgeFa: 'ذخیره‌سازی · محلی',
    badgeEn: 'Storage · IndexedDB',
    titleFa: 'حریم خصوصی صددرصد مرورگر',
    titleEn: 'Browser-Local IndexedDB',
    descFa: 'نگهداری پیام‌ها، جزوه‌ها و کلیدهای API فقط روی دستگاه دانشجو.',
    descEn: 'Every chat, attached handout, and API key stays strictly inside IndexedDB.',
  },
  {
    num: '08',
    Icon: Cpu,
    accent: '#a855f7',
    badgeFa: 'آفلاین · خروجی',
    badgeEn: 'PWA · LaTeX PDF',
    titleFa: 'مدل محلی Ollama و PDF تمیز',
    titleEn: 'Local Ollama & PDF Export',
    descFa: 'اتصال مستقیم به مدل‌های محلی و خروجی چاپی مرتب با فرمول‌های KaTeX.',
    descEn: 'Direct local Ollama inference plus print-clean KaTeX PDF and sanitized JSON export.',
  },
] as const;

const STORAGE_STORES = [
  {
    id: 'threads',
    Icon: Database,
    titleFa: 'مخزن گفتگوها و شاخه‌ها',
    titleEn: 'Threads & Branches Store',
    badge: 'IndexedDB · threads',
    descFa:
      'تمام تاریخچهٔ گفتگوها، شاخه‌های انشعابی (Branch) و پیام‌های سنجاق‌شده روی مرورگر خودت ذخیره می‌شوند و هیچ نسخه‌ای روی سرور ارسال نمی‌شود.',
    descEn:
      'Every conversation, message branch, and pinned answer lives locally in IndexedDB with zero server-side logging.',
    metricsFa: ['جستجو با Ctrl+K', 'تاریخچه در مرورگر', 'خروجی JSON و PDF'],
    metricsEn: ['Ctrl+K search', 'Browser-local history', 'JSON & PDF export'],
  },
  {
    id: 'memory',
    Icon: Brain,
    titleFa: 'بانک حافظهٔ ۵۰۰ کلمه‌ای هر درس',
    titleEn: '500-Word Per-Course Memory',
    badge: 'IndexedDB · memory',
    descFa:
      'حافظهٔ هر درس به‌صورت کاملاً مجزا نگهداری می‌شود تا نقاط ضعف یک درس با درس دیگر قاطی نشود و هر ۱۰ پیام به‌صورت خودکار پالایش گردد.',
    descEn:
      'Each course keeps an isolated 500-word memory bank, auto-refined every 10 turns without cross-course bleed.',
    metricsFa: ['۴ دستهٔ ساختاری', 'بدون تداخل بین دروس', 'قابل ویرایش و پاک‌سازی'],
    metricsEn: ['4 structured categories', 'Zero cross-course bleed', 'User-editable anytime'],
  },
  {
    id: 'keys',
    Icon: KeyRound,
    titleFa: 'استخر کلیدهای BYOK و چرخش خودکار',
    titleEn: 'BYOK Key Pool & Rotation',
    badge: 'Local · encrypted-ready',
    descFa:
      'کلیدهای API مستقیم از مرورگر خودت به سرویس‌دهنده ارسال می‌شوند. در خروجی JSON بکاپ، تمام هدرهای محرمانه و توکن‌ها به‌صورت خودکار حذف می‌گردند.',
    descEn:
      'API keys go straight from your browser to the provider. Secret headers and credentials are stripped automatically on JSON backup export.',
    metricsFa: ['پشتیبانی ۱۵ ارائه‌دهنده', 'چرخش روی خطای 429', 'پشتیبانی Ollama محلی'],
    metricsEn: ['15 built-in providers', 'Auto-rotate on 429', 'Local Ollama support'],
  },
  {
    id: 'handouts',
    Icon: FileText,
    titleFa: 'کش جزوه‌ها و پیوست‌های درسی',
    titleEn: 'Handouts & Attachments Cache',
    badge: 'Vision + 24k PDF',
    descFa:
      'تصاویر دست‌نویس تا ۲۰۴۸ پیکسل بهینه‌سازی می‌شوند و متن جزوه‌های PDF و کد تا ۲۴٬۰۰۰ کاراکتر در کانتکست همان جلسه استخراج و نگهداری می‌شوند.',
    descEn:
      'Handwritten photos are resized cleanly up to 2048px and PDF/code files extract up to 24,000 chars right in-browser.',
    metricsFa: ['۴ فایل هم‌زمان × ۷ مگابایت', 'نشانگر StatusMark زنده', 'تفکیک جزوه از متن مدل'],
    metricsEn: ['4 files max × 7 MB', 'Live StatusMark ring', 'Handout boundary rules'],
  },
] as const;

const PROMPT_LAYERS = [
  {
    step: '01',
    node: 'LAYER 01',
    Icon: ShieldCheck,
    color: '#f59e0b',
    titleFa: 'لایهٔ هستهٔ علمی و ضدحدس',
    titleEn: 'Anti-Guessing Core Rules',
    descFa: 'جلوگیری از حدس زدن فرض‌های جاافتاده؛ فعال‌سازی باکس رفع ابهام پیش از شروع محاسبه.',
    descEn: 'Prevents guessing missing givens; triggers Pre-Solve Clarification cards first.',
    detailFa: 'اگر صورت مسئله یک ضریب اصطکاک، جهت بردار یا دامنهٔ عدد را جا گذاشته باشد، مدل موظف است پیش از محاسبه از دانشجو بپرسد.',
    detailEn: 'Whenever friction coefficients, vector orientations, or number domains are omitted, the core layer triggers a quick choice prompt.',
  },
  {
    step: '02',
    node: 'LAYER 02',
    Icon: BookOpen,
    color: '#10b981',
    titleFa: 'لایهٔ جزوه و قرارداد استاد',
    titleEn: 'Professor Handout Layer',
    descFa: 'تزریق تعاریف، نمادها و محدودیت‌های جلسه‌های جزوه و PDF پیوست‌شده به‌عنوان مرجع اصلی.',
    descEn: 'Injects attached PDF conventions and bundled lecture session notation as the primary authority.',
    detailFa: 'نمادگذاری خاص کلاس، قضایای تدریس‌شده و محدودیت‌های جزوهٔ PDF روی پرامپت سیستم قفل می‌شوند تا حل دقیقاً منطبق بر کلاس باشد.',
    detailEn: 'Course-specific notation, lecture theorems, and PDF boundaries take priority over generic textbook conventions.',
  },
  {
    step: '03',
    node: 'LAYER 03',
    Icon: Layers,
    color: '#38bdf8',
    titleFa: 'لایهٔ حالت مطالعه و شدت تفکر',
    titleEn: 'Mode & Effort Layer',
    descFa: 'تنظیم لحن (سقراطی، امتحانی، خطایاب...) و عمق استدلال از خاموش تا Max.',
    descEn: 'Shapes tutoring style (Socratic, Exam, Error-Check...) and reasoning depth.',
    detailFa: 'بسته به ۹ حالت مطالعه و ۷ سطح تفکر، ساختار پاسخ بین سرنخ سقراطی، اثبات کامل گام‌به‌گام یا فرمول‌نامهٔ فشرده تغییر می‌کند.',
    detailEn: 'Combines 9 study modes with 7 reasoning depths to switch effortlessly between Socratic hints, full proofs, or cheat sheets.',
  },
  {
    step: '04',
    node: 'LAYER 04',
    Icon: Sparkles,
    color: '#a855f7',
    titleFa: 'لایهٔ حافظهٔ تطبیقی دانشجو',
    titleEn: 'Adaptive Student Memory',
    descFa: 'افزودن سطح پایه و خطاهای تکرارشوندهٔ دانشجو از بانک ۵۰۰ کلمه‌ای همان درس.',
    descEn: 'Appends your baseline level and recurring traps from the 500-word course bank.',
    detailFa: 'نقاط ضعف پرتکرار (مثل فراموش کردن پایهٔ استقرا یا تبدیل واحد SI) هر ۱۰ پیام از همان درس خوانده و پیشاپیش گوشزد می‌شوند.',
    detailEn: 'Surfaces recurring mistakes (like skipped induction base cases or unit drift) from that course’s isolated 500-word bank.',
  },
] as const;

export function AboutExperience() {
  const { fa, isDark, paletteConfig } = useSitePrefs();
  const [activeStore, setActiveStore] = useState<(typeof STORAGE_STORES)[number]['id']>('threads');
  const [activeLayer, setActiveLayer] = useState(0);
  const [teamTab, setTeamTab] = useState(0);
  const [activeMemCat, setActiveMemCat] = useState<string>('weaknesses');

  const team = TEAM_STAGES[teamTab];
  const currentStore = STORAGE_STORES.find((s) => s.id === activeStore) ?? STORAGE_STORES[0];
  const currentLayer = PROMPT_LAYERS[activeLayer] ?? PROMPT_LAYERS[0];

  return (
    <SiteFrame active="/about">
      <ScrollProgressBar />

      {/* Editorial Hero over PixelBlast (No Curved Ribbon on About!) */}
      <section className="relative overflow-hidden border-b border-[var(--border-subtle)] bg-[var(--bg-canvas)] py-16 sm:py-22">
        <div className="pointer-events-none absolute inset-0">
          <PixelBlast
            variant="square"
            pixelSize={3}
            color={paletteConfig.primary}
            accentColor={paletteConfig.accent}
            patternScale={2}
            patternDensity={1}
            softness={0.55}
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
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_60%_45%,transparent_0%,var(--bg-canvas)_92%)] opacity-85"
        />

        <div className="relative z-10 mx-auto grid w-full max-w-[1280px] items-center gap-10 px-5 sm:px-8 lg:grid-cols-12">
          <div className="lg:col-span-7">
            <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-[var(--border-strong)] bg-[var(--bg-surface)]/80 px-3.5 py-1 text-xs font-bold text-[var(--accent)] backdrop-blur-md">
              <Sparkles className="h-3.5 w-3.5" />
              <span>{fa ? 'دربارهٔ فلسفه و معماری PIMXSTUDY' : 'PIMXSTUDY Architecture & Mission'}</span>
            </div>

            <TextAnimate
              as="h1"
              animation="blurIn"
              by="word"
              text={
                fa
                  ? 'معماری دقیق برای آموزش عمیق دروس دانشگاهی'
                  : 'Purpose-built architecture for deep university learning'
              }
              className="text-balance text-3xl font-black leading-[1.22] text-[var(--text-primary)] sm:text-5xl"
            />
            <TextGenerateEffect
              as="p"
              delay={0.08}
              stagger={0.018}
              words={
                fa
                  ? 'برخلاف چت‌بات‌های عمومی که فرض‌های جاافتاده را حدس می‌زنند و پاسخ‌های سطحی می‌دهند، PIMXSTUDY دو دستیار کاملاً مجزا برای ریاضی گسسته و فیزیک ۱، تیم ۳‌مرحله‌ای راستی‌آزمایی، ۲۲ کاراکتر زنده و قابل شخصی‌سازی و حافظهٔ ۵۰۰ کلمه‌ای محلی روی دستگاه خودت دارد تا مثل یک استاد خصوصی واقعی همگام با جزوهٔ استاد پیش برود.'
                  : 'Instead of guessing missing assumptions like generic chatbots, PIMXSTUDY separates Discrete Math and Physics 1 cleanly, runs optional 3-agent cross-verification, includes 22 customizable living mascots, and keeps your 500-word memory strictly local to follow your professor’s exact lecture notes.'
              }
              className="mt-4 max-w-2xl text-base leading-[1.95] text-[var(--text-secondary)] sm:text-lg"
            />
            <div className="mt-7 flex flex-wrap gap-3">
              <ChatLink>{fa ? 'شروع در فضای چت' : 'Open Chat Studio'}</ChatLink>
              <a href="/guide" className="pimx-cta-secondary">
                {fa ? 'مشاهده راهنمای مطالعه' : 'Explore Study Guide'}
              </a>
            </div>
          </div>

          <div className="flex flex-col items-center justify-center lg:col-span-5">
            <AboutHeroCenterpiece fa={fa} />
          </div>
        </div>
      </section>

      {/* Editorial Asymmetric Rows: Subject Highlights (Discrete Math & Physics 1) — Zero Cards */}
      <section className="relative z-10 bg-[var(--bg-canvas)] py-16 sm:py-20">
        <div className="mx-auto w-full max-w-[1280px] space-y-16 px-5 sm:px-8">
          <div className="divide-y divide-[var(--border-subtle)] border-y border-[var(--border-subtle)]">
            {/* Row 01: Discrete Math */}
            <ScrollReveal variant="splitStart" className="group grid items-center gap-6 py-10 transition-colors hover:bg-[var(--bg-surface)]/35 lg:grid-cols-12">
              <div className="flex items-baseline gap-4 lg:col-span-5">
                <span dir="ltr" className="font-mono text-4xl font-black tracking-tighter text-[var(--accent)]/35 transition-colors group-hover:text-[var(--accent)] sm:text-5xl">
                  01
                </span>
                <div>
                  <span className="inline-flex items-center gap-1.5 text-xs font-extrabold text-[var(--accent)]">
                    <Users className="h-3.5 w-3.5" />
                    {fa ? 'ریاضی گسسته و ترکیبیات' : 'Discrete Math Specialist'}
                  </span>
                  <TextAnimate
                    as="h2"
                    animation="slideUp"
                    by="word"
                    text={fa ? 'اثبات صوری، گراف و استقرای بدون پرش' : 'Formal Proofs, Graphs & Zero-Leap Induction'}
                    className="mt-2 text-2xl font-black text-[var(--text-primary)] sm:text-3xl"
                  />
                </div>
              </div>
              <div className="border-s border-[var(--border-subtle)] ps-6 lg:col-span-7">
                <p className="text-sm leading-[1.95] text-[var(--text-secondary)] sm:text-base">
                  {fa
                    ? 'این دستیار قبل از نوشتن هر خط اثبات، دامنهٔ متغیرها، ساده یا جهت‌دار بودن گراف و حالات پایه (n=0,1) را کنترل می‌کند. اگر گزاره‌ای غلط باشد، مثال نقض دقیق می‌سازد و تمام مراحل استقرا (پایه، فرض و حکم) را تفکیک می‌کند.'
                    : 'Before writing any proof, this assistant locks down variable domains, graph directionality, and base cases (n=0,1). If a statement is false, it constructs an exact counterexample and keeps every induction step explicit.'}
                </p>
              </div>
            </ScrollReveal>

            {/* Row 02: Physics 1 */}
            <ScrollReveal variant="splitEnd" className="group grid items-center gap-6 py-10 transition-colors hover:bg-[var(--bg-surface)]/35 lg:grid-cols-12">
              <div className="flex items-baseline gap-4 lg:col-span-5">
                <span dir="ltr" className="font-mono text-4xl font-black tracking-tighter text-[var(--success)]/35 transition-colors group-hover:text-[var(--success)] sm:text-5xl">
                  02
                </span>
                <div>
                  <span className="inline-flex items-center gap-1.5 text-xs font-extrabold text-[var(--success)]">
                    <Cpu className="h-3.5 w-3.5" />
                    {fa ? 'فیزیک ۱ و مکانیک تحلیلی' : 'Physics 1 & Mechanics Specialist'}
                  </span>
                  <TextAnimate
                    as="h2"
                    animation="slideUp"
                    by="word"
                    text={fa ? 'تحلیل ابعادی، دستگاه محور و بردارهای یکه' : 'Dimensional Analysis, Axes & Unit Vectors'}
                    className="mt-2 text-2xl font-black text-[var(--text-primary)] sm:text-3xl"
                  />
                </div>
              </div>
              <div className="border-s border-[var(--border-subtle)] ps-6 lg:col-span-7">
                <p className="text-sm leading-[1.95] text-[var(--text-secondary)] sm:text-base">
                  {fa
                    ? 'تمام کمیت‌ها را به سیستم استاندارد SI می‌برد، محورهای مختصات و جهت اصطکاک را تثبیت می‌کند و تک‌تک معادلات را با تحلیل دیمانسیون می‌سنجد تا علامت منفی یا تبدیل واحد جا نیفتد.'
                    : 'Normalizes all quantities into SI units, fixes tilted coordinate axes and friction directions, and verifies dimensional consistency across every equation so signs and units never drift.'}
                </p>
              </div>
            </ScrollReveal>
          </div>

          {/* Interactive Layered Local Storage Architecture Node-and-Inspector Strip (No Card Grid!) */}
          <div className="space-y-8">
            <ScrollReveal variant="clipMask" className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
              <div>
                <span className="inline-flex items-center gap-1.5 text-xs font-extrabold text-[var(--accent)]">
                  <Lock className="h-3.5 w-3.5" />
                  {fa ? 'معماری محلی و حریم خصوصی صفر-سرور' : 'Zero-Server Local-First Blueprint'}
                </span>
                <TextAnimate
                  as="h2"
                  animation="scaleUp"
                  by="text"
                  text={fa ? 'نقشهٔ ذخیره‌سازی داده روی دستگاه خودت' : 'On-Device IndexedDB Data Architecture'}
                  className="mt-2 text-2xl font-black text-[var(--text-primary)] sm:text-3xl"
                />
              </div>
              <p className="max-w-md text-xs leading-relaxed text-[var(--text-secondary)]">
                {fa
                  ? 'برخلاف سرویس‌های ابری، تمام گفتگوها، حافظهٔ درسی و کلیدها در ۴ مخزن مجزا داخل مرورگر خودت نگهداری می‌شوند.'
                  : 'Unlike cloud wrappers, chats, memory, and keys live in 4 isolated stores right inside your browser.'}
              </p>
            </ScrollReveal>

            <ScrollReveal variant="fadeUp" className="grid items-start gap-8 border-y border-[var(--border-subtle)] py-6 lg:grid-cols-12">
              {/* Selectable Architecture Nodes */}
              <div className="divide-y divide-[var(--border-subtle)]/70 lg:col-span-5">
                {STORAGE_STORES.map((store, idx) => {
                  const Icon = store.Icon;
                  const active = activeStore === store.id;
                  return (
                    <button
                      key={store.id}
                      type="button"
                      onClick={() => setActiveStore(store.id)}
                      className={`group flex w-full items-center gap-3.5 px-2 py-4 text-start transition-colors ${
                        active ? 'bg-[var(--accent-soft)]/45' : 'hover:bg-[var(--bg-surface)]/50'
                      }`}
                    >
                      <span dir="ltr" className="font-mono text-[11px] font-bold text-[var(--text-muted)]">
                        0{idx + 1}
                      </span>
                      <span
                        className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full border transition-colors ${
                          active
                            ? 'border-[var(--accent)] bg-[var(--accent-cta)] text-[var(--accent-cta-fg)]'
                            : 'border-[var(--border-subtle)] text-[var(--accent)]'
                        }`}
                      >
                        <Icon className="h-4 w-4" />
                      </span>
                      <div className="min-w-0 flex-1">
                        <h3 className={`text-sm font-extrabold ${active ? 'text-[var(--accent)]' : 'text-[var(--text-primary)]'}`}>
                          {fa ? store.titleFa : store.titleEn}
                        </h3>
                        <span dir="ltr" className="font-mono text-[10px] font-bold text-[var(--text-muted)]">
                          {store.badge}
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>

              {/* Connected Live Inspector Strip (Borderless) */}
              <div className="border-s-2 border-[var(--accent)] ps-6 lg:col-span-7">
                <AnimatePresence mode="wait">
                  <motion.div
                    key={currentStore.id}
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -6 }}
                    transition={{ duration: 0.22 }}
                    className="flex min-h-[220px] flex-col justify-between space-y-6 py-2"
                  >
                    <div>
                      <div dir="ltr" className="font-mono text-xs font-bold text-[var(--accent)]">
                        <RollingText text={currentStore.badge} />
                      </div>
                      <h3 className="mt-3 text-xl font-black text-[var(--text-primary)] sm:text-2xl">
                        {fa ? currentStore.titleFa : currentStore.titleEn}
                      </h3>
                      <p className="mt-3 text-sm leading-[1.9] text-[var(--text-secondary)]">
                        {fa ? currentStore.descFa : currentStore.descEn}
                      </p>
                    </div>

                    <div className="grid divide-y divide-[var(--border-subtle)] border-t border-[var(--border-subtle)] pt-4 sm:grid-cols-3 sm:divide-x sm:divide-y-0 rtl:sm:divide-x-reverse">
                      {(fa ? currentStore.metricsFa : currentStore.metricsEn).map((m) => (
                        <div key={m} className="flex items-center gap-2 py-2 text-xs font-bold text-[var(--text-primary)] sm:px-3 sm:first:ps-0">
                          <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-[var(--success)]" />
                          <span>{m}</span>
                        </div>
                      ))}
                    </div>
                  </motion.div>
                </AnimatePresence>
              </div>
            </ScrollReveal>
          </div>
        </div>
      </section>

      {/* Connected 4-Layer Scientific Prompt Pipeline over GhostFibers */}
      <section className="relative overflow-hidden bg-[var(--bg-surface)] py-16 sm:py-22">
        <div className="pointer-events-none absolute inset-0 opacity-45">
          <GhostFibers
            glowColor={paletteConfig.accent}
            secondaryColor={paletteConfig.primary}
            layers={2}
            twist={1.15}
            threads={46}
            fiberStyle="dashes"
            depthOfField={0.8}
            lightMode={!isDark}
            mouseInteraction={true}
          />
        </div>
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-[linear-gradient(to_bottom,var(--bg-surface)_0%,transparent_20%,transparent_80%,var(--bg-surface)_100%)]"
        />
        <div className="relative z-10 mx-auto w-full max-w-[1280px] space-y-10 px-5 sm:px-8">
          <ScrollReveal variant="blurFocus" className="flex flex-col justify-between gap-5 md:flex-row md:items-end">
            <div className="flex flex-col items-start gap-2.5">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-[var(--success)]/35 bg-[var(--success-soft)] px-3 py-1 text-xs font-extrabold text-[var(--success)]">
                <Cpu className="h-3.5 w-3.5" />
                <span>{fa ? 'خط لولهٔ پرامپت‌سازی پویا' : 'Dynamic Prompt Assembly Pipeline'}</span>
              </span>
              <TextAnimate
                as="h2"
                animation="wavy"
                by="word"
                text={fa ? 'چطور هر پاسخ از ۴ لایهٔ علمی عبور می‌کند؟' : 'How Every Reply Passes 4 Structured Layers'}
                className="text-2xl font-black text-[var(--text-primary)] sm:text-3xl"
              />
            </div>
            <GlowButton href="/chat?autostart=1" className="shrink-0">
              <span>{fa ? 'مشاهده در چت' : 'Inspect in Chat'}</span>
              {fa ? <ArrowLeft className="h-4 w-4" /> : <ArrowRight className="h-4 w-4" />}
            </GlowButton>
          </ScrollReveal>

          {/* Interactive Connected Progress Rail Pipeline */}
          <ScrollReveal variant="tilt3d" className="space-y-8 border-y border-[var(--border-subtle)] py-10">
            <div className="relative">
              {/* Glowing Horizontal Progress Track strictly between circular icon nodes (desktop) */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-10 top-6 z-0 hidden h-[2px] bg-[var(--border-subtle)] lg:block"
              >
                <motion.div
                  className="h-full bg-gradient-to-r from-amber-400 via-emerald-400 to-purple-500"
                  animate={{ width: `${((activeLayer + 1) / PROMPT_LAYERS.length) * 100}%` }}
                  transition={{ type: 'spring', stiffness: 260, damping: 28 }}
                />
              </div>

              <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
                {PROMPT_LAYERS.map((layer, idx) => {
                  const Icon = layer.Icon;
                  const active = activeLayer === idx;
                  const passed = idx <= activeLayer;
                  return (
                    <button
                      key={layer.step}
                      type="button"
                      onClick={() => setActiveLayer(idx)}
                      className="group relative flex cursor-pointer flex-col items-start text-start transition-opacity"
                    >
                      <span className="relative z-10 inline-flex rounded-full bg-[var(--bg-surface)] p-1">
                        <span
                          className={`flex h-10 w-10 items-center justify-center rounded-full border-2 transition-all ${
                            active
                              ? 'scale-110 bg-[var(--bg-canvas)] shadow-[0_0_20px_var(--accent-glow)]'
                              : passed
                                ? 'bg-[var(--bg-canvas)]'
                                : 'border-[var(--border-subtle)] bg-[var(--bg-surface)] opacity-70'
                          }`}
                          style={{
                            borderColor: passed ? layer.color : undefined,
                            color: layer.color,
                          }}
                        >
                          <Icon className="h-4 w-4" />
                        </span>
                      </span>

                      <span
                        dir="ltr"
                        className="mt-3 font-mono text-[11px] font-black tracking-wider"
                        style={{ color: active ? layer.color : 'var(--text-muted)' }}
                      >
                        {layer.node}
                      </span>

                      <h3 className={`mt-1.5 text-base font-extrabold transition-colors ${active ? 'text-[var(--text-primary)]' : 'text-[var(--text-secondary)] group-hover:text-[var(--text-primary)]'}`}>
                        {fa ? layer.titleFa : layer.titleEn}
                      </h3>
                      <p className="mt-1.5 text-xs leading-[1.8] text-[var(--text-muted)]">
                        {fa ? layer.descFa : layer.descEn}
                      </p>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Expanding Active Layer Detail Strip */}
            <AnimatePresence mode="wait">
              <motion.div
                key={currentLayer.step}
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: 0.2 }}
                className="flex flex-col justify-between gap-4 border-s-2 ps-5 sm:flex-row sm:items-center"
                style={{ borderColor: currentLayer.color }}
              >
                <div className="space-y-1">
                  <span dir="ltr" className="font-mono text-[11px] font-bold" style={{ color: currentLayer.color }}>
                    ACTIVE PIPELINE STAGE · {currentLayer.node}
                  </span>
                  <p className="text-sm font-semibold leading-relaxed text-[var(--text-primary)]">
                    {fa ? currentLayer.detailFa : currentLayer.detailEn}
                  </p>
                </div>
                <span dir="ltr" className="shrink-0 font-mono text-xs font-bold text-[var(--text-muted)]">
                  0{activeLayer + 1} / 04
                </span>
              </motion.div>
            </AnimatePresence>
          </ScrollReveal>
        </div>
      </section>

      {/* Card Section #1 (ONLY Card Section on /about): 3-Role Verification + Borderless Smart Memory */}
      <section className="relative overflow-hidden bg-[var(--bg-canvas)] py-16 sm:py-20">
        <div className="pointer-events-none absolute inset-0 opacity-40">
          <MicroSlats
            preset="signal"
            color={paletteConfig.accent}
            glintColor={paletteConfig.primary}
            backgroundColor="transparent"
            slatWidth={11}
            slatHeight={24}
            gap={4}
            roundness={0.75}
            interactive={true}
            cursorStrength={0.9}
            cursorSize={42}
            trail={1.2}
          />
        </div>
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-[linear-gradient(to_bottom,var(--bg-canvas)_0%,transparent_20%,transparent_80%,var(--bg-canvas)_100%)]"
        />
        <div className="relative z-10 mx-auto grid w-full max-w-[1280px] items-start gap-10 px-5 sm:px-8 lg:grid-cols-12">
          {/* Card Section #1: 3-Role Verification Showcase */}
          <div className="lg:col-span-7">
            <SculptedCard className="flex flex-col justify-between space-y-6 p-6 sm:p-8">
              <div className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <h2 className="text-2xl font-black text-[var(--text-primary)] sm:text-3xl">
                    {fa ? 'تیم ۳‌نقله راستی‌آزمایی با ThoughtLine' : '3-Role Study Team & ThoughtLine'}
                  </h2>
                  <span className="rounded-full bg-[var(--accent-soft)] px-3 py-1 text-xs font-bold text-[var(--accent)]">
                    {fa ? '۳ نقش هم‌زمان' : '3 Concurrent Roles'}
                  </span>
                </div>

                <div className="grid grid-cols-3 gap-2 border-b border-[var(--border-subtle)] pb-3">
                  {[
                    { idx: 0, labelFa: '۱. حل‌گر اول', labelEn: '1. Solver', tone: 'text-amber-400' },
                    { idx: 1, labelFa: '۲. بازبین مستقل', labelEn: '2. Reviewer', tone: 'text-emerald-400' },
                    { idx: 2, labelFa: '۳. داور سنتز', labelEn: '3. Judge', tone: 'text-sky-400' },
                  ].map((role) => (
                    <button
                      key={role.idx}
                      type="button"
                      onClick={() => setTeamTab(role.idx)}
                      className={`rounded-xl px-3 py-2 text-start transition-colors ${
                        teamTab === role.idx
                          ? 'bg-[var(--bg-canvas)] shadow-sm'
                          : 'opacity-70 hover:opacity-100'
                      }`}
                    >
                      <p className={`text-xs font-extrabold ${role.tone}`}>
                        {fa ? role.labelFa : role.labelEn}
                      </p>
                      <p className="mt-0.5 truncate text-[11px] text-[var(--text-muted)]">
                        {fa ? TEAM_STAGES[role.idx].tabFa : TEAM_STAGES[role.idx].tabEn}
                      </p>
                    </button>
                  ))}
                </div>
              </div>

              <AnimatePresence mode="wait">
                <motion.div
                  key={team.id}
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -6 }}
                  transition={{ duration: 0.22 }}
                  className="space-y-4"
                >
                  <div className="flex items-center gap-2.5">
                    <Users className="h-5 w-5 text-[var(--accent)]" />
                    <h3 className="text-base font-extrabold text-[var(--text-primary)] sm:text-lg">
                      {fa ? team.titleFa : team.titleEn}
                    </h3>
                  </div>
                  <p className="text-xs leading-[1.85] text-[var(--text-secondary)] sm:text-sm">
                    {fa ? team.descFa : team.descEn}
                  </p>
                  <div className="border-t border-[var(--border-subtle)] pt-4">
                    <ThoughtLine
                      key={team.id}
                      label={fa ? 'جریان تأیید مرحله:' : 'Verification stage steps:'}
                      doneLabel={fa ? 'گام‌های تیمی تأییدشده:' : 'Verified pipeline:'}
                      steps={[...(fa ? team.stepsFa : team.stepsEn)]}
                      working={false}
                      collapsible={true}
                      collapseOnSettle={false}
                      showTimer={false}
                      glyph="sparkle"
                      color="var(--text-primary)"
                      glyphColor="var(--accent)"
                      fontSize={13}
                    />
                  </div>
                </motion.div>
              </AnimatePresence>
            </SculptedCard>
          </div>

          {/* Borderless Smart Memory Engine Panel */}
          <ScrollReveal variant="splitEnd" className="space-y-5 lg:col-span-5 lg:ps-4">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <Brain className="h-5 w-5 text-[var(--success)]" />
                <h2 className="text-xl font-black text-[var(--text-primary)]">
                  {fa ? 'موتور حافظهٔ هوشمند' : 'Smart Memory Engine'}
                </h2>
              </div>
              <span className="font-mono text-xs font-bold text-[var(--success)]">
                {fa ? '۵۰۰ کلمه / درس' : '500 words'}
              </span>
            </div>

            <div className="border-y border-[var(--border-subtle)] py-4">
              <div className="flex items-center justify-between text-xs font-bold">
                <span className="text-[var(--text-secondary)]">
                  {fa ? 'ظرفیت فعال حافظهٔ هر درس' : 'Active Per-Course Budget'}
                </span>
                <span className="font-mono text-[var(--success)]">340 / 500</span>
              </div>
              <div className="mt-2.5 h-2 w-full overflow-hidden rounded-full bg-[var(--bg-elevated)]">
                <div className="h-full w-[68%] rounded-full bg-gradient-to-r from-emerald-500 to-amber-400" />
              </div>
            </div>

            <div className="divide-y divide-[var(--border-subtle)]">
              {MEMORY_CATEGORIES.map((c) => {
                const selected = activeMemCat === c.tag;
                return (
                  <button
                    key={c.tag}
                    type="button"
                    onClick={() => setActiveMemCat(c.tag)}
                    aria-pressed={selected}
                    className={`relative w-full cursor-pointer px-3 py-3.5 text-start transition-colors ${
                      selected
                        ? 'bg-[var(--success-soft)]/35 ps-4'
                        : 'hover:bg-[var(--bg-surface)]/55'
                    }`}
                  >
                    {selected && (
                      <motion.span
                        layoutId="about-memory-indicator"
                        transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                        className="absolute inset-y-1.5 start-0 w-[3px] rounded-full bg-[var(--success)]"
                      />
                    )}
                    <div className="flex items-center justify-between gap-2">
                      <span className={`text-sm font-bold ${selected ? 'text-[var(--success)]' : 'text-[var(--text-primary)]'}`}>
                        {fa ? c.nameFa : c.nameEn}
                      </span>
                      <span dir="ltr" className="font-mono text-[11px] font-semibold text-[var(--accent)]">
                        {c.tag} · {c.words}w
                      </span>
                    </div>
                    <p className="mt-1 text-xs text-[var(--text-secondary)]">{fa ? c.descFa : c.descEn}</p>
                  </button>
                );
              })}
            </div>

            {(() => {
              const activeBucket =
                MEMORY_CATEGORIES.find((m) => m.tag === activeMemCat) ?? MEMORY_CATEGORIES[0];
              return (
                <AnimatePresence mode="wait">
                  <motion.div
                    key={activeBucket.tag}
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -6 }}
                    transition={{ duration: 0.2 }}
                    className="space-y-2.5 rounded-2xl border border-[var(--border-strong)] bg-[var(--bg-surface)]/92 p-4 shadow-md backdrop-blur-md"
                  >
                    <div className="flex items-center justify-between gap-2 text-[11px]">
                      <span className="font-bold text-[var(--success)]">
                        {fa ? `نمونهٔ ذخیره در دستهٔ ${activeBucket.nameFa}` : `${activeBucket.nameEn} Bucket Preview`}
                      </span>
                      <span dir="ltr" className="rounded-md bg-[var(--accent-soft)] px-2 py-0.5 font-mono font-semibold text-[var(--accent)]">
                        {activeBucket.words} / 500w
                      </span>
                    </div>
                    <p className="text-xs leading-[1.85] text-[var(--text-primary)]">
                      “{fa ? activeBucket.sampleFa : activeBucket.sampleEn}”
                    </p>
                    <p className="border-t border-[var(--border-subtle)] pt-2 text-[11px] leading-relaxed text-[var(--text-secondary)]">
                      <strong className="text-[var(--accent)]">{fa ? 'تأثیر در چت: ' : 'In chat: '}</strong>
                      {fa ? activeBucket.aiUseFa : activeBucket.aiUseEn}
                    </p>
                  </motion.div>
                </AnimatePresence>
              );
            })()}

            <p className="text-[11px] text-[var(--text-muted)]">
              {fa
                ? 'مرور خودکار هر ۱۰ پیام بدون تداخل بین دروس مختلف.'
                : 'Auto-reviewed every 10 messages with zero cross-course bleed.'}
            </p>
          </ScrollReveal>
        </div>
      </section>

      {/* Borderless GradientASCII + GlyphBackground Summary Manifesto + TypewriterEffectSmooth CTA */}
      <section className="relative overflow-hidden bg-[var(--bg-canvas)] py-16 sm:py-22">
        <GlyphBackground density={12} opacity={0.07} />
        <div className="pointer-events-none absolute inset-0">
          <GradientASCII
            colors={[paletteConfig.surface, paletteConfig.accent, paletteConfig.primary, paletteConfig.textPrimary]}
            shape="pinch"
            characters=" 01 01 {}∑#"
            cellSize={15}
            glyphOpacity={isDark ? 0.85 : 0.45}
            glow={0.62}
            speed={0.68}
            mouseInteraction={true}
          />
        </div>
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_center,var(--bg-canvas)_18%,transparent_94%)] opacity-88"
        />

        <div className="relative z-10 mx-auto w-full max-w-[1280px] space-y-12 px-5 sm:px-8">
          <div className="grid divide-y divide-[var(--border-subtle)] border-y border-[var(--border-subtle)] py-4 md:grid-cols-3 md:divide-x md:divide-y-0 rtl:md:divide-x-reverse">
            <Effects
              blur
              slide={{ direction: 'up', offset: 14 }}
              fade
              delay={60}
              holdDelay={90}
              inView
              inViewOnce={false}
              asChild
            >
              <div className="py-6 md:pe-8">
                <Database className="h-5 w-5 text-[var(--accent)]" />
                <h3 className="mt-3 text-lg font-extrabold text-[var(--text-primary)]">{fa ? 'بدون سرور و اکانت' : 'Zero Central Accounts'}</h3>
                <p className="mt-2 text-xs leading-[1.9] text-[var(--text-secondary)]">
                  {fa
                    ? 'همهٔ پیام‌ها، پیوست‌ها و کلیدها در IndexedDB مرورگر خودت می‌مانند.'
                    : 'Chats, notes, and keys stay strictly in your browser IndexedDB.'}
                </p>
              </div>
              <div className="py-6 md:px-8">
                <ShieldCheck className="h-5 w-5 text-[var(--success)]" />
                <h3 className="mt-3 text-lg font-extrabold text-[var(--text-primary)]">{fa ? 'تفکیک جزوه و منبع' : 'Handout Boundary'}</h3>
                <p className="mt-2 text-xs leading-[1.9] text-[var(--text-secondary)]">
                  {fa
                    ? 'نکات جزوهٔ استاد از توضیحات تکمیلی مدل جدا می‌ماند تا دقیق طبق کلاس پیش بروی.'
                    : 'Professor lecture rules are isolated cleanly from supplemental model commentary.'}
                </p>
              </div>
              <div className="py-6 md:ps-8">
                <Layers className="h-5 w-5 text-[var(--accent)]" />
                <h3 className="mt-3 text-lg font-extrabold text-[var(--text-primary)]">{fa ? 'خروجی و بکاپ ایمن' : 'Safe JSON Portability'}</h3>
                <p className="mt-2 text-xs leading-[1.9] text-[var(--text-secondary)]">
                  {fa
                    ? 'هنگام خروجی گرفتن JSON، هدرهای حساس و اطلاعات ورود URL حذف می‌شوند.'
                    : 'Exported backups strip custom secret header values and embedded URL credentials.'}
                </p>
              </div>
            </Effects>
          </div>

          <StudyCarousel
            direction={fa ? 'rtl' : 'ltr'}
            scale={0.86}
            slideClassName="basis-[270px] sm:basis-[310px] px-2"
            prevLabel={fa ? 'کارت قبلی' : 'Previous card'}
            nextLabel={fa ? 'کارت بعدی' : 'Next card'}
            items={[...ARCH_CAROUSEL_CARDS]}
            renderItem={(card) => {
              const Icon = card.Icon;
              return (
                <div
                  className="flex aspect-square w-full flex-col justify-between rounded-3xl border border-[var(--border-strong)] bg-[var(--bg-surface)]/92 p-6 shadow-[0_14px_38px_rgba(0,0,0,0.28)] backdrop-blur-xl transition-colors hover:border-[var(--accent)]"
                  style={{
                    boxShadow: `0 12px 32px rgba(0,0,0,0.24), inset 0 1px 0 rgba(255,255,255,0.06)`,
                  }}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className="flex h-11 w-11 items-center justify-center rounded-2xl border"
                      style={{
                        borderColor: `${card.accent}55`,
                        backgroundColor: `${card.accent}1a`,
                        color: card.accent,
                      }}
                    >
                      <Icon className="h-5 w-5" />
                    </span>
                    <span dir="ltr" className="font-mono text-xs font-black tracking-widest text-[var(--text-muted)]">
                      {card.num}
                    </span>
                  </div>

                  <div className="space-y-2 text-start">
                    <span
                      className="inline-flex rounded-full px-2.5 py-0.5 font-mono text-[10px] font-bold"
                      style={{ backgroundColor: `${card.accent}1f`, color: card.accent }}
                    >
                      {fa ? card.badgeFa : card.badgeEn}
                    </span>
                    <h4 className="text-base font-extrabold leading-snug text-[var(--text-primary)] sm:text-lg">
                      {fa ? card.titleFa : card.titleEn}
                    </h4>
                    <p className="text-xs leading-[1.85] text-[var(--text-secondary)]">
                      {fa ? card.descFa : card.descEn}
                    </p>
                  </div>

                  <div
                    className="h-1 w-14 rounded-full"
                    style={{ backgroundColor: card.accent }}
                  />
                </div>
              );
            }}
          />

          <ScrollReveal variant="blurFocus" className="flex flex-wrap items-center justify-between gap-6">
            <div>
              <TypewriterEffectSmooth
                words={(fa
                  ? ['راهنمای کامل ۹ حالت', 'و خطایابی را ببین']
                  : ['Explore Study Guide', '& Error Recovery']
                ).map((w, i) => ({
                  text: w,
                  className: i === 0 ? 'text-xl sm:text-2xl font-black text-[var(--text-primary)]' : 'text-xl sm:text-2xl font-black text-[var(--accent)]',
                }))}
                once={false}
              />
              <p className="mt-2 text-xs text-[var(--text-secondary)] sm:text-sm">
                {fa
                  ? 'فهرست کامل حالات یادگیری، خطاهای اینترنت و میان‌برهای /chat در صفحهٔ راهنما آماده است.'
                  : 'Full prompt templates, upload specs, and network error fixes live in the Guide.'}
              </p>
            </div>
            <LiquidButton href="/guide" className="rounded-full px-6 py-3">
              <span>{fa ? 'مشاهدهٔ راهنمای کامل' : 'Open Study Guide'}</span>
              {fa ? <ArrowLeft className="h-4 w-4" /> : <ArrowRight className="h-4 w-4" />}
            </LiquidButton>
          </ScrollReveal>
        </div>
      </section>
    </SiteFrame>
  );
}
