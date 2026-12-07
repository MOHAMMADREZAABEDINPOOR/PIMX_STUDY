'use client';

import { useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  AlertTriangle,
  ArrowUpLeft,
  Brain,
  Check,
  CheckCircle2,
  Copy,
  Database,
  FileCode,
  FileDown,
  FileText,
  GitBranch,
  Image as ImageIcon,
  Keyboard,
  KeyRound,
  Paperclip,
  Pin,
  Server,
  ShieldAlert,
  Timer,
  WifiOff,
} from 'lucide-react';
import { ChatLink, SiteFrame } from '@/components/SiteFrame';
import { ScrollProgressBar } from '@/components/landing/MotionPrimitives';
import { useSitePrefs } from './SiteContext';
import { ScrollReveal, SculptedCard } from './ScrollMotion';
import HoloMosaic from '@/components/react-bits/HoloMosaic';
import ThoughtLine from '@/components/react-bits/ThoughtLine';
import FuseButton from '@/components/react-bits/FuseButton';
import MicroSlats from '@/components/react-bits/MicroSlats';
import SoftAurora from '@/components/react-bits/SoftAurora';
import { TextAnimate } from '@/components/ui/text-animate';
import { RollingText } from '@/components/ui/rolling-text';
import { TextGenerateEffect } from '@/components/ui/text-generate-effect';
import { TypewriterEffect } from '@/components/ui/typewriter-effect';
import { GuideHeroCenterpiece } from '@/components/ui/hero-centerpieces';
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
  ToggleGroup,
  ToggleGroupItem,
} from '@/components/ui/animate-primitives';
import { ChromeButton, RingOffsetButton } from '@/components/ui/animated-buttons';
import { getTranslations } from '@/lib/i18n';
import type { ReasoningEffort, StudyMode } from '@/lib/types';

const EFFORT_DEPTH: Record<ReasoningEffort, number> = {
  none: 10,
  minimal: 24,
  low: 40,
  medium: 58,
  high: 76,
  xhigh: 90,
  max: 100,
};

const FAQ_ITEMS = [
  {
    id: 'faq-1',
    qFa: 'چرا در مدل Ollama محلی خطای CORS یا اتصال می‌گیرم؟',
    qEn: 'Why do I see a CORS error when connecting local Ollama?',
    aFa: 'سرور Ollama به‌صورت پیش‌فرض فقط درخواست‌های محلی خاص را می‌پذیرد. برای اجازه دادن به مرورگر، دستور OLLAMA_ORIGINS="*" ollama serve را اجرا کن و نشانی را روی http://localhost:11434/v1 قرار بده.',
    aEn: 'Ollama restricts browser origins by default. Launch it with OLLAMA_ORIGINS="*" ollama serve and verify the endpoint is set to http://localhost:11434/v1.',
  },
  {
    id: 'faq-2',
    qFa: 'اگر وسط یک اثبات طولانی استریم قطع شد چه کار کنم؟',
    qEn: 'What should I do if streaming disconnects mid-derivation?',
    aFa: 'کل متن دریافت‌شده تا لحظهٔ قطع شدن در IndexedDB مرورگر ذخیره شده است؛ دکمه «ادامه بده» (Continue) را زیر پیام بزن یا شدت تفکر را از Max به Medium کاهش بده تا تایم‌اوت نشود.',
    aEn: 'Your partial derivation stays safely saved in browser IndexedDB. Click Continue on the message or reduce reasoning effort from Max to Medium to avoid timeouts.',
  },
  {
    id: 'faq-3',
    qFa: 'آیا کلیدهای API یا جزوه‌های PDF به سرور ارسال می‌شوند؟',
    qEn: 'Are personal API keys or PDF handouts stored on remote servers?',
    aFa: 'خیر؛ تمام کلیدهای شخصی، گفتگوها، پیوست‌ها و حافظهٔ ۵۰۰ کلمه‌ای هر درس در IndexedDB مرورگر خودت باقی می‌مانند و درخواست مستقیم به ارائه‌دهنده انتخابی ارسال می‌شود.',
    aEn: 'No. Personal API keys, conversations, attachments, and 500-word per-course memories stay strictly inside browser IndexedDB and go directly to your chosen provider.',
  },
  {
    id: 'faq-4',
    qFa: 'چرخش خودکار کلید و Fallback در خطای 429 چطور کار می‌کند؟',
    qEn: 'How do automatic API key rotation and fallback handle 429 rate limits?',
    aFa: 'در تنظیمات هر سرویس می‌توانی چند کلید اضافه کنی. به محض دریافت خطای 429 یا اتمام سهمیهٔ یک کلید، PIMXSTUDY کلید قبلی را موقتاً خنک (Cooldown) کرده و خودکار روی کلید بعدی یا ترکیب Fallback Combo سوئیچ می‌کند.',
    aEn: 'You can add multiple keys per provider in Settings. When HTTP 429 hits, PIMXSTUDY places the rate-limited key in cooldown and fails over immediately to the next active key or your Fallback Combo chain.',
  },
  {
    id: 'faq-5',
    qFa: 'چه تفاوتی بین مدل‌های Vision و مدل‌های دارای Reasoning Effort وجود دارد؟',
    qEn: 'What is the difference between Vision support and Reasoning Effort levels?',
    aFa: 'قابلیت Vision برای خواندن عکس تمرین، نمودار و دست‌نویس ضروری است؛ اما سطح تفکر (Reasoning Effort از none تا max) مختص مدل‌های استدلالی مثل o3، Gemini Thinking یا DeepSeek R1 است و فقط گزینه‌های سازگار با مدل فعال نمایش داده می‌شوند.',
    aEn: 'Vision enables reading photos of handwritten work and diagrams, while Reasoning Effort (Off to Max) controls extended chain-of-thought budgets on thinking-capable models such as Gemini Thinking, OpenAI o-series, or DeepSeek R1.',
  },
  {
    id: 'faq-6',
    qFa: 'محدودیت تعداد فایل، حجم پیوست و خواندن PDF/کد چقدر است؟',
    qEn: 'What are the attachment bounds for images, PDFs, and source code files?',
    aFa: 'در هر پیام حداکثر ۴ پیوست با مجموع حجم ۷ مگابایت مجاز است. تصاویر به‌صورت خودکار تا ۲۰۴۸px بهینه می‌شوند و از فایل‌های PDF متنی و کد تا سقف ۲۴٬۰۰۰ کاراکتر استخراج می‌شود.',
    aEn: 'Each turn supports up to 4 files totaling 7 MB. Images auto-resize up to 2048px for Vision efficiency, while text PDFs and source files extract up to 24,000 characters cleanly.',
  },
  {
    id: 'faq-7',
    qFa: 'چطور PIMXSTUDY را مثل اپلیکیشن بومی با کارکرد آفلاین نصب کنم؟',
    qEn: 'How do I install PIMXSTUDY as an offline-capable PWA on mobile and desktop?',
    aFa: 'به صفحهٔ «نصب» برو: در اندروید/ویندوز/مک با Chrome یا Edge گزینه Install App و در آیفون داخل Safari گزینه Add to Home Screen را بزن. تاریخچهٔ مرورگر آفلاین هم در دسترس است، اما استریم مدل‌های ابری نیاز به اینترنت دارد.',
    aEn: 'Open the Install page: use Chrome/Edge "Install App" on Android, Windows, or macOS, and Safari "Add to Home Screen" on iOS. Saved history remains accessible offline, while cloud models require network access.',
  },
  {
    id: 'faq-8',
    qFa: 'آیا هنگام خروجی گرفتن JSON یا PDF امنیت کلیدها حفظ می‌شود؟',
    qEn: 'Is JSON/PDF export safe without leaking secret API keys or headers?',
    aFa: 'بله؛ خروجی PDF فقط متن علمی و فرمول‌های KaTeX را چاپ می‌کند و ابزار Export JSON تمام مقادیر حساس هدرهای سفارشی، کلیدهای مخفی و اطلاعات ورود URL را قبل از دانلود پاک‌سازی می‌کند.',
    aEn: 'Yes. PDF export renders only clean derivations and KaTeX equations, while JSON backup exports automatically strip custom secret header values, credentials, and optionally API keys for safe sharing.',
  },
  {
    id: 'faq-9',
    qFa: 'آیا وسط یک گفتگو می‌توانم حالت مطالعه یا ارائه‌دهنده را تغییر دهم؟',
    qEn: 'Can I switch study modes or AI providers mid-conversation?',
    aFa: 'بله؛ از نوار بالای کامپوزر، انتخاب‌گر مدل هدر یا منوی راست‌کلیک استودیو چت می‌توانی در هر لحظه بین ۹ حالت مطالعه، سطوح تفکر و ۱۵ سرویس یا مدل جایگزین سوئیچ کنی بدون اینکه رشتهٔ گفتگو قطع شود.',
    aEn: 'Yes. Use the composer bar, header model switcher, or workspace right-click ContextMenu anytime to switch among all 9 study modes, effort levels, and providers without losing your thread history.',
  },
] as const;

const MODE_KEYS: StudyMode[] = [
  'default',
  'concept',
  'step-by-step',
  'quiz',
  'summarize',
  'exam-prep',
  'exam-night',
  'error-check',
  'cheat-sheet',
  'socratic',
];

const ERROR_ENCYCLOPEDIA = [
  {
    id: 'offline',
    code: 'offline',
    titleFa: 'قطع کامل اینترنت (Offline)',
    titleEn: 'Device Offline',
    Icon: WifiOff,
    causeFa: 'اتصال وای‌فای یا دیتای موبایل قطع شده است.',
    causeEn: 'Your browser lost network connectivity.',
    fixFa: 'اتصال را بررسی کن و بعد دوباره پیام را بفرست. اگر چت باز است، قطع اینترنت به‌خودی‌خود تاریخچهٔ محلی را پاک نمی‌کند.',
    fixEn: 'Check your connection and then resend the message. A dropped connection does not erase browser-local history.',
  },
  {
    id: 'weak',
    code: 'weak_network / timeout',
    titleFa: 'اینترنت ضعیف، ناپایدار یا تایم‌اوت',
    titleEn: 'Weak Connection / Stream Timeout',
    Icon: Timer,
    causeFa: 'پاسخ یا استریم به دلیل سرعت پایین یا پردازش سنگین منقضی شده است.',
    causeEn: 'Slow network or heavy max-effort prompt exceeded request timeout.',
    fixFa: 'شدت تفکر را در پایین چت از Max/XHigh روی کم/متوسط بگذار، فشرده‌سازی تصویر را روشن نگه دار و برای تکمیل پاسخ نصفه «ادامه بده» را بزن.',
    fixEn: 'Lower reasoning effort to Low/Medium, keep image compression on, and click Continue on truncated outputs.',
  },
  {
    id: 'cors',
    code: 'cors',
    titleFa: 'خطای CORS یا بلاک مرورگر',
    titleEn: 'Browser CORS Blocked',
    Icon: ShieldAlert,
    causeFa: 'سرور مدل هدر Access-Control-Allow-Origin را برای مرورگر باز نکرده است یا متغیر Ollama تنظیم نیست.',
    causeEn: 'Remote endpoint rejects browser-origin calls or local Ollama lacks OLLAMA_ORIGINS.',
    fixFa: 'برای Ollama از دستور OLLAMA_ORIGINS="*" ollama serve استفاده کن؛ برای سرویس‌های عمومی مجاز، تیک CORS Proxy (/api/proxy) را بزن.',
    fixEn: 'Start Ollama with OLLAMA_ORIGINS="*" or enable /api/proxy in provider settings for allowlisted APIs.',
  },
  {
    id: 'invalid_key',
    code: 'invalid_key (401/403)',
    titleFa: 'کلید API نامعتبر یا عدم دسترسی',
    titleEn: 'Invalid API Key / Forbidden (401/403)',
    Icon: KeyRound,
    causeFa: 'کلید واردشده اشتباه، منقضی یا ناسازگار با پروتکل انتخابی است.',
    causeEn: 'API key is mistyped, expired, or matched with wrong wire protocol.',
    fixFa: 'در تنظیمات ← ارائه‌دهندگان کلید را چک کن و دکمهٔ «تست کلید / Import Models» را بزن.',
    fixEn: 'Verify your key cleanly without extra spaces and click Import Models to verify connectivity.',
  },
  {
    id: 'rate_limit',
    code: 'rate_limit / quota (429 / 402)',
    titleFa: 'محدودیت نرخ یا اتمام سهمیه',
    titleEn: 'Rate Limit or Quota Exhausted',
    Icon: AlertTriangle,
    causeFa: 'درخواست‌های متوالی از سقف دقیقه عبور کرده یا اعتبار کلید صفر شده است.',
    causeEn: 'Requests per minute exceeded provider ceiling or credit balance hit zero.',
    fixFa: 'کلید دوم برای چرخش خودکار (Key Rotation) اضافه کن یا با یک Fallback Combo به مدل جایگزین سوئیچ کن.',
    fixEn: 'Add a second key for automatic Key Rotation or activate a multi-provider Fallback Combo.',
  },
  {
    id: 'payload',
    code: 'payload_too_large / file_error',
    titleFa: 'خطای حجم فایل یا تصویر (7MB / 4 فایل)',
    titleEn: 'File Too Large or Unsupported Input',
    Icon: FileCode,
    causeFa: 'فایل بالای ۷ مگابایت است، بیش از ۴ پیوست انتخاب شده یا مدل انتخابی تیک Vision ندارد.',
    causeEn: 'Exceeded 4 attachments or 7 MB per file, or model lacks Vision capability.',
    fixFa: 'حداکثر ۴ فایل زیر ۷ مگابایت ارسال کن؛ تصاویر در حالت فشرده تا ۲۰۴۸ پیکسل خودکار کوچک می‌شوند.',
    fixEn: 'Keep to 4 files under 7 MB each; enable vision-capable models when attaching photos.',
  },
  {
    id: 'storage',
    code: 'storage_error',
    titleFa: 'خطای ذخیره‌سازی IndexedDB یا حالت ناشناس',
    titleEn: 'Browser Storage / Incognito Error',
    Icon: Database,
    causeFa: 'فضای سایت پر شده یا مرورگر در پنجرهٔ Private/Incognito ذخیره را مسدود کرده است.',
    causeEn: 'Browser quota exhausted or Private/Incognito window restricts IndexedDB.',
    fixFa: 'از پنجرهٔ عادی استفاده کن، یک بکاپ JSON از تب داده بگیر و با دکمهٔ Fuse گفتگوهای قدیمی اضافی را پاک کن.',
    fixEn: 'Use a normal window, export a JSON backup in Data settings, and trim older history safely.',
  },
  {
    id: 'outage',
    code: 'server_outage / not_found (5xx / 404)',
    titleFa: 'اختلال سمت سرور مدل یا تغییر نام مدل',
    titleEn: 'Provider Outage (5xx) or Model 404',
    Icon: Server,
    causeFa: 'سرور مدل موقتاً از دسترس خارج شده یا شناسهٔ مدل تغییر یافته است.',
    causeEn: 'Upstream model host is down temporarily or model ID was deprecated.',
    fixFa: 'در منوی بالای چت مدل جایگزین را بزن یا یک ترکیب پشتیبان انتخاب کن تا پاسخ‌دهی بدون وقفه ادامه یابد.',
    fixEn: 'Switch models from the top selector or re-import models in Providers.',
  },
] as const;

const GUIDE_MODE_EXTRAS: Record<
  StudyMode,
  { effortFa: string; effortEn: string; tipFa: string; tipEn: string; checksFa: string[]; checksEn: string[] }
> = {
  auto: {
    effortFa: 'خودکار',
    effortEn: 'Auto',
    tipFa: 'هوشمندانه بهترین شیوهٔ حل، آموزش یا خلاصه‌سازی را متناسب با پرسش انتخاب می‌کند.',
    tipEn: 'Automatically chooses the best teaching, solving, or summarizing strategy.',
    checksFa: ['تشخیص خودکار هدف سوال', 'انطباق با فایل یا عکس پیوست', 'بدون نیاز به تنظیم دستی'],
    checksEn: ['Detects question intent', 'Adapts to files & images', 'Zero manual switching'],
  },
  default: {
    effortFa: 'متوسط',
    effortEn: 'Medium',
    tipFa: 'مناسب برای پرسش‌های عمومی و مرور سریع مفاهیم.',
    tipEn: 'Best for general questions and quick concept checks.',
    checksFa: ['تعادل شهود و فرمول', 'پاسخ کوتاه و خوانا', 'پیشنهاد گام بعدی'],
    checksEn: ['Balanced intuition & math', 'Concise readable output', 'Next-step suggestion'],
  },
  concept: {
    effortFa: 'متوسط تا زیاد',
    effortEn: 'Medium – High',
    tipFa: 'وقتی فرمول را بلدی اما شهود و چرایی مبحث را می‌خواهی.',
    tipEn: 'When you want the intuition and "why" behind a formula.',
    checksFa: ['شروع با مثال ملموس', 'پیوند با مفاهیم پایه', 'پرهیز از جبر سنگین ناگهانی'],
    checksEn: ['Concrete visual intuition', 'Links to fundamentals', 'No sudden heavy algebra'],
  },
  'step-by-step': {
    effortFa: 'زیاد',
    effortEn: 'High',
    tipFa: 'بهترین حالت برای حل تکالیف و اثبات‌های بدون پرش منطقی.',
    tipEn: 'Ideal for homework and proofs with zero skipped steps.',
    checksFa: ['شماره‌گذاری دقیق مراحل', 'ذکر قانون در هر انتقال', 'کنترل نهایی واحد و دامنه'],
    checksEn: ['Numbered step breakdown', 'States law at each transition', 'Final unit & domain audit'],
  },
  quiz: {
    effortFa: 'متوسط',
    effortEn: 'Medium',
    tipFa: 'برای سنجش خودت با سؤال‌های مرحله‌ای و بازخورد فوری.',
    tipEn: 'For active recall with progressive questions and feedback.',
    checksFa: ['طراحی سؤال تدریجی', 'منتظر پاسخ تو می‌ماند', 'توضیح دام هر گزینه'],
    checksEn: ['Progressive difficulty', 'Waits for your attempt', 'Explains option traps'],
  },
  summarize: {
    effortFa: 'کم تا متوسط',
    effortEn: 'Low – Medium',
    tipFa: 'تبدیل جزوهٔ PDF طولانی به چک‌لیست تمیز شب امتحان.',
    tipEn: 'Turns long PDF handouts into crisp exam checklists.',
    checksFa: ['تفکیک تعاریف و قضایا', 'حذف حاشیهٔ اضافی', 'ساختار بولت و جدول'],
    checksEn: ['Splits definitions & theorems', 'Removes fluff', 'Table & bullet format'],
  },
  'exam-prep': {
    effortFa: 'خیلی زیاد',
    effortEn: 'XHigh',
    tipFa: 'طراحی سؤال استاندارد دانشگاهی همراه با بارم‌بندی و دام‌ها.',
    tipEn: 'Exam-grade problems with grading rubrics and traps.',
    checksFa: ['بارم‌بندی دقیق نمره', 'هشدار دام‌های رایج', 'کلید تصحیح گام‌به‌گام'],
    checksEn: ['Explicit point rubric', 'Highlights grading traps', 'Full step-by-step key'],
  },
  'error-check': {
    effortFa: 'زیاد',
    effortEn: 'High',
    tipFa: 'پیدا کردن دقیق اولین خط اشتباه در حل دست‌نویس یا تایپی تو.',
    tipEn: 'Pinpoints the exact first mistake in your own solution.',
    checksFa: ['حفظ ساختار حل خودت', 'نشان‌گذاری خط خطا', 'اصلاح و ادامهٔ درست'],
    checksEn: ['Keeps your own work', 'Flags exact error line', 'Completes fixed steps'],
  },
  'cheat-sheet': {
    effortFa: 'کم',
    effortEn: 'Low',
    tipFa: 'فرمول‌نامهٔ فشرده در یک نگاه با واحدهای SI و شروط اعتبار.',
    tipEn: 'Compact formula sheet with SI units and validity bounds.',
    checksFa: ['فرمول‌های کلیدی کنار هم', 'ذکر شرط اعتبار هر رابطه', 'واحدها و ثابت‌های SI'],
    checksEn: ['Side-by-side formulas', 'Validity conditions', 'SI units & constants'],
  },
  'exam-night': {
    effortFa: 'زیاد',
    effortEn: 'High',
    tipFa: 'جزوهٔ فشردهٔ شب امتحان برای قبولی سریع با ساختار آمادهٔ چاپ PDF.',
    tipEn: 'Rapid exam-night survival guide formatted for instant A4 PDF export.',
    checksFa: ['اولویت فصل‌های مهم', 'فرمول‌ها و تیپ‌سؤال‌های قطعی', 'چک‌لیست ۱۵ دقیقه‌ای و خروجی PDF'],
    checksEn: ['High-yield topic priority', 'Must-know formulas & archetypes', '15-min checklist & PDF export'],
  },
  socratic: {
    effortFa: 'زیاد',
    effortEn: 'High',
    tipFa: 'هدایت با پرسش و سرنخ کوتاه بدون لو دادن پاسخ نهایی.',
    tipEn: 'Guides you with focused hints without spoiling the answer.',
    checksFa: ['عدم افشای جواب نهایی', 'یک سرنخ در هر پیام', 'تنظیم سطح با پاسخ تو'],
    checksEn: ['Never spoils the answer', 'One focused hint at a time', 'Adapts to your replies'],
  },
};

const EFFORT_STEPS: Record<ReasoningEffort, { fa: string[]; en: string[] }> = {
  none: { fa: ['پاسخ آنی بدون پیش‌تحلیل'], en: ['Direct immediate output'] },
  minimal: { fa: ['خواندن فرض', 'محاسبه سریع'], en: ['Read givens', 'Compute fast'] },
  low: { fa: ['استخراج داده', 'اجرای فرمول', 'کنترل نهایی'], en: ['Parse data', 'Apply rule', 'Verify result'] },
  medium: { fa: ['تفکیک مفروضات', 'بررسی واحد SI', 'نوشتن گام‌ها', 'تطبیق با جزوه'], en: ['Split assumptions', 'Check SI units', 'Step derivation', 'Match lecture'] },
  high: { fa: ['بررسی حالات مرزی', 'اثبات استقرای کامل', 'کنترل مثال نقض', 'تحلیل ابعادی'], en: ['Edge conditions', 'Full induction proof', 'Counterexample check', 'Dimension check'] },
  xhigh: { fa: ['تحلیل دو مسیره', 'نقد ایرادهای احتمالی', 'اصلاح جبر', 'جمع‌بندی مستند'], en: ['Dual-path check', 'Self-critique', 'Algebra verification', 'Verified synthesis'] },
  max: { fa: ['مقایسهٔ روش‌های حل', 'بررسی مفروضات', 'بازبینی اثبات', 'پیشنهاد پاسخ نهایی'], en: ['Compare solution methods', 'Review assumptions', 'Recheck the proof', 'Propose a final answer'] },
};

export function GuideExperience() {
  const { language, fa, isDark, paletteConfig } = useSitePrefs();
  const t = getTranslations(language);

  const [activeMode, setActiveMode] = useState<StudyMode>('step-by-step');
  const [effort, setEffort] = useState<ReasoningEffort>('high');
  const [activeErr, setActiveErr] = useState<string>('offline');
  const [copiedPrompt, setCopiedPrompt] = useState(false);

  const selectedModeMeta = t.studyModes[activeMode];
  const selectedModeExtra = GUIDE_MODE_EXTRAS[activeMode];
  const selectedErr = ERROR_ENCYCLOPEDIA.find((e) => e.id === activeErr) ?? ERROR_ENCYCLOPEDIA[0];

  const copyText = async (txt: string) => {
    try {
      await navigator.clipboard.writeText(txt);
      setCopiedPrompt(true);
      window.setTimeout(() => setCopiedPrompt(false), 1800);
    } catch {
      // Ignore clipboard failure
    }
  };

  return (
    <SiteFrame active="/guide">
      <ScrollProgressBar />

      {/* HoloMosaic WebGL2 Hero */}
      <section className="relative overflow-hidden border-b border-[var(--border-subtle)] bg-[var(--bg-canvas)] py-16 sm:py-24">
        <HoloMosaic
          color="#120f17"
          metalColor="#e8ebf1"
          spectrum="full"
          tileSize={1}
          gap={0.08}
          scatter={0.3}
          tilt={0.35}
          saturation={0.1}
          intensity={1.25}
          ripple={0.6}
          glitter={0.85}
          sheen={0.8}
          grain={0.08}
          speed={0.5}
          intro
          mouseInteraction
          flipOnClick
          roundness={0.15}
          bevel={0.35}
          rotation={0}
          swirl={1}
          bands={1.3}
          softness={0.5}
          variation={0}
          filter="none"
          filterSize={1}
          fade={0}
          opacity={1}
          mouseStrength={1}
          mouseRadius={0.25}
          lightMode={!isDark}
        />

        {/* High-contrast theme-aware scrim over HoloMosaic */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0"
          style={{
            background: isDark
              ? 'radial-gradient(ellipse 90% 85% at 68% 50%, rgba(11,15,25,0.82) 0%, rgba(11,15,25,0.56) 55%, rgba(11,15,25,0.86) 100%)'
              : 'radial-gradient(ellipse 90% 85% at 68% 50%, rgba(250,250,250,0.88) 0%, rgba(250,250,250,0.62) 55%, rgba(250,250,250,0.88) 100%)',
          }}
        />

        <div className="relative z-10 mx-auto grid w-full max-w-[1280px] items-center gap-10 px-5 sm:px-8 lg:grid-cols-12">
          <div className="lg:col-span-7">
            <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-[var(--border-strong)] bg-[var(--bg-surface)]/80 px-3.5 py-1 text-xs font-bold text-[var(--accent)] backdrop-blur-md">
              <RollingText text="STUDY PLAYBOOK & DIAGNOSTICS" />
            </div>

            <TextAnimate
              as="h1"
              animation="blurInUp"
              by="word"
              text={
                fa
                  ? 'راهنمای تسلط بر ابزارهای چت و رفع کامل خطاها'
                  : 'Complete Study Playbook & Error Encyclopedia'
              }
              className="text-balance text-3xl font-black leading-[1.22] text-[var(--text-primary)] sm:text-5xl"
            />
            <TextGenerateEffect
              as="p"
              delay={0.08}
              stagger={0.02}
              words={
                fa
                  ? 'حالت مطالعه را انتخاب کن، میزان تفکر مدل (از خاموش تا Max) و محدودیت پیوست‌های PDF، تصویر و کد را بشناس و برای خطاهای اتصال، مرورگر و سهمیه راه‌حل فوری پیدا کن.'
                  : 'Choose a study mode, tune reasoning effort (Off to Max), understand PDF/image/code attachment bounds, and resolve network, CORS, or quota errors in seconds.'
              }
              className="mt-4 max-w-2xl text-base leading-[1.95] text-[var(--text-secondary)] sm:text-lg"
            />
            <div className="mt-7 flex flex-wrap gap-3">
              <ChatLink>{fa ? 'اجرای زنده در چت' : 'Try Inside Chat'}</ChatLink>
              <ChromeButton href="/providers">
                {fa ? 'تنظیم سرویس و کلید API' : 'Configure Providers'}
              </ChromeButton>
            </div>
          </div>

          {/* Crisp Kinetic Centerpiece over HoloMosaic */}
          <div className="flex flex-col items-center justify-center lg:col-span-5">
            <GuideHeroCenterpiece fa={fa} />
          </div>
        </div>
      </section>

      {/* Borderless 3-Column Attachment & Shortcut Spec Strip */}
      <section className="relative z-10 border-b border-[var(--border-subtle)] bg-[var(--bg-canvas)] py-12 sm:py-14">
        <ScrollReveal
          variant="clipMask"
          className="mx-auto grid w-full max-w-[1280px] divide-y divide-[var(--border-subtle)] px-5 sm:grid-cols-3 sm:divide-x sm:divide-y-0 sm:px-8 rtl:sm:divide-x-reverse"
        >
          <div className="py-5 sm:pe-8 sm:py-2">
            <span className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-[var(--border-subtle)] text-[var(--accent)]">
              <ImageIcon className="h-4 w-4" />
            </span>
            <h2 className="mt-3 text-base font-extrabold text-[var(--text-primary)]">
              {fa ? 'تصاویر تمرین و دست‌نویس' : 'Handwritten & Diagram Photos'}
            </h2>
            <p className="mt-2 text-xs leading-[1.85] text-[var(--text-secondary)]">
              {fa
                ? 'تصاویر حجیم خودکار تا ۱۴۴۰px فشرده می‌شوند و قبل از ارسال روی کاشی مربعی با نشانگر StatusMark بررسی می‌گردند.'
                : 'Large photos auto-compress cleanly to ≤1440px and preview on rounded square StatusMark tiles.'}
            </p>
          </div>

          <div className="py-5 sm:px-8 sm:py-2">
            <span className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-[var(--border-subtle)] text-[var(--success)]">
              <FileCode className="h-4 w-4" />
            </span>
            <h2 className="mt-3 text-base font-extrabold text-[var(--text-primary)]">
              {fa ? 'جزوه PDF و فایل‌های کد تا ۲۴٬۰۰۰ کاراکتر' : 'Lecture PDFs & Code (24k chars)'}
            </h2>
            <p className="mt-2 text-xs leading-[1.85] text-[var(--text-secondary)]">
              {fa
                ? 'متن PDF جزوه و کدهای C++/Python مستقیماً استخراج می‌شوند؛ اگر فایل اسکن‌شده باشد مدل با پشتیبانی PDF لازم است.'
                : 'Text PDFs and source files extract automatically; scanned PDFs require a native PDF-capable model.'}
            </p>
          </div>

          <div className="py-5 sm:ps-8 sm:py-2">
            <span className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-[var(--border-subtle)] text-[var(--accent)]">
              <Keyboard className="h-4 w-4" />
            </span>
            <h2 className="mt-3 text-base font-extrabold text-[var(--text-primary)]">
              {fa ? 'میان‌برهای کیبورد و جستجوی فوری' : 'Command Palette & Shortcuts'}
            </h2>
            <p className="mt-2 text-xs leading-[1.85] text-[var(--text-secondary)]">
              {fa
                ? 'با Ctrl+K پالت دستورات باز می‌شود، پیام‌های در حال نوشتن در صف (Queue) می‌مانند و شاخه‌های پاسخ قابل مقایسه هستند.'
                : 'Press Ctrl+K for command search, queue follow-ups while streaming, and branch/compare alternative solutions.'}
            </p>
          </div>
        </ScrollReveal>
      </section>

      {/* Borderless Error Encyclopedia Console over MicroSlats */}
      <section className="relative overflow-hidden bg-[var(--bg-surface)] py-16 sm:py-20">
        <div className="pointer-events-none absolute inset-0 opacity-38">
          <MicroSlats
            preset="tide"
            color={paletteConfig.primary}
            glintColor={paletteConfig.accent}
            backgroundColor="transparent"
            interactive={true}
            cursorStrength={0.85}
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
              animation="slideUp"
              by="word"
              text={
                fa
                  ? 'دایرهٔ کامل خطاهای سایت، اینترنت قطع/ضعیف و راه‌حل فوری'
                  : 'All Site, Network, Offline & Provider Error Fixes'
              }
              className="text-2xl font-black text-[var(--text-primary)] sm:text-3xl"
            />
            <p className="mt-2 max-w-3xl text-sm text-[var(--text-secondary)]">
              {fa
                ? 'هر خطایی که در سایت یا حین گفتگو ظاهر شود، علت و دکمهٔ حل دقیق خود را دارد. یکی را انتخاب کن:'
                : 'Every error state classified by PIMXSTUDY with its exact root cause and instant fix:'}
            </p>
          </ScrollReveal>

          <ScrollReveal
            variant="fadeUp"
            className="mt-8 grid items-start gap-6 rounded-3xl border border-[var(--border-strong)] bg-[var(--bg-surface)]/95 p-4 shadow-[0_20px_56px_rgba(0,0,0,0.42)] backdrop-blur-xl sm:p-7 lg:grid-cols-12"
          >
            {/* Elevated High-Contrast Index List with Sliding Highlight */}
            <div className="divide-y divide-[var(--border-subtle)]/70 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)]/90 p-2 lg:col-span-6">
              {ERROR_ENCYCLOPEDIA.map((err, idx) => {
                const Icon = err.Icon;
                const active = activeErr === err.id;
                const severityLabel =
                  idx <= 1 ? (fa ? 'شبکه' : 'NETWORK') : idx === 2 ? 'CORS' : idx <= 4 ? (fa ? 'کلید / سهمیه' : 'AUTH / 429') : (fa ? 'فایل / محلی' : 'LIMITS');
                const severityTone =
                  idx <= 1
                    ? 'border-amber-500/35 bg-amber-500/12 text-amber-400'
                    : idx === 2
                      ? 'border-rose-500/35 bg-rose-500/12 text-rose-400'
                      : idx <= 4
                        ? 'border-fuchsia-500/35 bg-fuchsia-500/12 text-fuchsia-400'
                        : 'border-cyan-500/35 bg-cyan-500/12 text-cyan-400';
                return (
                  <button
                    key={err.id}
                    type="button"
                    onClick={() => setActiveErr(err.id)}
                    className={`group relative flex w-full cursor-pointer items-center gap-3.5 rounded-xl px-3 py-3 text-start transition-colors ${
                      active ? 'text-[var(--text-primary)]' : 'text-[var(--text-secondary)] hover:bg-[var(--bg-surface)]/65'
                    }`}
                  >
                    {active && (
                      <motion.span
                        layoutId="guide-error-active"
                        transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                        className="absolute inset-0 rounded-xl border border-[var(--accent)]/45 bg-[var(--accent-soft)]/70"
                      />
                    )}
                    <span dir="ltr" className="relative z-10 font-mono text-[11px] font-bold text-[var(--text-muted)]">
                      0{idx + 1}
                    </span>
                    <span
                      className={`relative z-10 flex h-9 w-9 shrink-0 items-center justify-center rounded-full border transition-colors ${
                        active
                          ? 'border-[var(--accent)] bg-[var(--accent-cta)] text-[var(--accent-cta-fg)] shadow-sm'
                          : 'border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-muted)] group-hover:border-[var(--accent)]/60'
                      }`}
                    >
                      <Icon className="h-4 w-4" />
                    </span>
                    <div className="relative z-10 min-w-0 flex-1">
                      <p className={`text-xs font-extrabold leading-snug sm:text-sm ${active ? 'text-[var(--accent)]' : 'text-[var(--text-primary)]'}`}>
                        {fa ? err.titleFa : err.titleEn}
                      </p>
                      <p dir="ltr" className="mt-0.5 truncate font-mono text-[10px] text-[var(--text-muted)]">
                        {err.code}
                      </p>
                    </div>
                    <span
                      className={`relative z-10 hidden shrink-0 rounded-full border px-2 py-0.5 text-[10px] font-bold sm:inline-flex ${severityTone}`}
                    >
                      {severityLabel}
                    </span>
                  </button>
                );
              })}
            </div>

            {/* High-Contrast Diagnostic Detail Pane */}
            <div className="min-h-[340px] rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)]/95 p-5 sm:p-6 lg:col-span-6">
              <AnimatePresence mode="wait">
                <motion.div
                  key={selectedErr.id}
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -6 }}
                  transition={{ duration: 0.22 }}
                  className="flex h-full flex-col justify-between space-y-6"
                >
                  <div>
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span
                        dir="ltr"
                        className="inline-flex rounded-full border border-[var(--accent)]/35 bg-[var(--accent-soft)] px-3 py-1 font-mono text-xs font-bold text-[var(--accent)]"
                      >
                        <RollingText text={selectedErr.code} />
                      </span>
                      <span className="font-mono text-[11px] font-bold text-[var(--text-muted)]" dir="ltr">
                        DIAGNOSTIC FIX
                      </span>
                    </div>
                    <h3 className="mt-4 text-xl font-black text-[var(--text-primary)]">
                      {fa ? selectedErr.titleFa : selectedErr.titleEn}
                    </h3>

                    <div className="mt-5 rounded-xl border border-rose-500/25 bg-rose-500/8 p-4">
                      <p className="text-xs font-extrabold text-rose-400">
                        {fa ? 'چرا رخ می‌دهد؟' : 'Why does it happen?'}
                      </p>
                      <p className="mt-1.5 text-sm leading-relaxed text-[var(--text-primary)]">
                        {fa ? selectedErr.causeFa : selectedErr.causeEn}
                      </p>
                    </div>

                    <div className="mt-4 rounded-xl border border-emerald-500/25 bg-emerald-500/8 p-4">
                      <p className="text-xs font-extrabold text-emerald-400">
                        {fa ? 'چطور برطرف می‌شود؟' : 'How to resolve immediately:'}
                      </p>
                      <p className="mt-1.5 text-sm leading-[1.85] text-[var(--text-primary)]">
                        {fa ? selectedErr.fixFa : selectedErr.fixEn}
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[var(--border-subtle)] pt-4">
                    <RingOffsetButton href="/providers">
                      <span>{fa ? 'تنظیمات پروتکل و پروکسی در سرویس‌ها' : 'Inspect Provider & Proxy Settings'}</span>
                      <ArrowUpLeft className="h-3.5 w-3.5 rtl:rotate-0 ltr:rotate-90" />
                    </RingOffsetButton>
                    <ChatLink secondary>{fa ? 'تست در چت' : 'Test in Chat'}</ChatLink>
                  </div>
                </motion.div>
              </AnimatePresence>
            </div>
          </ScrollReveal>
        </div>
      </section>

      {/* 9 Study Modes (Borderless) + Reasoning Effort ThoughtLine Lab (1 Card Section on /guide) */}
      <section className="relative overflow-hidden bg-[var(--bg-canvas)] py-16 sm:py-20">
        <div className="pointer-events-none absolute inset-0 opacity-35">
          <MicroSlats
            preset="storm"
            color={paletteConfig.accent}
            glintColor={paletteConfig.primary}
            backgroundColor="transparent"
            slatWidth={11}
            slatHeight={25}
            gap={4}
            roundness={0.75}
            interactive={true}
            cursorStrength={0.9}
            cursorSize={42}
            trail={1.25}
          />
        </div>
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-[linear-gradient(to_bottom,var(--bg-canvas)_0%,transparent_20%,transparent_80%,var(--bg-canvas)_100%)]"
        />
        <div className="relative z-10 mx-auto grid w-full max-w-[1280px] items-start gap-10 px-5 sm:px-8 lg:grid-cols-12">
          {/* Borderless Modes Explorer */}
          <ScrollReveal variant="splitStart" className="flex flex-col space-y-5 lg:col-span-6">
            <TextAnimate
              as="h2"
              animation="wavy"
              by="word"
              text={fa ? 'کالبدشکافی ۹ حالت مطالعه' : 'All 9 Study Modes Explorer'}
              className="text-2xl font-black text-[var(--text-primary)]"
            />
            <div className="grid grid-cols-3 gap-2 sm:grid-cols-5">
              {MODE_KEYS.map((mode) => (
                <button
                  key={mode}
                  type="button"
                  onClick={() => setActiveMode(mode)}
                  className={`relative min-h-[36px] rounded-full px-2.5 text-xs font-bold transition-colors ${
                    activeMode === mode
                      ? 'text-[var(--accent-cta-fg)]'
                      : 'border border-[var(--border-subtle)] bg-[var(--bg-surface)]/60 text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  {activeMode === mode && (
                    <motion.span
                      layoutId="guide-mode-pill"
                      transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                      className="absolute inset-0 rounded-full bg-[var(--accent-cta)]"
                    />
                  )}
                  <span className="relative z-10 truncate">{t.studyModes[mode].short}</span>
                </button>
              ))}
            </div>

            <div className="border-y border-[var(--border-subtle)] py-6">
              <AnimatePresence mode="wait">
                <motion.div
                  key={activeMode}
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -8 }}
                  transition={{ duration: 0.2 }}
                  className="space-y-4"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h3 className="text-lg font-extrabold text-[var(--text-primary)]">{selectedModeMeta.label}</h3>
                    <span className="rounded-full bg-[var(--accent-soft)] px-2.5 py-0.5 text-[11px] font-bold text-[var(--accent)]">
                      {fa ? `شدت: ${selectedModeExtra.effortFa}` : `Effort: ${selectedModeExtra.effortEn}`}
                    </span>
                  </div>
                  <p className="text-sm leading-[1.85] text-[var(--text-secondary)]">{selectedModeMeta.desc}</p>

                  <div className="border-s-2 border-[var(--accent)] ps-3.5 text-xs leading-relaxed text-[var(--text-secondary)]">
                    <strong className="text-[var(--text-primary)]">{fa ? 'کاربرد اصلی: ' : 'Best for: '}</strong>
                    {fa ? selectedModeExtra.tipFa : selectedModeExtra.tipEn}
                  </div>

                  <ul className="space-y-1.5">
                    {(fa ? selectedModeExtra.checksFa : selectedModeExtra.checksEn).map((chk) => (
                      <li key={chk} className="flex items-center gap-2 text-xs text-[var(--text-primary)]">
                        <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-[var(--success)]" />
                        <span>{chk}</span>
                      </li>
                    ))}
                  </ul>
                </motion.div>
              </AnimatePresence>

              <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-[var(--border-subtle)] pt-4">
                <FuseButton
                  label={fa ? 'کپی توضیح و الگوی حالت' : 'Copy Mode Brief'}
                  undoLabel={fa ? 'لغو کپی…' : 'Undo copy…'}
                  doneLabel={fa ? 'کپی شد!' : 'Copied!'}
                  icon={<Copy className="h-3.5 w-3.5" />}
                  size="sm"
                  fuse="outline"
                  fuseColor={paletteConfig.primary}
                  color="var(--accent-cta-fg)"
                  background="var(--accent-cta)"
                  commitOn="fuseEnd"
                  undoWindow={2200}
                  onCommit={() =>
                    void copyText(
                      `${selectedModeMeta.label}: ${selectedModeMeta.desc} (${fa ? selectedModeExtra.tipFa : selectedModeExtra.tipEn})`
                    )
                  }
                />
                {copiedPrompt && (
                  <span className="inline-flex items-center gap-1 text-xs font-bold text-[var(--success)]">
                    <Check className="h-3.5 w-3.5" />
                    <span>{fa ? 'در حافظه ذخیره شد' : 'Saved to clipboard'}</span>
                  </span>
                )}
              </div>
            </div>
          </ScrollReveal>

          {/* Card Section #1 (ONLY Card Section on /guide): Upgraded ThoughtLine Reasoning Lab */}
          <ScrollReveal variant="tilt3d" className="flex flex-col space-y-4 lg:col-span-6">
            <h2 className="text-2xl font-black text-[var(--text-primary)]">
              {fa ? 'میزان تفکر و محدودیت پیوست' : 'Reasoning effort and attachment limits'}
            </h2>
            <p className="text-sm leading-relaxed text-[var(--text-secondary)]">
              {fa
                ? 'این نمونه‌ها نمایشی‌اند. در چت فقط گزینه‌های سازگار با مدل انتخابی نمایش داده می‌شوند؛ در حالت خودکار درخواست با تنظیم پیش‌فرض مدل فرستاده می‌شود.'
                : 'These examples are illustrative. Chat only shows choices supported by the selected model; Auto uses the model’s default.'}
            </p>

            {/* Sliding-Pill Effort Selector */}
            <div
              dir="ltr"
              className="flex flex-wrap gap-1.5 rounded-2xl border border-[var(--border-strong)] bg-[var(--bg-surface)]/92 p-1.5 backdrop-blur-md"
            >
              {(Object.keys(EFFORT_STEPS) as ReasoningEffort[]).map((lvl) => {
                const active = effort === lvl;
                return (
                  <button
                    key={lvl}
                    type="button"
                    onClick={() => setEffort(lvl)}
                    className={`relative min-h-[34px] cursor-pointer rounded-xl px-3 text-xs font-bold transition-colors ${
                      active
                        ? 'text-[var(--accent-cta-fg)]'
                        : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                    }`}
                  >
                    {active && (
                      <motion.span
                        layoutId="guide-effort-active-pill"
                        transition={{ type: 'spring', stiffness: 420, damping: 30 }}
                        className="absolute inset-0 rounded-xl bg-[var(--accent-cta)] shadow-sm"
                      />
                    )}
                    <span className="relative z-10">{lvl}</span>
                  </button>
                );
              })}
            </div>

            <SculptedCard className="bg-[var(--bg-surface)]/95 p-5 shadow-2xl backdrop-blur-xl sm:p-6">
              {/* Animated Thinking Budget / Depth Meter */}
              <div className="mb-5 space-y-2 border-b border-[var(--border-subtle)] pb-4">
                <div className="flex items-center justify-between text-xs font-bold">
                  <span className="flex items-center gap-1.5 text-[var(--text-primary)]">
                    <Brain className="h-3.5 w-3.5 text-[var(--accent)]" />
                    <span>{fa ? 'بودجه و عمق استدلال مدل' : 'Thinking Budget & Depth'}</span>
                  </span>
                  <span dir="ltr" className="font-mono text-[var(--accent)]">
                    {effort.toUpperCase()} · {EFFORT_DEPTH[effort]}%
                  </span>
                </div>
                <div className="h-2 w-full overflow-hidden rounded-full bg-[var(--bg-canvas)] ring-1 ring-inset ring-[var(--border-subtle)]">
                  <motion.div
                    className="h-full rounded-full bg-gradient-to-r from-indigo-500 via-fuchsia-500 to-amber-400"
                    initial={false}
                    animate={{ width: `${EFFORT_DEPTH[effort]}%` }}
                    transition={{ type: 'spring', stiffness: 260, damping: 28 }}
                  />
                </div>
              </div>

              <AnimatePresence mode="wait">
                <motion.div
                  key={effort}
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -4 }}
                  transition={{ duration: 0.2 }}
                >
                  <ThoughtLine
                    label={fa ? 'شبیه‌سازی روند تفکر…' : 'Simulating reasoning trace…'}
                    doneLabel={fa ? `الگوی سطح ${effort}:` : `${effort} level steps:`}
                    steps={fa ? EFFORT_STEPS[effort].fa : EFFORT_STEPS[effort].en}
                    working={false}
                    collapsible={true}
                    collapseOnSettle={false}
                    showTimer={false}
                    glyph={<Brain className="h-4 w-4" />}
                    color="var(--text-primary)"
                    glyphColor="var(--accent)"
                    fontSize={13}
                  />
                </motion.div>
              </AnimatePresence>

              {/* 3 Structured Attachment Spec Icon Tiles */}
              <div className="mt-5 grid gap-3 border-t border-[var(--border-subtle)] pt-4 text-xs sm:grid-cols-3">
                <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)]/85 p-3">
                  <div className="mb-1.5 flex items-center gap-2 font-bold text-[var(--text-primary)]">
                    <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-[var(--accent-soft)] text-[var(--accent)]">
                      <Paperclip className="h-3.5 w-3.5" />
                    </span>
                    <span>{fa ? '۴ فایل · ۷MB' : '4 Files · 7 MB'}</span>
                  </div>
                  <p className="text-[11px] leading-relaxed text-[var(--text-secondary)]">
                    {fa ? 'سقف ترکیبی پیوست در هر پیام ارسالی' : 'Combined per-turn upload budget'}
                  </p>
                </div>

                <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)]/85 p-3">
                  <div className="mb-1.5 flex items-center gap-2 font-bold text-[var(--text-primary)]">
                    <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-[var(--success-soft)] text-[var(--success)]">
                      <FileText className="h-3.5 w-3.5" />
                    </span>
                    <span>{fa ? '۲۴٬۰۰۰ کاراکتر PDF' : '24K PDF / Code'}</span>
                  </div>
                  <p className="text-[11px] leading-relaxed text-[var(--text-secondary)]">
                    {fa ? 'استخراج مستقیم متن جزوه‌ها و سورس کد' : 'Smart extraction for notes & code'}
                  </p>
                </div>

                <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)]/85 p-3">
                  <div className="mb-1.5 flex items-center gap-2 font-bold text-[var(--text-primary)]">
                    <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-cyan-500/15 text-cyan-400">
                      <ImageIcon className="h-3.5 w-3.5" />
                    </span>
                    <span>{fa ? 'تصویر تا ۲۰۴۸px' : '2048px Vision'}</span>
                  </div>
                  <p className="text-[11px] leading-relaxed text-[var(--text-secondary)]">
                    {fa ? 'فشرده‌سازی PNG/JPG/WebP برای مدل Vision' : 'Auto-resized PNG/JPG/WebP clarity'}
                  </p>
                </div>
              </div>
            </SculptedCard>
          </ScrollReveal>
        </div>
      </section>

      {/* Borderless Kinetic Pro Tools Index over Live SoftAurora */}
      <section className="relative overflow-hidden border-t border-[var(--border-subtle)] bg-[var(--bg-surface)] py-16 sm:py-20">
        <div className="pointer-events-none absolute inset-0 opacity-55">
          <SoftAurora
            speed={0.45}
            scale={1.45}
            color1={paletteConfig.primary}
            color2={paletteConfig.accent}
            spectrum={0.25}
            bandHeight={0.48}
            lightMode={!isDark}
            opacity={isDark ? 0.52 : 0.35}
          />
        </div>
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-[linear-gradient(to_bottom,var(--bg-surface)_0%,transparent_22%,transparent_78%,var(--bg-surface)_100%)]"
        />
        <div className="relative z-10 mx-auto w-full max-w-[1280px] space-y-8 px-5 sm:px-8">
          <ScrollReveal variant="blurFocus" className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
            <div>
              <TypewriterEffect
                words={(fa
                  ? ['ابزارهای حرفه‌ای', 'و میان‌برهای سریع', 'داخل چت']
                  : ['Pro Study Tools', '& Keyboard Shortcuts']
                ).map((w) => ({ text: w, className: 'text-2xl sm:text-3xl font-black text-[var(--text-primary)]' }))}
                once={false}
              />
              <p className="mt-2 max-w-2xl text-sm text-[var(--text-secondary)]">
                {fa
                  ? 'امکانات کلیدی برای مدیریت گفتگوهای طولانی، مرور سریع‌تر فرمول‌ها و خروجی گرفتن تمیز پیش از امتحان:'
                  : 'Built-in productivity tools for managing long study threads, pinning key proofs, and exporting clean notes:'}
              </p>
            </div>
            <ChatLink>{fa ? 'استفاده در محیط چت' : 'Use in Chat'}</ChatLink>
          </ScrollReveal>

          <ScrollReveal variant="fadeUp" className="divide-y divide-[var(--border-subtle)] border-y border-[var(--border-subtle)]">
            {[
              {
                Icon: GitBranch,
                badge: 'Branch',
                fa: 'شاخه‌سازی گفتگو از هر پیام',
                en: 'Branch from any message',
                descFa: 'بدون پاک کردن حل قبلی، یک مسیر فرعی برای امتحان روش یا فرض جدید باز کن.',
                descEn: 'Fork a parallel path from any turn to test another method without losing history.',
              },
              {
                Icon: Pin,
                badge: '50 Reactions',
                fa: 'سنجاق پاسخ و ۵۰ واکنش درسی',
                en: 'Pin & 50 study reactions',
                descFa: 'نکات طلایی و فرمول‌های مهم را سنجاق کن و با برچسب‌های درسی علامت بزن.',
                descEn: 'Pin golden proofs to the top and tag tricky steps with study reactions.',
              },
              {
                Icon: FileDown,
                badge: 'LaTeX PDF',
                fa: 'خروجی چاپی تمیز (PDF)',
                en: 'Print-clean LaTeX PDF',
                descFa: 'کل گفتگو یا راه‌حل را با فرمول‌های مرتب KaTeX برای چاپ و مرور آماده کن.',
                descEn: 'Export crisp, formatted KaTeX derivations ready for printing or tablet review.',
              },
              {
                Icon: Keyboard,
                badge: 'Ctrl + K',
                fa: 'جستجوی سراسری و فوری',
                en: 'Instant Ctrl + K search',
                descFa: 'در یک لحظه میان تمام گفتگوها، فرمول‌ها و جزوه‌های ذخیره‌شده جستجو کن.',
                descEn: 'Jump instantly across every saved conversation, formula, and handout.',
              },
            ].map((item, idx) => {
              const Icon = item.Icon;
              return (
                <div
                  key={item.en}
                  className="flex flex-col justify-between gap-4 py-5 sm:flex-row sm:items-center"
                >
                  <div className="flex items-start gap-4 sm:items-center">
                    <span dir="ltr" className="font-mono text-xs font-bold text-[var(--text-muted)]">
                      0{idx + 1}
                    </span>
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-[var(--border-subtle)] text-[var(--accent)]">
                      <Icon className="h-4.5 w-4.5" />
                    </span>
                    <div>
                      <h3 className="text-base font-extrabold text-[var(--text-primary)]">
                        {fa ? item.fa : item.en}
                      </h3>
                      <p className="mt-1 text-xs leading-relaxed text-[var(--text-secondary)]">
                        {fa ? item.descFa : item.descEn}
                      </p>
                    </div>
                  </div>
                  <div dir="ltr" className="shrink-0 font-mono text-xs font-bold text-[var(--accent)]">
                    <RollingText text={item.badge} />
                  </div>
                </div>
              );
            })}
          </ScrollReveal>

          {/* Expandable Base-UI Accordion Troubleshooting FAQ (9 Comprehensive Items) */}
          <ScrollReveal variant="fadeUp" className="border-t border-[var(--border-subtle)] pt-8">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-lg font-black text-[var(--text-primary)] sm:text-xl">
                {fa ? 'پرسش‌های متداول عیب‌یابی سریع' : 'Comprehensive Troubleshooting FAQ'}
              </h3>
              <span className="rounded-full bg-[var(--accent-soft)] px-3 py-0.5 font-mono text-[11px] font-bold text-[var(--accent)]">
                {fa ? '۹ پاسخ کاربردی' : '9 Answers'}
              </span>
            </div>
            <Accordion
              defaultValue={['faq-1']}
              className="rounded-3xl border border-[var(--border-strong)] bg-[var(--bg-surface)]/92 px-5 py-1 shadow-xl backdrop-blur-xl sm:px-7"
            >
              {FAQ_ITEMS.map((item) => (
                <AccordionItem key={item.id} value={item.id}>
                  <AccordionTrigger>{fa ? item.qFa : item.qEn}</AccordionTrigger>
                  <AccordionContent>{fa ? item.aFa : item.aEn}</AccordionContent>
                </AccordionItem>
              ))}
            </Accordion>
          </ScrollReveal>
        </div>
      </section>
    </SiteFrame>
  );
}
