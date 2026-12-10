'use client';

import { useEffect, useState, type FormEvent } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  Eye,
  EyeOff,
  Lock,
  Mail,
  RefreshCw,
  User,
} from 'lucide-react';
import { AuthShell } from './AuthShell';
import { useSitePrefs } from './SiteContext';
import { accountPost, useAccount } from './AccountContext';
import { TurnstileWidget } from '@/components/ui/TurnstileWidget';
import CodeSlots, { type CodeSlotsStatus } from '@/components/react-bits/CodeSlots';
import Waves from '@/components/react-bits/Waves';

export function RegisterExperience() {
  const { fa, isDark, paletteConfig } = useSitePrefs();
  const { account, checking, refresh } = useAccount();

  const [step, setStep] = useState<'details' | 'verify'>('details');
  const [nextPath, setNextPath] = useState('/chat');
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [showConfirmPass, setShowConfirmPass] = useState(false);

  const [otp, setOtp] = useState('');
  const [slotStatus, setSlotStatus] = useState<CodeSlotsStatus>('idle');
  const [cooldown, setCooldown] = useState(0);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  useEffect(() => {
    if (!checking && account && step === 'details') {
      window.location.replace(nextPath);
    }
  }, [account, checking, nextPath, step]);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const next = params.get('next');
    if (next && next.startsWith('/') && !next.startsWith('//')) {
      setNextPath(next);
    }
  }, []);

  useEffect(() => {
    if (cooldown <= 0) return;
    const id = window.setInterval(() => setCooldown((c) => (c > 0 ? c - 1 : 0)), 1000);
    return () => window.clearInterval(id);
  }, [cooldown]);

  const [turnstileToken, setTurnstileToken] = useState<string | null>(null);
  const [turnstileReset, setTurnstileReset] = useState(0);

  async function sendOtp() {
    setBusy(true);
    setError('');
    setNotice('');
    try {
      const res = await accountPost('send-code', { email: email.trim(), purpose: 'register', language: fa ? 'fa' : 'en', turnstileToken });
      const data = await res.json().catch(() => null);
      if (!res.ok) {
        throw new Error(data?.error || (fa ? 'ارسال کد انجام نشد.' : 'Failed to send code.'));
      }
      setStep('verify');
      setSlotStatus('idle');
      setOtp('');
      setCooldown(60);
      setTurnstileToken(null);
      setTurnstileReset((k) => k + 1);
      setNotice(
        fa
          ? `کد تأیید ۶ رقمی به ${email} ارسال شد. پوشهٔ Spam را هم بررسی کنید.`
          : `6-digit verification code sent to ${email}.`
      );
    } catch (err) {
      setTurnstileReset((k) => k + 1);
      setError(
        err instanceof Error
          ? err.message
          : fa
            ? 'ارسال کد ممکن نشد.'
            : 'Could not send verification code.'
      );
    } finally {
      setBusy(false);
    }
  }

  async function handleDetailsSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const cleanName = username.trim();
    const cleanEmail = email.trim();
    if (cleanName.length < 2) {
      setError(fa ? 'نام کاربری باید حداقل ۲ کاراکتر باشد.' : 'Username must be at least 2 characters.');
      return;
    }
    if (!cleanEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      setError(fa ? 'لطفاً یک نشانی ایمیل معتبر وارد کنید.' : 'Please enter a valid email address.');
      return;
    }
    if (password.length < 12) {
      setError(fa ? 'رمز عبور باید حداقل ۱۲ کاراکتر باشد.' : 'Password must be at least 12 characters.');
      return;
    }
    if (!confirmPassword) {
      setError(fa ? 'لطفاً تکرار رمز عبور را وارد کنید.' : 'Please confirm your password.');
      return;
    }
    if (password !== confirmPassword) {
      setError(fa ? 'رمز عبور و تکرار آن یکسان نیستند.' : 'Passwords do not match.');
      return;
    }
    if (!turnstileToken) {
      setError(fa ? 'لطفاً تأییدیه امنیتی کلادفلر را کامل کنید.' : 'Please complete the Cloudflare security check.');
      return;
    }
    await sendOtp();
  }

  async function verifyCode(codeToVerify: string) {
    if (codeToVerify.length !== 6 || busy) return;
    setBusy(true);
    setError('');
    setNotice('');
    try {
      const res = await accountPost('register', {
        email: email.trim(),
        username: username.trim(),
        password,
        confirmPassword,
        code: codeToVerify,
        purpose: 'register',
        language: fa ? 'fa' : 'en',
      });
      const data = await res.json().catch(() => null);
      if (!res.ok) {
        setSlotStatus('error');
        throw new Error(data?.error || (fa ? 'کد تأیید نادرست یا منقضی است.' : 'Invalid or expired code.'));
      }
      setSlotStatus('success');
      setNotice(
        fa ? 'ایمیل تأیید شد! در حال ورود خودکار به فضای مطالعه…' : 'Verified! Signing you in…'
      );

      // Session cookie is issued directly on successful registration
      if (data?.user) {
        await refresh();
        window.setTimeout(() => {
          window.location.assign(nextPath);
        }, 700);
      } else {
        window.setTimeout(() => {
          window.location.assign('/login?registered=1');
        }, 700);
      }
    } catch (err) {
      setTurnstileReset((k) => k + 1);
      setError(err instanceof Error ? err.message : fa ? 'تأیید کد انجام نشد.' : 'Verification failed.');
    } finally {
      setBusy(false);
    }
  }

  const passStrength = Math.min(4, Math.floor(password.length / 4));

  return (
    <AuthShell
      active="/register"
      particleWord="JOIN PIMXSTUDY"
      headlineStartFa="ساخت"
      headlineHighlightFa="حساب کاربری"
      headlineStartEn="Create your"
      headlineHighlightEn="free account"
      topPromptFa="قبلاً ثبت‌نام کرده‌اید؟"
      topPromptEn="Already have an account?"
      topLinkLabelFa="وارد شوید"
      topLinkLabelEn="Sign in"
      topLinkHref={nextPath ? `/login?next=${encodeURIComponent(nextPath)}` : '/login'}
      cardTitleFa={step === 'details' ? 'ثبت‌نام در PIMXSTUDY' : 'تأیید کد ایمیل'}
      cardTitleEn={step === 'details' ? 'Create your account' : 'Verify your email'}
      cardSubtitleFa={
        step === 'details'
          ? 'نام کاربری، ایمیل و رمز عبور خود را وارد کنید تا کد تأیید ارسال شود.'
          : 'کد ۶ رقمی ارسال‌شده به جیمیل خود را در خانه‌های زیر وارد کنید.'
      }
      cardSubtitleEn={
        step === 'details'
          ? 'Enter your username, email, and password to receive an OTP code.'
          : 'Enter the 6-digit code sent to your email address.'
      }
      backdrop={
        <Waves
          lineColor={paletteConfig.primary}
          accentColor={paletteConfig.accent}
          spacing={14}
          amplitude={30}
          twist={1.1}
          speed={0.75}
          mouseRadius={180}
          mouseStrength={1}
          lightMode={!isDark}
          opacity={isDark ? 0.55 : 0.35}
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

      <AnimatePresence mode="wait">
        {step === 'details' ? (
          <motion.form
            key="details"
            noValidate
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.22 }}
            onSubmit={handleDetailsSubmit}
            className="space-y-4"
          >
            <label className="grid gap-1.5 text-xs font-semibold text-[var(--text-primary)]">
              <span>{fa ? 'نام کاربری' : 'Username'}</span>
              <div className="relative">
                <User className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--text-muted)]" />
                <input
                  dir="auto"
                  name="username"
                  type="text"
                  maxLength={40}
                  value={username}
                  onChange={(e) => { setUsername(e.target.value); if (error) setError(''); }}
                  placeholder={fa ? 'مثلاً: علی رضایی یا ali_math' : 'e.g. ali_math'}
                  className="h-11 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] pl-11 pr-4 text-left text-sm text-[var(--text-primary)] outline-none transition focus:border-[var(--accent)] focus:ring-2 focus:ring-[var(--accent)]/25 placeholder:text-[var(--text-muted)]"
                />
              </div>
            </label>

            <label className="grid gap-1.5 text-xs font-semibold text-[var(--text-primary)]">
              <span>{fa ? 'ایمیل' : 'Email'}</span>
              <div className="relative">
                <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--text-muted)]" />
                <input
                  dir="ltr"
                  name="email"
                  type="email"
                  autoComplete="email"
                  value={email}
                  onChange={(e) => { setEmail(e.target.value); if (error) setError(''); }}
                  placeholder="you@gmail.com"
                  className="h-11 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] pl-11 pr-4 text-left text-sm text-[var(--text-primary)] outline-none transition focus:border-[var(--accent)] focus:ring-2 focus:ring-[var(--accent)]/25 placeholder:text-[var(--text-muted)]"
                />
              </div>
            </label>

            <div className="space-y-2">
              <label className="grid gap-1.5 text-xs font-semibold text-[var(--text-primary)]">
                <span>{fa ? 'رمز عبور (حداقل ۱۲ کاراکتر)' : 'Password (min 12 characters)'}</span>
                <div className="relative">
                  <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--text-muted)]" />
                  <input
                    dir="ltr"
                    name="password"
                    type={showPass ? 'text' : 'password'}
                    autoComplete="new-password"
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
              </label>

              {password.length > 0 && (
                <div className="space-y-1.5">
                  <div dir="ltr" className="flex items-center gap-1.5">
                    {[1, 2, 3, 4].map((n) => (
                      <span
                        key={n}
                        className={`h-1.5 flex-1 rounded-full transition-colors duration-300 ${
                          passStrength >= n
                            ? passStrength >= 3
                              ? 'bg-emerald-400'
                              : 'bg-[var(--accent)]'
                            : 'bg-[var(--border-subtle)]'
                        }`}
                      />
                    ))}
                  </div>
                  <p className="text-[11px] font-medium text-[var(--text-muted)]">
                    {passStrength <= 1
                      ? fa
                        ? 'قدرت رمز: ضعیف (حداقل ۱۲ کاراکتر)'
                        : 'Strength: Weak (min 12 chars)'
                      : passStrength === 2
                        ? fa
                          ? 'قدرت رمز: متوسط'
                          : 'Strength: Fair'
                        : passStrength === 3
                          ? fa
                            ? 'قدرت رمز: خوب'
                            : 'Strength: Good'
                          : fa
                            ? 'قدرت رمز: بسیار قوی'
                            : 'Strength: Strong'}
                  </p>
                </div>
              )}
            </div>

            <label className="grid gap-1.5 text-xs font-semibold text-[var(--text-primary)]">
              <span>{fa ? 'تکرار رمز عبور' : 'Confirm password'}</span>
              <div className="relative">
                <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--text-muted)]" />
                <input
                  dir="ltr"
                  name="confirmPassword"
                  type={showConfirmPass ? 'text' : 'password'}
                  autoComplete="new-password"
                  value={confirmPassword}
                  onChange={(e) => { setConfirmPassword(e.target.value); if (error) setError(''); }}
                  placeholder="••••••••••••"
                  className={`h-11 w-full rounded-xl border bg-[var(--bg-canvas)] pl-11 pr-11 text-left text-sm text-[var(--text-primary)] outline-none transition placeholder:text-[var(--text-muted)] ${
                    confirmPassword.length > 0 && confirmPassword !== password
                      ? 'border-rose-500/60 focus:border-rose-500 focus:ring-2 focus:ring-rose-500/25'
                      : confirmPassword.length > 0 && confirmPassword === password
                        ? 'border-emerald-500/60 focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/25'
                        : 'border-[var(--border-subtle)] focus:border-[var(--accent)] focus:ring-2 focus:ring-[var(--accent)]/25'
                  }`}
                />
                <button
                  type="button"
                  onClick={() => setShowConfirmPass((v) => !v)}
                  aria-label={fa ? 'نمایش تکرار رمز' : 'Toggle confirm password'}
                  className="absolute right-3.5 top-1/2 flex h-7 w-7 -translate-y-1/2 cursor-pointer items-center justify-center rounded-lg text-[var(--text-muted)] transition-colors hover:text-[var(--text-primary)]"
                >
                  {showConfirmPass ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
              {confirmPassword.length > 0 && (
                <span className={`text-[11px] font-medium ${confirmPassword === password ? 'text-emerald-400' : 'text-rose-400'}`}>
                  {confirmPassword === password
                    ? fa ? 'رمز عبور و تکرار آن مطابقت دارند.' : 'Passwords match.'
                    : fa ? 'تکرار رمز عبور با رمز اصلی یکسان نیست.' : 'Passwords do not match.'}
                </span>
              )}
            </label>

            <TurnstileWidget
              action="send-code"
              onToken={setTurnstileToken}
              resetKey={turnstileReset}
            />

            <button
              type="submit"
              disabled={busy || !turnstileToken}
              className="pimx-cta-primary w-full justify-center py-3 text-sm font-bold disabled:opacity-60"
            >
              {busy
                ? fa
                  ? 'در حال ارسال کد…'
                  : 'Sending code…'
                : fa
                  ? 'ارسال کد تأیید به ایمیل'
                  : 'Send Verification Code'}
            </button>

            <p className="pt-2 text-center text-xs text-[var(--text-secondary)]">
              <span>{fa ? 'قبلاً ثبت‌نام کرده‌اید؟' : 'Already registered?'} </span>
              <a
                href={nextPath ? `/login?next=${encodeURIComponent(nextPath)}` : '/login'}
                className="font-bold text-[var(--accent)] hover:underline"
              >
                {fa ? 'وارد شوید' : 'Sign in'}
              </a>
            </p>
          </motion.form>
        ) : (
          <motion.div
            key="verify"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.22 }}
            className="flex flex-col items-center space-y-5"
          >
            <div className="flex justify-center py-2">
              <CodeSlots
                length={6}
                value={otp}
                status={slotStatus}
                autoFocus
                disabled={busy}
                onChange={(code) => {
                  setOtp(code);
                  if (slotStatus === 'error') setSlotStatus('idle');
                }}
                onComplete={(code) => {
                  void verifyCode(code);
                }}
                accentColor={paletteConfig.primary}
                inkColor={paletteConfig.textPrimary}
                slotColor={isDark ? '#1c1c21' : '#eceae4'}
                digitColor={isDark ? '#09090b' : '#ffffff'}
                dangerColor="#ef4444"
                slotSize={46}
                gap={8}
                radius={12}
                bounce={0.2}
                settle={0.3}
                rise={8}
                cascade={20}
                ariaLabel={fa ? 'کد تأیید ۶ رقمی ایمیل' : '6-digit email verification code'}
              />
            </div>

            <button
              type="button"
              disabled={busy || otp.length !== 6}
              onClick={() => void verifyCode(otp)}
              className="pimx-cta-primary w-full justify-center py-3 text-sm font-bold disabled:opacity-50"
            >
              {busy
                ? fa
                  ? 'در حال بررسی کد…'
                  : 'Verifying…'
                : fa
                  ? 'تأیید کد و ساخت حساب'
                  : 'Verify & Create Account'}
            </button>

            {cooldown === 0 && (
              <div className="w-full">
                <TurnstileWidget
                  action="send-code"
                  onToken={setTurnstileToken}
                  resetKey={turnstileReset}
                />
              </div>
            )}

            <div className="flex w-full items-center justify-between text-xs">
              <button
                type="button"
                onClick={() => {
                  setStep('details');
                  setError('');
                  setNotice('');
                  setTurnstileToken(null);
                  setTurnstileReset((k) => k + 1);
                }}
                className="inline-flex items-center gap-1 font-semibold text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
              >
                <ArrowRight className="h-3.5 w-3.5 ltr:rotate-180" />
                <span>{fa ? 'ویرایش ایمیل' : 'Edit email'}</span>
              </button>

              <button
                type="button"
                disabled={busy || cooldown > 0 || !turnstileToken}
                onClick={() => void sendOtp()}
                className="inline-flex items-center gap-1 font-bold text-[var(--accent)] disabled:opacity-50"
              >
                <RefreshCw className="h-3.5 w-3.5" />
                <span>
                  {cooldown > 0
                    ? fa
                      ? `ارسال مجدد (${cooldown}s)`
                      : `Resend (${cooldown}s)`
                    : fa
                      ? 'ارسال دوبارهٔ کد'
                      : 'Resend code'}
                </span>
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </AuthShell>
  );
}
