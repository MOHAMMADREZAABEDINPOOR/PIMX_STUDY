'use client';

import { useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Atom, Brain, Cpu, GitFork, Layers, ShieldCheck } from 'lucide-react';
import DepthCarousel from '@/components/react-bits/DepthCarousel';
import { TextAnimate } from '@/components/ui/text-animate';
import { RollingText } from '@/components/ui/rolling-text';
import { useSitePrefs } from './SiteContext';

export function PimxDepthShowcase() {
  const { language, paletteConfig } = useSitePrefs();
  const fa = language === 'fa';
  const [activeIdx, setActiveIdx] = useState(0);

  const cards = useMemo(
    () => [
      {
        accent: '#f59e0b',
        icon: <GitFork className="h-4 w-4" />,
        alt: fa ? 'ریاضی گسسته و گراف' : 'Discrete Math & Graphs',
        badge: fa ? 'ریاضی گسسته' : 'DISCRETE MATH',
        title: fa ? 'اثبات استقرا و نظریه گراف' : 'Induction & Graph Theory',
        subtitle: fa
          ? 'رفع ابهام جهت‌داری و ساده بودن گراف پیش از حل گام‌به‌گام'
          : 'Explicit simple/directed checks and counterexamples before algebra',
        bullets: fa
          ? ['بررسی ساده/جهت‌دار و طوقه پیش از شمارش', 'پایه، فرض و حکم استقرای بدون پرش', 'ارائهٔ مثال نقض دقیق برای گزاره‌های ردشده']
          : ['Graph constraint checks before counting', 'Full base, hypothesis, and inductive step', 'Concrete counterexamples for false claims'],
        detailFa:
          'پیش از هر شمارش یا استقرا، ساده یا جهت‌دار بودن گراف و دامنهٔ متغیرها را تثبیت می‌کند و تمام مراحل پایه، فرض و حکم را بدون پرش می‌نویسد.',
        detailEn:
          'Verifies graph simplicity, loops, and domain bounds up front, writing strict induction base cases and rigorous counterexamples.',
        metric: fa ? 'جلسه‌های ۱ و ۲ + منطق + گراف' : 'Sessions 01–02 + Logic',
        Icon: GitFork,
      },
      {
        accent: '#10b981',
        icon: <Atom className="h-4 w-4" />,
        alt: fa ? 'فیزیک ۱ و بردارها' : 'Physics I & Vectors',
        badge: fa ? 'فیزیک ۱' : 'PHYSICS I',
        title: fa ? 'بردار یکه î, ĵ, k̂ و دیمانسیون SI' : 'Unit Vectors & SI Checks',
        subtitle: fa
          ? 'تجزیهٔ نیرو روی سطح شیب‌دار و کنترل واحد در تمام مراحل'
          : 'Clean coordinate decomposition and dimensional verification',
        bullets: fa
          ? ['تبدیل تمام داده‌ها به واحدهای SI', 'تعیین محور x/y روی سطح شیب‌دار', 'کنترل دیمانسیون در انتهای هر معادله']
          : ['Convert all inputs cleanly into SI units', 'Explicit tilted axes and FBD breakdown', 'Dimensional sanity audit on every answer'],
        detailFa:
          'تمامی کمیت‌ها را به SI تبدیل می‌کند، دستگاه محور را با جهت مشخص می‌بندد و تک‌تک معادلات نیوتن را با واحد نهایی کنترل می‌کند.',
        detailEn:
          'Converts every quantity cleanly to SI, fixes tilted axes explicitly, and audits dimensions before outputting final numbers.',
        metric: fa ? 'مکانیک + بردارها' : 'Vectors + Mechanics',
        Icon: Atom,
      },
      {
        accent: '#38bdf8',
        icon: <Brain className="h-4 w-4" />,
        alt: fa ? 'تیم ۳‌نقشه حل و بررسی' : '3-Role Study Team',
        badge: fa ? 'تیم هوشمند ۳ نقشه' : '3-ROLE TEAM',
        title: fa ? 'دو حل‌گر هم‌زمان + داور نهایی' : 'Two Solvers + Verifier Judge',
        subtitle: fa
          ? 'مقایسهٔ دو مسیر حل با مدل‌های مختلف و ارائهٔ امن‌ترین پاسخ'
          : 'Independent parallel derivations audited by a third judge model',
        bullets: fa
          ? ['اجرای موازی حل‌گر اول و دوم بدون تأخیر', 'نقد متقابل علامت‌ها، فرض‌ها و حدود', 'سنتز نهایی پاکیزه توسط داور سوم']
          : ['Parallel dual solver execution', 'Cross-critique of signs and edge assumptions', 'Clean verified synthesis by the 3rd judge'],
        detailFa:
          'دو مدل هم‌زمان روی سؤال کار می‌کنند و داور سوم خطاهای محاسباتی، علامتی یا فرضی را شکار و یک پاسخ پاکیزه تحویل می‌دهد.',
        detailEn:
          'Two agents solve in parallel while the third judge catches algebra slips, sign mistakes, or unstated edge assumptions.',
        metric: fa ? 'هم‌زمان · بدون حدس' : 'Multi-Model Consensus',
        Icon: Brain,
      },
      {
        accent: '#a855f7',
        icon: <Layers className="h-4 w-4" />,
        alt: fa ? '۹ حالت مطالعه تعاملی' : '9 Live Study Modes',
        badge: fa ? '۹ حالت تخصصی' : '9 STUDY MODES',
        title: fa ? 'فهم مفهومی تا شبیه‌ساز آزمون' : 'Concept to Exam Simulator',
        subtitle: fa
          ? 'تغییر فوری لحن، ساختار پاسخ و رنگ پویا در کامپوزر چت'
          : 'Dynamic tone, scaffolding, and color-coded composer modes',
        bullets: fa
          ? ['۹ حالت مثل خلاصه‌ساز، خطایاب و سقراطی', 'تغییر زندهٔ رنگ نوار و کادر کامپوزر', 'تنظیم ۷ سطح شدت تفکر از خاموش تا Max']
          : ['9 modes: Concept, Error Check, Socratic...', 'Live color-coded composer border glow', '7 reasoning effort levels from Off to Max'],
        detailFa:
          'هر حالت مثل خلاصه‌ساز، حل گام‌به‌گام، آزمون‌ساز، خطایاب یا روش سقراطی نه‌تنها لحن تدریس بلکه رنگ کادر کامپوزر را هم زنده عوض می‌کند.',
        detailEn:
          'Modes like Summarizer, Step-by-Step, Error Checker, and Socratic shift both tutoring depth and live composer glow accents.',
        metric: fa ? '۹ ریل رنگی مجزا' : '9 Distinct Focus Modes',
        Icon: Layers,
      },
      {
        accent: '#06b6d4',
        icon: <Cpu className="h-4 w-4" />,
        alt: fa ? '۱۵ ارائه‌دهنده و چرخش کلید' : '15 Direct API Providers',
        badge: fa ? '۱۵ سرویس آماده' : '15 PROVIDERS',
        title: fa ? 'چند کلید API + Failover خودکار' : 'Multi-Key Pool & Fallback',
        subtitle: fa
          ? 'چرخش خودکار بین OpenAI، Gemini، DeepSeek، Claude و Ollama'
          : 'Seamless routing across cloud APIs and local Ollama with zero lock-in',
        bullets: fa
          ? ['۱۵ ارائه‌دهندهٔ آماده + پروتکل‌های بومی', 'چرخش خودکار کلید هنگام خطای 429', 'پشتیبانی کامل از Ollama روی 127.0.0.1']
          : ['15 built-in presets + native wire adapters', 'Instant key rotation on 429 rate limits', 'Zero-cloud local Ollama on 127.0.0.1'],
        detailFa:
          'در صورت خطای 429 یا افت سرور، بدون قطع گفتگو روی کلید بعدی یا ترکیب زاپاس می‌پرد و تمام کلیدها محلی نزد خودت می‌مانند.',
        detailEn:
          'Automatically rotates exhausted keys or jumps to fallback combos on 429/503 without losing chat context.',
        metric: fa ? 'BYOK محلی و امن' : 'Direct Device Key Routing',
        Icon: Cpu,
      },
      {
        accent: '#f43f5e',
        icon: <ShieldCheck className="h-4 w-4" />,
        alt: fa ? 'حافظه محلی IndexedDB و آفلاین' : 'Local IndexedDB & PWA',
        badge: fa ? 'حافظه محلی + PWA' : 'OFFLINE PWA',
        title: fa ? 'حافظهٔ یادگیرنده و کارکرد آفلاین' : 'Smart Memory & Offline App',
        subtitle: fa
          ? 'ذخیره‌سازی تمام چت‌ها، جزوه‌ها و تنظیمات بدون سرور واسط'
          : 'Zero forced backend: local IndexedDB storage + installable app',
        bullets: fa
          ? ['بانک حافظهٔ ۵۰۰ کلمه‌ای جدا برای هر درس', 'نصب مستقیم PWA روی اندروید، iOS و دسکتاپ', 'پشتیبان‌گیری JSON در هر لحظه روی دستگاه']
          : ['Separate 500-word memory bank per course', 'Installable PWA for iOS, Android, Desktop', 'Instant local JSON export/import backup'],
        detailFa:
          'گفتگوها، خاطرات یادگرفته‌شده از نقاط قوت/ضعف تو و خروجی بکاپ روی IndexedDB دستگاه ذخیره می‌شوند و روی اندروید، iOS و دسکتاپ نصب می‌شود.',
        detailEn:
          'Stores conversations, adaptive memory facts, and encrypted backups right inside browser IndexedDB with native install support.',
        metric: fa ? 'IndexedDB + Service Worker' : '100% Private Local State',
        Icon: ShieldCheck,
      },
    ],
    [fa]
  );

  const current = cards[activeIdx] || cards[0];
  const ActiveIcon = current.Icon;

  return (
    <div className="grid items-center gap-10 lg:grid-cols-12">
      {/* Start: Borderless Editorial Inspector */}
      <div className="space-y-6 lg:col-span-5">
        <div className="inline-flex items-center gap-2 text-xs font-extrabold text-[var(--accent)]">
          <ActiveIcon className="h-4 w-4" />
          <RollingText text={current.badge} />
        </div>

        <TextAnimate
          as="h2"
          animation="blurInUp"
          by="word"
          text={fa ? 'پشتهٔ سه‌بعدی امکانات هسته‌ای PIMXSTUDY' : 'Interactive 3D Core Architecture Stack'}
          className="text-2xl font-black leading-tight text-[var(--text-primary)] sm:text-3xl"
        />

        <div className="border-s-2 border-[var(--accent)] ps-5">
          <AnimatePresence mode="wait">
            <motion.div
              key={current.badge}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.22 }}
              className="min-h-[126px]"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-lg font-extrabold text-[var(--text-primary)]">{current.title}</h3>
                <span className="font-mono text-[11px] font-bold text-[var(--accent)]">
                  {current.metric}
                </span>
              </div>
              <p className="mt-3 text-sm leading-[1.95] text-[var(--text-secondary)]">
                {fa ? current.detailFa : current.detailEn}
              </p>
            </motion.div>
          </AnimatePresence>
        </div>

        <div className="flex flex-wrap items-center gap-2 border-t border-[var(--border-subtle)] pt-5">
          {cards.map((card, i) => (
            <button
              key={card.title}
              type="button"
              onClick={() => setActiveIdx(i)}
              className={`relative rounded-full px-3 py-1.5 text-[11px] font-bold transition-colors ${
                activeIdx === i
                  ? 'text-[var(--accent-cta-fg)]'
                  : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
              }`}
            >
              {activeIdx === i && (
                <motion.span
                  layoutId="pimx-depth-tab"
                  transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                  className="absolute inset-0 rounded-full bg-[var(--accent-cta)]"
                />
              )}
              <span className="relative z-10">{card.badge}</span>
            </button>
          ))}
        </div>
      </div>

      {/* End: Unboxed Floating 3D GSAP DepthCarousel Stack */}
      <div className="lg:col-span-7">
        <div className="relative h-[430px] w-full overflow-hidden sm:h-[460px]">
          <DepthCarousel
            items={cards}
            cardWidth={285}
            cardHeight={360}
            radius={22}
            tint={paletteConfig.surface}
            depth={205}
            spread={82}
            tilt={20}
            tiltDirection={fa ? 'left' : 'right'}
            perspective={1350}
            visibleCards={4}
            falloff={0.22}
            blur={4.5}
            autoplay={true}
            autoplayDelay={3800}
            loop={true}
            showControls={true}
            showIndicators={true}
            activeIndex={activeIdx}
            onChange={(index) => setActiveIdx(index)}
          />
        </div>
      </div>
    </div>
  );
}
