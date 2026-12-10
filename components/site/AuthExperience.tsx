'use client';

import { useEffect, useState, type FormEvent } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  AlertCircle,
  ArrowUpLeft,
  CheckCircle2,
  Eye,
  EyeOff,
  KeyRound,
  Lock,
  LogIn,
  LogOut,
  Mail,
  RefreshCw,
  Shield,
  ShieldCheck,
  Sparkles,
  User,
  UserPlus,
} from 'lucide-react';
import { SiteFrame } from '@/components/SiteFrame';
import { ScrollProgressBar } from '@/components/landing/MotionPrimitives';
import { useSitePrefs } from './SiteContext';
import { accountPost, useAccount } from './AccountContext';
import { TurnstileWidget } from '@/components/ui/TurnstileWidget';
import { ScrollReveal, ScrollTextReveal, SculptedCard } from './ScrollMotion';
import ShinyText from '@/components/react-bits/ShinyText';
import DarkVeil from '@/components/react-bits/DarkVeil';
import {
  AvatarPicker,
  UserAvatarBadge,
  loadUserAvatarProfile,
} from '@/components/ui/avatar-picker';
import { pushSiteNotification } from '@/components/ui/notification-stack';

type AuthMode = 'login' | 'register' | 'reset';
const revealEase = [0.22, 1, 0.36, 1] as const;

async function postAuth<T>(action: string, payload: Record<string, unknown>): Promise<T> {
  const res = await accountPost(action, payload);
  const data = await res.json().catch(() => null);
  if (!data) throw new Error('پاسخ سرور خوانده نشد. دوباره تلاش کن.');
  if (!res.ok) throw new Error(data.error || 'درخواست انجام نشد.');
  return data as T;
}

export function AuthExperience() {
  const { fa, isDark, paletteConfig } = useSitePrefs();
  const { account, checking, expired, refresh, providers } = useAccount();

  const [mode, setMode] = useState<AuthMode>('login');
  const [nextPath, setNextPath] = useState<string | null>(null);
  const [sent, setSent] = useState(false);
  const [cooldown, setCooldown] = useState(0);
  const [busy, setBusy] = useState(false);

  const [email, setEmail] = useState('');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [showCurrentPass, setShowCurrentPass] = useState(false);
  const [showNewPass, setShowNewPass] = useState(false);

  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [turnstileToken, setTurnstileToken] = useState<string | null>(null);
  const [turnstileReset, setTurnstileReset] = useState(0);
  const [avatarProfile, setAvatarProfile] = useState(() => loadUserAvatarProfile());

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const m = params.get('mode');
    if (m === 'register' || m === 'reset' || m === 'login') setMode(m);
    const next = params.get('next');
    if (next && next.startsWith('/') && !next.startsWith('//')) {
      setNextPath(next);
    }
  }, []);

  useEffect(() => {
    if (cooldown <= 0) return;
    const id = window.setInterval(() => {
      setCooldown((c) => (c > 0 ? c - 1 : 0));
    }, 1000);
    return () => window.clearInterval(id);
  }, [cooldown]);

  const switchMode = (nextMode: AuthMode) => {
    setMode(nextMode);
    setSent(false);
    setError('');
    setMessage('');
    setPassword('');
    setShowPass(false);
  };

  async function runAction(action: string, payload: Record<string, unknown> = {}) {
    setBusy(true);
    setError('');
    setMessage('');
    try {
      const result = await postAuth<{ newDevice?: boolean; noticeSent?: boolean }>(action, payload);
      if (action === 'send-code') {
        setSent(true);
        setCooldown(60);
        setMessage(
          fa
            ? 'کد تأیید ۶ رقمی به ایمیل شما ارسال شد. پوشهٔ هرزنامه (Spam) را هم بررسی کنید.'
            : 'A 6-digit verification code has been sent to your email. Check spam too.'
        );
      }
      if (action === 'register') {
        switchMode('login');
        setMessage(
          fa
            ? 'حساب شما با موفقیت ساخته و تأیید شد! حالا وارد شوید.'
            : 'Account verified and created! Please sign in.'
        );
      }
      if (action === 'reset') {
        switchMode('login');
        setMessage(
          fa
            ? 'رمز عبور با موفقیت تغییر یافت و نشست‌های قبلی بسته شدند.'
            : 'Password reset successfully and prior sessions revoked.'
        );
      }
      if (action === 'login') {
        await refresh();
        if (nextPath) {
          window.location.assign(nextPath);
          return true;
        }
        if (result.newDevice) {
          setMessage(
            result.noticeSent
              ? fa
                ? 'ورود تازه ثبت شد و ایمیل امنیتی ارسال شد.'
                : 'New device login recorded; security email sent.'
              : fa
                ? 'ورود از دستگاه تازه ثبت شد.'
                : 'New device login recorded.'
          );
        }
      }
      if (action === 'logout') {
        await refresh();
        setMessage(fa ? 'با موفقیت از حساب خارج شدید.' : 'Signed out successfully.');
      }
      if (action === 'password') {
        setMessage(
          result.noticeSent
            ? fa
              ? 'رمز عبور تغییر کرد و ایمیل اطلاع‌رسانی ارسال شد.'
              : 'Password updated and notification email sent.'
            : fa
              ? 'رمز عبور تغییر کرد.'
              : 'Password updated.'
        );
      }
      if (action === 'revoke') {
        setMessage(
          fa ? 'تمام نشست‌های دیگر با موفقیت بسته شدند.' : 'All other active sessions revoked.'
        );
      }
      return true;
    } catch (err) {
      setTurnstileReset((k) => k + 1);
      if (err instanceof TypeError) {
        setError(fa ? 'اتصال برقرار نشد. شبکه را بررسی کنید.' : 'Network error. Check connection.');
      } else {
        setError(err instanceof Error ? err.message : fa ? 'درخواست انجام نشد.' : 'Request failed.');
      }
      return false;
    } finally {
      setBusy(false);
    }
  }

  function handleAuthSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const raw = Object.fromEntries(new FormData(e.currentTarget));
    const cleanEmail = String(raw.email ?? '').trim();
    const cleanUsername = String(raw.username ?? '').trim();
    const cleanCode = String(raw.code ?? '').trim();
    const passVal = String(raw.password ?? '');

    if (mode === 'register' && !sent && cleanUsername.length < 2) {
      setError(fa ? 'نام کاربری باید حداقل ۲ کاراکتر باشد.' : 'Username must be at least 2 characters.');
      return;
    }
    if (!cleanEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      setError(fa ? 'لطفاً یک نشانی ایمیل معتبر وارد کنید.' : 'Please enter a valid email address.');
      return;
    }
    if (mode !== 'login' && !sent) {
      if (!turnstileToken) {
        setError(fa ? 'لطفاً تأییدیه امنیتی کلادفلر را کامل کنید.' : 'Please complete the Cloudflare security check.');
        return;
      }
      void runAction('send-code', { email: cleanEmail, purpose: mode, turnstileToken });
      return;
    }
    if (mode !== 'login' && sent) {
      if (mode === 'register' && cleanUsername.length < 2) {
        setError(fa ? 'نام کاربری باید حداقل ۲ کاراکتر باشد.' : 'Username must be at least 2 characters.');
        return;
      }
      if (!/^\d{6}$/.test(cleanCode)) {
        setError(fa ? 'لطفاً کد تأیید ۶ رقمی را کامل وارد کنید.' : 'Please enter the 6-digit verification code.');
        return;
      }
    }
    if (!passVal) {
      setError(fa ? 'لطفاً رمز عبور را وارد کنید.' : 'Please enter your password.');
      return;
    }
    if (mode !== 'login' && passVal.length < 12) {
      setError(fa ? 'رمز عبور باید حداقل ۱۲ کاراکتر باشد.' : 'Password must be at least 12 characters.');
      return;
    }
    if (mode === 'login') {
      if (!turnstileToken) {
        setError(fa ? 'لطفاً تأییدیه امنیتی کلادفلر را کامل کنید.' : 'Please complete the Cloudflare security check.');
        return;
      }
    }
    void runAction(mode, { ...raw, email: cleanEmail, purpose: mode, ...(mode === 'login' ? { turnstileToken } : {}) });
  }

  const passStrength = Math.min(4, Math.floor(password.length / 4));

  return (
    <SiteFrame active="/account">
      <ScrollProgressBar />

      {/* Header Banner over DarkVeil */}
      <section className="relative overflow-hidden border-b border-[var(--border-subtle)] bg-[var(--bg-canvas)] py-12 sm:py-16">
        <div className="pointer-events-none absolute inset-0 opacity-75">
          <DarkVeil
            color={paletteConfig.primary}
            speed={0.45}
            glow={0.45}
            grain={0.03}
            lightMode={!isDark}
          />
        </div>
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_50%_40%,transparent_0%,var(--bg-canvas)_95%)] opacity-85"
        />
        <div className="relative z-10 mx-auto max-w-[1280px] px-5 sm:px-8">
          <ScrollReveal className="mx-auto max-w-2xl text-center">
            <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-[var(--border-strong)] bg-[var(--bg-surface)]/80 px-4 py-1.5 text-xs font-bold text-[var(--accent)] backdrop-blur-md">
              <Sparkles className="h-3.5 w-3.5" />
              <span>
                <ShinyText
                  text={
                    account
                      ? fa
                        ? 'پنل حساب کاربری'
                        : 'Account Dashboard'
                      : fa
                        ? 'ثبت‌نام و ورود امن'
                        : 'Secure Sign In & Sign Up'
                  }
                  speed={3}
                />
              </span>
            </div>
            <h1 className="text-balance text-3xl font-black tracking-tight text-[var(--text-primary)] sm:text-4xl">
              {account
                ? fa
                  ? `خوش آمدی${account.username ? `، ${account.username}` : ''}`
                  : `Welcome${account.username ? `, ${account.username}` : ''}`
                : fa
                  ? 'ورود و ثبت‌نام در PIMXSTUDY'
                  : 'Sign In or Create Account'}
            </h1>
            <p className="mt-3 text-sm leading-relaxed text-[var(--text-secondary)]">
              {nextPath === '/chat' && !account
                ? fa
                  ? 'برای ورود به فضای چت هوشمند، وارد حساب خود شوید یا در چند ثانیه ثبت‌نام کنید.'
                  : 'Sign in or create a free account to enter the AI study workspace.'
                : fa
                  ? 'مدیریت حساب، تأیید دو مرحله‌ای با ایمیل، امنیت نشست‌ها و سرویس‌های اختصاص‌یافته.'
                  : 'Manage your account, email OTP verification, active sessions, and assigned providers.'}
            </p>
          </ScrollReveal>
        </div>
      </section>

      {/* Main Content */}
      <section className="mx-auto max-w-[1140px] px-5 py-10 sm:px-8 sm:py-14">
        <AnimatePresence mode="wait">
          {(error || message || (expired && !account)) && (
            <motion.div
              key={error || message || 'expired'}
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              className={`mb-7 flex items-center gap-3 rounded-2xl border px-4 py-3.5 text-sm font-medium ${
                error || (expired && !account && !message)
                  ? 'border-rose-500/40 bg-rose-500/10 text-rose-400'
                  : 'border-emerald-500/40 bg-emerald-500/10 text-emerald-400'
              }`}
              role={error ? 'alert' : 'status'}
            >
              {error || (expired && !account && !message) ? (
                <AlertCircle className="h-4 w-4 shrink-0" />
              ) : (
                <CheckCircle2 className="h-4 w-4 shrink-0" />
              )}
              <span>
                {error ||
                  message ||
                  (fa ? 'نشست شما منقضی شده است. دوباره وارد شوید.' : 'Session expired. Sign in again.')}
              </span>
            </motion.div>
          )}
        </AnimatePresence>

        {checking ? (
          <div className="mx-auto max-w-md space-y-4">
            <div className="h-72 animate-pulse rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-surface)]/70" />
          </div>
        ) : account ? (
          /* LOGGED IN DASHBOARD */
          <div className="grid gap-6 lg:grid-cols-2">
            <motion.div
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.35, ease: revealEase }}
            >
              <SculptedCard className="flex h-full flex-col justify-between p-6 sm:p-8">
                  <div>
                    <div className="flex items-start justify-between gap-4">
                      <div className="flex items-center gap-3.5">
                        <UserAvatarBadge avatarId={avatarProfile.avatarId} size="md" />
                        <div>
                          {(() => {
                            const shownName = avatarProfile.displayName || account.username || (fa ? 'کاربر PIMXSTUDY' : 'PIMXSTUDY User');
                            const persianName = /[\u0600-\u06FF]/.test(shownName);
                            return (
                              <h2
                                dir={persianName ? 'rtl' : 'ltr'}
                                className={`text-lg text-[var(--text-primary)] ${
                                  persianName
                                    ? 'text-right font-extrabold'
                                    : 'text-left font-sans font-bold tracking-tight'
                                }`}
                              >
                                {shownName}
                              </h2>
                            );
                          })()}
                          <p dir="ltr" className="text-xs text-[var(--text-secondary)]">
                            {account.email}
                          </p>
                        </div>
                      </div>
                      <span className="rounded-full border border-[var(--accent)]/40 bg-[var(--accent-soft)] px-3 py-1 text-xs font-bold text-[var(--accent)]">
                        {account.role === 'admin'
                          ? fa
                            ? 'مدیر سیستم'
                            : 'Admin'
                          : account.plan === 'plus'
                            ? fa
                              ? 'پلاس'
                              : 'Plus'
                            : fa
                              ? 'رایگان'
                              : 'Free'}
                      </span>
                    </div>

                    <div className="mt-6">
                      <AvatarPicker
                        language={fa ? 'fa' : 'en'}
                        initialName={account.username || ''}
                        onSaved={(prof) => {
                          setAvatarProfile(prof);
                          pushSiteNotification({
                            title: fa ? 'پروفایل به‌روزرسانی شد' : 'Profile updated',
                            description: fa
                              ? 'آواتار و نام نمایشی شما ذخیره شد.'
                              : 'Your avatar and display name were saved.',
                            tone: 'success',
                          });
                        }}
                      />
                    </div>

                    <div className="mt-6 flex flex-wrap gap-3">
                      <a href="/chat" className="pimx-cta-primary">
                        <span>{fa ? 'ورود به چت هوشمند' : 'Open Study Chat'}</span>
                        <ArrowUpLeft className="h-4 w-4 rtl:rotate-0 ltr:rotate-90" />
                      </a>
                      {account.role === 'admin' && (
                        <>
                          <a href="/admin" className="pimx-cta-secondary">
                            <ShieldCheck className="h-4 w-4 text-[var(--accent)]" />
                            <span>{fa ? 'پنل مدیریت' : 'Admin Panel'}</span>
                          </a>
                          <a href="/api-sources" className="pimx-cta-secondary">
                            <span>{fa ? 'مدیریت منابع API' : 'Manage APIs'}</span>
                          </a>
                        </>
                      )}
                    </div>

                    <div className="mt-8 border-t border-[var(--border-subtle)] pt-6">
                      <h3 className="text-sm font-bold text-[var(--text-primary)]">
                        {fa ? 'سرویس‌های اختصاص‌یافته به حساب' : 'Assigned Managed Providers'}
                      </h3>
                      {providers.length > 0 ? (
                        <ul className="mt-3 space-y-2">
                          {providers.map((p) => (
                            <li
                              key={p.id}
                              className="flex items-center justify-between rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3.5 py-2.5 text-xs"
                            >
                              <span className="font-bold text-[var(--text-primary)]">{p.name}</span>
                              <span dir="ltr" className="font-mono text-[var(--text-muted)]">
                                {p.models[0]?.name}
                              </span>
                            </li>
                          ))}
                        </ul>
                      ) : (
                        <p className="mt-2 text-xs leading-relaxed text-[var(--text-muted)]">
                          {fa
                            ? 'هنوز سرویسی اختصاص داده نشده است. می‌توانید کلید شخصی خود را در چت وارد کنید.'
                            : 'No managed providers assigned yet. You can connect your own API keys in chat.'}
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="mt-6 border-t border-[var(--border-subtle)] pt-5">
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => void runAction('logout')}
                      className="inline-flex items-center gap-2 rounded-xl border border-rose-500/30 bg-rose-500/10 px-4 py-2 text-xs font-bold text-rose-400 transition hover:bg-rose-500/20"
                    >
                      <LogOut className="h-4 w-4" />
                      <span>{fa ? 'خروج از حساب' : 'Sign Out'}</span>
                    </button>
                  </div>
              </SculptedCard>
            </motion.div>

            {/* Change Password & Sessions */}
            <motion.div
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.08, duration: 0.35, ease: revealEase }}
            >
              <SculptedCard className="flex h-full flex-col justify-between p-6 sm:p-8">
                <div>
                  <div className="mb-5 flex items-center gap-3">
                    <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[var(--accent-soft)] text-[var(--accent)]">
                      <KeyRound className="h-5 w-5" />
                    </span>
                    <div>
                      <h2 className="text-lg font-extrabold text-[var(--text-primary)]">
                        {fa ? 'تغییر رمز عبور و امنیت' : 'Change Password & Security'}
                      </h2>
                      <p className="text-xs text-[var(--text-secondary)]">
                        {fa
                          ? 'با تغییر رمز، نشست سایر دستگاه‌ها بسته می‌شود.'
                          : 'Changing your password revokes other active sessions.'}
                      </p>
                    </div>
                  </div>

                  <form
                    noValidate
                    onSubmit={(e) => {
                      e.preventDefault();
                      const form = e.currentTarget;
                      const raw = Object.fromEntries(new FormData(form));
                      const curPass = String(raw.currentPassword ?? '');
                      const nextPass = String(raw.password ?? '');
                      if (!curPass) {
                        setError(fa ? 'لطفاً رمز عبور فعلی را وارد کنید.' : 'Please enter your current password.');
                        return;
                      }
                      if (nextPass.length < 12) {
                        setError(fa ? 'رمز عبور جدید باید حداقل ۱۲ کاراکتر باشد.' : 'New password must be at least 12 characters.');
                        return;
                      }
                      void runAction('password', raw).then((ok) => {
                        if (ok) form.reset();
                      });
                    }}
                    className="space-y-4"
                  >
                    <label className="grid gap-1.5 text-xs font-semibold text-[var(--text-secondary)]">
                      <span>{fa ? 'رمز عبور فعلی' : 'Current Password'}</span>
                      <div className="relative">
                        <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--text-muted)]" />
                        <input
                          dir="ltr"
                          name="currentPassword"
                          type={showCurrentPass ? 'text' : 'password'}
                          autoComplete="current-password"
                          className="h-11 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] pl-11 pr-11 text-left text-sm text-[var(--text-primary)] outline-none transition focus:border-[var(--accent)] focus:ring-2 focus:ring-[var(--accent)]/25"
                        />
                        <button
                          type="button"
                          onClick={() => setShowCurrentPass((v) => !v)}
                          className="absolute right-3.5 top-1/2 -translate-y-1/2 text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                          aria-label="Toggle password"
                        >
                          {showCurrentPass ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                        </button>
                      </div>
                    </label>

                    <label className="grid gap-1.5 text-xs font-semibold text-[var(--text-secondary)]">
                      <span>{fa ? 'رمز عبور جدید (حداقل ۱۲ کاراکتر)' : 'New Password (min 12 chars)'}</span>
                      <div className="relative">
                        <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--text-muted)]" />
                        <input
                          dir="ltr"
                          name="password"
                          type={showNewPass ? 'text' : 'password'}
                          autoComplete="new-password"
                          className="h-11 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] pl-11 pr-11 text-left text-sm text-[var(--text-primary)] outline-none transition focus:border-[var(--accent)] focus:ring-2 focus:ring-[var(--accent)]/25"
                        />
                        <button
                          type="button"
                          onClick={() => setShowNewPass((v) => !v)}
                          className="absolute right-3.5 top-1/2 -translate-y-1/2 text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                          aria-label="Toggle password"
                        >
                          {showNewPass ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                        </button>
                      </div>
                    </label>

                    <button type="submit" disabled={busy} className="pimx-cta-primary w-full justify-center">
                      {busy ? (fa ? 'در حال ثبت…' : 'Updating…') : fa ? 'تغییر رمز عبور' : 'Update Password'}
                    </button>
                  </form>
                </div>

                <div className="mt-6 border-t border-[var(--border-subtle)] pt-5">
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => void runAction('revoke')}
                    className="pimx-cta-secondary w-full justify-center"
                  >
                    <Shield className="h-4 w-4 text-[var(--accent)]" />
                    <span>{fa ? 'بستن نشست سایر دستگاه‌ها' : 'Sign Out Other Devices'}</span>
                  </button>
                </div>
              </SculptedCard>
            </motion.div>
          </div>
        ) : (
          /* GUEST AUTH EXPERIENCE (LOGIN / REGISTER / FORGOT PASSWORD) */
          <div className="grid items-start gap-8 lg:grid-cols-12">
            {/* Auth Card */}
            <div className="lg:col-span-7">
              <SculptedCard className="p-6 sm:p-8">
                  {/* Animated Mode Switcher */}
                  <div
                    role="tablist"
                    className="mb-7 grid grid-cols-3 gap-1.5 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-1.5"
                  >
                    {(
                      [
                        { id: 'login', fa: 'ورود', en: 'Sign In', Icon: LogIn },
                        { id: 'register', fa: 'ثبت‌نام', en: 'Sign Up', Icon: UserPlus },
                        { id: 'reset', fa: 'بازیابی رمز', en: 'Reset', Icon: KeyRound },
                      ] as const
                    ).map((tab) => {
                      const active = mode === tab.id;
                      const Icon = tab.Icon;
                      return (
                        <button
                          key={tab.id}
                          type="button"
                          role="tab"
                          aria-selected={active}
                          onClick={() => switchMode(tab.id)}
                          className={`relative flex items-center justify-center gap-2 rounded-xl px-3 py-2.5 text-xs font-bold transition-colors sm:text-sm ${
                            active
                              ? 'text-[var(--accent-cta-fg)]'
                              : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                          }`}
                        >
                          {active && (
                            <motion.span
                              layoutId="auth-mode-pill"
                              transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                              className="absolute inset-0 rounded-xl bg-[var(--accent)] shadow-[0_0_20px_var(--accent-glow)]"
                            />
                          )}
                          <Icon className="relative z-10 h-4 w-4 shrink-0" />
                          <span className="relative z-10">{fa ? tab.fa : tab.en}</span>
                        </button>
                      );
                    })}
                  </div>

                  {/* Animated Form Body */}
                  <AnimatePresence mode="wait">
                    <motion.form
                      key={`${mode}-${sent ? 'otp' : 'init'}`}
                      noValidate
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -10 }}
                      transition={{ duration: 0.22, ease: revealEase }}
                      onSubmit={handleAuthSubmit}
                      className="space-y-4"
                    >
                      {/* Username (for Register) */}
                      {mode === 'register' && (
                        <label className="grid gap-1.5 text-xs font-semibold text-[var(--text-secondary)]">
                          <span>{fa ? 'نام کاربری' : 'Username'}</span>
                          <div className="relative">
                            <User className="pointer-events-none absolute start-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--text-muted)]" />
                            <input
                              name="username"
                              type="text"
                              maxLength={40}
                              value={username}
                              onChange={(e) => { setUsername(e.target.value); if (error) setError(''); }}
                              placeholder={fa ? 'مثلاً: علی رضایی یا ali_math' : 'e.g. ali_math'}
                              className="h-11 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] pe-4 ps-11 text-start text-sm text-[var(--text-primary)] outline-none transition focus:border-[var(--accent)] focus:ring-2 focus:ring-[var(--accent)]/25"
                            />
                          </div>
                        </label>
                      )}

                      {/* Email */}
                      <label className="grid gap-1.5 text-xs font-semibold text-[var(--text-secondary)]">
                        <span>{fa ? 'ایمیل' : 'Email Address'}</span>
                        <div className="relative">
                          <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--text-muted)]" />
                          <input
                            dir="ltr"
                            name="email"
                            type="email"
                            autoComplete="username"
                            value={email}
                            onChange={(e) => {
                              setEmail(e.target.value);
                              setSent(false);
                              if (error) setError('');
                            }}
                            placeholder="name@gmail.com"
                            className="h-11 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] pl-11 pr-4 text-left text-sm text-[var(--text-primary)] outline-none transition focus:border-[var(--accent)] focus:ring-2 focus:ring-[var(--accent)]/25"
                          />
                        </div>
                      </label>

                      {/* 6-Digit OTP Code */}
                      {sent && mode !== 'login' && (
                        <motion.div
                          initial={{ opacity: 0, scale: 0.97 }}
                          animate={{ opacity: 1, scale: 1 }}
                          className="space-y-1.5"
                        >
                          <div className="flex items-center justify-between text-xs font-semibold text-[var(--text-secondary)]">
                            <span>{fa ? 'کد تأیید ۶ رقمی ایمیل' : '6-Digit Email Code'}</span>
                            <button
                              type="button"
                              disabled={busy || cooldown > 0}
                              onClick={() => void runAction('send-code', { email, purpose: mode })}
                              className="inline-flex items-center gap-1 text-[var(--accent)] disabled:opacity-50"
                            >
                              <RefreshCw className="h-3 w-3" />
                              <span>
                                {cooldown > 0
                                  ? fa
                                    ? `ارسال مجدد (${cooldown}s)`
                                    : `Resend (${cooldown}s)`
                                  : fa
                                    ? 'ارسال دوبارهٔ کد'
                                    : 'Resend Code'}
                              </span>
                            </button>
                          </div>
                          <input
                            dir="ltr"
                            name="code"
                            inputMode="numeric"
                            autoComplete="one-time-code"
                            maxLength={6}
                            placeholder="••••••"
                            className="h-12 w-full rounded-xl border border-[var(--accent)]/50 bg-[var(--bg-canvas)] px-4 text-center font-mono text-lg font-bold tracking-[0.45em] text-[var(--text-primary)] outline-none transition focus:border-[var(--accent)]"
                          />
                        </motion.div>
                      )}

                      {/* Password */}
                      {(mode === 'login' || sent) && (
                        <div className="space-y-2">
                          <label className="grid gap-1.5 text-xs font-semibold text-[var(--text-secondary)]">
                            <span>
                              {mode === 'login'
                                ? fa
                                  ? 'رمز عبور'
                                  : 'Password'
                                : fa
                                  ? 'رمز عبور جدید (حداقل ۱۲ کاراکتر)'
                                  : 'New Password (min 12 chars)'}
                            </span>
                            <div className="relative">
                              <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--text-muted)]" />
                              <input
                                dir="ltr"
                                name="password"
                                type={showPass ? 'text' : 'password'}
                                autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                                value={password}
                                onChange={(e) => { setPassword(e.target.value); if (error) setError(''); }}
                                className="h-11 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] pl-11 pr-11 text-left text-sm text-[var(--text-primary)] outline-none transition focus:border-[var(--accent)] focus:ring-2 focus:ring-[var(--accent)]/25"
                              />
                              <button
                                type="button"
                                onClick={() => setShowPass((v) => !v)}
                                className="absolute right-3.5 top-1/2 -translate-y-1/2 text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                                aria-label="Toggle password"
                              >
                                {showPass ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                              </button>
                            </div>
                          </label>

                          {mode !== 'login' && password.length > 0 && (
                            <div dir="ltr" className="flex items-center gap-1.5">
                              {[1, 2, 3, 4].map((step) => (
                                <span
                                  key={step}
                                  className={`h-1 flex-1 rounded-full transition-colors ${
                                    passStrength >= step
                                      ? passStrength >= 3
                                        ? 'bg-emerald-400'
                                        : 'bg-[var(--accent)]'
                                      : 'bg-[var(--border-subtle)]'
                                  }`}
                                />
                              ))}
                            </div>
                          )}
                        </div>
                      )}

                      {(mode === 'login' || !sent) && (
                        <TurnstileWidget
                          action={mode === 'login' ? 'login' : 'send-code'}
                          onToken={setTurnstileToken}
                          resetKey={turnstileReset}
                        />
                      )}

                      <button
                        type="submit"
                        disabled={busy || ((mode === 'login' || !sent) && !turnstileToken)}
                        className="pimx-cta-primary mt-2 w-full justify-center py-3 text-sm disabled:opacity-60"
                      >
                        {busy
                          ? fa
                            ? 'در حال پردازش…'
                            : 'Processing…'
                          : mode === 'login'
                            ? fa
                              ? 'ورود به حساب و شروع مطالعه'
                              : 'Sign In & Continue'
                            : sent
                              ? mode === 'register'
                                ? fa
                                  ? 'تأیید کد و تکمیل ثبت‌نام'
                                  : 'Verify Code & Create Account'
                                : fa
                                  ? 'تغییر رمز عبور'
                                  : 'Reset Password'
                              : fa
                                ? 'ارسال کد تأیید به ایمیل'
                                : 'Send Verification Code'}
                      </button>

                      <div className="flex flex-wrap items-center justify-center gap-3 pt-2 text-xs text-[var(--text-muted)]">
                        <a href="/login" className="font-semibold text-[var(--accent)] hover:underline">
                          {fa ? 'صفحهٔ اختصاصی ورود' : 'Dedicated Login Page'}
                        </a>
                        <span>·</span>
                        <a href="/register" className="font-semibold text-[var(--accent)] hover:underline">
                          {fa ? 'صفحهٔ اختصاصی ثبت‌نام' : 'Dedicated Register Page'}
                        </a>
                      </div>
                    </motion.form>
                  </AnimatePresence>
              </SculptedCard>
            </div>

            {/* Security & Benefits Side Panel */}
            <div className="space-y-5 lg:col-span-5">
              <SculptedCard className="p-6">
                <div className="mb-3 flex items-center gap-2.5 text-[var(--accent)]">
                  <ShieldCheck className="h-5 w-5" />
                  <h2 className="text-base font-extrabold text-[var(--text-primary)]">
                    {fa ? 'چرا ثبت‌نام در PIMXSTUDY؟' : 'Why Create an Account?'}
                  </h2>
                </div>
                <ul className="space-y-3 text-xs leading-relaxed text-[var(--text-secondary)]">
                  <li className="flex items-start gap-2">
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />
                    <span>
                      {fa
                        ? 'دسترسی به سرویس‌های اختصاص‌یافته توسط مدیر و پلن مطالعه.'
                        : 'Access admin-assigned managed models and study plans.'}
                    </span>
                  </li>
                  <li className="flex items-start gap-2">
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />
                    <span>
                      {fa
                        ? 'تأیید ایمیل با کد ۶ رقمی یک‌بار مصرف و هشدار ورود از دستگاه تازه.'
                        : 'Email OTP verification and instant new-device login alerts.'}
                    </span>
                  </li>
                  <li className="flex items-start gap-2">
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />
                    <span>
                      {fa
                        ? 'تاریخچهٔ گفت‌وگوها و کلیدهای API شخصی همچنان به صورت محلی روی مرورگر شما می‌مانند.'
                        : 'Your chat history and personal API keys remain strictly local in your browser.'}
                    </span>
                  </li>
                </ul>
                <div className="mt-5 flex flex-wrap gap-3 border-t border-[var(--border-subtle)] pt-4 text-xs font-semibold">
                  <a href="/privacy" className="text-[var(--accent)] hover:underline">
                    {fa ? 'حریم خصوصی' : 'Privacy Policy'}
                  </a>
                  <span className="text-[var(--text-muted)]">·</span>
                  <a href="/terms" className="text-[var(--accent)] hover:underline">
                    {fa ? 'شرایط استفاده' : 'Terms of Use'}
                  </a>
                </div>
              </SculptedCard>

              <SculptedCard className="p-6">
                <h3 className="text-sm font-bold text-[var(--text-primary)]">
                  {fa ? 'نیاز به کلید API رایگان دارید؟' : 'Need a Free API Key?'}
                </h3>
                <p className="mt-1.5 text-xs leading-relaxed text-[var(--text-secondary)]">
                  {fa
                    ? 'لیست کامل سرویس‌های ارائه‌دهنده کلید رایگان به همراه مدل‌ها و سهمیه توکن را ببینید.'
                    : 'Browse our curated directory of free API providers, models, and token quotas.'}
                </p>
                <a
                  href="/api-sources"
                  className="mt-4 inline-flex items-center gap-1.5 text-xs font-bold text-[var(--accent)] hover:underline"
                >
                  <span>{fa ? 'مشاهده منابع API رایگان' : 'Explore Free API Directory'}</span>
                  <ArrowUpLeft className="h-3.5 w-3.5 rtl:rotate-0 ltr:rotate-90" />
                </a>
              </SculptedCard>
            </div>
          </div>
        )}
      </section>
    </SiteFrame>
  );
}
