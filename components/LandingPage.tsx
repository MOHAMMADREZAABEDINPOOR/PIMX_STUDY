'use client';

import { useMemo, useState } from 'react';
import dynamic from 'next/dynamic';
import { AnimatePresence, motion } from 'motion/react';
import {
  ArrowLeft,
  ArrowRight,
  ArrowUpLeft,
  Atom,
  BookOpen,
  Brain,
  CheckCircle2,
  Compass,
  Cpu,
  FlaskConical,
  GitFork,
  KeyRound,
  Layers,
  MessageSquareText,
  ShieldCheck,
  Sparkles,
  Terminal,
  Users,
  WifiOff,
  Zap,
} from 'lucide-react';
import { ChatLink, SiteFrame } from './SiteFrame';
import { InstallControl } from './SiteControls';
import { ProviderLogo } from './ProviderLogo';
import { useSitePrefs } from './site/SiteContext';
import { ScrollReveal } from './site/ScrollMotion';
import { ScrollProgressBar } from './landing/MotionPrimitives';
const GradientASCII = dynamic(() => import('./react-bits/GradientASCII'), { ssr: false });
const PatternWaves = dynamic(() => import('./react-bits/PatternWaves'), { ssr: false });
const SoftAurora = dynamic(() => import('./react-bits/SoftAurora'), { ssr: false });
const TechText = dynamic(() => import('./react-bits/TechText'), { ssr: false });
const MicroSlats = dynamic(() => import('./react-bits/MicroSlats'), { ssr: false });
const GhostFibers = dynamic(() => import('./react-bits/GhostFibers'), { ssr: false });
import TextLoop from './react-bits/TextLoop';
import CountUp from './react-bits/CountUp';
import ShinyText from './react-bits/ShinyText';
import { TextAnimate } from './ui/text-animate';
import { RollingText } from './ui/rolling-text';
import { TypewriterEffect, TypewriterEffectSmooth } from './ui/typewriter-effect';
import { TextGenerateEffect } from './ui/text-generate-effect';
import { TextHoverEffect } from './ui/text-hover-effect';
const LaserShowcaseFrame = dynamic(
  () => import('./site/LaserShowcaseFrame').then((m) => m.LaserShowcaseFrame),
  { ssr: false },
);
const PimxDepthShowcase = dynamic(
  () => import('./site/PimxDepthShowcase').then((m) => m.PimxDepthShowcase),
  { ssr: false },
);
import {
  ChromeButton,
  ExpandingArrowPill,
  LiquidButton,
  SlideTextButton,
} from './ui/animated-buttons';
import {
  Blurs,
  GlyphBackground,
  LocalizedTypingText,
} from './ui/motion-primitives';
import { getTranslations } from '@/lib/i18n';
import { createBuiltInProviders } from '@/lib/providers-registry';
import type { StudyMode } from '@/lib/types';

const revealEase = [0.22, 1, 0.36, 1] as const;

const MODE_ORDER: StudyMode[] = [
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

const DISCIPLINES = [
  {
    id: 'math',
    Icon: GitFork,
    color: '#f59e0b',
    labelFa: 'ریاضیات و گسسته',
    labelEn: 'Mathematics & Discrete',
    formula: '∀n ≥ 1, P(n) ⟹ P(n+1)  ·  G = (V, E)',
    titleFa: 'اثبات صوری، استقرا، ترکیبیات و جبر خطی',
    titleEn: 'Formal Proofs, Induction, Combinatorics & Linear Algebra',
    descFa:
      'پیش از هر شمارش یا اثبات، دامنهٔ متغیرها، ساده یا جهت‌دار بودن گراف و پایهٔ استقرا را تثبیت می‌کند و برای گزاره‌های نادرست مثال نقض دقیق می‌سازد.',
    descEn:
      'Locks down variable domains, graph directionality, and induction bases before algebra, producing exact counterexamples for false statements.',
    rulesFa: [
      'تفکیک صریح پایه، فرض و حکم استقرا بدون پرش منطقی',
      'بررسی حالات مرزی (n = 0, 1, 2) و گراف تهی',
      'نوشتن ماتریس‌ها و روابط بازگشتی با LaTeX تمیز',
    ],
    rulesEn: [
      'Explicit base, inductive hypothesis, and step without hand-waving',
      'Boundary case verification (n = 0, 1, 2) and empty graphs',
      'Clean LaTeX matrices and recurrence derivations',
    ],
  },
  {
    id: 'physics',
    Icon: Atom,
    color: '#10b981',
    labelFa: 'فیزیک و مکانیک',
    labelEn: 'Physics & Mechanics',
    formula: '∑F⃗ = m·a⃗  ·  W = ∫ F⃗·dr⃗  (SI: J)',
    titleFa: 'دینامیک، الکترومغناطیس، بردارها و کنترل دیمانسیون',
    titleEn: 'Dynamics, Electromagnetism, Vectors & SI Checks',
    descFa:
      'تمام کمیت‌ها را به سیستم استاندارد SI تبدیل می‌کند، دستگاه محورهای مختصات و بردارهای یکه (î, ĵ, k̂) را می‌بندد و تک‌تک معادلات را با دیمانسیون کنترل می‌کند.',
    descEn:
      'Converts every quantity to SI units, fixes coordinate axes and unit vectors (î, ĵ, k̂), and audits dimensions at every step.',
    rulesFa: [
      'تبدیل خودکار واحدها به متر، کیلوگرم، ثانیه و نیوتن',
      'رسم ذهنی دیاگرام جسم آزاد و جهت اصطکاک پیش از حل',
      'کنترل علامت مثبت/منفی روی محور شیب‌دار و پایستگی انرژی',
    ],
    rulesEn: [
      'Automatic conversion into SI base units',
      'Free-body diagram & friction direction check before equations',
      'Sign verification on inclined axes and energy conservation',
    ],
  },
  {
    id: 'cs',
    Icon: Terminal,
    color: '#38bdf8',
    labelFa: 'علوم کامپیوتر و الگوریتم',
    labelEn: 'Computer Science & Algorithms',
    formula: 'T(n) = aT(n/b) + f(n)  ∈  Θ(n log n)',
    titleFa: 'ساختمان داده، پیچیدگی زمانی، نظریه زبان‌ها و کد',
    titleEn: 'Data Structures, Complexity, Automata & Code',
    descFa:
      'الگوریتم‌ها را با تحلیل زمانی و فضایی (O, Ω, Θ) بررسی می‌کند، کدهای C++ / Python را خط‌به‌خط ردیابی می‌کند و باگ‌های مرزی آرایه و بازگشت را شکار می‌کند.',
    descEn:
      'Analyzes time/space complexity (O, Ω, Θ), traces C++/Python code line by line, and catches off-by-one or recursion edge bugs.',
    rulesFa: [
      'اثبات درستی حلقه (Loop Invariant) و شرط توقف بازگشت',
      'مقایسهٔ بهترین، میانگین و بدترین حالت زمانی',
      'خواندن مستقیم فایل‌های کد تا ۲۴٬۰۰۰ کاراکتر در چت',
    ],
    rulesEn: [
      'Loop invariant correctness & recursion base termination',
      'Best, average, and worst-case complexity breakdown',
      'Direct source code ingestion up to 24,000 chars in Chat',
    ],
  },
  {
    id: 'engineering',
    Icon: Zap,
    color: '#a855f7',
    labelFa: 'مهندسی و مدار',
    labelEn: 'Engineering & Circuits',
    formula: '∑I_node = 0  ·  H(s) = V_out(s) / V_in(s)',
    titleFa: 'مدارهای الکتریکی، سیگنال‌ها، استاتیک و کنترل',
    titleEn: 'Circuits, Signals, Statics & Control Systems',
    descFa:
      'تحلیل گره و مش (KCL/KVL)، تبدیل لاپلاس، پاسخ گذرا و پایدار و نمودارهای فازور را با دقت علامت و مرجع زمین محاسبه می‌کند.',
    descEn:
      'Solves nodal/mesh analysis (KCL/KVL), Laplace transforms, transient/steady-state responses, and phasors with strict ground reference.',
    rulesFa: [
      'تعیین صریح گره مرجع و جهت جریان قراردادی پیش از حل',
      'تفکیک پاسخ طبیعی و پاسخ واداشت در مدارهای RLC',
      'کنترل تعادل توان تحویلی و مصرفی در کل مدار',
    ],
    rulesEn: [
      'Explicit ground node and passive sign convention setup',
      'Natural vs. forced response separation in RLC networks',
      'Power balance audit across all sources and elements',
    ],
  },
  {
    id: 'chemistry',
    Icon: FlaskConical,
    color: '#f43f5e',
    labelFa: 'شیمی و ترمودینامیک',
    labelEn: 'Chemistry & Thermodynamics',
    formula: 'ΔG = ΔH − TΔS  ·  PV = nRT',
    titleFa: 'استوکیومتری، تعادل شیمیایی، سینتیک و قوانین گازها',
    titleEn: 'Stoichiometry, Equilibrium, Kinetics & Gas Laws',
    descFa:
      'موازنهٔ واکنش‌ها، واکنش‌دهندهٔ محدودکننده، ثابت تعادل و تغییرات آنتالپی و آنتروپی را با کنترل واحدهای مول، لیتر، کلوین و ژول حل می‌کند.',
    descEn:
      'Balances reactions, finds limiting reagents, computes equilibrium constants, and tracks enthalpy/entropy with strict mole/Kelvin units.',
    rulesFa: [
      'تبدیل اجباری دما به کلوین و فشار به اتمسفر/پاسکال',
      'موازنهٔ کامل جرم و بار پیش از محاسبهٔ مول',
      'بررسی جهت پیشرفت واکنش (Q در برابر K)',
    ],
    rulesEn: [
      'Mandatory Kelvin and atm/Pa unit normalization',
      'Full mass and charge balancing prior to mole ratios',
      'Reaction quotient Q vs. K direction verification',
    ],
  },
] as const;

const AGENT_PILLARS = [
  {
    id: 'clarify',
    node: 'LAYER 01',
    Icon: Compass,
    titleFa: 'رفع ابهام هوشمند پیش از حل',
    titleEn: 'Pre-Solve Clarification',
    subtitleFa: 'ایجنت هیچ‌وقت فرض‌های جاافتاده را حدس نمی‌زند',
    subtitleEn: 'Never guesses missing problem assumptions',
    descFa:
      'وقتی صورت سؤال ناقص است (مثلاً اصطکاک، جهت‌داری گراف یا واحد داده)، ایجنت درسی قبل از نوشتن یک خط محاسبه، یک کارت انتخاب کوتاه می‌پرسد تا دقیقاً مسیر درست را حل کند.',
    descEn:
      'When a prompt omits friction, graph direction, or units, your agent asks a compact clarification card first instead of hallucinating.',
    studentFa: 'جسمی به جرم ۴ کیلوگرم روی سطح شیب‌دار ۳۰ درجه رها می‌شود. شتاب چقدر است؟',
    studentEn: 'A 4 kg block is released on a 30° incline. What is its acceleration?',
    agentFa: 'پیش از محاسبه یک نکته را مشخص کن: آیا سطح بدون اصطکاک است (μk = 0) یا ضریب اصطکاک جنبشی داریم؟ به محض انتخاب، دستگاه محور x/y و واحد SI را می‌بندم.',
    agentEn: 'Before solving: is the incline frictionless (μk = 0) or should we use a kinetic friction coefficient? Once picked, I will set the tilted axes and SI units.',
  },
  {
    id: 'memory',
    node: 'LAYER 02',
    Icon: Brain,
    titleFa: 'حافظهٔ اختصاصی و تفکیک‌شده برای هر درس',
    titleEn: 'Isolated Per-Course Memory',
    subtitleFa: 'نقاط ضعف و سطح یادگیری تو را به خاطر می‌سپارد',
    subtitleEn: 'Remembers your pace and recurring traps',
    descFa:
      'ایجنت درسی هر ۱۰ پیام، نقاط قوت، خطاهای پرتکرار (مثل علامت نیرو یا پایهٔ استقرا) و سبک تدریس دلخواهت را در حافظهٔ ۵۰۰ کلمه‌ای همان درس ذخیره می‌کند تا جلسات بعدی دقیق‌تر باشد.',
    descEn:
      'Every 10 turns, your agent reviews your recurring mistakes, current chapter, and preferred teaching style in an isolated 500-word per-course memory.',
    studentFa: 'این اثبات استقرا رو چک کن ببین درسته؟',
    studentEn: 'Can you check if my induction proof is valid?',
    agentFa: 'بر اساس حافظهٔ درس، معمولاً در چک کردن حالت پایه (n = 1) عجله می‌کنی. این بار هم پایه درست است، اما در گام استقرا فرض k را باید برای تمام m ≤ k بنویسی.',
    agentEn: 'From your course memory, we watch base cases closely. Your base step is solid here, but the inductive step needs strong induction over all m ≤ k.',
  },
  {
    id: 'team',
    node: 'LAYER 03',
    Icon: Users,
    titleFa: 'تیم ۳ نقله برای مسائل سنگین و امتحانی',
    titleEn: '3-Role Verification Team',
    subtitleFa: 'دو مدل حل می‌کنند + داور سوم غلط‌ها را می‌گیرد',
    subtitleEn: 'Dual solvers + independent judge verification',
    descFa:
      'در حالت تیمی، حل‌گر اول و بازبین مستقل هم‌زمان مسیر را بررسی می‌کنند؛ اگر علامتی جابه‌جا شده یا شرط مرزی جا افتاده باشد، داور سوم پیش از نمایش پاسخ آن را اصلاح می‌کند.',
    descEn:
      'In team mode, Solver and Reviewer run in parallel; any flipped sign or missed edge case is caught by the 3rd Judge before you see the final answer.',
    studentFa: 'اثبات کن هر درخت با n رأس دقیقاً n − 1 یال دارد.',
    studentEn: 'Prove every tree on n vertices has exactly n − 1 edges.',
    agentFa: '✓ حل‌گر: استقرای قوی روی تعداد رئوس · ✓ بازبین: کنترل حالت پایه n = 1 و حذف یال برشی · ✓ داور: سنتز نهایی بدون پرش منطقی آماده شد.',
    agentEn: '✓ Solver: strong induction on n · ✓ Reviewer: checked n = 1 base & bridge removal · ✓ Judge: unified verified proof ready.',
  },
  {
    id: 'handout',
    node: 'LAYER 04',
    Icon: BookOpen,
    titleFa: 'پایبندی کامل به جزوه و PDF استاد',
    titleEn: 'Grounded in Your Lecture Notes',
    subtitleFa: 'تفکیک دقیق نکات جزوه از توضیحات تکمیلی',
    subtitleEn: 'Separates lecture rules from extra commentary',
    descFa:
      'کافی است PDF جزوه یا عکس تخته‌سیاه را پیوست کنی. ایجنت درسی فرمول‌ها و قراردادهای همان استاد را ملاک اصلی حل قرار می‌دهد و توضیحات اضافه را جداگانه برچسب می‌زند.',
    descEn:
      'Attach your lecture PDF or whiteboard photo. The agent prioritizes your professor’s exact notation and labels supplemental notes separately.',
    studentFa: 'طبق جزوهٔ جلسه ۳ این مدار رو با روش گره حل کن.',
    studentEn: 'Solve this circuit using nodal analysis per Lecture 3 notes.',
    agentFa: 'مطابق قرارداد جزوهٔ پیوست‌شده، گره پایین مرجع (0V) است و جریان خروجی از گره‌ها مثبت در نظر گرفته می‌شود. معادلات KCL:',
    agentEn: 'Following your attached Lecture 3 convention, the bottom node is 0V and outgoing currents are positive. Writing KCL:',
  },
] as const;

const MODE_DETAILS: Record<
  StudyMode,
  {
    whenFa: string;
    whenEn: string;
    effortFa: string;
    effortEn: string;
    rulesFa: string[];
    rulesEn: string[];
    exampleFa: string;
    exampleEn: string;
    previewFa: string;
    previewEn: string;
  }
> = {
  auto: {
    whenFa: 'وقتی می‌خواهی هوش مصنوعی بر اساس نوع سؤال و پیوست، بهترین حالت مطالعه را خودکار برگزیند',
    whenEn: 'When you want the tutor to auto-select the best strategy for your prompt and attachments',
    effortFa: 'خودکار',
    effortEn: 'Auto',
    rulesFa: ['تشخیص خودکار هدف پرسش (اثبات، مفهوم، خلاصه یا خطایابی)', 'تنظیم ساختار پاسخ متناسب با نیاز مسئله', 'بدون نیاز به انتخاب دستی حالت'],
    rulesEn: ['Auto-detects question intent (proof, concept, summary, or audit)', 'Adapts explanation depth seamlessly', 'Zero manual mode switching needed'],
    exampleFa: 'این صفحه از جزوه را هم توضیح بده و هم خطای راه‌حل من را بررسی کن.',
    exampleEn: 'Explain this lecture page and audit my draft solution for mistakes.',
    previewFa: 'حالت خودکار تشخیص می‌دهد که هم به مرور مفهومی نیاز داری و هم بررسی گام‌به‌گام حل؛ هر دو را منسجم ارائه می‌کند.',
    previewEn: 'Auto mode detects you need both concept breakdown and step-by-step error checking in one structured answer.',
  },
  default: {
    whenFa: 'برای پرسش‌های عمومی، رفع اشکال سریع یا شروع گفتگوی آزاد درسی',
    whenEn: 'For general academic questions, quick clarifications, or open study chat',
    effortFa: 'متوسط (Medium)',
    effortEn: 'Medium',
    rulesFa: ['تعادل میان شهود مفهومی و فرمول دقیق', 'توضیح کوتاه و خوانا بدون حاشیه', 'پیشنهاد گام بعدی در پایان پاسخ'],
    rulesEn: ['Balances intuition and formal math', 'Concise, readable formatting', 'Suggests next logical follow-up'],
    exampleFa: 'تفاوت گراف همبند و درخت چیست و هر کدام چند یال دارند؟',
    exampleEn: 'What differentiates a connected graph from a tree, and how many edges does each have?',
    previewFa: 'گراف همبند حداقل n−1 یال دارد و می‌تواند دور داشته باشد؛ درخت گراف همبندِ بدون دور با دقیقاً n−1 یال است.',
    previewEn: 'A connected graph has at least n−1 edges and may contain cycles; a tree is acyclic and connected with exactly n−1 edges.',
  },
  concept: {
    whenFa: 'وقتی فرمول را حفظی اما «چرایی» و شهود پشت مبحث را هنوز درک نکرده‌ای',
    whenEn: 'When you know the formula but want deep intuition and physical meaning',
    effortFa: 'متوسط تا زیاد',
    effortEn: 'Medium – High',
    rulesFa: ['شروع با مثال ملموس و شهود روزمره یا هندسی', 'ارتباط دادن تعریف جدید به مفاهیم قبلی', 'پرهیز از پرش ناگهانی به جبر سنگین'],
    rulesEn: ['Starts with concrete geometric/physical intuition', 'Connects new concepts to prior fundamentals', 'Avoids jumping straight into heavy algebra'],
    exampleFa: 'شهود فیزیکی کار نیروی متغیر و ارتباطش با انتگرال را از پایه توضیح بده.',
    exampleEn: 'Explain the physical intuition behind work done by a variable force and integrals.',
    previewFa: 'تصور کن مسیر حرکت را به تکه‌های بسیار کوچک dx تقسیم کرده‌ای؛ روی هر تکه نیرو تقریباً ثابت است و جمع مساحت مستطیل‌ها همان انتگرال کار می‌شود.',
    previewEn: 'Imagine slicing the path into tiny dx segments where force is nearly constant; summing those thin rectangles gives the integral for work.',
  },
  'step-by-step': {
    whenFa: 'برای حل تکالیف، اثبات قضایا و تمرین‌های محاسباتی بدون جا انداختن خطی',
    whenEn: 'For homework, rigorous proofs, and multi-step derivations with zero skipped lines',
    effortFa: 'زیاد (High)',
    effortEn: 'High',
    rulesFa: ['شماره‌گذاری منظم تمام مراحل حل از فرض تا حکم', 'ذکر دلیل ریاضی یا قانون فیزیکی در کنار هر انتقال', 'بررسی دیمانسیون و صحت عدد نهایی'],
    rulesEn: ['Numbered steps from givens to conclusion', 'States the theorem/law justifying each transition', 'Checks units and boundary validity at the end'],
    exampleFa: 'مجموع ۱ + ۲ + ... + n = n(n+1)/2 را با استقرای ریاضی گام‌به‌گام اثبات کن.',
    exampleEn: 'Prove 1 + 2 + ... + n = n(n+1)/2 step by step by mathematical induction.',
    previewFa: 'گام ۱ (پایه n=1): 1 = 1(2)/2 برقرار است. گام ۲ (فرض استقرا تا k). گام ۳ (اثبات برای k+1 با فاکتورگیری مشترک).',
    previewEn: 'Step 1 (Base n=1): 1 = 1(2)/2 holds. Step 2 (Inductive hypothesis for k). Step 3 (Derive k+1 via common factor).',
  },
  quiz: {
    whenFa: 'برای محک زدن خودت قبل از کلاس یا تثبیت مباحث خوانده‌شده با سؤال تعاملی',
    whenEn: 'For active recall and testing yourself with interactive graded questions',
    effortFa: 'متوسط (Medium)',
    effortEn: 'Medium',
    rulesFa: ['طراحی سؤال‌های مرحله‌ای از ساده به چالشی', 'منتظر ماندن برای پاسخ تو قبل از لو دادن جواب', 'تحلیل فوری پاسخ درست یا علت خطای گزینه'],
    rulesEn: ['Progressive questions from easy to tricky', 'Waits for your attempt before revealing answers', 'Explains why each choice is right or wrong'],
    exampleFa: 'از مبحث قوانین نیوتن و اصطکاک سطح شیب‌دار یک کوییز ۳ مرحله‌ای بپرس.',
    exampleEn: 'Give me a 3-stage interactive quiz on Newton laws and inclined planes.',
    previewFa: 'سؤال ۱ از ۳: اگر جسم روی سطح شیب‌دار در آستانهٔ لغزش باشد، جهت نیروی اصطکاک ایستایی کدام سمت است؟ (پاسخت را بنویس)',
    previewEn: 'Question 1 of 3: If the block is on the verge of sliding down, which way does static friction point? (Reply with your answer)',
  },
  summarize: {
    whenFa: 'برای تبدیل جزوه‌های طولانی PDF، اسلایدها یا چت‌های شلوغ به چک‌لیست تمیز',
    whenEn: 'For distilling long PDF handouts, slides, or messy notes into crisp checklists',
    effortFa: 'کم تا متوسط',
    effortEn: 'Low – Medium',
    rulesFa: ['دسته‌بندی به تعاریف، قضایا، فرمول‌ها و نکات دامی', 'حذف توضیحات تکراری و حفظ هستهٔ امتحانی', 'ارائهٔ جدول یا بولت‌های سریع برای مرور شب امتحان'],
    rulesEn: ['Organizes into Definitions, Theorems, Formulas & Traps', 'Strips fluff while keeping exam-critical details', 'Bullet/table layout built for fast review'],
    exampleFa: 'این PDF جزوهٔ نظریهٔ گراف را به چک‌لیست تعاریف و فرمول‌های امتحانی خلاصه کن.',
    exampleEn: 'Summarize this graph theory PDF into key definitions and exam formulas.',
    previewFa: '۱. لم دست‌دادن: ∑deg(v) = 2|E| · ۲. شرط گراف اویلری: همبند + درجهٔ زوج همهٔ رئوس · ۳. دام رایج: گراف ناهمبند.',
    previewEn: '1. Handshaking Lemma: ∑deg(v) = 2|E| · 2. Eulerian check: connected + all even degrees · 3. Common trap: disconnected graphs.',
  },
  'exam-prep': {
    whenFa: 'نزدیک میان‌ترم و پایان‌ترم برای تمرین سؤال‌های استاندارد همراه با بارم‌بندی',
    whenEn: 'Before midterms/finals to practice exam-grade problems with rubrics',
    effortFa: 'خیلی زیاد (XHigh)',
    effortEn: 'XHigh',
    rulesFa: ['طراحی سؤال هم‌سطح امتحان دانشگاه با بارم مشخص', 'برجسته‌سازی دام‌های رایج نمره‌ازدست‌دادن', 'ارائهٔ کلید تصحیح گام‌به‌گام برای خودارزیابی'],
    rulesEn: ['University-level problem with point distribution', 'Highlights common grading traps and edge cases', 'Provides full rubric key for self-grading'],
    exampleFa: 'یک سؤال استاندارد امتحانی از پایستگی تکانه همراه با بارم و دام‌های رایج طراحی کن.',
    exampleEn: 'Design an exam-style momentum conservation problem with grading rubric and traps.',
    previewFa: 'مسئله (۴ نمره): برخورد غیرکشسان دو گوی... بارم: نوشتن پایستگی تکانه (۱.۵)، کنترل جهت بردار (۱)، محاسبهٔ اتلاف انرژی (۱.۵).',
    previewEn: 'Problem (4 pts): Inelastic collision... Rubric: Momentum conservation (1.5), vector signs (1.0), energy loss (1.5).',
  },
  'error-check': {
    whenFa: 'وقتی حل خودت (عکس دست‌نویس یا متن) به جواب اشتباه رسیده و می‌خواهی باگ را پیدا کنی',
    whenEn: 'When your own handwritten or typed solution goes wrong and you need the exact bug',
    effortFa: 'زیاد تا خیلی زیاد',
    effortEn: 'High – XHigh',
    rulesFa: ['خواندن خط‌به‌خط حل تو بدون بازنویسی کل مسئله از صفر', 'نشان‌گذاری دقیق اولین خطی که خطای علامت، فرض یا جبر رخ داده', 'اصلاح همان گام و ادامهٔ درست تا نتیجه'],
    rulesEn: ['Audits your solution line by line without discarding your work', 'Pinpoints the exact first line with a sign/algebra/logic slip', 'Fixes that step and completes the derivation cleanly'],
    exampleFa: 'این عکس حل من برای قرقره است؛ فقط بگو خطای محاسباتی من دقیقاً کجاست؟',
    exampleEn: 'Check my handwritten pulley solution and pinpoint the exact first mistake.',
    previewFa: 'خطوط ۱ و ۲ درست هستند. در خط ۳ هنگام نوشتن معادلهٔ جرم دوم، علامت شتاب T − m₂g برعکس شده که باعث خطای نهایی شده است.',
    previewEn: 'Lines 1–2 are correct. In Line 3 for mass m₂, the acceleration sign was flipped in T − m₂g, causing the final mismatch.',
  },
  'cheat-sheet': {
    whenFa: 'برای ساختن برگهٔ تقلب قانونی/فرمول‌نامهٔ فشرده در یک نگاه قبل از حل تمرین یا امتحان',
    whenEn: 'For building a compact, high-density formula sheet with units and validity conditions',
    effortFa: 'کم (Low)',
    effortEn: 'Low',
    rulesFa: ['نمایش فشردهٔ فرمول‌ها در کنار هم با نمادگذاری یکدست', 'ذکر شرط اعتبار هر فرمول (مثلاً شتاب ثابت یا زاویهٔ کوچک)', 'درج واحدهای SI و ثابت‌های پرکاربرد'],
    rulesEn: ['Compact side-by-side formulas with consistent notation', 'States validity conditions (e.g. constant acceleration)', 'Includes SI units and key physical constants'],
    exampleFa: 'فرمول‌نامهٔ فشردهٔ سینماتیک با واحدهای SI و شروط کاربرد بساز.',
    exampleEn: 'Build a compact kinematics formula sheet with SI units and validity conditions.',
    previewFa: 'v = v₀ + at  |  Δx = v₀t + ½at²  |  v² = v₀² + 2aΔx  (شرط: شتاب ثابت a = const · واحدها: m, s, m/s)',
    previewEn: 'v = v₀ + at  |  Δx = v₀t + ½at²  |  v² = v₀² + 2aΔx  (Condition: constant acceleration · SI: m, s, m/s)',
  },
  'exam-night': {
    whenFa: 'شب امتحان است و وقت کم داری؛ می‌خواهی یک جزوهٔ فشرده و آمادهٔ PDF برای قبولی سریع داشته باشی',
    whenEn: 'It is the night before the exam and you need a print-ready high-yield pass booklet fast',
    effortFa: 'زیاد (High)',
    effortEn: 'High',
    rulesFa: ['اولویت‌بندی فصل‌های نمره‌آور برای قبولی سریع', 'جدول فشردهٔ فرمول‌ها، قواعد و تیپ‌سؤال‌های قطعی', 'چک‌لیست مرور ۱۵ دقیقه‌ای با قابلیت خروجی مستقیم PDF'],
    rulesEn: ['Prioritizes highest-yield chapters to pass fast', 'Compact tables of must-know rules and classic archetypes', '15-minute checklist ready for instant A4 PDF export'],
    exampleFa: 'جزوهٔ کامل شب امتحان این درس را با مهم‌ترین نکات و تیپ‌سؤال‌ها برای خروجی PDF بساز.',
    exampleEn: 'Build a complete exam-night survival booklet for this course ready for PDF export.',
    previewFa: 'نقشهٔ قبولی سریع → جدول نکات قطعی امتحانی → ۵ تیپ‌سؤال پرتکرار با پاسخ → تله‌های نمره‌سوز → چک‌لیست ۱۵ دقیقه‌ای',
    previewEn: 'Rapid Pass Map → Must-Know Tables → 5 Classic Exam Archetypes → Trap Warnings → 15-Min Checklist',
  },
  socratic: {
    whenFa: 'وقتی می‌خواهی خودت به جواب برسی و ایجنت فقط با پرسش و سرنخ هدایتت کند',
    whenEn: 'When you want to discover the solution yourself guided only by smart hints',
    effortFa: 'زیاد (High)',
    effortEn: 'High',
    rulesFa: ['هرگز پاسخ نهایی را در پیام اول لو نمی‌دهد', 'هر بار فقط یک پرسش یا سرنخ کوتاه و هدفمند می‌پرسد', 'با پیشرفت تو، پله‌پله راهنمایی را تنظیم می‌کند'],
    rulesEn: ['Never spoils the final answer up front', 'Asks one focused guiding question at a time', 'Adapts hints dynamically to your replies'],
    exampleFa: 'چرا در استقرای قوی از تمام مقادیر تا k کمک می‌گیریم؟ فقط با سرنخ هدایتم کن.',
    exampleEn: 'Why does strong induction assume all prior cases? Guide me with hints only.',
    previewFa: 'سرنخ ۱: فرض کن می‌خواهی عدد ۱۲ را به عوامل اول تجزیه کنی؛ بعد از تقسیم بر ۲ به عدد ۶ می‌رسی. آیا ۶ دقیقاً یکی قبل از ۱۲ است یا خیلی کوچک‌تر؟',
    previewEn: 'Hint 1: Suppose you factor 12 into primes; dividing by 2 gives 6. Is 6 just one step below 12, or much smaller?',
  },
};

export function LandingPage() {
  const { language, fa, isDark, palette, paletteConfig } = useSitePrefs();
  const t = getTranslations(language);

  const [activeDiscipline, setActiveDiscipline] = useState<(typeof DISCIPLINES)[number]['id']>('math');
  const [activePillar, setActivePillar] = useState<(typeof AGENT_PILLARS)[number]['id']>('clarify');
  const [activeMode, setActiveMode] = useState<StudyMode>('step-by-step');

  const providers = useMemo(() => createBuiltInProviders().slice(0, 10), []);
  const currentDiscipline = DISCIPLINES.find((d) => d.id === activeDiscipline) ?? DISCIPLINES[0];
  const currentPillar = AGENT_PILLARS.find((p) => p.id === activePillar) ?? AGENT_PILLARS[0];
  const selectedModeInfo = t.studyModes[activeMode];
  const selectedModeDetails = MODE_DETAILS[activeMode];

  return (
    <SiteFrame active="/">
      <ScrollProgressBar />

      {/* Band 1: SoftAurora WebGL2 + Interactive TechText Hero */}
      <section className="relative overflow-hidden bg-[var(--bg-canvas)] pb-10 pt-5 sm:pb-20 sm:pt-12 lg:pb-24 lg:pt-14">
        <SoftAurora
          speed={0.6}
          scale={1.5}
          brightness={1}
          color1="#f7f7f7"
          color2="#e100ff"
          bandHeight={0.5}
          bandSpread={1}
          enableMouseInteraction
          mouseInfluence={0.25}
          spectrum={1}
          colorSpeed={1}
          noiseFrequency={2.5}
          noiseAmplitude={1}
          tilt={0}
          octaveDecay={0.1}
          layerOffset={0}
          clickPulse
          intro
          lightMode={!isDark}
        />

        {/* Subtle theme-aware radial scrim for crisp typography contrast without hiding aurora */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0"
          style={{
            background: isDark
              ? 'radial-gradient(ellipse 85% 80% at 72% 48%, rgba(11,15,25,0.72) 0%, rgba(11,15,25,0.42) 55%, rgba(11,15,25,0.78) 100%)'
              : 'radial-gradient(ellipse 85% 80% at 72% 48%, rgba(250,250,250,0.82) 0%, rgba(250,250,250,0.48) 55%, rgba(250,250,250,0.82) 100%)',
          }}
        />

        <div className="relative z-10 mx-auto grid w-full max-w-[1280px] items-center gap-6 px-4 sm:gap-8 sm:px-8 lg:grid-cols-12">
          <div className="lg:col-span-6">
            <div className="mb-3.5 inline-flex items-center gap-2 rounded-full border border-[var(--accent)]/35 bg-[var(--bg-surface)]/75 px-3.5 py-1 text-xs font-bold backdrop-blur-md sm:mb-4">
              <Sparkles className="h-3.5 w-3.5 text-[var(--accent)]" />
              {fa ? (
                <ShinyText
                  text="استودیو درسی زنده · نسخهٔ ۲۰۲۶"
                  speed={3}
                  color={paletteConfig.primary}
                  shineColor={isDark ? '#ffffff' : paletteConfig.accent}
                />
              ) : (
                <RollingText text="LIVING ACADEMIC STUDIO · 2026" className="text-[var(--accent)]" />
              )}
            </div>

            <TextAnimate
              as="h1"
              animation="blurIn"
              by="word"
              text={
                fa
                  ? 'دستیار درسی زنده برای دروس دانشگاهی'
                  : 'A living study studio for university courses'
              }
              className="text-balance text-[1.85rem] font-black leading-[1.24] tracking-tight text-[var(--text-primary)] sm:text-5xl lg:text-[3.35rem]"
            />

            <TextGenerateEffect
              as="p"
              delay={0.12}
              stagger={0.024}
              words={
                fa
                  ? 'حل مسئله با استدلال گام‌به‌گام، ۲۲ کاراکتر زنده و قابل شخصی‌سازی، رفع ابهام پیش از محاسبه، خواندن جزوه PDF و اتصال مستقیم ۱۵ سرویس یا مدل محلی Ollama روی مرورگر خودت.'
                  : 'Step-by-step proofs, 22 customizable animated tutor mascots, pre-solve clarification, PDF handout analysis, and direct browser connection to 15 providers or local Ollama.'
              }
              className="mt-3.5 max-w-xl text-[15px] leading-[1.85] text-[var(--text-secondary)] sm:mt-5 sm:text-lg sm:leading-[1.9]"
            />

            <motion.div
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.52, delay: 0.18, ease: revealEase }}
              className="mt-6 flex flex-wrap items-center gap-3 sm:mt-8 sm:gap-3.5"
            >
              <ChatLink>{fa ? 'شروع مطالعه در چت' : 'Launch Study Chat'}</ChatLink>
              <ExpandingArrowPill
                label={fa ? 'راهنما و ابزارهای چت' : 'Guide & Tools'}
                href="/guide"
              />
            </motion.div>

            <dl className="mt-7 grid grid-cols-2 gap-2.5 border-t border-[var(--border-subtle)]/70 pt-5 sm:mt-10 sm:grid-cols-4 sm:gap-4 sm:pt-6">
              <Blurs delay={120} holdDelay={80} inView={false} asChild>
                <div className="rounded-2xl border border-[var(--border-subtle)]/80 bg-[var(--bg-surface)]/55 px-3.5 py-3 backdrop-blur-sm sm:rounded-none sm:border-0 sm:bg-transparent sm:p-0">
                  <dt className="text-[11px] text-[var(--text-muted)] sm:text-xs">{fa ? 'کاراکترهای ایجنت' : 'Living Mascots'}</dt>
                  <dd className="mt-1 tabular-nums text-base font-extrabold text-[var(--text-primary)] sm:text-lg">
                    <CountUp to={22} duration={1.4} /> × <CountUp to={20} duration={1.4} /> {fa ? 'استایل' : 'Styles'}
                  </dd>
                </div>
                <div className="rounded-2xl border border-[var(--border-subtle)]/80 bg-[var(--bg-surface)]/55 px-3.5 py-3 backdrop-blur-sm sm:rounded-none sm:border-0 sm:bg-transparent sm:p-0">
                  <dt className="text-[11px] text-[var(--text-muted)] sm:text-xs">{fa ? 'سرویس‌های آماده' : 'Providers'}</dt>
                  <dd className="mt-1 tabular-nums text-base font-extrabold text-[var(--text-primary)] sm:text-lg">
                    <CountUp to={15} duration={1.4} /> {fa ? 'ارائه‌دهنده' : 'Built-In'}
                  </dd>
                </div>
                <div className="rounded-2xl border border-[var(--border-subtle)]/80 bg-[var(--bg-surface)]/55 px-3.5 py-3 backdrop-blur-sm sm:rounded-none sm:border-0 sm:bg-transparent sm:p-0">
                  <dt className="text-[11px] text-[var(--text-muted)] sm:text-xs">{fa ? 'حالت‌های مطالعه' : 'Study Modes'}</dt>
                  <dd className="mt-1 tabular-nums text-base font-extrabold text-[var(--text-primary)] sm:text-lg">
                    <CountUp to={9} duration={1.2} /> {fa ? 'حالت فعال' : 'Modes'}
                  </dd>
                </div>
                <div className="rounded-2xl border border-[var(--border-subtle)]/80 bg-[var(--bg-surface)]/55 px-3.5 py-3 backdrop-blur-sm sm:rounded-none sm:border-0 sm:bg-transparent sm:p-0">
                  <dt className="text-[11px] text-[var(--text-muted)] sm:text-xs">{fa ? 'حافظه و امنیت' : 'Storage'}</dt>
                  <dd className="mt-1 text-[15px] font-extrabold text-[var(--accent)] sm:text-lg">
                    <span dir="ltr" className="inline-block whitespace-nowrap">
                      IndexedDB · BYOK
                    </span>
                  </dd>
                </div>
              </Blurs>
            </dl>
          </div>

          {/* Mobile instant 3-course preview pills (avoids blank delayed canvas on small screens) */}
          <div className="grid grid-cols-3 gap-2 lg:hidden">
            {[
              { title: fa ? 'ریاضی گسسته' : 'Discrete Math', sub: fa ? 'اثبات و گراف' : 'Proofs & Graphs', color: '#f59e0b' },
              { title: fa ? 'فیزیک ۱' : 'Physics I', sub: fa ? 'حرکت و نیرو' : 'Motion & Force', color: '#10b981' },
              { title: fa ? 'ریاضی ۱' : 'Math 1', sub: fa ? 'مشتق و انتگرال' : 'Calculus & PDF', color: '#38bdf8' },
            ].map((course) => (
              <div
                key={course.title}
                className="rounded-2xl border border-[var(--border-subtle)]/80 bg-[var(--bg-surface)]/55 px-2.5 py-2.5 text-center backdrop-blur-sm"
              >
                <span
                  className="mx-auto mb-1.5 block h-1.5 w-6 rounded-full"
                  style={{ backgroundColor: course.color }}
                  aria-hidden="true"
                />
                <p className="truncate text-[11px] font-extrabold text-[var(--text-primary)]">{course.title}</p>
                <p className="mt-0.5 truncate text-[10px] text-[var(--text-muted)]">{course.sub}</p>
              </div>
            ))}
          </div>

          {/* Interactive Canvas TechText Stage (Desktop & Tablet) */}
          <motion.div
            initial={{ opacity: 0, scale: 0.96 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.6, delay: 0.1, ease: revealEase }}
            className="hidden flex-col items-center justify-center self-center lg:col-span-6 lg:flex"
            dir="ltr"
          >
            <div className="h-[300px] w-full max-w-[760px] text-[var(--text-primary)]">
              <TechText
                key={`tech-${palette}`}
                text="PIMXSTUDY"
                fontWeight={600}
                fontSize={150}
                reveal="letter"
                dashLength={4}
                dashGap={2}
                specks={15}
                intro="assemble"
                introDuration={2}
                clickKick
                guides={false}
                fontFamily=""
                letterSpacing={-0.05}
                accentColor="currentColor"
                reach={200}
                softness={0.7}
                lineStyle="dashed"
                strokeWidth={1.5}
                speed={1}
                bounce={0.4}
                selection={false}
                labels={false}
                color="currentColor"
                align="center"
                draggable
                sweep
              />
            </div>
          </motion.div>
        </div>
      </section>

      {/* Curved Kinetic Ribbon Divider (TextLoop) — Exclusive to Home Page */}
      <div className="bg-[var(--bg-canvas)] py-0" dir="ltr">
        <TextLoop
          text="PIMXSTUDY ✦ UNIVERSITY COURSES ✦ THOUGHTLINE ✦ 15 PROVIDERS ✦ OFFLINE PWA"
          shape="wave"
          speed={80}
          curviness={34}
          fontSize={34}
          fontWeight={800}
          ribbon={true}
          ribbonColor={paletteConfig.primary}
          color={paletteConfig.ctaFg}
          ribbonWidth={60}
          edgeFade={0.45}
          draggable={true}
          scrollBoost={0.35}
        />
      </div>

      {/* Card Section #1 (ONLY Card Showcase on Home): LaserFlow Workspace Core */}
      <section className="relative z-10 overflow-visible bg-[var(--bg-canvas)] pb-14 pt-2 sm:pb-20">
        <ScrollReveal variant="blurFocus" className="mx-auto w-full max-w-[1280px] px-5 sm:px-8">
          <LaserShowcaseFrame
            color={paletteConfig.primary}
            revealImage="/assets/flow/Obsidian_icon_representing_graph__e9d01901.jpg"
          >
            <div className="space-y-6">
              <div className="flex flex-col justify-between gap-6 md:flex-row md:items-center">
                <div className="space-y-2">
                  <span className="inline-flex items-center gap-1.5 text-xs font-extrabold text-[var(--accent)]">
                    <Sparkles className="h-3.5 w-3.5" />
                    {fa ? 'کانون استودیو لیزری PIMXSTUDY' : 'Laser-Focused Study Core'}
                  </span>
                  <TextAnimate
                    as="h2"
                    animation="slideUp"
                    by="word"
                    text={fa ? 'از جزوه و عکس مسئله تا راه‌حل قابل بررسی' : 'From lecture PDF or photo to a worked solution'}
                    className="text-xl font-black text-[var(--text-primary)] sm:text-2xl"
                  />
                  <p className="max-w-2xl text-xs leading-[1.9] text-[var(--text-secondary)] sm:text-sm">
                    {fa
                      ? 'سؤال یا فرمول را در چت بنویس و در صورت نیاز فایل را پیوست کن. مدل می‌تواند دربارهٔ داده‌های نامشخص سؤال بپرسد.'
                      : 'Write a question or formula in chat and attach a file if needed. The model may ask for missing information.'}
                  </p>
                </div>
                <div className="shrink-0">
                  <ChatLink>{fa ? 'ورود به محیط حل مسئله' : 'Open Workspace'}</ChatLink>
                </div>
              </div>

              <div className="grid divide-y divide-[var(--border-subtle)] border-t border-[var(--border-subtle)] pt-5 sm:grid-cols-3 sm:divide-x sm:divide-y-0 rtl:sm:divide-x-reverse">
                <div className="py-3 sm:pe-6 sm:py-1">
                  <p className="text-xs font-extrabold text-[var(--accent)]">
                    {fa ? '۱. باکس رفع ابهام پیش از حل' : '1. Pre-Solve Clarification'}
                  </p>
                  <p className="mt-1.5 text-xs leading-relaxed text-[var(--text-secondary)]">
                    {fa
                      ? 'اگر جهت‌داری گراف یا ضریب اصطکاک معلوم نیست، دستیار می‌تواند قبل از حل آن را از تو بپرسد.'
                      : 'The assistant can ask whether a graph is directed or what friction coefficient to use before solving.'}
                  </p>
                </div>
                <div className="py-3 sm:px-6 sm:py-1">
                  <p className="text-xs font-extrabold text-[var(--success)]">
                    {fa ? '۲. بررسی تیمی و میزان تفکر' : '2. Team review & reasoning effort'}
                  </p>
                  <p className="mt-1.5 text-xs leading-relaxed text-[var(--text-secondary)]">
                    {fa
                      ? 'در حالت تیمی، دو حل‌گر پیشنهاد می‌دهند و داور آن‌ها را جمع‌بندی می‌کند. گزینه‌های میزان تفکر به مدل بستگی دارد.'
                      : 'In team mode, two solvers propose answers for a judge to synthesize. Reasoning settings vary by model.'}
                  </p>
                </div>
                <div className="py-3 sm:ps-6 sm:py-1">
                  <p className="text-xs font-extrabold text-cyan-400">
                    {fa ? '۳. انتخاب سرویس و حافظهٔ جداگانهٔ هر درس' : '3. Provider choice & separate memory'}
                  </p>
                  <p className="mt-1.5 text-xs leading-relaxed text-[var(--text-secondary)]">
                    {fa
                      ? 'اتصال مستقیم کلید API یا Ollama محلی همراه با حافظهٔ مجزا برای هر درس روی دستگاه.'
                      : 'Direct BYOK keys or offline Ollama with per-course local memory on IndexedDB.'}
                  </p>
                </div>
              </div>
            </div>
          </LaserShowcaseFrame>
        </ScrollReveal>
      </section>

      {/* Band 2: Borderless University Disciplines Explorer over MicroSlats */}
      <section className="relative overflow-hidden bg-[var(--bg-surface)] py-16 sm:py-22">
        <div className="pointer-events-none absolute inset-0 opacity-45">
          <MicroSlats
            preset="swell"
            color={paletteConfig.primary}
            glintColor={paletteConfig.accent}
            backgroundColor="transparent"
            slatWidth={11}
            slatHeight={26}
            gap={4}
            roundness={0.75}
            interactive={true}
            cursorStrength={0.95}
            cursorSize={46}
            trail={1.3}
            intro={true}
          />
        </div>
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-[linear-gradient(to_bottom,var(--bg-surface)_0%,transparent_20%,transparent_80%,var(--bg-surface)_100%)]"
        />
        <div className="relative z-10 mx-auto w-full max-w-[1280px] space-y-8 px-5 sm:px-8">
          <ScrollReveal variant="clipMask" className="flex flex-col justify-between gap-4 lg:flex-row lg:items-end">
            <div>
              <span className="inline-flex items-center gap-1.5 text-xs font-extrabold text-[var(--accent)]">
                <Sparkles className="h-3.5 w-3.5" />
                {fa ? 'پوشش جامع رشته‌های دانشگاهی' : 'Built for All University Disciplines'}
              </span>
              <TextAnimate
                as="h2"
                animation="scaleUp"
                by="text"
                text={
                  fa
                    ? 'استاندارد علمی و نمادگذاری دقیق برای هر درس دانشگاهی'
                    : 'Precision Notation & Verification Across University Courses'
                }
                className="mt-2 text-2xl font-black leading-tight text-[var(--text-primary)] sm:text-3xl"
              />
            </div>

            <div className="flex flex-wrap gap-2">
              {DISCIPLINES.map((disc) => {
                const Icon = disc.Icon;
                const active = activeDiscipline === disc.id;
                return (
                  <button
                    key={disc.id}
                    type="button"
                    onClick={() => setActiveDiscipline(disc.id)}
                    className={`relative inline-flex min-h-[38px] items-center gap-1.5 rounded-full px-4 py-2 text-xs font-bold transition-colors ${
                      active
                        ? 'text-[var(--accent-cta-fg)]'
                        : 'border border-[var(--border-subtle)] bg-[var(--bg-canvas)]/70 text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                    }`}
                  >
                    {active && (
                      <motion.span
                        layoutId="landing-discipline-pill"
                        transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                        className="absolute inset-0 rounded-full bg-[var(--accent-cta)]"
                      />
                    )}
                    <Icon className="relative z-10 h-3.5 w-3.5" />
                    <span className="relative z-10">{fa ? disc.labelFa : disc.labelEn}</span>
                  </button>
                );
              })}
            </div>
          </ScrollReveal>

          <AnimatePresence mode="wait">
            <motion.div
              key={currentDiscipline.id}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.24 }}
              className="grid items-start gap-8 border-y border-[var(--border-subtle)] py-8 lg:grid-cols-12 lg:gap-0 lg:divide-x lg:divide-[var(--border-subtle)] rtl:lg:divide-x-reverse"
            >
              <div className="flex flex-col justify-between lg:col-span-7 lg:pe-10">
                <div>
                  <div
                    dir="ltr"
                    className="inline-flex items-center border-b-2 pb-1.5 font-mono text-xs font-bold sm:text-sm"
                    style={{ color: currentDiscipline.color, borderColor: currentDiscipline.color }}
                  >
                    {currentDiscipline.formula}
                  </div>
                  <h3 className="mt-5 text-2xl font-black text-[var(--text-primary)] sm:text-3xl">
                    {fa ? currentDiscipline.titleFa : currentDiscipline.titleEn}
                  </h3>
                  <p className="mt-3 max-w-2xl text-sm leading-[1.95] text-[var(--text-secondary)]">
                    {fa ? currentDiscipline.descFa : currentDiscipline.descEn}
                  </p>
                </div>

                <div className="mt-7 flex flex-wrap items-center justify-between gap-4 pt-4">
                  <span className="text-xs font-semibold text-[var(--text-muted)]">
                    {fa ? 'پشتیبانی کامل از PDF جزوه و عکس دست‌نویس' : 'Full PDF handout & handwritten photo support'}
                  </span>
                  <ChatLink>{fa ? 'حل مسئله در چت' : 'Solve in Chat'}</ChatLink>
                </div>
              </div>

              <div className="flex flex-col justify-between lg:col-span-5 lg:ps-10">
                <div>
                  <h4 className="text-xs font-extrabold uppercase tracking-wider text-[var(--accent)]">
                    {fa ? 'قواعد کنترلی ایجنت در این رشته' : 'Agent Verification Rules'}
                  </h4>
                  <ul className="mt-4 divide-y divide-[var(--border-subtle)]">
                    {(fa ? currentDiscipline.rulesFa : currentDiscipline.rulesEn).map((rule) => (
                      <li
                        key={rule}
                        className="flex items-start gap-3 py-3.5 text-xs leading-relaxed text-[var(--text-primary)]"
                      >
                        <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[var(--success)]" />
                        <span>{rule}</span>
                      </li>
                    ))}
                  </ul>
                </div>
                <p className="mt-4 border-t border-[var(--border-subtle)] pt-4 text-[11px] text-[var(--text-muted)]">
                  {fa
                    ? 'می‌توانی برای هر درس دانشگاهی یک گفتگو با حافظهٔ ۵۰۰ کلمه‌ای مستقل بسازی.'
                    : 'Create an isolated chat with its own 500-word memory for every university course.'}
                </p>
              </div>
            </motion.div>
          </AnimatePresence>
        </div>
      </section>

      {/* Band 2.5: Borderless 3D DepthCarousel Stack over GhostFibers */}
      <section className="relative overflow-hidden bg-[var(--bg-canvas)] py-16 sm:py-22">
        <div className="pointer-events-none absolute inset-0 opacity-45">
          <GhostFibers
            glowColor={paletteConfig.primary}
            secondaryColor={paletteConfig.accent}
            layers={2}
            twist={1.1}
            threads={48}
            fiberStyle="dots"
            depthOfField={0.8}
            hoverEffect="focus"
            lightMode={!isDark}
            mouseInteraction={true}
          />
        </div>
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_center,transparent_35%,var(--bg-canvas)_92%)]"
        />
        <ScrollReveal variant="tilt3d" className="relative z-10 mx-auto w-full max-w-[1280px] px-5 sm:px-8">
          <PimxDepthShowcase />
        </ScrollReveal>
      </section>

      {/* Band 3: 4-Layer Connected Agent Pipeline & Borderless Live Transcript Stream */}
      <section className="relative overflow-hidden bg-[var(--bg-canvas)] py-16 sm:py-22">
        <div className="pointer-events-none absolute inset-0 opacity-40">
          <SoftAurora
            speed={0.4}
            scale={1.5}
            color1={paletteConfig.accent}
            color2={paletteConfig.primary}
            spectrum={0.22}
            bandHeight={0.45}
            lightMode={!isDark}
            opacity={isDark ? 0.42 : 0.25}
          />
        </div>
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-[linear-gradient(to_bottom,var(--bg-canvas)_0%,transparent_20%,transparent_80%,var(--bg-canvas)_100%)]"
        />
        <div className="relative z-10 mx-auto w-full max-w-[1280px] space-y-10 px-5 sm:px-8">
          <ScrollReveal variant="splitStart" className="max-w-3xl">
            <span className="inline-flex items-center gap-1.5 text-xs font-extrabold text-[var(--success)]">
              <Brain className="h-4 w-4" />
              {fa ? 'هوشمندی ایجنت درس اختصاصی تو' : 'Your Personal Study Agent'}
            </span>
            <TextAnimate
              as="h2"
              animation="wavy"
              by="word"
              text={
                fa
                  ? 'چرا ایجنت درسی PIMXSTUDY مثل یک استاد خصوصی واقعی عمل می‌کند؟'
                  : 'Why Your Study Agent Works Like a Real Private Tutor'
              }
              className="mt-3 text-2xl font-black leading-tight text-[var(--text-primary)] sm:text-3xl"
            />
            <TextGenerateEffect
              as="p"
              delay={0.08}
              stagger={0.018}
              words={
                fa
                  ? 'به‌جای یک پاسخ کلیشه‌ای و حدسی، هر سؤال از ۴ فیلتر هوشمند متصل عبور می‌کند. روی هر لایه کلیک کن تا جریان زندهٔ آن را ببینی:'
                  : 'Instead of generic guesses, every question flows through 4 connected tutor layers. Select any node to inspect its live behavior:'
              }
              className="mt-3 text-sm leading-relaxed text-[var(--text-secondary)]"
            />
          </ScrollReveal>

          <div className="grid items-start gap-10 border-y border-[var(--border-subtle)] py-10 lg:grid-cols-12">
            {/* Connected Vertical Pipeline Rail (No Boxes!) */}
            <ScrollReveal variant="splitStart" className="relative flex flex-col ps-6 lg:col-span-6">
              <div
                aria-hidden="true"
                className="pointer-events-none absolute bottom-6 start-1.5 top-6 w-[2px] rounded-full bg-gradient-to-b from-transparent via-[var(--accent)]/50 to-transparent"
              />
              {AGENT_PILLARS.map((pillar) => {
                const Icon = pillar.Icon;
                const active = activePillar === pillar.id;
                return (
                  <button
                    key={pillar.id}
                    type="button"
                    onClick={() => setActivePillar(pillar.id)}
                    className={`group relative flex w-full items-start gap-4 border-b border-[var(--border-subtle)]/70 py-5 text-start transition-colors last:border-b-0 ${
                      active ? 'opacity-100' : 'opacity-70 hover:opacity-100'
                    }`}
                  >
                    <span
                      aria-hidden="true"
                      className={`absolute -start-[23px] top-6 flex h-3.5 w-3.5 items-center justify-center rounded-full border-2 border-[var(--bg-canvas)] transition-transform ${
                        active
                          ? 'scale-125 bg-[var(--accent)] shadow-[0_0_14px_var(--accent)]'
                          : 'bg-[var(--border-strong)] group-hover:bg-[var(--accent)]'
                      }`}
                    />
                    <span
                      className={`mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-full border transition-colors ${
                        active
                          ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]'
                          : 'border-[var(--border-subtle)] text-[var(--text-secondary)] group-hover:border-[var(--accent)]/50'
                      }`}
                    >
                      <Icon className="h-4 w-4" />
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <h3 className={`text-sm font-extrabold transition-colors sm:text-base ${active ? 'text-[var(--accent)]' : 'text-[var(--text-primary)]'}`}>
                          {fa ? pillar.titleFa : pillar.titleEn}
                        </h3>
                        <span dir="ltr" className="font-mono text-[10px] font-bold tracking-wider text-[var(--text-muted)]">
                          {pillar.node}
                        </span>
                      </div>
                      <p className="mt-1 text-xs leading-relaxed text-[var(--text-secondary)]">
                        {fa ? pillar.subtitleFa : pillar.subtitleEn}
                      </p>
                    </div>
                  </button>
                );
              })}
            </ScrollReveal>

            {/* Borderless Live Pipeline Inspector */}
            <ScrollReveal variant="splitEnd" className="lg:col-span-6 lg:border-s lg:border-[var(--border-subtle)] lg:ps-10">
              <AnimatePresence mode="wait">
                <motion.div
                  key={currentPillar.id}
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -6 }}
                  transition={{ duration: 0.22 }}
                  className="flex flex-col justify-between space-y-6"
                >
                  <div className="space-y-4">
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-2 text-xs font-extrabold text-[var(--accent)]">
                        <MessageSquareText className="h-4 w-4" />
                        <span>{fa ? 'پیش‌نمایش رفتار ایجنت در چت' : 'Live Agent Behavior Preview'}</span>
                      </span>
                      <RollingText text={currentPillar.node} className="font-mono text-xs font-bold text-[var(--text-muted)]" />
                    </div>

                    <p className="text-sm leading-[1.9] text-[var(--text-secondary)]">
                      {fa ? currentPillar.descFa : currentPillar.descEn}
                    </p>

                    <div className="space-y-5 border-t border-[var(--border-subtle)] pt-5">
                      <div className="border-s-2 border-[var(--border-strong)] ps-4">
                        <span className="text-[11px] font-bold text-[var(--text-muted)]">
                          {fa ? 'پرسش دانشجو:' : 'Student Prompt:'}
                        </span>
                        <p className="mt-1 text-sm font-medium leading-relaxed text-[var(--text-primary)]">
                          {fa ? currentPillar.studentFa : currentPillar.studentEn}
                        </p>
                      </div>

                      <div className="border-s-2 border-[var(--accent)] ps-4">
                        <span className="text-[11px] font-bold text-[var(--accent)]">
                          {fa ? 'واکنش هوشمند ایجنت PIMXSTUDY:' : 'PIMXSTUDY Agent Response:'}
                        </span>
                        <p className="mt-1.5 text-sm leading-[1.85] text-[var(--text-primary)]">
                          {fa ? currentPillar.agentFa : currentPillar.agentEn}
                        </p>
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[var(--border-subtle)] pt-5">
                    <span className="text-xs text-[var(--text-muted)]">
                      {fa ? 'قابل تنظیم در بخش تنظیمات چت' : 'Configurable inside Chat Settings'}
                    </span>
                    <ChatLink>{fa ? 'تست با سؤال خودت' : 'Try Your Question'}</ChatLink>
                  </div>
                </motion.div>
              </AnimatePresence>
            </ScrollReveal>
          </div>
        </div>
      </section>

      {/* Band 4: Borderless BYOK & 15 APIs Showcase over GradientASCII */}
      <section className="relative overflow-hidden bg-[var(--bg-canvas)] py-18 sm:py-24">
        <div className="pointer-events-none absolute inset-0">
          <GradientASCII
            colors={[paletteConfig.surface, paletteConfig.primary, paletteConfig.accent, paletteConfig.textPrimary]}
            shape="horizon"
            characters=" 01 01 ∑∫π#@"
            cellSize={14}
            density={1.2}
            glyphOpacity={isDark ? 0.86 : 0.45}
            glow={0.65}
            speed={0.75}
            mouseInteraction={true}
            clickEffect="wave"
          />
        </div>
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_center,var(--bg-canvas)_12%,transparent_95%)] opacity-85"
        />

        <div className="relative z-10 mx-auto w-full max-w-[1280px] px-5 sm:px-8">
          <div className="grid items-center gap-10 lg:grid-cols-12">
            <ScrollReveal variant="fadeUp" className="backdrop-blur-[2px] lg:col-span-6">
              <div className="mb-3 font-mono text-xs font-extrabold tracking-widest text-[var(--accent)]" dir="ltr">
                <RollingText text="BYOK · 429 ROTATION · LOCAL OLLAMA" />
              </div>
              <TextAnimate
                as="h2"
                animation="slideLeft"
                by="word"
                text={fa ? 'اتصال مستقیم BYOK، چرخش کلید و مدل محلی Ollama' : 'Zero-Server BYOK Privacy & 15 APIs'}
                className="text-2xl font-black leading-tight text-[var(--text-primary)] sm:text-4xl"
              />
              <p className="mt-4 text-sm leading-[1.95] text-[var(--text-secondary)]">
                {fa
                  ? 'کلیدها و تاریخچه فقط در مرورگر خودت ذخیره می‌شوند. با پشتیبانی چند کلید روی یک سرویس، زنجیرهٔ Fallback و هشدار خودکار اینترنت ضعیف یا قطع، مطالعه‌ات متوقف نمی‌شود.'
                  : 'All keys and chat history stay in your IndexedDB. Key rotation, multi-provider Fallback Combos, and live weak-network diagnostics keep studying resilient.'}
              </p>

              <div className="mt-7 grid divide-y divide-[var(--border-subtle)] border-y border-[var(--border-subtle)] sm:grid-cols-3 sm:divide-x sm:divide-y-0 rtl:sm:divide-x-reverse">
                <div className="flex items-center gap-2.5 py-3.5 text-xs sm:pe-4">
                  <KeyRound className="h-4 w-4 shrink-0 text-[var(--accent)]" />
                  <span className="font-bold text-[var(--text-primary)]">{fa ? 'چرخش خودکار کلید' : 'Key Rotation'}</span>
                </div>
                <div className="flex items-center gap-2.5 py-3.5 text-xs sm:px-4">
                  <ShieldCheck className="h-4 w-4 shrink-0 text-[var(--success)]" />
                  <span className="font-bold text-[var(--text-primary)]">{fa ? 'پروکسی محدود CORS' : 'CORS Proxy'}</span>
                </div>
                <div className="flex items-center gap-2.5 py-3.5 text-xs sm:ps-4">
                  <WifiOff className="h-4 w-4 shrink-0 text-[var(--danger)]" />
                  <span className="font-bold text-[var(--text-primary)]">{fa ? 'راهنمای قطع اتصال' : 'Offline Help'}</span>
                </div>
              </div>

              <div className="mt-7">
                <LiquidButton href="/providers" className="rounded-full px-6 py-3">
                  <span>{fa ? 'بررسی کامل ۱۵ سرویس و خطاها' : 'Explore All 15 Providers'}</span>
                  {fa ? <ArrowLeft className="h-4 w-4" /> : <ArrowRight className="h-4 w-4" />}
                </LiquidButton>
              </div>
            </ScrollReveal>

            <ScrollReveal variant="scalePop" className="lg:col-span-6">
              <div className="mb-4 flex items-center justify-between border-b border-[var(--border-subtle)] pb-3">
                <p className="text-sm font-bold text-[var(--text-primary)]">
                  {fa ? 'سرویس‌های آماده در تب تنظیمات' : 'Built-In API Integrations'}
                </p>
                <span className="text-xs font-semibold text-[var(--accent)]">
                  {fa ? '+ هر آدرس سفارشی' : '+ Custom Endpoints'}
                </span>
              </div>
              <div className="flex flex-wrap gap-2.5">
                {providers.map((provider) => (
                  <div
                    key={provider.id}
                    className="inline-flex items-center gap-2.5 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-surface)]/80 px-3.5 py-2 backdrop-blur-md transition-colors hover:border-[var(--accent)]/60"
                  >
                    <ProviderLogo
                      providerId={provider.id}
                      name={provider.name}
                      size={18}
                      frameClassName="h-7 w-7 shrink-0 rounded-full bg-[var(--bg-canvas)]"
                    />
                    <span className="text-xs font-bold text-[var(--text-primary)]">{provider.name}</span>
                    <span className="text-[10px] text-[var(--text-muted)]">
                      {provider.supportsVisionDefault ? (fa ? 'تصویر' : 'Vision') : fa ? 'متن' : 'Text'}
                      {provider.supportsPdfDefault ? '·PDF' : ''}
                    </span>
                  </div>
                ))}
              </div>
            </ScrollReveal>
          </div>
        </div>
      </section>

      {/* Band 5: Borderless 9 Study Modes Studio + Kinetic Editorial Directory Index */}
      <section className="bg-[var(--bg-surface)] py-12 sm:py-16">
        <div className="mx-auto w-full max-w-[1280px] space-y-12 px-5 sm:px-8">
          <ScrollReveal variant="fadeUp">
            <div className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
              <div>
                <span className="text-xs font-extrabold text-[var(--accent)]">
                  {fa ? 'تغییر فوری لحن تدریس' : 'Instant Pedagogical Switching'}
                </span>
                <TextAnimate
                  as="h2"
                  animation="blurInUp"
                  by="word"
                  text={fa ? '۹ حالت مطالعه با سوییچ لحظه‌ای' : '9 Live Study Modes'}
                  className="mt-1.5 text-2xl font-black text-[var(--text-primary)] sm:text-3xl"
                />
              </div>
              <span className="text-xs text-[var(--text-muted)]">
                {fa ? 'سوییچ آنی در کامپوزر چت بدون قطع گفتگو' : 'Switch anytime in Chat without losing context'}
              </span>
            </div>

            <div className="mt-6 flex flex-wrap gap-2 border-b border-[var(--border-subtle)] pb-4">
              {MODE_ORDER.map((mode) => {
                const active = activeMode === mode;
                return (
                  <button
                    key={mode}
                    type="button"
                    onClick={() => setActiveMode(mode)}
                    className={`relative min-h-[38px] rounded-full px-4 py-2 text-xs font-bold transition-colors ${
                      active ? 'text-[var(--accent-cta-fg)]' : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                    }`}
                  >
                    {active && (
                      <motion.span
                        layoutId="home-mode-pill"
                        transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                        className="absolute inset-0 rounded-full bg-[var(--accent-cta)]"
                      />
                    )}
                    <span className="relative z-10">{t.studyModes[mode].short}</span>
                  </button>
                );
              })}
            </div>

            {/* Borderless Split-Pane Studio Preview */}
            <AnimatePresence mode="wait">
              <motion.div
                key={activeMode}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: 0.22 }}
                className="grid gap-8 border-b border-[var(--border-subtle)] py-8 lg:grid-cols-12 lg:gap-0 lg:divide-x lg:divide-[var(--border-subtle)] rtl:lg:divide-x-reverse"
              >
                <div className="flex flex-col justify-between space-y-6 lg:col-span-6 lg:pe-10">
                  <div>
                    <div className="flex flex-wrap items-center gap-3">
                      <h3 className="text-2xl font-black text-[var(--text-primary)]">{selectedModeInfo.label}</h3>
                      <span className="rounded-full border border-[var(--accent)]/35 bg-[var(--accent-soft)] px-3 py-0.5 text-[11px] font-bold text-[var(--accent)]">
                        {fa ? `شدت پیشنهادی: ${selectedModeDetails.effortFa}` : `Recommended: ${selectedModeDetails.effortEn}`}
                      </span>
                    </div>
                    <p className="mt-3 text-sm leading-[1.9] text-[var(--text-secondary)]">
                      {selectedModeInfo.desc}
                    </p>
                  </div>

                  <div className="border-s-2 border-[var(--accent)] ps-4">
                    <p className="text-xs font-extrabold text-[var(--text-primary)]">
                      {fa ? 'چه زمانی از این حالت استفاده کنیم؟' : 'When to use this mode:'}
                    </p>
                    <p className="mt-1 text-xs leading-relaxed text-[var(--text-secondary)]">
                      {fa ? selectedModeDetails.whenFa : selectedModeDetails.whenEn}
                    </p>
                  </div>

                  <div>
                    <p className="text-xs font-extrabold uppercase tracking-wide text-[var(--text-muted)]">
                      {fa ? 'قواعد ساختار پاسخ در این حالت' : 'Output Structure & Rules'}
                    </p>
                    <ul className="mt-3 divide-y divide-[var(--border-subtle)]/70">
                      {(fa ? selectedModeDetails.rulesFa : selectedModeDetails.rulesEn).map((rule) => (
                        <li key={rule} className="flex items-start gap-2.5 py-2.5 text-xs text-[var(--text-primary)]">
                          <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[var(--success)]" />
                          <span>{rule}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>

                {/* Terminal-style live prompt & output preview (borderless) */}
                <div className="flex flex-col justify-between gap-6 lg:col-span-6 lg:ps-10">
                  <div className="space-y-5">
                    <div className="border-b border-[var(--border-subtle)] pb-4">
                      <p className="font-mono text-[11px] font-bold uppercase tracking-wider text-[var(--accent)]">
                        {fa ? '> نمونه پرسش دانشجو' : '> EXAMPLE STUDENT PROMPT'}
                      </p>
                      <div className="mt-2 min-h-[2.4rem] text-sm font-semibold text-[var(--text-primary)] sm:text-base">
                        <LocalizedTypingText
                          key={`ex-${activeMode}-${language}`}
                          language={language}
                          text={fa ? selectedModeDetails.exampleFa : selectedModeDetails.exampleEn}
                          duration={28}
                          inView={true}
                          inViewOnce={false}
                        />
                      </div>
                    </div>

                    <div>
                      <p className="font-mono text-[11px] font-bold uppercase tracking-wider text-[var(--success)]">
                        {fa ? '> سبک خروجی ایجنت' : '> AGENT OUTPUT STYLE'}
                      </p>
                      <p className="mt-2 text-xs leading-[1.95] text-[var(--text-secondary)] sm:text-sm">
                        {fa ? selectedModeDetails.previewFa : selectedModeDetails.previewEn}
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[var(--border-subtle)] pt-5">
                    <span className="font-mono text-[11px] text-[var(--text-muted)]" dir="ltr">
                      MODE: {activeMode.toUpperCase()}
                    </span>
                    <ChatLink>{fa ? 'امتحان در چت' : 'Try in Chat'}</ChatLink>
                  </div>
                </div>
              </motion.div>
            </AnimatePresence>
          </ScrollReveal>

          {/* Kinetic Editorial Directory Index List */}
          <ScrollReveal variant="fadeUp" className="divide-y divide-[var(--border-subtle)] border-y border-[var(--border-subtle)]">
            {[
              { href: '/about', fa: 'دربارهٔ معماری', en: 'Architecture', descFa: 'تیم ۳‌نقله، حافظه و ۲۲ آواتار', descEn: '3-role team, memory & 22 mascots', Icon: BookOpen },
              { href: '/guide', fa: 'راهنما و دایرهٔ خطاها', en: 'Guide & Errors', descFa: '۹ حالت، سطح تفکر و همهٔ خطاهای سایت', descEn: '9 modes, effort lab & site error guide', Icon: Compass },
              { href: '/providers', fa: '۱۵ سرویس‌دهنده API', en: '15 API Providers', descFa: 'پروتکل‌ها، چرخش کلید و Ollama', descEn: 'Protocols, key rotation & Ollama', Icon: Cpu },
              { href: '/install', fa: 'نصب وب‌اپ و آفلاین', en: 'PWA & Offline', descFa: 'نصب با لوگوی اصلی روی ۴ پلتفرم', descEn: 'Brand-icon PWA across 4 OSes', Icon: Layers },
            ].map((item, idx) => {
              const Icon = item.Icon;
              return (
                <a
                  key={item.href}
                  href={item.href}
                  className="group flex flex-wrap items-center justify-between gap-4 px-2 py-5 no-underline transition-colors hover:bg-[var(--bg-canvas)]/55 sm:px-4"
                >
                  <div className="flex items-center gap-4">
                    <span dir="ltr" className="font-mono text-xs font-bold text-[var(--text-muted)] transition-colors group-hover:text-[var(--accent)]">
                      0{idx + 1}
                    </span>
                    <span className="flex h-10 w-10 items-center justify-center rounded-full border border-[var(--border-subtle)] text-[var(--accent)] transition-colors group-hover:border-[var(--accent)] group-hover:bg-[var(--accent-soft)]">
                      <Icon className="h-4.5 w-4.5" />
                    </span>
                    <div>
                      <h3 className="text-base font-extrabold text-[var(--text-primary)] transition-colors group-hover:text-[var(--accent)]">
                        {fa ? item.fa : item.en}
                      </h3>
                      <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
                        {fa ? item.descFa : item.descEn}
                      </p>
                    </div>
                  </div>
                  <ArrowUpLeft className="h-5 w-5 text-[var(--text-muted)] transition-transform group-hover:-translate-x-1 group-hover:-translate-y-1 group-hover:text-[var(--accent)] rtl:rotate-0 ltr:rotate-90" />
                </a>
              );
            })}
          </ScrollReveal>
        </div>
      </section>

      {/* Band 6: Borderless PatternWaves Closing CTA + GlyphBackground + TextHoverEffect */}
      <section className="relative overflow-hidden bg-[var(--bg-canvas)] py-12 sm:py-16">
        <GlyphBackground density={12} opacity={0.07} />
        <div className="pointer-events-none absolute inset-0">
          <PatternWaves
            preset="pond"
            color={paletteConfig.primary}
            backgroundColor={paletteConfig.bg}
            opacity={0.82}
            shine={1.25}
            contrast={1.4}
            fade="edges"
            fadeSize={0.38}
            interactive={true}
            speed={0.5}
          />
        </div>
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_center,var(--bg-canvas)_18%,transparent_90%)] opacity-85"
        />

        <ScrollReveal variant="blurFocus" className="relative z-10 mx-auto max-w-4xl px-5 text-center sm:px-8">
          <div className="mx-auto mb-2 h-[72px] max-w-[460px] sm:h-[96px]" dir="ltr">
            <TextHoverEffect text="PIMXSTUDY" />
          </div>

          <div className="flex justify-center">
            <TypewriterEffectSmooth
              words={(fa
                ? ['شخصی‌سازی کن،', 'کلید را بزن', 'و دقیق یاد بگیر']
                : ['Personalize,', 'connect your key,', 'and learn deeper']
              ).map((w, i) => ({
                text: w,
                className:
                  i === 1
                    ? 'text-2xl sm:text-4xl font-black text-[var(--accent)]'
                    : 'text-2xl sm:text-4xl font-black text-[var(--text-primary)]',
              }))}
              once={false}
            />
          </div>

          <TextAnimate
            as="p"
            animation="fadeIn"
            by="line"
            text={
              fa
                ? 'وب‌اپ را نصب کن تا چت درسی را مستقیم از صفحهٔ دستگاه باز کنی. برای استفاده از مدل‌های ابری، اتصال اینترنت لازم است.'
                : 'Install PIMXSTUDY to open chat from your device’s home screen. Cloud models need an internet connection.'
            }
            className="mx-auto mt-4 max-w-xl text-sm leading-relaxed text-[var(--text-secondary)]"
          />

          <div className="mt-8 flex flex-wrap items-center justify-center gap-3.5">
            <SlideTextButton
              href="/chat?autostart=1"
              text={fa ? 'ورود مستقیم به چت' : 'Open Chat Studio'}
              hoverText={fa ? 'شروع یادگیری فوری' : 'Launch Now'}
              icon={<ArrowLeft className="h-4 w-4 ltr:rotate-180" />}
            />
            <ChromeButton href="/providers">
              <KeyRound className="h-4 w-4 text-[var(--accent)]" />
              <span>{fa ? 'تنظیم کلید و سرویس‌ها' : 'Configure APIs'}</span>
            </ChromeButton>
            <InstallControl />
          </div>
        </ScrollReveal>
      </section>
    </SiteFrame>
  );
}
