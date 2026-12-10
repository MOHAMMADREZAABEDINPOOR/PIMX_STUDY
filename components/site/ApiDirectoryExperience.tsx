'use client';

import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  AlertCircle,
  Check,
  CheckCircle2,
  Coins,
  Copy,
  Cpu,
  ExternalLink,
  Eye,
  Globe,
  KeyRound,
  Pencil,
  Plus,
  Search,
  Server,
  ShieldCheck,
  Sparkles,
  Trash2,
  X,
  Zap,
} from 'lucide-react';
import { ChatLink, SiteFrame } from '@/components/SiteFrame';
import { ScrollProgressBar } from '@/components/landing/MotionPrimitives';
import { useSitePrefs } from './SiteContext';
import { accountPost, useAccount } from './AccountContext';
import { ScrollReveal, SculptedCard } from './ScrollMotion';
import CountUp from '@/components/react-bits/CountUp';
import PixelBlast from '@/components/react-bits/PixelBlast';
import { DotField } from '@/components/ui/dot-field';
import { BackgroundPaths } from '@/components/ui/background-paths';
import { TextAnimate } from '@/components/ui/text-animate';
import { RollingText } from '@/components/ui/rolling-text';
import { TextGenerateEffect } from '@/components/ui/text-generate-effect';
import { ApiSourcesHeroCenterpiece } from '@/components/ui/hero-centerpieces';
import { ProviderLogo } from '@/components/ProviderLogo';
import {
  SearchableCombobox,
  ToggleGroup,
  ToggleGroupItem,
} from '@/components/ui/animate-primitives';
import { ChromeButton, GlowButton, LiquidButton } from '@/components/ui/animated-buttons';
import { pushSiteNotification } from '@/components/ui/notification-stack';

export type DirectoryEntry = {
  id: string;
  name: string;
  url: string;
  description: string;
  free_models?: string;
  token_quota?: string;
};

type HubCategory = 'all' | 'free' | 'reasoning' | 'vision' | 'local' | 'openai';

interface CuratedApiSource {
  id: string;
  providerId: string;
  name: string;
  keyUrl: string;
  baseUrl: string;
  tierFa: string;
  tierEn: string;
  tierTone: 'free' | 'hybrid' | 'local';
  quotaFa: string;
  quotaEn: string;
  descFa: string;
  descEn: string;
  sampleModels: string[];
  categories: Exclude<HubCategory, 'all'>[];
  featured?: boolean;
}

const CURATED_API_SOURCES: CuratedApiSource[] = [
  {
    id: 'hub-coarena',
    providerId: 'openai-compatible',
    name: 'CoArena (بهترین)',
    keyUrl: 'https://coarena.ai/',
    baseUrl: 'https://coarena.ai/',
    tierFa: 'بهترین گزینه رایگان ⭐',
    tierEn: 'Best Free Pick ⭐',
    tierTone: 'free',
    quotaFa: 'دسترسی رایگان به مدل‌های قدرتمند بدون هزینه اشتراک',
    quotaEn: 'Free access to top-tier models with zero subscription cost',
    descFa: 'بهترین منبع API رایگان؛ دسترسی سریع و پایدار به مدل‌های جدید و قدرتمند برای حل تمرین، کدنویسی و تحقیق.',
    descEn: 'The #1 best free API source; fast, reliable access to frontier models for study, coding, and research.',
    sampleModels: ['ergo 1', 'gemini-3-8-flash', 'gpt-6-luna', 'deepseek-v4-1-flash-1017'],
    categories: ['free', 'reasoning', 'vision', 'openai'],
    featured: true,
  },
  {
    id: 'hub-gemini',
    providerId: 'google-gemini',
    name: 'Google AI Studio (Gemini)',
    keyUrl: 'https://aistudio.google.com/apikey',
    baseUrl: 'https://generativelanguage.googleapis.com/v1beta',
    tierFa: 'سهمیه رایگان سخاوتمندانه',
    tierEn: 'Generous Free Tier',
    tierTone: 'free',
    quotaFa: 'درخواست رایگان روزانه روی Gemini Flash و Gemini Thinking + تصویر و PDF بومی',
    quotaEn: 'Daily free quota on Gemini Flash & Thinking models with native image + PDF understanding',
    descFa: 'بهترین نقطهٔ شروع برای دروس دانشگاهی؛ پشتیبانی هم‌زمان از متن طولانی، عکس دست‌نویس و PDF جزوه.',
    descEn: 'Fastest start for coursework; supports native handwritten photos, long PDFs, and thinking budgets.',
    sampleModels: ['gemini-2.5-flash', 'gemini-2.5-pro'],
    categories: ['free', 'reasoning', 'vision'],
  },
  {
    id: 'hub-groq',
    providerId: 'groq',
    name: 'Groq Cloud',
    keyUrl: 'https://console.groq.com/keys',
    baseUrl: 'https://api.groq.com/openai/v1',
    tierFa: 'رایگان + فوق‌سریع',
    tierEn: 'Free Tier · Ultra-Fast',
    tierTone: 'free',
    quotaFa: 'RPM و توکن رایگان روزانه برای Llama و Qwen بدون نیاز به کارت بانکی',
    quotaEn: 'No-card free RPM/RPD developer tier for Llama, Qwen & reasoning builds',
    descFa: 'سرعت استنتاج لحظه‌ای برای حل تمرین‌های گام‌به‌گام و مرور سریع قبل از امتحان.',
    descEn: 'Instant streaming LPU inference ideal for rapid step-by-step drills and quizzes.',
    sampleModels: ['llama-3.3-70b-versatile', 'qwen/qwen3-32b'],
    categories: ['free', 'reasoning', 'vision', 'openai'],
  },
  {
    id: 'hub-openrouter',
    providerId: 'openrouter',
    name: 'OpenRouter',
    keyUrl: 'https://openrouter.ai/settings/keys',
    baseUrl: 'https://openrouter.ai/api/v1',
    tierFa: 'مدل‌های :free + تنوع بالا',
    tierEn: 'Free Models (:free) + Unified',
    tierTone: 'free',
    quotaFa: 'دسترسی یکپارچه به ده‌ها مدل رایگان (برچسب :free) و محاسبهٔ شفاف هزینه توکن',
    quotaEn: 'Unified endpoint with dozens of `:free` community models and automatic metadata import',
    descFa: 'با یک کلید به مدل‌های استدلالی، متنی و تصویری متعدد دسترسی بگیر و تعرفه را شفاف ببین.',
    descEn: 'One unified OpenAI-compatible key giving access to DeepSeek, Qwen, Llama, and free `:free` routes.',
    sampleModels: ['deepseek/deepseek-r1:free', 'meta-llama/llama-3.3-70b-instruct:free'],
    categories: ['free', 'reasoning', 'vision', 'openai'],
  },
  {
    id: 'hub-nvidia',
    providerId: 'nvidia-nim',
    name: 'NVIDIA NIM',
    keyUrl: 'https://build.nvidia.com/',
    baseUrl: 'https://integrate.api.nvidia.com/v1',
    tierFa: 'اعتبار رایگان توسعه‌دهنده',
    tierEn: 'Free Developer Credits',
    tierTone: 'free',
    quotaFa: 'اعتبار تست رایگان برای مدل‌های قدرتمند DeepSeek، Llama و Nemotron',
    quotaEn: 'Free API credits for Llama, Nemotron, Mistral, and DeepSeek reasoning endpoints',
    descFa: 'مناسب برای مسائل سنگین ترکیبیات و فیزیک وقتی به دقت بالاتر و زنجیره Fallback نیاز داری.',
    descEn: 'Great secondary pool endpoint for Fallback Combos and heavy university proof verification.',
    sampleModels: ['deepseek-ai/deepseek-r1', 'meta/llama-3.3-70b-instruct'],
    categories: ['free', 'reasoning', 'openai'],
  },
  {
    id: 'hub-cloudflare',
    providerId: 'cloudflare-ai',
    name: 'Cloudflare Workers AI',
    keyUrl: 'https://dash.cloudflare.com/profile/api-tokens',
    baseUrl: 'https://api.cloudflare.com/client/v4/accounts/{accountId}/ai/v1',
    tierFa: '۱۰٬۰۰۰ نرون رایگان روزانه',
    tierEn: '10,000 Neurons / Day Free',
    tierTone: 'free',
    quotaFa: 'سهمیهٔ رایگان روزانه برای اجرای مدل‌های باز روی شبکهٔ لبه کلادفلر',
    quotaEn: 'Daily free Neuron allowance across open-weight Llama, Qwen, and Gemma models',
    descFa: 'پایداری بالا روی شبکهٔ جهانی کلادفلر بدون نیاز به پرداخت ارزی برای شروع.',
    descEn: 'Globally distributed inference with generous daily free tier and Account ID routing.',
    sampleModels: ['@cf/meta/llama-3.3-70b-instruct-fp8-fast', '@cf/qwen/qwq-32b'],
    categories: ['free', 'reasoning', 'openai'],
  },
  {
    id: 'hub-mistral',
    providerId: 'mistral',
    name: 'Mistral La Plateforme',
    keyUrl: 'https://console.mistral.ai/api-keys',
    baseUrl: 'https://api.mistral.ai/v1',
    tierFa: 'پلن Experiment رایگان',
    tierEn: 'Free Experiment Tier',
    tierTone: 'free',
    quotaFa: 'کلید آزمایشی رایگان (پس از تأیید شماره/حساب) با پشتیبانی مدل‌های Vision و کد',
    quotaEn: 'Experiment free tier supporting Mistral Small/Large, Pixtral vision, and Codestral',
    descFa: 'دقیق در ریاضیات سمبولیک و خواندن تصاویر تمرین با پروتکل استاندارد OpenAI.',
    descEn: 'Strong symbolic reasoning and Pixtral vision accuracy over standard OpenAI wire protocol.',
    sampleModels: ['mistral-small-latest', 'pixtral-12b-2409'],
    categories: ['free', 'vision', 'openai'],
  },
  {
    id: 'hub-deepseek',
    providerId: 'deepseek',
    name: 'DeepSeek Platform',
    keyUrl: 'https://platform.deepseek.com/api_keys',
    baseUrl: 'https://api.deepseek.com/v1',
    tierFa: 'مدل استدلالی فوق‌به‌صرفه',
    tierEn: 'Reasoning · Ultra Low Cost',
    tierTone: 'hybrid',
    quotaFa: 'توکن استدلالی با هزینهٔ بسیار ناچیز و کش هوشمند برای جزوه‌های تکراری',
    quotaEn: 'DeepSeek R1 reasoning + automatic prompt context caching at ultra-low token cost',
    descFa: 'یکی از قوی‌ترین موتورهای استدلال صوری برای اثبات قضایا و مکانیک تحلیلی.',
    descEn: 'Purpose-built chain-of-thought reasoning models for formal proofs and physics derivations.',
    sampleModels: ['deepseek-reasoner', 'deepseek-chat'],
    categories: ['reasoning', 'openai'],
  },
  {
    id: 'hub-ollama',
    providerId: 'ollama',
    name: 'Ollama Cloud (ollama.com)',
    keyUrl: 'https://ollama.com/settings/keys',
    baseUrl: 'https://ollama.com/v1',
    tierFa: 'ابری با کلید API از سایت Ollama',
    tierEn: 'Cloud API · ollama.com',
    tierTone: 'free',
    quotaFa: 'دسترسی ابری به مدل‌های باز از طریق API Key رسمی وب‌سایت ollama.com',
    quotaEn: 'Cloud access to open models via official ollama.com API keys',
    descFa: 'اتصال مستقیم به سرور ابری وب‌سایت ollama.com با کلید API برای اجرای مدل‌های Qwen، DeepSeek و Llama.',
    descEn: 'Connect directly to ollama.com cloud endpoints with your API key for Qwen, DeepSeek, and Llama models.',
    sampleModels: ['qwen3:32b', 'deepseek-v3.1', 'llama3.3'],
    categories: ['free', 'reasoning', 'vision', 'openai'],
  },
];

const revealEase = [0.22, 1, 0.36, 1] as const;

export function ApiDirectoryExperience() {
  const { fa, isDark, paletteConfig } = useSitePrefs();
  const { account } = useAccount();
  const isAdmin = account?.role === 'admin';

  const [entries, setEntries] = useState<DirectoryEntry[] | null>(null);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState<HubCategory>('all');
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [showAdminForm, setShowAdminForm] = useState(false);
  const [editing, setEditing] = useState<DirectoryEntry | null>(null);
  const [busy, setBusy] = useState(false);

  const loadDirectory = useCallback(async (signal?: AbortSignal) => {
    try {
      const response = await fetch('/api/account/directory', {
        signal,
        cache: 'no-store',
      });
      if (!response.ok) throw new Error();
      const data = (await response.json()) as { entries: DirectoryEntry[] };
      setEntries(data.entries ?? []);
      setError('');
    } catch {
      if (!signal?.aborted) {
        setError(
          fa
            ? 'فهرست منابع API بارگیری نشد. صفحه را تازه کن.'
            : 'Could not load API directory. Please refresh.'
        );
      }
    }
  }, [fa]);

  useEffect(() => {
    const controller = new AbortController();
    void loadDirectory(controller.signal);
    return () => controller.abort();
  }, [loadDirectory]);

  const filteredCurated = useMemo(() => {
    const q = query.trim().toLowerCase();
    return CURATED_API_SOURCES.filter((item) => {
      if (category !== 'all' && !item.categories.includes(category)) return false;
      if (!q) return true;
      return (
        item.name.toLowerCase().includes(q) ||
        item.baseUrl.toLowerCase().includes(q) ||
        (fa ? item.descFa : item.descEn).toLowerCase().includes(q) ||
        (fa ? item.quotaFa : item.quotaEn).toLowerCase().includes(q) ||
        item.sampleModels.some((m) => m.toLowerCase().includes(q))
      );
    });
  }, [category, query, fa]);

  const copyToClipboard = async (id: string, value: string, label: string) => {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedKey(id);
      pushSiteNotification({
        title: fa ? `${label} کپی شد` : `Copied ${label}`,
        description: value,
        tone: 'success',
        durationMs: 2200,
      });
      window.setTimeout(() => setCopiedKey(null), 1800);
    } catch {
      // Ignore clipboard failure
    }
  };

  async function handleSaveEntry(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setBusy(true);
    setError('');
    setNotice('');
    const form = e.currentTarget;
    const raw = Object.fromEntries(new FormData(form));
    try {
      const res = await accountPost('admin', {
        operation: 'save-entry',
        id: editing?.id,
        name: raw.name,
        url: raw.url,
        free_models: raw.free_models,
        token_quota: raw.token_quota,
        description: raw.description,
      });
      const data = await res.json().catch(() => null);
      if (!res.ok) {
        throw new Error(data?.error || (fa ? 'ذخیره انجام نشد.' : 'Save failed.'));
      }
      setEntries(data.directory ?? []);
      setNotice(
        editing
          ? fa
            ? 'منبع API با موفقیت ویرایش شد.'
            : 'API source updated.'
          : fa
            ? 'منبع API جدید منتشر شد.'
            : 'New API source published.'
      );
      form.reset();
      setEditing(null);
      setShowAdminForm(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : fa ? 'خطا در ذخیره.' : 'Error saving.');
    } finally {
      setBusy(false);
    }
  }

  async function handleDeleteEntry(id: string) {
    setBusy(true);
    setError('');
    setNotice('');
    try {
      const res = await accountPost('admin', { operation: 'remove-entry', id });
      const data = await res.json().catch(() => null);
      if (!res.ok) {
        throw new Error(data?.error || (fa ? 'حذف انجام نشد.' : 'Delete failed.'));
      }
      setEntries(data.directory ?? []);
      setNotice(fa ? 'منبع API حذف شد.' : 'API source removed.');
    } catch (err) {
      setError(err instanceof Error ? err.message : fa ? 'خطا در حذف.' : 'Error deleting.');
    } finally {
      setBusy(false);
    }
  }

  const startEdit = (entry: DirectoryEntry) => {
    setEditing(entry);
    setShowAdminForm(true);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <SiteFrame active="/api-sources">
      <ScrollProgressBar />

      {/* Hero over DotField + Interactive PixelBlast */}
      <section className="relative overflow-hidden border-b border-[var(--border-subtle)] bg-[var(--bg-canvas)] py-14 sm:py-20">
        <DotField className="opacity-45" />
        <div className="pointer-events-none absolute inset-0">
          <PixelBlast
            variant="square"
            pixelSize={3}
            color={paletteConfig.primary}
            accentColor={paletteConfig.accent}
            patternScale={2}
            patternDensity={1}
            softness={0.6}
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
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_65%_45%,transparent_0%,var(--bg-canvas)_95%)] opacity-85"
        />

        <div className="relative z-10 mx-auto grid w-full max-w-[1280px] items-center gap-8 px-5 sm:px-8 lg:grid-cols-12">
          <div className="lg:col-span-7">
            <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-[var(--border-strong)] bg-[var(--bg-surface)]/80 px-3.5 py-1 text-xs font-bold text-[var(--accent)] backdrop-blur-md">
              <Sparkles className="h-3.5 w-3.5" />
              <RollingText text="FREE API DIRECTORY" />
            </div>

            <TextAnimate
              as="h1"
              animation="blurIn"
              by="word"
              text={
                fa
                  ? 'منابع API رایگان، مدل‌ها و سهمیه توکن'
                  : 'Free API Sources, Models & Token Quotas'
              }
              className="text-balance text-3xl font-black leading-[1.22] text-[var(--text-primary)] sm:text-5xl"
            />

            <TextGenerateEffect
              as="p"
              delay={0.08}
              stagger={0.02}
              words={
                fa
                  ? 'فهرست رسمی سایت‌هایی که می‌توانید از آن‌ها کلید API رایگان بگیرید؛ همراه با لیست مدل‌های رایگان، لینک مستقیم سایت و میزان توکن هدیه.'
                  : 'Curated directory of AI sites offering free API keys, listing free models, official site links, and token quotas.'
              }
              className="mt-4 max-w-2xl text-base leading-[1.9] text-[var(--text-secondary)] sm:text-lg"
            />

            <div className="mt-6 flex flex-wrap items-center gap-4">
              <div className="flex items-center gap-2.5 border-s-2 border-[var(--accent)] ps-3.5 py-1">
                <Globe className="h-4 w-4 text-[var(--accent)]" />
                <span className="text-xs text-[var(--text-secondary)]">
                  {fa ? 'منابع آماده و فعال:' : 'Curated & Active Sources:'}
                </span>
                <span className="font-mono text-sm font-bold text-[var(--text-primary)]">
                  <CountUp to={CURATED_API_SOURCES.length + (entries?.length ?? 0)} duration={1} />
                </span>
              </div>
              <GlowButton href="#api-quickstart" className="py-2.5 text-xs">
                <Zap className="h-3.5 w-3.5" />
                <span>{fa ? 'راه‌اندازی زیر ۶۰ ثانیه' : '60s Free Setup Guide'}</span>
              </GlowButton>

              {isAdmin && (
                <button
                  type="button"
                  onClick={() => {
                    setEditing(null);
                    setShowAdminForm((v) => !v);
                  }}
                  className="pimx-cta-primary"
                >
                  {showAdminForm ? <X className="h-4 w-4" /> : <Plus className="h-4 w-4" />}
                  <span>
                    {showAdminForm
                      ? fa
                        ? 'بستن فرم مدیریت'
                        : 'Close Admin Form'
                      : fa
                        ? 'افزودن منبع API جدید (ادمین)'
                        : 'Add API Source (Admin)'}
                  </span>
                </button>
              )}
            </div>
          </div>

          <div className="flex flex-col items-center justify-center lg:col-span-5">
            <ApiSourcesHeroCenterpiece fa={fa} />
          </div>
        </div>
      </section>

      {/* Main Content */}
      <section className="relative overflow-hidden">
        <BackgroundPaths className="opacity-35" />
        <div className="relative z-10 mx-auto max-w-[1280px] px-5 py-12 sm:px-8 sm:py-16">
          {/* Notifications */}
          <AnimatePresence>
            {(error || notice) && (
              <motion.div
                initial={{ opacity: 0, y: -8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                className={`mb-8 flex items-center gap-3 rounded-2xl border px-4 py-3 text-sm font-medium ${
                  error
                    ? 'border-rose-500/40 bg-rose-500/10 text-rose-400'
                    : 'border-emerald-500/40 bg-emerald-500/10 text-emerald-400'
                }`}
                role={error ? 'alert' : 'status'}
              >
                {error ? (
                  <AlertCircle className="h-4 w-4 shrink-0" />
                ) : (
                  <CheckCircle2 className="h-4 w-4 shrink-0" />
                )}
                <span>{error || notice}</span>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Admin Add / Edit Drawer */}
          <AnimatePresence>
            {isAdmin && showAdminForm && (
              <motion.div
                initial={{ opacity: 0, y: -14, scale: 0.98 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: -12, scale: 0.98 }}
                transition={{ duration: 0.25, ease: revealEase }}
                className="mb-10"
              >
                <SculptedCard className="p-6 sm:p-8">
                  <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center gap-2.5">
                      <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[var(--accent-soft)] text-[var(--accent)]">
                        <ShieldCheck className="h-5 w-5" />
                      </span>
                      <div>
                        <h2 className="text-lg font-extrabold text-[var(--text-primary)]">
                          {editing
                            ? fa
                              ? 'ویرایش منبع API'
                              : 'Edit API Source'
                            : fa
                              ? 'افزودن منبع API جدید'
                              : 'Add New API Source'}
                        </h2>
                        <p className="text-xs text-[var(--text-secondary)]">
                          {fa
                            ? 'مدل‌های رایگان، لینک سایت و میزان توکن هدیه را برای کاربران ثبت کنید.'
                            : 'Specify free models, official site link, and token quota.'}
                        </p>
                      </div>
                    </div>
                  </div>

                  <form
                    key={editing?.id ?? 'new'}
                    noValidate
                    onSubmit={handleSaveEntry}
                    className="grid gap-4 sm:grid-cols-2"
                  >
                    <label className="grid gap-1.5 text-xs font-semibold text-[var(--text-secondary)]">
                      <span>{fa ? 'نام سایت / سرویس' : 'Site / Provider Name'}</span>
                      <input
                        name="name"
                        defaultValue={editing?.name ?? ''}
                        placeholder="مثلاً: Google AI Studio / Groq / OpenRouter"
                        className="h-11 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3.5 text-sm text-[var(--text-primary)] outline-none transition focus:border-[var(--accent)]"
                      />
                    </label>

                    <label className="grid gap-1.5 text-xs font-semibold text-[var(--text-secondary)]">
                      <span>{fa ? 'لینک سایت (HTTPS)' : 'Website URL (HTTPS)'}</span>
                      <input
                        dir="ltr"
                        name="url"
                        type="text"
                        defaultValue={editing?.url ?? ''}
                        placeholder="https://aistudio.google.com"
                        className="h-11 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3.5 text-sm text-[var(--text-primary)] outline-none transition focus:border-[var(--accent)]"
                      />
                    </label>

                    <label className="grid gap-1.5 text-xs font-semibold text-[var(--text-secondary)]">
                      <span>
                        {fa
                          ? 'مدل‌های رایگان سایت (با کاما جدا کنید)'
                          : 'Free Models (comma separated)'}
                      </span>
                      <input
                        dir="ltr"
                        name="free_models"
                        defaultValue={editing?.free_models ?? ''}
                        placeholder="Gemini 2.5 Flash, Gemini 2.0 Flash, Gemma 3"
                        className="h-11 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3.5 text-sm text-[var(--text-primary)] outline-none transition focus:border-[var(--accent)]"
                      />
                    </label>

                    <label className="grid gap-1.5 text-xs font-semibold text-[var(--text-secondary)]">
                      <span>{fa ? 'میزان توکن / سهمیه رایگان' : 'Token Quota / Limits'}</span>
                      <input
                        name="token_quota"
                        defaultValue={editing?.token_quota ?? ''}
                        placeholder={
                          fa ? 'مثلاً: ۱ میلیون توکن در دقیقه / ۱۵۰۰ درخواست روزانه' : 'e.g. 1M TPM / 1500 RPD'
                        }
                        className="h-11 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3.5 text-sm text-[var(--text-primary)] outline-none transition focus:border-[var(--accent)]"
                      />
                    </label>

                    <label className="grid gap-1.5 text-xs font-semibold text-[var(--text-secondary)] sm:col-span-2">
                      <span>{fa ? 'توضیحات و نکات دریافت کلید' : 'Description & Notes'}</span>
                      <textarea
                        name="description"
                        rows={3}
                        maxLength={700}
                        defaultValue={editing?.description ?? ''}
                        required
                        placeholder={
                          fa
                            ? 'نحوه دریافت کلید API رایگان، محدودیت‌های منطقه‌ای یا نکات مهم...'
                            : 'How to get the free key, regional notes, etc...'
                        }
                        className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3.5 text-sm text-[var(--text-primary)] outline-none transition focus:border-[var(--accent)]"
                      />
                    </label>

                    <div className="flex flex-wrap items-center gap-3 sm:col-span-2">
                      <button type="submit" disabled={busy} className="pimx-cta-primary">
                        {busy
                          ? fa
                            ? 'در حال ذخیره…'
                            : 'Saving…'
                          : editing
                            ? fa
                              ? 'ذخیرهٔ تغییرات'
                              : 'Save Changes'
                            : fa
                              ? 'انتشار در صفحهٔ منابع'
                              : 'Publish Source'}
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setEditing(null);
                          setShowAdminForm(false);
                        }}
                        className="pimx-cta-secondary"
                      >
                        {fa ? 'انصراف' : 'Cancel'}
                      </button>
                    </div>
                  </form>
                </SculptedCard>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Developer Hub Filter Bar: Combobox + Search + Category Pills */}
          <div className="mb-8 space-y-4 rounded-3xl border border-[var(--border-strong)] bg-[var(--bg-surface)]/92 p-4 shadow-xl backdrop-blur-xl sm:p-5">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex flex-1 flex-col gap-2.5 sm:flex-row sm:items-center">
                <div className="relative flex-1">
                  <Search className="pointer-events-none absolute start-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--text-muted)]" />
                  <input
                    type="search"
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    placeholder={
                      fa
                        ? 'جست‌وجو در سرویس، نشانی API یا شناسه مدل…'
                        : 'Search providers, base URLs, or model IDs…'
                    }
                    className="h-10 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] pe-4 ps-10 text-xs text-[var(--text-primary)] outline-none transition focus:border-[var(--accent)]"
                  />
                </div>
                <div className="w-full sm:w-[230px]">
                  <SearchableCombobox
                    dir={fa ? 'rtl' : 'ltr'}
                    items={CURATED_API_SOURCES.map((s) => ({
                      value: s.id,
                      label: s.name,
                      hint: s.baseUrl,
                      icon: (
                        <ProviderLogo
                          providerId={s.providerId}
                          name={s.name}
                          size={16}
                          frameClassName="h-5 w-5 shrink-0 rounded-md"
                        />
                      ),
                    }))}
                    value=""
                    onValueChange={(id) => {
                      const hit = CURATED_API_SOURCES.find((s) => s.id === id);
                      if (hit) {
                        setCategory('all');
                        setQuery(hit.name);
                      }
                    }}
                    placeholder={fa ? 'انتخاب سریع ارائه‌دهنده…' : 'Jump to API source…'}
                    searchPlaceholder={fa ? 'نام سرویس…' : 'Type provider…'}
                    emptyLabel={fa ? 'یافت نشد' : 'No matches'}
                    ariaLabel={fa ? 'پرش سریع به سرویس API' : 'Quick jump to API source'}
                  />
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-3 text-xs">
                {query && (
                  <button
                    type="button"
                    onClick={() => {
                      setQuery('');
                      setCategory('all');
                    }}
                    className="cursor-pointer font-semibold text-[var(--accent)] hover:underline"
                  >
                    {fa ? 'پاک کردن فیلتر' : 'Reset filters'}
                  </button>
                )}
                <a href="/providers" className="font-semibold text-[var(--text-secondary)] hover:text-[var(--accent)]">
                  {fa ? 'پروتکل‌ها و شبیه‌ساز ۴۲۹ ←' : 'Protocols & 429 Simulator →'}
                </a>
              </div>
            </div>

            <div className="border-t border-[var(--border-subtle)] pt-3">
              <ToggleGroup
                value={[category]}
                onValueChange={(vals) => {
                  const next = vals[0] as HubCategory | undefined;
                  if (next) setCategory(next);
                }}
              >
                {(
                  [
                    ['all', fa ? 'همه منابع' : 'All Sources'],
                    ['free', fa ? 'دارای پلن رایگان' : 'Free Tier'],
                    ['reasoning', fa ? 'استدلال و تفکر' : 'Reasoning'],
                    ['vision', fa ? 'تصویر و Vision' : 'Vision'],
                    ['local', fa ? 'اجرای محلی Ollama' : 'Local / Ollama'],
                    ['openai', 'OpenAI-Compatible'],
                  ] as const
                ).map(([id, label]) => (
                  <ToggleGroupItem key={id} value={id}>
                    {label}
                  </ToggleGroupItem>
                ))}
              </ToggleGroup>
            </div>
          </div>

          {/* Curated Developer Hub Grid (Card Section #1 on /api & /api-sources) */}
          {filteredCurated.length === 0 ? (
            <div className="mb-10 border-y border-[var(--border-subtle)] py-12 text-center">
              <KeyRound className="mx-auto mb-3 h-9 w-9 text-[var(--accent)] opacity-80" />
              <h3 className="text-lg font-bold text-[var(--text-primary)]">
                {fa ? 'منبعی با این فیلتر پیدا نشد' : 'No matching API sources'}
              </h3>
              <p className="mt-2 text-sm text-[var(--text-secondary)]">
                {fa ? 'فیلتر دسته یا عبارت جست‌وجو را تغییر بده.' : 'Try clearing the category or search query.'}
              </p>
            </div>
          ) : (
            <div className="mb-12 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
              {filteredCurated.map((source, idx) => {
                const badgeClass =
                  source.tierTone === 'free'
                    ? 'border-emerald-500/35 bg-emerald-500/12 text-emerald-400'
                    : source.tierTone === 'local'
                      ? 'border-cyan-500/35 bg-cyan-500/12 text-cyan-400'
                      : 'border-amber-500/35 bg-amber-500/12 text-amber-400';

                return (
                  <SculptedCard
                    key={source.id}
                    delay={Math.min(idx * 0.035, 0.2)}
                    className={`flex h-full flex-col justify-between p-5 backdrop-blur-xl transition-colors sm:p-6 ${
                      source.featured
                        ? 'border-2 border-[var(--accent)] bg-[var(--bg-surface)] shadow-[0_0_32px_-10px_var(--accent)]'
                        : 'border border-[var(--border-strong)] bg-[var(--bg-surface)]/92 hover:border-[var(--accent)]/70'
                    }`}
                  >
                    <div>
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex min-w-0 items-center gap-3">
                          <ProviderLogo
                            providerId={source.providerId}
                            name={source.name}
                            size={22}
                            frameClassName="h-11 w-11 shrink-0 rounded-2xl border border-[var(--border-strong)] bg-[var(--bg-canvas)]"
                          />
                          <div className="min-w-0">
                            <h3 className="truncate text-base font-extrabold text-[var(--text-primary)]">
                              {source.name}
                            </h3>
                            <span
                              className={`mt-1 inline-flex rounded-full border px-2.5 py-0.5 text-[10px] font-bold ${badgeClass}`}
                            >
                              {fa ? source.tierFa : source.tierEn}
                            </span>
                          </div>
                        </div>

                        <div className="flex shrink-0 items-center gap-1">
                          {source.categories.includes('vision') && (
                            <span
                              title={fa ? 'پشتیبانی تصویر' : 'Vision'}
                              className="flex h-7 w-7 items-center justify-center rounded-lg bg-[var(--accent-soft)] text-[var(--accent)]"
                            >
                              <Eye className="h-3.5 w-3.5" />
                            </span>
                          )}
                          {source.categories.includes('local') && (
                            <span
                              title={fa ? 'محلی و آفلاین' : 'Local Offline'}
                              className="flex h-7 w-7 items-center justify-center rounded-lg bg-cyan-500/15 text-cyan-400"
                            >
                              <Server className="h-3.5 w-3.5" />
                            </span>
                          )}
                        </div>
                      </div>

                      <p className="mt-4 text-xs leading-[1.85] text-[var(--text-secondary)]">
                        {fa ? source.descFa : source.descEn}
                      </p>

                      {/* Quota Callout */}
                      <div className="mt-3.5 flex items-start gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)]/75 px-3 py-2 text-[11px] leading-relaxed text-[var(--text-primary)]">
                        <Coins className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[var(--accent)]" />
                        <span>{fa ? source.quotaFa : source.quotaEn}</span>
                      </div>

                      {/* One-Click Copyable Base URL */}
                      <div className="mt-3.5">
                        <span className="mb-1 block text-[10px] font-bold text-[var(--text-muted)]">
                          {fa ? 'نشانی پایه API (کلیک برای کپی):' : 'Base Endpoint URL (click to copy):'}
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            void copyToClipboard(`url-${source.id}`, source.baseUrl, 'Base URL')
                          }
                          className="flex w-full cursor-pointer items-center justify-between gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-start transition-colors hover:border-[var(--accent)]"
                        >
                          <code dir="ltr" className="min-w-0 flex-1 truncate font-mono text-[11px] text-[var(--text-primary)]">
                            {source.baseUrl}
                          </code>
                          {copiedKey === `url-${source.id}` ? (
                            <Check className="h-3.5 w-3.5 shrink-0 text-emerald-400" />
                          ) : (
                            <Copy className="h-3.5 w-3.5 shrink-0 text-[var(--text-muted)]" />
                          )}
                        </button>
                      </div>

                      {/* Click-to-Copy Sample Model IDs */}
                      <div className="mt-3.5">
                        <div className="mb-1.5 flex items-center gap-1.5 text-[10px] font-bold text-[var(--text-muted)]">
                          <Cpu className="h-3 w-3 text-[var(--accent)]" />
                          <span>{fa ? 'نمونه شناسه مدل (کلیک برای کپی):' : 'Sample Model IDs (click to copy):'}</span>
                        </div>
                        <div className="flex flex-wrap gap-1.5" dir="ltr">
                          {source.sampleModels.map((modelId) => {
                            const chipKey = `m-${source.id}-${modelId}`;
                            const copied = copiedKey === chipKey;
                            return (
                              <button
                                key={modelId}
                                type="button"
                                onClick={() =>
                                  void copyToClipboard(chipKey, modelId, modelId)
                                }
                                className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2 py-1 font-mono text-[11px] font-medium text-[var(--text-primary)] transition-colors hover:border-[var(--accent)] hover:text-[var(--accent)]"
                              >
                                <span>{modelId}</span>
                                {copied ? (
                                  <Check className="h-3 w-3 text-emerald-400" />
                                ) : (
                                  <Copy className="h-2.5 w-2.5 opacity-60" />
                                )}
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    </div>

                    <div className="mt-5 border-t border-[var(--border-subtle)] pt-4">
                      <a
                        href={source.keyUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="w-full no-underline"
                      >
                        <LiquidButton className="w-full justify-center rounded-xl py-2.5 text-xs">
                          <span>
                            {source.tierTone === 'local'
                              ? fa
                                ? 'دانلود Ollama محلی'
                                : 'Download Local Ollama'
                              : fa
                                ? 'دریافت کلید API رایگان'
                                : 'Get Free API Key'}
                          </span>
                          <ExternalLink className="h-3.5 w-3.5 shrink-0" />
                        </LiquidButton>
                      </a>
                    </div>
                  </SculptedCard>
                );
              })}
            </div>
          )}

          {/* Optional Admin-Published Custom Directory Entries (Borderless Editorial List) */}
          {entries && entries.length > 0 && (
            <div className="mb-12 rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-surface)]/85 p-6 backdrop-blur-md">
              <div className="mb-4 flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-subtle)] pb-3">
                <h2 className="text-base font-extrabold text-[var(--text-primary)]">
                  {fa ? 'منابع اختصاصی ثبت‌شده توسط ادمین' : 'Admin-Published API Directory'}
                </h2>
                <span className="font-mono text-xs text-[var(--accent)]">{entries.length} entries</span>
              </div>
              <div className="divide-y divide-[var(--border-subtle)]">
                {entries
                  .filter((entry) => {
                    const q = query.trim().toLowerCase();
                    if (!q) return true;
                    return (
                      entry.name.toLowerCase().includes(q) ||
                      entry.description.toLowerCase().includes(q) ||
                      (entry.free_models ?? '').toLowerCase().includes(q)
                    );
                  })
                  .map((entry) => (
                    <div
                      key={entry.id}
                      className="flex flex-col justify-between gap-4 py-4 sm:flex-row sm:items-center"
                    >
                      <div className="min-w-0 space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <h3 className="text-sm font-extrabold text-[var(--text-primary)]">{entry.name}</h3>
                          {entry.token_quota && (
                            <span className="rounded-full bg-[var(--accent-soft)] px-2.5 py-0.5 text-[11px] font-bold text-[var(--accent)]">
                              {entry.token_quota}
                            </span>
                          )}
                        </div>
                        <p className="text-xs leading-relaxed text-[var(--text-secondary)]">
                          {entry.description}
                        </p>
                      </div>

                      <div className="flex shrink-0 items-center gap-2">
                        {isAdmin && (
                          <>
                            <button
                              type="button"
                              onClick={() => startEdit(entry)}
                              disabled={busy}
                              aria-label={fa ? 'ویرایش' : 'Edit'}
                              className="flex h-8 w-8 items-center justify-center rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-[var(--text-secondary)] hover:border-[var(--accent)] hover:text-[var(--accent)]"
                            >
                              <Pencil className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => void handleDeleteEntry(entry.id)}
                              disabled={busy}
                              aria-label={fa ? 'حذف' : 'Delete'}
                              className="flex h-8 w-8 items-center justify-center rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-[var(--text-secondary)] hover:border-rose-500/60 hover:text-rose-400"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </>
                        )}
                        <ChromeButton
                          href={entry.url}
                          onClick={(e) => {
                            e.preventDefault();
                            window.open(entry.url, '_blank', 'noopener,noreferrer');
                          }}
                          className="px-4 py-2 text-xs"
                        >
                          <span>{fa ? 'دریافت کلید' : 'Get Key'}</span>
                          <ExternalLink className="h-3.5 w-3.5" />
                        </ChromeButton>
                      </div>
                    </div>
                  ))}
              </div>
            </div>
          )}

          {/* Borderless Connected 3-Step Under-60s Onboarding Pipeline */}
          <ScrollReveal
            variant="clipMask"
            className="mt-10 border-t border-[var(--border-subtle)] pt-10"
          >
            <div id="api-quickstart" className="mb-6 flex flex-col justify-between gap-2 sm:flex-row sm:items-end">
              <div>
                <span className="font-mono text-[11px] font-bold uppercase tracking-wider text-[var(--accent)]" dir="ltr">
                  QUICKSTART · &lt; 60 SECONDS
                </span>
                <h2 className="mt-1 text-xl font-black text-[var(--text-primary)] sm:text-2xl">
                  {fa ? 'چطور زیر ۶۰ ثانیه با کلید رایگان چت را شروع کنیم؟' : 'Start Chatting with a Free API Key in Under 60 Seconds'}
                </h2>
              </div>
            </div>
            <div className="grid divide-y divide-[var(--border-subtle)] md:grid-cols-3 md:divide-x md:divide-y-0 rtl:md:divide-x-reverse">
              <div className="py-5 md:pe-8">
                <span dir="ltr" className="font-mono text-2xl font-black text-[var(--accent)]/60">
                  01
                </span>
                <h3 className="mt-2 text-base font-extrabold text-[var(--text-primary)]">
                  {fa ? 'دریافت کلید رایگان' : 'Get Your Free Key'}
                </h3>
                <p className="mt-2 text-xs leading-relaxed text-[var(--text-secondary)]">
                  {fa
                    ? 'از لینک رسمی یکی از سرویس‌های بالا وارد شوید، حساب بسازید و کلید API رایگان خود را ایجاد کنید.'
                    : 'Open any official provider above, sign up, and generate your free API key.'}
                </p>
              </div>

              <div className="py-5 md:px-8">
                <span dir="ltr" className="font-mono text-2xl font-black text-[var(--success)]/60">
                  02
                </span>
                <h3 className="mt-2 text-base font-extrabold text-[var(--text-primary)]">
                  {fa ? 'افزودن چند کلید در تنظیمات چت' : 'Add Multi-Key Pools in Chat'}
                </h3>
                <p className="mt-2 text-xs leading-relaxed text-[var(--text-secondary)]">
                  {fa
                    ? 'در فضای چت، تنظیمات > سرویس‌ها را باز کنید. می‌توانید چند کلید هم‌زمان وارد کنید تا در صورت رسیدن به سقف (۴۲۹) خودکار به کلید بعدی سوئیچ شود.'
                    : 'Open Settings > Providers in chat and paste one or more keys for automatic 429 rotation.'}
                </p>
              </div>

              <div className="flex flex-col justify-between py-5 md:ps-8">
                <div>
                  <span dir="ltr" className="font-mono text-2xl font-black text-[var(--accent)]/60">
                    03
                  </span>
                  <h3 className="mt-2 text-base font-extrabold text-[var(--text-primary)]">
                    {fa ? 'شروع مطالعه هوشمند' : 'Start Smart Studying'}
                  </h3>
                  <p className="mt-2 text-xs leading-relaxed text-[var(--text-secondary)]">
                    {fa
                      ? 'کلیدهای شما فقط در مرورگر خودتان ذخیره می‌شوند و با ۹ حالت مطالعه کار می‌کنند.'
                      : 'Your keys stay locally in your browser and power all 9 study modes.'}
                  </p>
                </div>
                <div className="mt-4">
                  <ChatLink />
                </div>
              </div>
            </div>
          </ScrollReveal>

          {/* Borderless Token Quotas & 429 Prevention Breakdown */}
          <ScrollReveal variant="blurFocus" className="mt-14 border-y border-[var(--border-subtle)] py-10">
            <TextAnimate
              as="h2"
              animation="slideUp"
              by="word"
              text={
                fa
                  ? 'آشنایی با مفهوم سهمیه توکن (TPM / RPD / RPM) و مدیریت خطای ۴۲۹'
                  : 'Understanding Free Token Quotas (TPM / RPD / RPM) & Preventing 429 Errors'
              }
              className="text-lg font-black text-[var(--text-primary)] sm:text-2xl"
            />
            <div className="mt-6 grid gap-6 text-xs leading-[1.95] text-[var(--text-secondary)] sm:grid-cols-3 sm:text-sm">
              <div className="border-s-2 border-[var(--accent)] ps-4">
                <p className="font-mono font-extrabold text-[var(--accent)]" dir="ltr">RPM / RPD</p>
                <p className="mt-1.5">
                  {fa
                    ? 'تعداد درخواست مجاز در دقیقه (RPM) و در روز (RPD). اگر با ارور ۴۲۹ روبه‌رو شدید، یک دقیقه صبر کنید یا از زنجیره Fallback چت استفاده کنید.'
                    : 'Requests Per Minute and Requests Per Day. If you hit HTTP 429, pause briefly or let Chat Fallback Combos switch automatically.'}
                </p>
              </div>
              <div className="border-s-2 border-[var(--success)] ps-4">
                <p className="font-mono font-extrabold text-[var(--success)]" dir="ltr">TPM & Context</p>
                <p className="mt-1.5">
                  {fa
                    ? 'تعداد توکن در دقیقه (TPM) نشان می‌دهد چه حجم جزوه PDF یا پیام را می‌توانید هم‌زمان بفرستید. در فایل‌های بزرگ خلاصه‌سازی تدریجی بهتر عمل می‌کند.'
                    : 'Tokens Per Minute controls how much PDF context and chat history fits in a single request window.'}
                </p>
              </div>
              <div className="border-s-2 border-cyan-400 ps-4">
                <p className="font-extrabold text-cyan-400">
                  {fa ? 'چند کلید + Fallback Combo' : 'Key Pool + Fallback Combos'}
                </p>
                <p className="mt-1.5">
                  {fa
                    ? 'در PIMXSTUDY می‌توانید یک ترکیب جایگزین بسازید تا اگر مدل اول پاسخ نداد، فوراً درخواست به مدل رایگان دوم (مثلاً Groq یا Gemini) منتقل شود.'
                    : 'Build ordered fallback chains in PIMXSTUDY so rate-limited calls fail over instantaneously to your backup free provider.'}
                </p>
              </div>
            </div>
          </ScrollReveal>
        </div>
      </section>
    </SiteFrame>
  );
}
