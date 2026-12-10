'use client';

import { useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Check,
  CheckCircle2,
  Copy,
  Eye,
  FileText,
  KeyRound,
  RefreshCw,
  Search,
  Server,
  ShieldCheck,
  Terminal,
  Zap,
} from 'lucide-react';
import { ChatLink, SiteFrame } from '@/components/SiteFrame';
import { ProviderLogo } from '@/components/ProviderLogo';
import { ScrollProgressBar } from '@/components/landing/MotionPrimitives';
import { useSitePrefs } from './SiteContext';
import { ScrollReveal, SculptedCard } from './ScrollMotion';
import Dither from '@/components/react-bits/Dither';
import GhostFibers from '@/components/react-bits/GhostFibers';
import CountUp from '@/components/react-bits/CountUp';
import ShinyText from '@/components/react-bits/ShinyText';
import { ShaderGradient } from '@/components/ui/shader-gradient';
import { TextAnimate } from '@/components/ui/text-animate';
import { RollingText } from '@/components/ui/rolling-text';
import { TextGenerateEffect } from '@/components/ui/text-generate-effect';
import { ServicesHeroCenterpiece } from '@/components/ui/hero-centerpieces';
import {
  SearchableCombobox,
  ToggleGroup,
  ToggleGroupItem,
} from '@/components/ui/animate-primitives';
import { ShinyButton } from '@/components/ui/animated-buttons';
import { createBuiltInProviders } from '@/lib/providers-registry';
import type { ProviderProtocol } from '@/lib/types';

const revealEase = [0.22, 1, 0.36, 1] as const;

type FilterKind = 'all' | 'vision' | 'pdf' | 'local' | 'openai';

const PROTOCOL_SPECS: Record<
  ProviderProtocol,
  {
    titleFa: string;
    titleEn: string;
    wire: string;
    authFa: string;
    authEn: string;
    sampleBase: string;
  }
> = {
  'openai-compatible': {
    titleFa: 'OpenAI-Compatible (استاندارد فراگیر)',
    titleEn: 'OpenAI-Compatible Standard',
    wire: 'POST /chat/completions · GET /models',
    authFa: 'هدر Authorization: Bearer <KEY>',
    authEn: 'Authorization: Bearer <KEY> header',
    sampleBase: 'https://api.openai.com/v1',
  },
  'gemini-native': {
    titleFa: 'Google Gemini Native',
    titleEn: 'Google Gemini Native',
    wire: 'v1beta generateContent / streamGenerateContent',
    authFa: 'هدر x-goog-api-key (بدون لو رفتن کلید در URL)',
    authEn: 'x-goog-api-key header (never leaked in URL)',
    sampleBase: 'https://generativelanguage.googleapis.com/v1beta',
  },
  'anthropic-native': {
    titleFa: 'Anthropic Claude Native',
    titleEn: 'Anthropic Claude Native',
    wire: 'POST /messages · GET /models',
    authFa: 'هدر x-api-key + نسخهٔ anthropic-version',
    authEn: 'x-api-key + anthropic-version headers',
    sampleBase: 'https://api.anthropic.com/v1',
  },
  'cloudflare-ai': {
    titleFa: 'Cloudflare Workers AI',
    titleEn: 'Cloudflare Workers AI',
    wire: 'REST / OpenAI Account Endpoint',
    authFa: 'Bearer Token + Account ID داخل نشانی پایه',
    authEn: 'Bearer Token + Account ID in Base URL',
    sampleBase: 'https://api.cloudflare.com/client/v4/accounts/{ACCOUNT_ID}/ai/v1',
  },
  ollama: {
    titleFa: 'Ollama Cloud (وب‌سایت ollama.com)',
    titleEn: 'Ollama Cloud (ollama.com)',
    wire: 'POST /v1/chat/completions · GET /v1/models',
    authFa: 'هدر Authorization: Bearer <OLLAMA_API_KEY> از ollama.com',
    authEn: 'Authorization: Bearer <OLLAMA_API_KEY> from ollama.com',
    sampleBase: 'https://ollama.com/v1',
  },
};

const OLLAMA_COMMANDS = [
  { labelFa: 'لینوکس / مک', labelEn: 'Linux / macOS', cmd: 'OLLAMA_ORIGINS="*" ollama serve' },
  { labelFa: 'ویندوز PowerShell', labelEn: 'Windows PowerShell', cmd: '$env:OLLAMA_ORIGINS="*"; ollama serve' },
  { labelFa: 'دانلود مدل ریاضی و فارسی', labelEn: 'Pull Math Model', cmd: 'ollama pull qwen2.5:14b' },
] as const;

export function ProvidersExperience() {
  const { fa, isDark, paletteConfig } = useSitePrefs();
  const allProviders = useMemo(() => createBuiltInProviders(), []);
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<FilterKind>('all');
  const [activeProto, setActiveProto] = useState<ProviderProtocol>('openai-compatible');
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [failoverStep, setFailoverStep] = useState<0 | 1 | 2>(0);

  const filteredProviders = useMemo(() => {
    const q = query.trim().toLowerCase();
    return allProviders.filter((p) => {
      if (filter === 'vision' && !p.supportsVisionDefault) return false;
      if (filter === 'pdf' && !p.supportsPdfDefault) return false;
      if (filter === 'local' && p.protocol !== 'ollama') return false;
      if (filter === 'openai' && p.protocol !== 'openai-compatible') return false;
      if (!q) return true;
      return (
        p.name.toLowerCase().includes(q) ||
        p.id.toLowerCase().includes(q) ||
        p.baseUrl.toLowerCase().includes(q)
      );
    });
  }, [allProviders, query, filter]);

  const copyText = async (id: string, value: string) => {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedId(id);
      window.setTimeout(() => setCopiedId(null), 1600);
    } catch {
      // Ignore clipboard failure
    }
  };

  const protoMeta = PROTOCOL_SPECS[activeProto];

  return (
    <SiteFrame active="/providers">
      <ScrollProgressBar />

      {/* Hero over ShaderGradient (waterPlane) + Interactive Dither */}
      <section className="relative overflow-hidden border-b border-[var(--border-subtle)] bg-[var(--bg-canvas)] py-16 sm:py-22">
        <ShaderGradient type="waterPlane" className="opacity-35" />
        <div className="pointer-events-none absolute inset-0 opacity-70">
          <Dither
            waveColor={paletteConfig.primary}
            backgroundColor={isDark ? '#09090b' : '#faf8f5'}
            ditherMode="bayer"
            colorNum={4}
            pixelSize={2}
            waveSpeed={0.045}
            waveFrequency={3}
            waveAmplitude={0.32}
            mouseEffect="reveal"
            mouseRadius={0.35}
          />
        </div>
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_65%_45%,transparent_0%,var(--bg-canvas)_95%)] opacity-85"
        />

        <div className="relative z-10 mx-auto grid w-full max-w-[1280px] items-center gap-8 px-5 sm:px-8 lg:grid-cols-12">
          <div className="lg:col-span-7">
            <TextAnimate
              as="h1"
              animation="blurInUp"
              by="word"
              text={
                fa
                  ? 'سرویس‌ها، پروتکل‌ها و اتصال مدل‌های محلی'
                  : '15 AI Providers, 5 Protocols & Local Ollama'
              }
              className="text-balance text-3xl font-black leading-[1.22] text-[var(--text-primary)] sm:text-5xl"
            />
            <TextGenerateEffect
              as="p"
              delay={0.08}
              stagger={0.018}
              words={
                fa
                  ? 'چت‌بات PIMXSTUDY بر خلاف سرویس‌های اشتراکی بسته، یک محیط مطالعهٔ تخصصی برای دروس دانشگاهی است که مستقیم به کلید API خودت (BYOK) یا سرور محلی Ollama وصل می‌شود، چند کلید را مدیریت می‌کند و بدون سرور واسط و اشتراک ماهانه کار می‌کند.'
                  : 'Unlike closed subscription chatbots, PIMXSTUDY is a dedicated university study workspace that connects straight to your own API keys (BYOK) or local Ollama, rotates multiple keys automatically, and runs with zero forced backend.'
              }
              className="mt-4 max-w-2xl text-base leading-[1.95] text-[var(--text-secondary)] sm:text-lg"
            />
            <div className="mt-6 flex flex-wrap gap-3">
              <ChatLink>{fa ? 'تنظیم سرویس در چت' : 'Configure in Chat'}</ChatLink>
              <a href="/api-sources" className="pimx-cta-secondary">
                {fa ? 'فهرست منابع رایگان API' : 'Free API Directory'}
              </a>
            </div>
          </div>

          <div className="flex flex-col items-center justify-center lg:col-span-5">
            <ServicesHeroCenterpiece fa={fa} />
          </div>
        </div>
      </section>

      {/* Borderless Multi-Key Rotation & Architecture Highlights */}
      <section className="relative z-10 border-b border-[var(--border-subtle)] bg-[var(--bg-canvas)] py-14 sm:py-16">
        <div className="mx-auto w-full max-w-[1280px] space-y-8 px-5 sm:px-8">
          <ScrollReveal variant="clipMask" className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
            <div>
              <ShinyText
                text={fa ? 'موتور چرخش کلید و پروکسی امن' : 'KEY POOL ROTATION ENGINE'}
                speed={2.8}
                color={paletteConfig.primary}
                shineColor={isDark ? '#ffffff' : paletteConfig.accent}
                className="text-xs font-extrabold"
              />
              <h2 className="mt-1 text-2xl font-black text-[var(--text-primary)] sm:text-3xl">
                <CountUp to={15} duration={1.3} /> {fa ? 'سرویس داخلی +' : 'Built-In APIs +'} <CountUp to={5} duration={1} /> {fa ? 'پروتکل استاندارد' : 'Protocols'}
              </h2>
            </div>
            <p className="max-w-xl text-xs leading-relaxed text-[var(--text-secondary)]">
              {fa
                ? 'کلیدهای چندگانه روی یک سرویس، سوییچ آنی هنگام خطای 429 و اتصال مستقیم به مدل‌های محلی Ollama بدون خروج داده از دستگاه.'
                : 'Multi-key failover pools, instant 429 recovery, and offline Ollama endpoints with zero cloud lock-in.'}
            </p>
          </ScrollReveal>

          <ScrollReveal variant="fadeUp" className="grid divide-y divide-[var(--border-subtle)] border-t border-[var(--border-subtle)] pt-4 sm:grid-cols-3 sm:divide-x sm:divide-y-0 rtl:sm:divide-x-reverse">
            <div className="py-4 sm:pe-8">
              <p className="text-xs font-extrabold text-[var(--accent)]">
                {fa ? 'چت‌بات تخصصی چیست؟' : 'Why PIMXSTUDY?'}
              </p>
              <p className="mt-2 text-xs leading-relaxed text-[var(--text-secondary)]">
                {fa
                  ? 'مجهز به قواعد علمی دروس دانشگاهی، باکس رفع ابهام پیش از حل و تیم ۳‌مرحله‌ای راستی‌آزمایی.'
                  : 'Pre-loaded with university course rules, pre-solve clarification, and 3-role verification.'}
              </p>
            </div>
            <div className="py-4 sm:px-8">
              <p className="text-xs font-extrabold text-[var(--success)]">
                {fa ? 'سازگاری مدل با عکس و PDF' : 'Image and PDF compatibility'}
              </p>
              <p className="mt-2 text-xs leading-relaxed text-[var(--text-secondary)]">
                {fa
                  ? 'برای عکس دست‌نویس، مدلی با پشتیبانی تصویر انتخاب کن. PDF متنی با استخراج متن هم قابل استفاده است؛ برای PDF اسکن‌شده سازگاری مدل را بررسی کن.'
                  : 'Select an image-capable model for handwritten photos. Text-based PDFs extract cleanly; check native PDF support for scans.'}
              </p>
            </div>
            <div className="py-4 sm:ps-8">
              <p className="text-xs font-extrabold text-cyan-400">
                {fa ? 'ذخیرهٔ محلی کلید و تاریخچه' : 'Browser-local keys and history'}
              </p>
              <p className="mt-2 text-xs leading-relaxed text-[var(--text-secondary)]">
                {fa
                  ? 'کلیدها و تاریخچه فقط در IndexedDB مرورگر خودت ذخیره می‌شوند و هر زمان قابل بکاپ‌گیری JSON هستند.'
                  : 'Keys and chat history stay in your browser IndexedDB with instant JSON export/import.'}
              </p>
            </div>
          </ScrollReveal>
        </div>
      </section>

      {/* Borderless Interactive 15 Providers Matrix over GhostFibers */}
      <section className="relative overflow-hidden bg-[var(--bg-surface)] py-16 sm:py-20">
        <div className="pointer-events-none absolute inset-0 opacity-40">
          <GhostFibers
            glowColor={paletteConfig.primary}
            secondaryColor={paletteConfig.accent}
            layers={2}
            twist={1.1}
            threads={44}
            fiberStyle="lines"
            depthOfField={0.75}
            lightMode={!isDark}
            mouseInteraction={true}
          />
        </div>
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-[linear-gradient(to_bottom,var(--bg-surface)_0%,transparent_20%,transparent_80%,var(--bg-surface)_100%)]"
        />
        <div className="relative z-10 mx-auto w-full max-w-[1280px] px-5 sm:px-8">
          <ScrollReveal variant="splitStart" className="flex flex-col justify-between gap-5 lg:flex-row lg:items-end">
            <div>
              <TextAnimate
                as="h2"
                animation="slideUp"
                by="word"
                text={fa ? 'فهرست ۱۵ ارائه‌دهندهٔ داخلی آماده' : '15 Built-In API Endpoints'}
                className="text-2xl font-black text-[var(--text-primary)] sm:text-3xl"
              />
              <p className="mt-2 text-sm text-[var(--text-secondary)]">
                {fa ? 'نشانی هر سرویس را با یک کلیک کپی یا قابلیت تصویر/PDF آن را بررسی کن.' : 'Search by name, inspect Vision/PDF badges, or copy any normalized base URL.'}
              </p>
            </div>

            <div className="flex w-full flex-col gap-2.5 sm:max-w-md sm:flex-row sm:items-center">
              <div className="relative flex-1">
                <Search className="pointer-events-none absolute start-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--text-muted)]" />
                <input
                  type="search"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder={fa ? 'جستجو در نام یا نشانی…' : 'Search providers…'}
                  aria-label={fa ? 'جستجوی سرویس' : 'Search providers'}
                  className="min-h-[40px] w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)]/85 pe-4 ps-10 text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent)] focus:outline-none"
                />
              </div>
              <div className="w-full sm:w-[200px]">
                <SearchableCombobox
                  dir={fa ? 'rtl' : 'ltr'}
                  items={allProviders.map((p) => ({
                    value: p.id,
                    label: p.name,
                    hint: p.protocol,
                    icon: (
                      <ProviderLogo
                        providerId={p.id}
                        name={p.name}
                        size={16}
                        frameClassName="h-5 w-5 shrink-0 rounded-md"
                      />
                    ),
                  }))}
                  value=""
                  onValueChange={(id) => {
                    const hit = allProviders.find((p) => p.id === id);
                    if (hit) setQuery(hit.name);
                  }}
                  placeholder={fa ? 'پرش به سرویس…' : 'Jump to API…'}
                  searchPlaceholder={fa ? 'نام سرویس…' : 'Provider name…'}
                  emptyLabel={fa ? 'موردی یافت نشد' : 'No providers found'}
                  ariaLabel={fa ? 'انتخاب سریع ارائه‌دهنده' : 'Quick jump to provider'}
                />
              </div>
            </div>
          </ScrollReveal>

          <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border-subtle)] pb-4">
            <ToggleGroup
              value={[filter]}
              onValueChange={(vals) => {
                const next = vals[0] as FilterKind | undefined;
                if (next) setFilter(next);
              }}
            >
              {[
                ['all', fa ? `همه (${allProviders.length})` : `All (${allProviders.length})`],
                ['vision', fa ? 'پشتیبانی تصویر' : 'Vision'],
                ['pdf', fa ? 'پشتیبانی PDF' : 'Native PDF'],
                ['openai', 'OpenAI-Compatible'],
                ['local', 'Ollama Local'],
              ].map(([id, label]) => (
                <ToggleGroupItem key={id} value={id}>
                  {label}
                </ToggleGroupItem>
              ))}
            </ToggleGroup>
            {query && (
              <ShinyButton onClick={() => setQuery('')} className="px-3 py-1.5 text-xs">
                {fa ? 'پاک کردن فیلتر' : 'Reset search'}
              </ShinyButton>
            )}
          </div>

          {/* Sleek Borderless Directory Table / Rows */}
          <ScrollReveal variant="fadeUp" className="divide-y divide-[var(--border-subtle)] border-b border-[var(--border-subtle)]">
            {filteredProviders.map((provider, idx) => {
              const isCopied = copiedId === provider.id;
              return (
                <div
                  key={provider.id}
                  className="group flex flex-col justify-between gap-4 px-2 py-4 transition-colors hover:bg-[var(--bg-canvas)]/45 md:flex-row md:items-center"
                >
                  <div className="flex min-w-0 items-center gap-3.5 md:w-[36%]">
                    <span dir="ltr" className="w-6 shrink-0 font-mono text-[11px] font-bold text-[var(--text-muted)]">
                      {String(idx + 1).padStart(2, '0')}
                    </span>
                    <ProviderLogo
                      providerId={provider.id}
                      name={provider.name}
                      size={20}
                      frameClassName="h-9 w-9 shrink-0 rounded-full bg-[var(--bg-canvas)]"
                    />
                    <div className="min-w-0">
                      <h3 className="truncate text-sm font-extrabold text-[var(--text-primary)]">{provider.name}</h3>
                      <p dir="ltr" className="truncate font-mono text-[11px] font-semibold text-[var(--accent)]">
                        {provider.protocol}
                      </p>
                    </div>
                  </div>

                  <div className="flex shrink-0 items-center gap-2 md:w-[22%]">
                    {provider.supportsVisionDefault && (
                      <span className="inline-flex h-6 items-center gap-1 rounded-full bg-[var(--accent-soft)] px-2.5 text-[11px] font-semibold text-[var(--accent)]">
                        <Eye className="h-3 w-3" />
                        <span>{fa ? 'تصویر' : 'Vision'}</span>
                      </span>
                    )}
                    {provider.supportsPdfDefault && (
                      <span className="inline-flex h-6 items-center gap-1 rounded-full bg-[var(--success-soft)] px-2.5 text-[11px] font-semibold text-[var(--success)]">
                        <FileText className="h-3 w-3" />
                        <span>PDF</span>
                      </span>
                    )}
                  </div>

                  <div className="flex min-w-0 flex-1 items-center justify-between gap-3 md:justify-end">
                    <code dir="ltr" className="min-w-0 truncate font-mono-tabular text-xs text-[var(--text-secondary)]">
                      {provider.baseUrl}
                    </code>
                    <button
                      type="button"
                      onClick={() => void copyText(provider.id, provider.baseUrl)}
                      aria-label={`Copy ${provider.name}`}
                      className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-[var(--border-subtle)] text-[var(--text-muted)] transition-colors hover:border-[var(--accent)] hover:text-[var(--text-primary)]"
                    >
                      {isCopied ? <Check className="h-3.5 w-3.5 text-[var(--success)]" /> : <Copy className="h-3.5 w-3.5" />}
                    </button>
                  </div>
                </div>
              );
            })}
          </ScrollReveal>
        </div>
      </section>

      {/* Protocols + Ollama (Borderless) + Live 429 Failover Simulator (Card Section #1) */}
      <section className="relative bg-[var(--bg-canvas)] py-16 sm:py-24">
        <div className="mx-auto grid w-full max-w-[1280px] items-start gap-10 px-5 sm:px-8 lg:grid-cols-12">
          <ScrollReveal variant="splitStart" className="space-y-6 lg:col-span-6">
            <TextAnimate
              as="h2"
              animation="wavy"
              by="word"
              text={fa ? '۵ پروتکل اتصال و راه‌اندازی Ollama' : '5 Wire Protocols & Local Ollama'}
              className="text-2xl font-black text-[var(--text-primary)]"
            />
            <div className="flex flex-wrap gap-2" dir="ltr">
              {(Object.keys(PROTOCOL_SPECS) as ProviderProtocol[]).map((proto) => (
                <button
                  key={proto}
                  type="button"
                  onClick={() => setActiveProto(proto)}
                  className={`min-h-[34px] rounded-full px-3.5 text-xs font-bold transition-colors ${
                    activeProto === proto
                      ? 'bg-[var(--accent-cta)] text-[var(--accent-cta-fg)]'
                      : 'border border-[var(--border-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  {proto}
                </button>
              ))}
            </div>

            <div className="border-s-2 border-[var(--accent)] ps-5">
              <AnimatePresence mode="wait">
                <motion.div
                  key={activeProto}
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -6 }}
                  transition={{ duration: 0.2, ease: revealEase }}
                  className="space-y-2.5 text-xs"
                >
                  <div className="flex items-center gap-2 text-base font-extrabold text-[var(--text-primary)]">
                    <Server className="h-4 w-4 text-[var(--accent)]" />
                    <span>{fa ? protoMeta.titleFa : protoMeta.titleEn}</span>
                  </div>
                  <p dir="ltr" className="font-mono-tabular font-bold text-[var(--accent)]">{protoMeta.wire}</p>
                  <p className="text-[var(--text-secondary)]">{fa ? protoMeta.authFa : protoMeta.authEn}</p>
                  <p dir="ltr" className="break-all font-mono-tabular text-[var(--text-primary)]">
                    {protoMeta.sampleBase}
                  </p>
                </motion.div>
              </AnimatePresence>
            </div>

            {/* Borderless Ollama commands */}
            <div className="space-y-3 border-t border-[var(--border-subtle)] pt-6">
              <div className="flex items-center gap-2 text-sm font-extrabold text-[var(--text-primary)]">
                <Terminal className="h-4 w-4 text-[var(--success)]" />
                <span>{fa ? 'دستورات آماده برای Ollama محلی' : 'Copyable Local Ollama Commands'}</span>
              </div>
              <div className="divide-y divide-[var(--border-subtle)]/70">
                {OLLAMA_COMMANDS.map((item, idx) => (
                  <div key={idx} className="flex items-center justify-between gap-2 py-2.5 text-xs">
                    <div className="min-w-0">
                      <span className="block text-[11px] text-[var(--text-muted)]">{fa ? item.labelFa : item.labelEn}</span>
                      <code dir="ltr" className="block truncate font-mono-tabular text-[var(--success)]">{item.cmd}</code>
                    </div>
                    <button
                      type="button"
                      onClick={() => void copyText(`cmd-${idx}`, item.cmd)}
                      className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-[var(--border-subtle)] text-[var(--text-muted)] hover:border-[var(--accent)]"
                    >
                      {copiedId === `cmd-${idx}` ? <Check className="h-3.5 w-3.5 text-[var(--success)]" /> : <Copy className="h-3.5 w-3.5" />}
                    </button>
                  </div>
                ))}
              </div>
            </div>
          </ScrollReveal>

          {/* Card Section #1 (ONLY Card Section on /providers): Live Failover Simulator */}
          <ScrollReveal variant="tilt3d" className="flex flex-col gap-6 lg:col-span-6">
            <SculptedCard className="h-auto overflow-hidden border border-[var(--border-strong)] bg-[var(--bg-surface)]/95 shadow-2xl backdrop-blur-xl">
              {/* Crisp Animated Live Failover Pipeline Banner (replaces clipped wave matrix) */}
              <div className="border-b border-[var(--border-subtle)] bg-[var(--bg-canvas)]/95 p-5 sm:p-6">
                <div className="mb-3 flex items-center justify-between gap-2 text-[11px]">
                  <span dir="ltr" className="font-mono font-bold tracking-wider text-[var(--accent)]">
                    LIVE FAILOVER PIPELINE
                  </span>
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-[var(--bg-surface)] px-2.5 py-0.5 font-mono text-[10px] font-bold text-[var(--text-secondary)]">
                    <Zap className="h-3 w-3 text-[var(--accent)]" />
                    {failoverStep === 0
                      ? 'STATE: PRIMARY ACTIVE'
                      : failoverStep === 1
                        ? 'STATE: AUTO-ROTATING KEY'
                        : 'STATE: FALLBACK PROVIDER'}
                  </span>
                </div>

                <div className="relative flex flex-wrap items-center justify-between gap-2 sm:flex-nowrap" dir="ltr">
                  {[
                    {
                      id: 0,
                      label: 'Key #1',
                      sub: failoverStep === 0 ? '200 OK' : '429 Limit',
                      Icon: KeyRound,
                      tone: failoverStep === 0 ? 'emerald' : 'rose',
                    },
                    {
                      id: 1,
                      label: 'Auto-Rotate',
                      sub: failoverStep === 1 ? 'Switching' : failoverStep === 2 ? 'Cooldown' : 'Armed',
                      Icon: RefreshCw,
                      tone: failoverStep === 1 ? 'amber' : failoverStep === 2 ? 'rose' : 'muted',
                    },
                    {
                      id: 2,
                      label: 'Key #2 / Fallback',
                      sub: failoverStep === 1 ? 'Key 2 OK' : failoverStep === 2 ? 'Combo B OK' : 'Standby',
                      Icon: failoverStep === 2 ? Server : CheckCircle2,
                      tone: failoverStep >= 1 ? 'emerald' : 'muted',
                    },
                  ].map((node, idx) => {
                    const NIcon = node.Icon;
                    const colorClasses =
                      node.tone === 'emerald'
                        ? 'border-emerald-500/50 bg-emerald-500/12 text-emerald-400 shadow-[0_0_18px_rgba(16,185,129,0.2)]'
                        : node.tone === 'amber'
                          ? 'border-amber-500/50 bg-amber-500/12 text-amber-400 shadow-[0_0_18px_rgba(245,158,11,0.22)]'
                          : node.tone === 'rose'
                            ? 'border-rose-500/50 bg-rose-500/12 text-rose-400'
                            : 'border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-muted)]';

                    return (
                      <div key={node.id} className="flex flex-1 items-center gap-2">
                        <motion.div
                          layout
                          animate={{ scale: failoverStep === node.id ? 1.03 : 1 }}
                          className={`flex flex-1 items-center gap-2.5 rounded-2xl border px-3 py-2.5 transition-colors ${colorClasses}`}
                        >
                          <NIcon className={`h-4 w-4 shrink-0 ${failoverStep === 1 && idx === 1 ? 'animate-spin' : ''}`} />
                          <div className="min-w-0">
                            <p className="truncate text-[11px] font-extrabold">{node.label}</p>
                            <p className="truncate font-mono text-[10px] opacity-85">{node.sub}</p>
                          </div>
                        </motion.div>
                        {idx < 2 && (
                          <ArrowRight className="hidden h-3.5 w-3.5 shrink-0 text-[var(--text-muted)] sm:block" />
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="p-6">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <h3 className="text-lg font-extrabold text-[var(--text-primary)]">
                    {fa ? 'شبیه‌ساز چرخش کلید و Fallback' : 'Live Key Rotation & Fallback Simulator'}
                  </h3>
                  <ShinyButton
                    onClick={() => setFailoverStep((s) => ((s + 1) % 3) as 0 | 1 | 2)}
                    className="rounded-full px-4 py-2 text-xs"
                  >
                    <RefreshCw className="h-3.5 w-3.5 text-[var(--accent)]" />
                    <span>
                      {failoverStep === 2
                        ? fa
                          ? 'بازگشت به حالت عادی'
                          : 'Reset Pool'
                        : fa
                          ? 'تست خطای 429'
                          : 'Simulate 429'}
                    </span>
                  </ShinyButton>
                </div>

                {/* Well-spaced 3-Column RTL-aligned Status Cards */}
                <div className="mt-5 grid gap-3 sm:grid-cols-3">
                  <div
                    className={`rounded-2xl border p-3.5 text-start text-xs transition-colors ${
                      failoverStep === 0
                        ? 'border-emerald-500/40 bg-emerald-500/8 text-emerald-400'
                        : 'border-rose-500/40 bg-rose-500/8 text-rose-400'
                    }`}
                  >
                    <p className="font-extrabold">{fa ? 'کلید اول سرویس' : 'Key #1 Pool'}</p>
                    <p dir="ltr" className="mt-1.5 font-mono text-[11px]">
                      {failoverStep === 0 ? 'HTTP 200 · Active' : '429 Rate Limit'}
                    </p>
                  </div>

                  <div
                    className={`rounded-2xl border p-3.5 text-start text-xs transition-colors ${
                      failoverStep === 1
                        ? 'border-emerald-500/40 bg-emerald-500/8 text-emerald-400'
                        : failoverStep === 2
                          ? 'border-amber-500/35 bg-amber-500/8 text-amber-400'
                          : 'border-[var(--border-subtle)] bg-[var(--bg-canvas)]/70 text-[var(--text-secondary)]'
                    }`}
                  >
                    <p className="font-extrabold">{fa ? 'کلید دوم (چرخش)' : 'Key #2 (Rotated)'}</p>
                    <p dir="ltr" className="mt-1.5 font-mono text-[11px]">
                      {failoverStep === 1 ? 'Resumed · 200 OK' : failoverStep === 2 ? 'Cooldown Pool' : 'Standby Ready'}
                    </p>
                  </div>

                  <div
                    className={`rounded-2xl border p-3.5 text-start text-xs transition-colors ${
                      failoverStep === 2
                        ? 'border-emerald-500/40 bg-emerald-500/8 text-emerald-400'
                        : 'border-[var(--border-subtle)] bg-[var(--bg-canvas)]/70 text-[var(--text-secondary)]'
                    }`}
                  >
                    <p className="font-extrabold">{fa ? 'سرویس جایگزین' : 'Fallback Model'}</p>
                    <p dir="ltr" className="mt-1.5 font-mono text-[11px]">
                      {failoverStep === 2 ? 'Provider B Active' : 'Combo Step 2'}
                    </p>
                  </div>
                </div>
              </div>
            </SculptedCard>

            {/* Cleanly Contained Proxy & JSON Backup Security Callout */}
            <div className="rounded-2xl border border-[var(--success)]/35 bg-[var(--bg-surface)]/90 p-5 text-xs leading-[1.9] text-[var(--text-secondary)] shadow-md backdrop-blur-md">
              <div className="mb-2 flex items-center gap-2 text-sm font-extrabold text-[var(--text-primary)]">
                <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-[var(--success-soft)] text-[var(--success)]">
                  <ShieldCheck className="h-4 w-4" />
                </span>
                <span>{fa ? 'قوانین امنیتی پروکسی /api/proxy و بکاپ JSON' : 'Stateless /api/proxy & Safe JSON Backup'}</span>
              </div>
              <p>
                {fa
                  ? 'پروکسی داخلی تنها به میزبان‌های مجاز (PROXY_ALLOWED_HOSTS) با سقف ۲۴ درخواست در ۱۲۰ ثانیه و تایم‌اوت ۱۲۰ ثانیه متصل می‌شود و هرگز کلید ذخیره نمی‌کند. بکاپ JSON نیز اطلاعات محرمانهٔ URL و مقادیر هدرهای سفارشی را پاک‌سازی می‌کند.'
                  : 'Stateless /api/proxy enforces PROXY_ALLOWED_HOSTS allowlists (24 req / 120s, 120s timeout) with zero key persistence, and JSON backups automatically sanitize credentials and custom header secrets.'}
              </p>
            </div>
          </ScrollReveal>
        </div>
      </section>
    </SiteFrame>
  );
}
