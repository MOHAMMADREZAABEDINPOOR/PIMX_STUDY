'use client';

import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  Activity,
  AlertCircle,
  Ban,
  CheckCircle2,
  Clock,
  Coins,
  Cpu,
  Edit3,
  Globe,
  KeyRound,
  Laptop,
  Monitor,
  Plus,
  Search,
  Server,
  ShieldAlert,
  ShieldCheck,
  Smartphone,
  Tablet,
  Trash2,
  Users,
  X,
} from 'lucide-react';
import { SiteFrame } from '@/components/SiteFrame';
import { ScrollProgressBar } from '@/components/landing/MotionPrimitives';
import { ProviderLogo } from '@/components/ProviderLogo';
import { AdminManagedProviderGrid } from './AdminManagedProviderGrid';
import { useSitePrefs } from './SiteContext';
import { accountPost, useAccount } from './AccountContext';
import { GlowButton, LiquidButton } from '@/components/ui/animated-buttons';
import { AnimatedSelect } from '@/components/ui/AnimatedSelect';

type ProviderBreakdown = {
  provider_id: string;
  provider_name: string;
  input_tokens: number;
  output_tokens: number;
  reasoning_tokens: number;
  total_tokens: number;
  requests: number;
};

type Member = {
  id: string;
  email: string;
  username?: string;
  role: 'admin' | 'user';
  plan: 'free' | 'plus';
  blocked: number;
  created: number;
  last_login: number | null;
  last_seen?: number | null;
  active_seconds: number;
  device: string | null;
  device_type?: string | null;
  device_os?: string | null;
  device_browser?: string | null;
  region: string | null;
  tokens: number | null;
  input_tokens?: number | null;
  output_tokens?: number | null;
  reasoning_tokens?: number | null;
  measured: number | null;
  unmeasured: number | null;
  topProviders?: ProviderBreakdown[];
};

type Assignment = { id: string; uid: string; name: string; endpoint: string; model: string };
type Entry = { id: string; name: string; url: string; description: string; free_models?: string; token_quota?: string };
type AdminData = { users: Member[]; directory: Entry[]; providers: Assignment[] };

type FilterMode = 'all' | 'desktop' | 'mobile' | 'tablet' | 'admin' | 'plus' | 'blocked';
type SortMode = 'tokens' | 'time' | 'seen' | 'created';

function formatActiveDuration(totalSeconds: number, fa: boolean): string {
  const secs = Math.max(0, Math.floor(totalSeconds || 0));
  const hrs = Math.floor(secs / 3600);
  const mins = Math.floor((secs % 3600) / 60);
  if (hrs > 0) return fa ? `${hrs.toLocaleString('fa-IR')} ساعت و ${mins.toLocaleString('fa-IR')} دقیقه` : `${hrs}h ${mins}m`;
  if (mins > 0) return fa ? `${mins.toLocaleString('fa-IR')} دقیقه` : `${mins}m`;
  return fa ? `${secs.toLocaleString('fa-IR')} ثانیه` : `${secs}s`;
}

function formatCompactTokens(n: number | null | undefined, fa: boolean): string {
  const val = n ?? 0;
  if (val >= 1_000_000) return `${(val / 1_000_000).toFixed(2)}M`;
  if (val >= 1_000) return `${(val / 1_000).toFixed(1)}k`;
  return val.toLocaleString(fa ? 'fa-IR' : 'en-US');
}

function DeviceIcon({ type }: { type?: string | null }) {
  if (type === 'Mobile') return <Smartphone className="h-4 w-4 text-sky-400" />;
  if (type === 'Tablet') return <Tablet className="h-4 w-4 text-violet-400" />;
  return <Monitor className="h-4 w-4 text-emerald-400" />;
}

function formatTimestamp(ts: number | null | undefined, fa: boolean): string {
  if (!ts || ts <= 0) return fa ? 'ثبت نشده' : 'Never';
  const diffMin = Math.floor((Date.now() - ts) / 60_000);
  if (diffMin < 2) return fa ? 'هم‌اکنون آنلاین' : 'Active now';
  if (diffMin < 60) return fa ? `${diffMin.toLocaleString('fa-IR')} دقیقه پیش` : `${diffMin}m ago`;
  return new Date(ts).toLocaleString(fa ? 'fa-IR' : 'en-US', {
    dateStyle: 'short',
    timeStyle: 'short',
  });
}

function fields(event: FormEvent<HTMLFormElement>) {
  event.preventDefault();
  return Object.fromEntries(new FormData(event.currentTarget));
}

async function adminSubmit<T>(action: string, payload: Record<string, unknown>): Promise<T> {
  const response = await accountPost(action, payload);
  const result = await response.json().catch(() => null);
  if (!result) throw new Error('پاسخ سرور خوانده نشد.');
  if (!response.ok) throw new Error(result.error || 'درخواست انجام نشد.');
  return result as T;
}

export function AdminExperience() {
  const { fa } = useSitePrefs();
  const { account, checking } = useAccount();
  const isAdmin = account?.role === 'admin';

  const [data, setData] = useState<AdminData | null>(null);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);

  const [query, setQuery] = useState('');
  const [filterMode, setFilterMode] = useState<FilterMode>('all');
  const [sortMode, setSortMode] = useState<SortMode>('seen');
  const [selectedUserId, setSelectedUserId] = useState<string | null>(null);
  const [editingEntry, setEditingEntry] = useState<Entry | undefined>(undefined);
  const [confirmDialog, setConfirmDialog] = useState<{ operation: string; id: string; title: string } | undefined>(undefined);
  const [nowTs, setNowTs] = useState<number>(0);

  useEffect(() => {
    const t = window.setTimeout(() => setNowTs(Date.now()), 0);
    const id = window.setInterval(() => setNowTs(Date.now()), 60_000);
    return () => {
      window.clearTimeout(t);
      window.clearInterval(id);
    };
  }, []);

  useEffect(() => {
    if (!isAdmin) return;
    const ctrl = new AbortController();
    fetch('/api/account/admin', { signal: ctrl.signal, cache: 'no-store' })
      .then(async (res) => {
        if (!res.ok) throw new Error(fa ? 'بارگیری پنل مدیریت ممکن نشد.' : 'Failed to load admin dashboard.');
        setData(await res.json());
        setNowTs(Date.now());
      })
      .catch((err) => {
        if (!ctrl.signal.aborted) setError(err instanceof Error ? err.message : 'Error');
      });
    return () => ctrl.abort();
  }, [isAdmin, fa]);

  async function mutate(operation: string, values: Record<string, unknown>) {
    setBusy(true);
    setError('');
    setMessage('');
    try {
      const next = await adminSubmit<AdminData>('admin', { ...values, operation });
      setData(next);
      setNowTs(Date.now());
      setMessage(fa ? 'تغییرات با موفقیت ثبت شد.' : 'Changes saved successfully.');
      return true;
    } catch (err) {
      setError(err instanceof Error ? err.message : fa ? 'خطا در ثبت تغییرات.' : 'Mutation failed.');
      return false;
    } finally {
      setBusy(false);
    }
  }

  const kpis = useMemo(() => {
    const users = data?.users ?? [];
    const totalTokens = users.reduce((sum, u) => sum + (u.tokens ?? 0), 0);
    const totalActiveSeconds = users.reduce((sum, u) => sum + (u.active_seconds ?? 0), 0);
    const recentlyActive = nowTs > 0 ? users.filter((u) => ((u.last_seen || u.last_login || 0) > nowTs - 15 * 60_000)).length : 0;
    return {
      totalUsers: users.length,
      totalTokens,
      totalActiveSeconds,
      recentlyActive,
      managedCount: data?.providers.length ?? 0,
    };
  }, [data, nowTs]);

  const filteredUsers = useMemo(() => {
    const users = data?.users ?? [];
    const q = query.trim().toLowerCase();

    return users
      .filter((u) => {
        if (q) {
          const hay = `${u.email} ${u.username || ''} ${u.device || ''} ${u.device_os || ''} ${u.device_browser || ''}`.toLowerCase();
          if (!hay.includes(q)) return false;
        }
        if (filterMode === 'desktop') return (u.device_type || 'Desktop') === 'Desktop';
        if (filterMode === 'mobile') return u.device_type === 'Mobile';
        if (filterMode === 'tablet') return u.device_type === 'Tablet';
        if (filterMode === 'admin') return u.role === 'admin';
        if (filterMode === 'plus') return u.plan === 'plus';
        if (filterMode === 'blocked') return Boolean(u.blocked);
        return true;
      })
      .sort((a, b) => {
        if (sortMode === 'tokens') return (b.tokens ?? 0) - (a.tokens ?? 0);
        if (sortMode === 'time') return (b.active_seconds ?? 0) - (a.active_seconds ?? 0);
        if (sortMode === 'seen') return (b.last_seen || b.last_login || 0) - (a.last_seen || a.last_login || 0);
        return (b.created ?? 0) - (a.created ?? 0);
      });
  }, [data?.users, query, filterMode, sortMode]);

  const selectedUser = useMemo(
    () => data?.users.find((u) => u.id === selectedUserId) ?? null,
    [data?.users, selectedUserId]
  );

  return (
    <SiteFrame active="/admin" sticky={false}>
      <ScrollProgressBar />

      <section className="mx-auto max-w-[1360px] px-4 py-10 sm:px-8 sm:py-14">
        {/* Header */}
        <div className="mb-8 flex flex-wrap items-center justify-between gap-4 border-b border-[var(--border-subtle)] pb-6">
          <div>
            <div className="mb-2 inline-flex items-center gap-2 rounded-full border border-[var(--accent)]/35 bg-[var(--accent-soft)] px-3 py-1 text-xs font-bold text-[var(--accent)]">
              <ShieldCheck className="h-3.5 w-3.5" />
              <span>{fa ? 'پنل جامع مدیریت و تله‌متری زنده' : 'Admin Telemetry & Management Console'}</span>
            </div>
            <h1 className="text-2xl font-black text-[var(--text-primary)] sm:text-4xl">
              {fa ? 'داشبورد مدیریت PIMXSTUDY' : 'PIMXSTUDY Admin Dashboard'}
            </h1>
            <p className="mt-1.5 text-sm text-[var(--text-secondary)]">
              {fa
                ? 'پایش مصرف توکن کاربران، اطلاعات دقیق دستگاه، زمان حضور فعال در سایت و مدیریت سرویس‌های متصل.'
                : 'Monitor live token usage per user, parsed device telemetry, active time spent, and assigned providers.'}
            </p>
          </div>

          <div className="flex flex-wrap gap-2.5">
            <LiquidButton href="/chat?settings=personalize" className="min-h-10 rounded-xl px-4 text-xs">
              <span>{fa ? 'بازگشت به شخصی‌سازی' : 'Back to Personalize'}</span>
            </LiquidButton>
            <GlowButton href="/api-sources" className="min-h-10 rounded-xl px-4 text-xs">
              <KeyRound className="h-3.5 w-3.5" />
              <span>{fa ? 'صفحه عمومی API' : 'Public API Hub'}</span>
            </GlowButton>
          </div>
        </div>

        {/* Notifications */}
        <AnimatePresence>
          {(error || message) && (
            <motion.div
              initial={{ opacity: 0, y: -8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              role={error ? 'alert' : 'status'}
              className={`mb-6 flex items-center gap-2.5 rounded-2xl border px-4 py-3 text-sm font-medium ${
                error
                  ? 'border-rose-500/40 bg-rose-500/10 text-rose-400'
                  : 'border-emerald-500/40 bg-emerald-500/10 text-emerald-400'
              }`}
            >
              {error ? <AlertCircle className="h-4 w-4 shrink-0" /> : <CheckCircle2 className="h-4 w-4 shrink-0" />}
              <span>{error || message}</span>
            </motion.div>
          )}
        </AnimatePresence>

        {checking ? (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {[1, 2, 3, 4].map((n) => (
              <div key={n} className="h-28 animate-pulse rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-surface)]/70" />
            ))}
          </div>
        ) : !isAdmin ? (
          <div className="mx-auto max-w-lg rounded-3xl border border-[var(--border-strong)] bg-[var(--bg-surface)] p-8 text-center">
            <ShieldAlert className="mx-auto mb-3 h-10 w-10 text-amber-400" />
            <h2 className="text-lg font-extrabold text-[var(--text-primary)]">
              {fa ? 'دسترسی مدیر سیستم لازم است' : 'Administrator Access Required'}
            </h2>
            <p className="mt-2 text-xs leading-relaxed text-[var(--text-secondary)]">
              {fa
                ? 'برای مشاهده این صفحه باید با حساب مدیر وارد سایت شده باشید.'
                : 'Please sign in with an administrator account to access this console.'}
            </p>
            <div className="mt-5 flex justify-center gap-3">
              <LiquidButton href="/login?next=/admin" className="rounded-xl px-5 py-2.5 text-xs">
                {fa ? 'ورود با حساب مدیر' : 'Sign in as Admin'}
              </LiquidButton>
            </div>
          </div>
        ) : !data ? (
          <div className="space-y-4">
            <div className="h-32 animate-pulse rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-surface)]/60" />
            <div className="h-72 animate-pulse rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-surface)]/60" />
          </div>
        ) : (
          <div className="space-y-8">
            {/* KPI Summary Grid */}
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <div className="rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-surface)]/85 p-5 backdrop-blur-md">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-[var(--text-secondary)]">
                    {fa ? 'کل کاربران ثبت‌نامی' : 'Registered Users'}
                  </span>
                  <Users className="h-4 w-4 text-[var(--accent)]" />
                </div>
                <p className="mt-3 font-mono text-3xl font-black text-[var(--text-primary)]">
                  {kpis.totalUsers.toLocaleString(fa ? 'fa-IR' : 'en-US')}
                </p>
                <p className="mt-1 text-[11px] text-emerald-400">
                  {fa
                    ? `${kpis.recentlyActive.toLocaleString('fa-IR')} کاربر فعال در ۱۵ دقیقه اخیر`
                    : `${kpis.recentlyActive} active in last 15m`}
                </p>
              </div>

              <div className="rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-surface)]/85 p-5 backdrop-blur-md">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-[var(--text-secondary)]">
                    {fa ? 'مجموع توکن مصرفی کل سایت' : 'Total Platform Tokens'}
                  </span>
                  <Coins className="h-4 w-4 text-violet-400" />
                </div>
                <p dir="ltr" className="mt-3 font-mono text-3xl font-black text-[var(--text-primary)] text-start">
                  {formatCompactTokens(kpis.totalTokens, fa)}
                </p>
                <p className="mt-1 text-[11px] text-[var(--text-muted)]">
                  {fa ? 'مجموع ورودی، خروجی و استدلال' : 'Aggregated input + output + reasoning'}
                </p>
              </div>

              <div className="rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-surface)]/85 p-5 backdrop-blur-md">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-[var(--text-secondary)]">
                    {fa ? 'کل زمان حضور فعال کاربران' : 'Total Time Spent'}
                  </span>
                  <Clock className="h-4 w-4 text-sky-400" />
                </div>
                <p className="mt-3 font-mono text-2xl font-black text-[var(--text-primary)] sm:text-3xl">
                  {formatActiveDuration(kpis.totalActiveSeconds, fa)}
                </p>
                <p className="mt-1 text-[11px] text-[var(--text-muted)]">
                  {fa ? 'محاسبه‌شده با هارت‌بیت فعال و تب نمایان' : 'Visibility-aware active heartbeat tracking'}
                </p>
              </div>

              <div className="rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-surface)]/85 p-5 backdrop-blur-md">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-[var(--text-secondary)]">
                    {fa ? 'سرویس‌های اختصاصی فعال' : 'Managed Assignments'}
                  </span>
                  <Server className="h-4 w-4 text-emerald-400" />
                </div>
                <p className="mt-3 font-mono text-3xl font-black text-[var(--text-primary)]">
                  {kpis.managedCount.toLocaleString(fa ? 'fa-IR' : 'en-US')}
                </p>
                <p className="mt-1 text-[11px] text-[var(--text-muted)]">
                  {fa
                    ? `${data.directory.length.toLocaleString('fa-IR')} منبع در دایرکتوری API`
                    : `${data.directory.length} directory sources published`}
                </p>
              </div>
            </div>

            {/* Search, Filter & Sort Toolbar + Users Table */}
            <section className="rounded-3xl border border-[var(--border-strong)] bg-[var(--bg-surface)]/90 p-5 shadow-[0_20px_50px_rgba(0,0,0,0.18)] backdrop-blur-xl sm:p-6">
              <div className="mb-5 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
                <div className="relative min-w-0 flex-1 lg:max-w-md">
                  <Search className="pointer-events-none absolute start-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--text-muted)]" />
                  <input
                    type="search"
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    placeholder={fa ? 'جستجوی ایمیل، نام کاربری، سیستم‌عامل یا مرورگر…' : 'Search email, username, OS, browser…'}
                    className="h-11 w-full rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] pe-4 ps-10 text-xs text-[var(--text-primary)] outline-none transition focus:border-[var(--accent)]"
                  />
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {(
                    [
                      { id: 'all', fa: 'همه', en: 'All' },
                      { id: 'desktop', fa: 'دسکتاپ', en: 'Desktop' },
                      { id: 'mobile', fa: 'موبایل', en: 'Mobile' },
                      { id: 'admin', fa: 'مدیران', en: 'Admin' },
                      { id: 'plus', fa: 'پلاس', en: 'Plus' },
                      { id: 'blocked', fa: 'مسدود', en: 'Blocked' },
                    ] as const
                  ).map((f) => (
                    <button
                      key={f.id}
                      type="button"
                      onClick={() => setFilterMode(f.id)}
                      className={`rounded-xl border px-3 py-1.5 text-[11px] font-bold transition ${
                        filterMode === f.id
                          ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]'
                          : 'border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                      }`}
                    >
                      {fa ? f.fa : f.en}
                    </button>
                  ))}

                  <AnimatedSelect
                    ariaLabel={fa ? 'مرتب‌سازی' : 'Sort by'}
                    value={sortMode}
                    onChange={(next) => setSortMode(next as SortMode)}
                    dir={fa ? 'rtl' : 'ltr'}
                    className="min-w-[165px]"
                    options={[
                      { value: 'seen', label: fa ? 'آخرین فعالیت' : 'Last Seen' },
                      { value: 'tokens', label: fa ? 'بیشترین مصرف توکن' : 'Most Tokens' },
                      { value: 'time', label: fa ? 'بیشترین زمان حضور' : 'Most Time Spent' },
                      { value: 'created', label: fa ? 'جدیدترین عضویت' : 'Newest' },
                    ]}
                  />
                </div>
              </div>

              {/* Desktop / Tablet Responsive Table */}
              <div className="hidden overflow-x-auto md:block">
                <table className="w-full border-collapse text-start text-xs">
                  <thead>
                    <tr className="border-b border-[var(--border-subtle)] text-[11px] font-bold text-[var(--text-secondary)]">
                      <th className="py-3 pe-3 text-start">{fa ? 'کاربر و ایمیل' : 'User & Email'}</th>
                      <th className="px-3 py-3 text-start">{fa ? 'مجموع توکن مصرفی' : 'Tokens Consumed'}</th>
                      <th className="px-3 py-3 text-start">{fa ? 'اطلاعات دستگاه' : 'Device Info'}</th>
                      <th className="px-3 py-3 text-start">{fa ? 'مدت حضور در سایت' : 'Time Spent'}</th>
                      <th className="py-3 ps-3 text-end">{fa ? 'مدیریت' : 'Actions'}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--border-subtle)]/70">
                    {filteredUsers.map((u) => {
                      const online = nowTs > 0 && ((u.last_seen || u.last_login || 0) > nowTs - 5 * 60_000);
                      const topProv = u.topProviders?.[0];
                      return (
                        <tr
                          key={u.id}
                          onClick={() => setSelectedUserId(u.id)}
                          className="cursor-pointer transition-colors hover:bg-[var(--bg-canvas)]/70"
                        >
                          <td className="py-3.5 pe-3">
                            <div className="flex items-center gap-2.5">
                              <span className={`h-2.5 w-2.5 shrink-0 rounded-full ${online ? 'bg-emerald-400 shadow-[0_0_8px_#34d399]' : 'bg-[var(--border-strong)]'}`} />
                              <div className="min-w-0">
                                <div className="flex items-center gap-1.5">
                                  <span className="truncate font-bold text-[var(--text-primary)]">
                                    {u.username || u.email.split('@')[0]}
                                  </span>
                                  {u.role === 'admin' && (
                                    <span className="rounded-md bg-[var(--accent-soft)] px-1.5 py-0.5 text-[10px] font-bold text-[var(--accent)]">
                                      Admin
                                    </span>
                                  )}
                                  {Boolean(u.blocked) && (
                                    <span className="rounded-md bg-rose-500/15 px-1.5 py-0.5 text-[10px] font-bold text-rose-400">
                                      {fa ? 'مسدود' : 'Blocked'}
                                    </span>
                                  )}
                                </div>
                                <p dir="ltr" className="truncate text-start font-mono text-[11px] text-[var(--text-muted)]">
                                  {u.email}
                                </p>
                              </div>
                            </div>
                          </td>

                          <td className="px-3 py-3.5">
                            <div className="space-y-0.5">
                              <span dir="ltr" className="inline-flex items-center gap-1 font-mono text-sm font-black text-[var(--text-primary)]">
                                {formatCompactTokens(u.tokens, fa)}
                              </span>
                              <p className="text-[11px] text-[var(--text-muted)]">
                                {topProv
                                  ? `${topProv.provider_name || topProv.provider_id} (${formatCompactTokens(topProv.total_tokens, fa)})`
                                  : u.measured
                                    ? `${u.measured.toLocaleString(fa ? 'fa-IR' : 'en-US')} reqs`
                                    : fa
                                      ? 'بدون مصرف ثبت‌شده'
                                      : 'No usage yet'}
                              </p>
                            </div>
                          </td>

                          <td className="px-3 py-3.5">
                            <div className="flex items-center gap-2">
                              <DeviceIcon type={u.device_type} />
                              <div>
                                <p className="font-semibold text-[var(--text-primary)]">
                                  {u.device_type || 'Desktop'} · {u.device_os || u.device || (fa ? 'نامشخص' : 'Unknown')}
                                </p>
                                <p className="text-[11px] text-[var(--text-muted)]">
                                  {u.device_browser || 'Browser'}
                                  {u.region ? ` · ${u.region}` : ''}
                                </p>
                              </div>
                            </div>
                          </td>

                          <td className="px-3 py-3.5">
                            <p className="font-bold text-[var(--text-primary)]">
                              {formatActiveDuration(u.active_seconds, fa)}
                            </p>
                            <p className="text-[11px] text-[var(--text-muted)]">
                              {formatTimestamp(u.last_seen || u.last_login, fa)}
                            </p>
                          </td>

                          <td className="py-3.5 ps-3 text-end">
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                setSelectedUserId(u.id);
                              }}
                              className="rounded-xl border border-[var(--border-strong)] bg-[var(--bg-canvas)] px-3 py-1.5 text-[11px] font-bold text-[var(--text-primary)] transition hover:border-[var(--accent)] hover:text-[var(--accent)]"
                            >
                              {fa ? 'جزئیات و کنترل' : 'Inspect'}
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              {/* Mobile User Cards (300px+ safe) */}
              <div className="grid gap-3 md:hidden">
                {filteredUsers.map((u) => (
                  <button
                    key={u.id}
                    type="button"
                    onClick={() => setSelectedUserId(u.id)}
                    className="flex flex-col gap-2.5 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-4 text-start"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="truncate font-bold text-[var(--text-primary)]">{u.username || u.email.split('@')[0]}</p>
                        <p dir="ltr" className="truncate text-start font-mono text-[11px] text-[var(--text-muted)]">{u.email}</p>
                      </div>
                      <span className="rounded-lg bg-[var(--accent-soft)] px-2 py-0.5 text-[10px] font-bold text-[var(--accent)]">
                        {formatCompactTokens(u.tokens, fa)} tok
                      </span>
                    </div>
                    <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border-subtle)] pt-2 text-[11px] text-[var(--text-secondary)]">
                      <span className="inline-flex items-center gap-1">
                        <DeviceIcon type={u.device_type} />
                        {u.device_os || u.device || 'Unknown'} · {u.device_browser || ''}
                      </span>
                      <span>{formatActiveDuration(u.active_seconds, fa)}</span>
                    </div>
                  </button>
                ))}
              </div>

              {filteredUsers.length === 0 && (
                <p className="py-10 text-center text-xs text-[var(--text-muted)]">
                  {fa ? 'کاربری با این فیلتر پیدا نشد.' : 'No users match the current filter.'}
                </p>
              )}
            </section>

            {/* Managed Public API Directory Section */}
            <section className="rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-surface)]/85 p-5 sm:p-6">
              <div className="mb-4 flex items-center justify-between">
                <div>
                  <h2 className="text-lg font-extrabold text-[var(--text-primary)]">
                    {fa ? 'انتشار و مدیریت منابع عمومی API' : 'Public API Directory Entries'}
                  </h2>
                  <p className="text-xs text-[var(--text-secondary)]">
                    {fa ? 'منابعی که در صفحات /api و /api-sources به همه کاربران نمایش داده می‌شوند.' : 'Entries displayed on /api and /api-sources.'}
                  </p>
                </div>
              </div>

              <div className="grid gap-6 lg:grid-cols-12">
                <div className="space-y-2.5 lg:col-span-6">
                  {data.directory.map((entry) => (
                    <div
                      key={entry.id}
                      className="flex items-center justify-between gap-3 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-4 py-3"
                    >
                      <div className="min-w-0">
                        <a href={entry.url} target="_blank" rel="noopener noreferrer" className="font-bold text-[var(--text-primary)] hover:text-[var(--accent)]">
                          {entry.name}
                        </a>
                        {entry.token_quota && (
                          <p className="truncate text-[11px] text-[var(--text-muted)]">{entry.token_quota}</p>
                        )}
                      </div>
                      <div className="flex shrink-0 items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => setEditingEntry(entry)}
                          className="rounded-lg border border-[var(--border-subtle)] p-1.5 text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                          aria-label="Edit entry"
                        >
                          <Edit3 className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDialog({ operation: 'remove-entry', id: entry.id, title: fa ? `حذف «${entry.name}»؟` : `Remove ${entry.name}?` })}
                          className="rounded-lg border border-rose-500/30 p-1.5 text-rose-400 hover:bg-rose-500/10"
                          aria-label="Delete entry"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>

                <form
                  key={editingEntry?.id ?? 'new-entry'}
                  noValidate
                  onSubmit={(e) => {
                    const form = e.currentTarget;
                    const vals = fields(e);
                    if (!String(vals.name ?? '').trim() || !String(vals.url ?? '').trim() || !String(vals.description ?? '').trim()) {
                      setError(fa ? 'نام، لینک رسمی HTTPS و توضیح منبع را کامل وارد کنید.' : 'Fill in name, HTTPS URL, and description.');
                      return;
                    }
                    void mutate('save-entry', { ...vals, id: editingEntry?.id }).then((ok) => {
                      if (ok) {
                        form.reset();
                        setEditingEntry(undefined);
                      }
                    });
                  }}
                  className="space-y-3 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-4 lg:col-span-6"
                >
                  <h3 className="text-sm font-bold text-[var(--text-primary)]">
                    {editingEntry ? (fa ? `ویرایش ${editingEntry.name}` : `Edit ${editingEntry.name}`) : fa ? 'افزودن منبع API جدید' : 'Publish New API Source'}
                  </h3>
                  <div className="grid gap-3 sm:grid-cols-2">
                    <input name="name" defaultValue={editingEntry?.name} placeholder={fa ? 'نام منبع' : 'Provider Name'} className="h-10 rounded-xl border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3 text-xs text-[var(--text-primary)] outline-none focus:border-[var(--accent)]" />
                    <input dir="ltr" name="url" type="text" defaultValue={editingEntry?.url} placeholder="https://..." className="h-10 rounded-xl border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3 text-xs text-[var(--text-primary)] outline-none focus:border-[var(--accent)]" />
                    <input dir="ltr" name="free_models" defaultValue={editingEntry?.free_models} placeholder={fa ? 'مدل‌های رایگان (با کاما)' : 'Free models (comma-separated)'} className="h-10 rounded-xl border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3 text-xs text-[var(--text-primary)] outline-none focus:border-[var(--accent)]" />
                    <input name="token_quota" defaultValue={editingEntry?.token_quota} placeholder={fa ? 'سهمیه رایگان (مثلاً 1M/day)' : 'Token quota'} className="h-10 rounded-xl border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3 text-xs text-[var(--text-primary)] outline-none focus:border-[var(--accent)]" />
                  </div>
                  <textarea name="description" rows={2} maxLength={700} defaultValue={editingEntry?.description} placeholder={fa ? 'توضیح سهمیه و شرایط…' : 'Quota notes and instructions…'} className="w-full rounded-xl border border-[var(--border-strong)] bg-[var(--bg-surface)] p-3 text-xs text-[var(--text-primary)] outline-none focus:border-[var(--accent)]" />
                  <div className="flex gap-2">
                    <button type="submit" disabled={busy} className="pimx-cta-primary flex-1 justify-center py-2 text-xs">
                      {editingEntry ? (fa ? 'ذخیره ویرایش' : 'Save Changes') : fa ? 'انتشار منبع' : 'Publish Source'}
                    </button>
                    {editingEntry && (
                      <button type="button" onClick={() => setEditingEntry(undefined)} className="rounded-xl border border-[var(--border-strong)] px-3 text-xs font-semibold text-[var(--text-secondary)]">
                        {fa ? 'لغو' : 'Cancel'}
                      </button>
                    )}
                  </div>
                </form>
              </div>
            </section>
          </div>
        )}
      </section>

      {/* Slide-Over User Telemetry & Access Detail Sheet */}
      <AnimatePresence>
        {selectedUser && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setSelectedUserId(null)}
            className="fixed inset-0 z-50 flex justify-end bg-black/65 backdrop-blur-xs"
          >
            <motion.aside
              initial={{ x: fa ? '-100%' : '100%' }}
              animate={{ x: 0 }}
              exit={{ x: fa ? '-100%' : '100%' }}
              transition={{ type: 'spring', stiffness: 360, damping: 34 }}
              onClick={(e) => e.stopPropagation()}
              className="darsai-scroll flex h-full w-full max-w-3xl flex-col overflow-y-auto border-s border-[var(--border-strong)] bg-[var(--bg-surface)] p-5 shadow-2xl sm:p-7"
            >
              <div className="flex items-start justify-between gap-3 border-b border-[var(--border-subtle)] pb-4">
                <div>
                  <h2 className="text-lg font-black text-[var(--text-primary)]">
                    {selectedUser.username || selectedUser.email.split('@')[0]}
                  </h2>
                  <p dir="ltr" className="text-start font-mono text-xs text-[var(--text-secondary)]">
                    {selectedUser.email}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedUserId(null)}
                  className="rounded-xl border border-[var(--border-subtle)] p-2 text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                  aria-label="Close"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div className="mt-5 space-y-5">
                {/* Token Breakdown */}
                <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-4">
                  <div className="mb-3 flex items-center justify-between">
                    <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[var(--text-primary)]">
                      <Coins className="h-4 w-4 text-[var(--accent)]" />
                      {fa ? 'تفکیک مصرف توکن' : 'Token Consumption Breakdown'}
                    </span>
                    <span dir="ltr" className="font-mono text-sm font-black text-[var(--accent)]">
                      {(selectedUser.tokens ?? 0).toLocaleString(fa ? 'fa-IR' : 'en-US')}
                    </span>
                  </div>
                  <div className="grid grid-cols-3 gap-2 text-center text-xs">
                    <div className="rounded-xl bg-[var(--bg-surface)] p-2.5">
                      <p className="text-[10px] text-[var(--text-muted)]">{fa ? 'ورودی' : 'Input'}</p>
                      <p dir="ltr" className="mt-1 font-mono font-bold text-[var(--text-primary)]">
                        {formatCompactTokens(selectedUser.input_tokens, fa)}
                      </p>
                    </div>
                    <div className="rounded-xl bg-[var(--bg-surface)] p-2.5">
                      <p className="text-[10px] text-[var(--text-muted)]">{fa ? 'خروجی' : 'Output'}</p>
                      <p dir="ltr" className="mt-1 font-mono font-bold text-[var(--text-primary)]">
                        {formatCompactTokens(selectedUser.output_tokens, fa)}
                      </p>
                    </div>
                    <div className="rounded-xl bg-[var(--bg-surface)] p-2.5">
                      <p className="text-[10px] text-[var(--text-muted)]">{fa ? 'استدلال' : 'Reasoning'}</p>
                      <p dir="ltr" className="mt-1 font-mono font-bold text-violet-400">
                        {formatCompactTokens(selectedUser.reasoning_tokens, fa)}
                      </p>
                    </div>
                  </div>

                  {selectedUser.topProviders && selectedUser.topProviders.length > 0 && (
                    <div className="mt-4 space-y-2 border-t border-[var(--border-subtle)] pt-3">
                      <p className="text-[11px] font-bold text-[var(--text-secondary)]">
                        {fa ? 'سرویس‌های پرمصرف کاربر:' : 'Top AI Providers:'}
                      </p>
                      {selectedUser.topProviders.map((prov) => {
                        const pct = Math.max(8, Math.round((prov.total_tokens / Math.max(1, selectedUser.tokens || 1)) * 100));
                        return (
                          <div key={prov.provider_id} className="space-y-1 text-xs">
                            <div className="flex items-center justify-between">
                              <span className="inline-flex items-center gap-1.5 font-semibold text-[var(--text-primary)]">
                                <ProviderLogo providerId={prov.provider_id} name={prov.provider_name} size={14} frameClassName="h-4 w-4 rounded-xs" />
                                {prov.provider_name || prov.provider_id}
                              </span>
                              <span dir="ltr" className="font-mono text-[11px] text-[var(--text-secondary)]">
                                {formatCompactTokens(prov.total_tokens, fa)} ({prov.requests} req)
                              </span>
                            </div>
                            <div className="h-1.5 overflow-hidden rounded-full bg-[var(--bg-elevated)]">
                              <div className="h-full rounded-full bg-[var(--accent)]" style={{ width: `${pct}%` }} />
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>

                {/* Device & Time Telemetry */}
                <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-4 text-xs">
                  <h3 className="mb-3 flex items-center gap-1.5 font-bold text-[var(--text-primary)]">
                    <Activity className="h-4 w-4 text-emerald-400" />
                    {fa ? 'تله‌متری دستگاه و زمان حضور' : 'Device & Session Telemetry'}
                  </h3>
                  <dl className="grid grid-cols-2 gap-3">
                    <div>
                      <dt className="text-[10px] text-[var(--text-muted)]">{fa ? 'نوع دستگاه / سیستم‌عامل' : 'Device / OS'}</dt>
                      <dd className="mt-0.5 font-semibold text-[var(--text-primary)]">
                        {selectedUser.device_type || 'Desktop'} · {selectedUser.device_os || selectedUser.device || 'Unknown'}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-[10px] text-[var(--text-muted)]">{fa ? 'مرورگر' : 'Browser'}</dt>
                      <dd className="mt-0.5 font-semibold text-[var(--text-primary)]">{selectedUser.device_browser || 'Unknown'}</dd>
                    </div>
                    <div>
                      <dt className="text-[10px] text-[var(--text-muted)]">{fa ? 'زمان فعال در سایت' : 'Time Spent on Site'}</dt>
                      <dd className="mt-0.5 font-bold text-emerald-400">{formatActiveDuration(selectedUser.active_seconds, fa)}</dd>
                    </div>
                    <div>
                      <dt className="text-[10px] text-[var(--text-muted)]">{fa ? 'آخرین فعالیت' : 'Last Seen'}</dt>
                      <dd className="mt-0.5 font-semibold text-[var(--text-primary)]">
                        {formatTimestamp(selectedUser.last_seen || selectedUser.last_login, fa)}
                      </dd>
                    </div>
                  </dl>
                </div>

                {/* Plan & Block Controls (Non-Admin) */}
                {selectedUser.role !== 'admin' && (
                  <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-4 text-xs">
                    <h3 className="mb-3 font-bold text-[var(--text-primary)]">
                      {fa ? 'مدیریت دسترسی و نشست‌ها' : 'Plan & Security Controls'}
                    </h3>
                    <form
                      key={`${selectedUser.id}:${selectedUser.plan}:${selectedUser.blocked}`}
                      noValidate
                      onSubmit={(e) => {
                        const f = fields(e);
                        void mutate('user', { id: selectedUser.id, plan: f.plan, blocked: f.blocked === 'on' });
                      }}
                      className="space-y-3"
                    >
                      <div className="flex items-center justify-between gap-3">
                        <select name="plan" defaultValue={selectedUser.plan} className="h-9 flex-1 rounded-xl border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3 text-xs font-semibold text-[var(--text-primary)]">
                          <option value="free">{fa ? 'پلن رایگان (Free)' : 'Free Plan'}</option>
                          <option value="plus">{fa ? 'پلن پلاس (Plus)' : 'Plus Plan'}</option>
                        </select>
                        <label className="inline-flex cursor-pointer items-center gap-2 font-semibold text-rose-400">
                          <input type="checkbox" name="blocked" defaultChecked={Boolean(selectedUser.blocked)} className="size-4 accent-rose-500" />
                          <span>{fa ? 'مسدود' : 'Blocked'}</span>
                        </label>
                      </div>
                      <div className="flex gap-2">
                        <button type="submit" disabled={busy} className="pimx-cta-primary flex-1 justify-center py-2 text-xs">
                          {fa ? 'ذخیره دسترسی' : 'Save Access'}
                        </button>
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => setConfirmDialog({ operation: 'revoke-user', id: selectedUser.id, title: fa ? 'تمام نشست‌های این کاربر بسته شوند؟' : 'Revoke all sessions for this user?' })}
                          className="rounded-xl border border-amber-500/40 bg-amber-500/10 px-3 py-2 font-bold text-amber-400 hover:bg-amber-500/20"
                        >
                          {fa ? 'بستن نشست‌ها' : 'Revoke Sessions'}
                        </button>
                      </div>
                    </form>
                  </div>
                )}

                {/* Assigned Managed Services (Full 15+ Provider Grid UI) */}
                <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-4 text-xs sm:p-5">
                  <AdminManagedProviderGrid
                    uid={selectedUser.id}
                    language={fa ? 'fa' : 'en'}
                    assigned={data?.providers.filter((p) => p.uid === selectedUser.id) ?? []}
                    busy={busy}
                    onAssign={(payload) => mutate('add-provider', payload)}
                    onRemove={(prov) =>
                      setConfirmDialog({
                        operation: 'remove-provider',
                        id: prov.id,
                        title: fa ? `حذف دسترسی ${prov.name} (${prov.model})؟` : `Remove ${prov.name} (${prov.model})?`,
                      })
                    }
                  />
                </div>
              </div>
            </motion.aside>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Confirmation Modal */}
      {confirmDialog && (
        <div className="fixed inset-0 z-[60] grid place-items-center bg-black/70 p-4" role="alertdialog" aria-modal="true">
          <div className="w-full max-w-sm rounded-2xl border border-[var(--border-strong)] bg-[var(--bg-surface)] p-5 shadow-2xl">
            <h3 className="text-sm font-bold text-[var(--text-primary)]">{confirmDialog.title}</h3>
            <div className="mt-4 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setConfirmDialog(undefined)}
                className="rounded-xl border border-[var(--border-strong)] px-4 py-1.5 text-xs font-semibold text-[var(--text-secondary)]"
              >
                {fa ? 'انصراف' : 'Cancel'}
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={() =>
                  void mutate(confirmDialog.operation, { id: confirmDialog.id }).then((ok) => {
                    if (ok) setConfirmDialog(undefined);
                  })
                }
                className="rounded-xl bg-rose-500 px-4 py-1.5 text-xs font-bold text-white"
              >
                {fa ? 'تأیید' : 'Confirm'}
              </button>
            </div>
          </div>
        </div>
      )}
    </SiteFrame>
  );
}
