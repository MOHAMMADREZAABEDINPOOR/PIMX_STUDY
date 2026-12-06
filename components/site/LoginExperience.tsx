'use client';

import { useEffect, useState, type FormEvent } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { AlertCircle, ArrowLeft, ArrowRight, CheckCircle2, Eye, EyeOff, Lock, Mail } from 'lucide-react';
import { AuthShell } from './AuthShell';
import { useSitePrefs } from './SiteContext';
import { accountPost, useAccount } from './AccountContext';
import { TurnstileWidget } from '@/components/ui/TurnstileWidget';
import GradientBlinds from '@/components/react-bits/GradientBlinds';

export function LoginExperience() {
  const { fa, isDark, paletteConfig } = useSitePrefs();
  const { account, refresh } = useAccount();

  const [nextPath, setNextPath] = useState('/chat');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [remember, setRemember] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [turnstileToken, setTurnstileToken] = useState<string | null>(null);
  const [turnstileReset, setTurnstileReset] = useState(0);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const next = params.get('next');
    if (next && next.startsWith('/') && !next.startsWith('//')) {
      setNextPath(next);
    }
    if (params.get('registered') === '1') {
      setNotice(
        fa
          ? 'حساب شما تأیید و ساخته شد! حالا وارد شوید.'
          : 'Your account is verified! Sign in below.'
      );
    }
    if (params.get('reset') === '1') {
      setNotice(
        fa
          ? 'رمز عبور با موفقیت تغییر یافت. با رمز جدید وارد شوید.'
          : 'Password updated. Sign in with your new password.'
      );
    }
  }, [fa]);

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const cleanEmail = email.trim();
    if (!cleanEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      setError(fa ? 'لطفاً یک نشانی ایمیل معتبر وارد کنید.' : 'Please enter a valid email address.');
      return;
    }
    if (!password) {
      setError(fa ? 'لطفاً رمز عبور خود را وارد کنید.' : 'Please enter your password.');
      return;
    }
    if (!turnstileToken) {
      setError(fa ? 'لطفاً تأییدیه امنیتی کلادفلر را کامل کنید.' : 'Please complete the Cloudflare security check.');
      return;
    }
    setBusy(true);
    setError('');
    setNotice('');
    try {
      const res = await accountPost('login', { email: cleanEmail, password, remember, turnstileToken });
      const data = await res.json().catch(() => null);
      if (!res.ok) {
        throw new Error(data?.error || (fa ? 'ایمیل یا رمز عبور درست نیست.' : 'Invalid credentials.'));
      }
      await refresh();
      window.location.assign(nextPath);
    } catch (err) {
      if (err instanceof TypeError) {
        setError(fa ? 'اتصال برقرار نشد. شبکه را بررسی کنید.' : 'Network error. Check connection.');
      } else {
        setError(err instanceof Error ? err.message : fa ? 'ورود انجام نشد.' : 'Sign in failed.');
      }
      setTurnstileReset((k) => k + 1);
    } finally {
      setBusy(false);
    }
  }

  return (
    <AuthShell
      active="/login"
      particleWord="WELCOME BACK"
      headlineStartFa="خوش"
      headlineHighlightFa="برگشتید"
      headlineStartEn="Good to see you"
      headlineHighlightEn="again"
      topPromptFa="هنوز حسابی ندارید؟"
      topPromptEn="New to PIMXSTUDY?"
      topLinkLabelFa="ساخت حساب رایگان"
      topLinkLabelEn="Create an account"
      topLinkHref={nextPath ? `/register?next=${encodeURIComponent(nextPath)}` : '/register'}
      cardTitleFa="ورود به حساب کاربری"
      cardTitleEn="Sign in to your account"
      cardSubtitleFa="خوش آمدید! برای ادامه مشخصات حساب خود را وارد کنید."
      cardSubtitleEn="Welcome back! Enter your details to continue."
      backdrop={
        <GradientBlinds
          gradientColors={[paletteConfig.primary, paletteConfig.accent, paletteConfig.surface]}
          angle={24}
          blindCount={16}
          blindMinWidth={60}
          spotlightRadius={0.55}
          shine={0.4}
          relief={0.5}
          glow={0.45}
          sway={0.35}
          hoverTilt={0.55}
          clickEffect="ripple"
          noise={0.22}
          lightMode={!isDark}
        />
      }
    >
      <AnimatePresence mode="wait">
        {(error || notice) && (
          <motion.div
            key={error || notice}
            initial={{ opacity: 0, y: -6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            role={error ? 'alert' : 'status'}
            className={`mb-4 flex items-center gap-2.5 rounded-xl border px-3.5 py-2.5 text-xs font-semibold ${
              error
                ? 'border-rose-500/40 bg-rose-500/10 text-rose-400'
                : 'border-emerald-500/40 bg-emerald-500/10 text-emerald-400'
            }`}
          >
            {error ? <AlertCircle className="h-4 w-4 shrink-0" /> : <CheckCircle2 className="h-4 w-4 shrink-0" />}
            <span>{error || notice}</span>
          </motion.div>
        )}
      </AnimatePresence>

      {account ? (
        <div className="space-y-4 text-center">
          <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)]/70 p-4 text-xs text-[var(--text-secondary)]">
            <p className="font-bold text-[var(--text-primary)]">{account.username || account.email}</p>
            <p dir="ltr" className="mt-1 text-[var(--text-muted)]">
              {account.email}
            </p>
          </div>
          <a href={nextPath} className="pimx-cta-primary w-full justify-center">
            <span>{fa ? 'ادامه به چت هوشمند' : 'Continue to Chat'}</span>
            {fa ? <ArrowLeft className="h-4 w-4" /> : <ArrowRight className="h-4 w-4" />}
          </a>
          <a href="/chat?settings=personalize" className="pimx-cta-secondary w-full justify-center">
            {fa ? 'شخصی‌سازی و حساب کاربری' : 'Personalize & Account'}
          </a>
        </div>
      ) : (
        <form noValidate onSubmit={handleSubmit} className="space-y-4">
          <label className="grid gap-1.5 text-xs font-semibold text-[var(--text-primary)]">
            <span>{fa ? 'ایمیل' : 'Email'}</span>
            <div className="relative">
              <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--text-muted)]" />
              <input
                dir="ltr"
                name="email"
                type="email"
                autoComplete="username"
                value={email}
                onChange={(e) => { setEmail(e.target.value); if (error) setError(''); }}
                placeholder="you@gmail.com"
                className="h-11 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] pl-11 pr-4 text-left text-sm text-[var(--text-primary)] outline-none transition focus:border-[var(--accent)] focus:ring-2 focus:ring-[var(--accent)]/25 placeholder:text-[var(--text-muted)]"
              />
            </div>
          </label>

          <div className="grid gap-1.5">
            <div className="flex items-center justify-between text-xs">
              <label htmlFor="login-password" className="font-semibold text-[var(--text-primary)]">
                {fa ? 'رمز عبور' : 'Password'}
              </label>
              <a
                href="/forgot-password"
                className="font-semibold text-[var(--text-secondary)] transition-colors hover:text-[var(--accent)]"
              >
                {fa ? 'رمز را فراموش کردید؟' : 'Forgot password?'}
              </a>
            </div>
            <div className="relative">
              <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--text-muted)]" />
              <input
                id="login-password"
                dir="ltr"
                name="password"
                type={showPass ? 'text' : 'password'}
                autoComplete="current-password"
                value={password}
                onChange={(e) => { setPassword(e.target.value); if (error) setError(''); }}
                placeholder="••••••••••••"
                className="h-11 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] pl-11 pr-11 text-left text-sm text-[var(--text-primary)] outline-none transition focus:border-[var(--accent)] focus:ring-2 focus:ring-[var(--accent)]/25 placeholder:text-[var(--text-muted)]"
              />
              <button
                type="button"
                onClick={() => setShowPass((v) => !v)}
                aria-label={fa ? 'نمایش رمز' : 'Toggle password'}
                className="absolute right-3.5 top-1/2 flex h-7 w-7 -translate-y-1/2 cursor-pointer items-center justify-center rounded-lg text-[var(--text-muted)] transition-colors hover:text-[var(--text-primary)]"
              >
                {showPass ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
          </div>

          <div className="flex items-center justify-between rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)]/70 px-3.5 py-2.5">
            <span className="text-xs font-medium text-[var(--text-secondary)]">
              {fa ? 'مرا به خاطر بسپار' : 'Remember me for 30 days'}
            </span>
            <button
              type="button"
              role="switch"
              aria-checked={remember}
              aria-label={fa ? 'مرا به خاطر بسپار' : 'Remember me for 30 days'}
              onClick={() => setRemember((v) => !v)}
              className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full border transition-colors ${
                remember
                  ? 'border-[var(--accent)] bg-[var(--accent)]'
                  : 'border-[var(--border-strong)] bg-[var(--bg-surface)]'
              }`}
            >
              <span
                className={`inline-block h-4 w-4 rounded-full bg-white shadow-sm transition-transform ${
                  remember
                    ? 'ltr:translate-x-5 rtl:-translate-x-5'
                    : 'ltr:translate-x-1 rtl:-translate-x-1'
                }`}
              />
            </button>
          </div>

          <TurnstileWidget
            action="login"
            onToken={setTurnstileToken}
            resetKey={turnstileReset}
          />

          <button
            type="submit"
            disabled={busy || !turnstileToken}
            className="pimx-cta-primary w-full justify-center py-3 text-sm font-bold disabled:opacity-60"
          >
            {busy ? (fa ? 'در حال ورود…' : 'Signing in…') : fa ? 'ورود به حساب' : 'Sign in'}
          </button>

          <p className="pt-2 text-center text-xs text-[var(--text-secondary)]">
            <span>{fa ? 'حساب کاربری ندارید؟' : "Don't have an account?"} </span>
            <a
              href={nextPath ? `/register?next=${encodeURIComponent(nextPath)}` : '/register'}
              className="font-bold text-[var(--accent)] hover:underline"
            >
              {fa ? 'ثبت‌نام کنید' : 'Sign up'}
            </a>
          </p>
        </form>
      )}
    </AuthShell>
  );
}
