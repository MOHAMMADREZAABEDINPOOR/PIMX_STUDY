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
} from 'lucide-react';
import { AuthShell } from './AuthShell';
import { useSitePrefs } from './SiteContext';
import { accountPost } from './AccountContext';
import { TurnstileWidget } from '@/components/ui/TurnstileWidget';
import CodeSlots, { type CodeSlotsStatus } from '@/components/react-bits/CodeSlots';
import DarkVeil from '@/components/react-bits/DarkVeil';

export function ForgotExperience() {
  const { fa, isDark, paletteConfig } = useSitePrefs();

  const [step, setStep] = useState<'email' | 'verify'>('email');
  const [email, setEmail] = useState('');
  const [otp, setOtp] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [showConfirmPass, setShowConfirmPass] = useState(false);
  const [slotStatus, setSlotStatus] = useState<CodeSlotsStatus>('idle');
  const [cooldown, setCooldown] = useState(0);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  useEffect(() => {
    if (cooldown <= 0) return;
    const id = window.setInterval(() => setCooldown((c) => (c > 0 ? c - 1 : 0)), 1000);
    return () => window.clearInterval(id);
  }, [cooldown]);

  const [turnstileToken, setTurnstileToken] = useState<string | null>(null);
  const [turnstileReset, setTurnstileReset] = useState(0);

  async function sendResetOtp() {
    if (!turnstileToken) {
      setError(fa ? 'لطفاً تأییدیه امنیتی کلادفلر را کامل کنید.' : 'Please complete the Cloudflare security check.');
      return;
    }
    setBusy(true);
    setError('');
    setNotice('');
    try {
      const res = await accountPost('send-code', {
        email: email.trim(),
        purpose: 'reset',
        language: fa ? 'fa' : 'en',
        turnstileToken,
      });
      const data = await res.json().catch(() => null);
      if (!res.ok) throw new Error(data?.error || (fa ? 'ارسال کد انجام نشد.' : 'Failed to send code.'));
      setStep('verify');
      setSlotStatus('idle');
      setOtp('');
      setCooldown(60);
      setTurnstileToken(null);
      setTurnstileReset((k) => k + 1);
      setNotice(
        fa
          ? `کد بازیابی ۶ رقمی به ${email.trim()} ارسال شد. پوشهٔ Spam را هم بررسی کنید.`
          : `6-digit recovery code sent to ${email.trim()}.`
      );
    } catch (err) {
      setTurnstileToken(null);
      setTurnstileReset((k) => k + 1);
      setError(err instanceof Error ? err.message : fa ? 'ارسال کد ممکن نشد.' : 'Error sending code.');
    } finally {
      setBusy(false);
    }
  }

  async function handleEmailSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const cleanEmail = email.trim();
    if (!cleanEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      setError(fa ? 'لطفاً یک نشانی ایمیل معتبر وارد کنید.' : 'Please enter a valid email address.');
      return;
    }
    if (!turnstileToken) {
      setError(fa ? 'لطفاً تأییدیه امنیتی کلادفلر را کامل کنید.' : 'Please complete the Cloudflare security check.');
      return;
    }
    await sendResetOtp();
  }

  async function handleResetSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (otp.length !== 6) {
      setError(fa ? 'لطفاً کد ۶ رقمی را کامل وارد کنید.' : 'Enter the full 6-digit code.');
      return;
    }
    if (password.length < 12) {
      setError(fa ? 'رمز عبور جدید باید حداقل ۱۲ کاراکتر باشد.' : 'New password must be at least 12 characters.');
      return;
    }
    if (!confirmPassword) {
      setError(fa ? 'لطفاً تکرار رمز عبور جدید را وارد کنید.' : 'Please confirm your new password.');
      return;
    }
    if (password !== confirmPassword) {
      setError(fa ? 'رمز عبور جدید و تکرار آن یکسان نیستند.' : 'Passwords do not match.');
      return;
    }
    setBusy(true);
    setError('');
    setNotice('');
    try {
      const res = await accountPost('reset', {
        email: email.trim(),
        code: otp,
        password,
        confirmPassword,
        purpose: 'reset',
        language: fa ? 'fa' : 'en',
      });
      const data = await res.json().catch(() => null);
      if (!res.ok) {
        setSlotStatus('error');
        throw new Error(data?.error || (fa ? 'کد درست نیست یا منقضی شده.' : 'Invalid or expired code.'));
      }
      setSlotStatus('success');
      setNotice(fa ? 'رمز عبور با موفقیت تغییر یافت!' : 'Password updated successfully!');
      window.setTimeout(() => {
        window.location.assign('/login?reset=1');
      }, 750);
    } catch (err) {
      setError(err instanceof Error ? err.message : fa ? 'تغییر رمز انجام نشد.' : 'Reset failed.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <AuthShell
      active="/forgot-password"
      particleWord="RESET ACCESS"
      headlineStartFa="بازیابی"
      headlineHighlightFa="رمز عبور"
      headlineStartEn="Recover your"
      headlineHighlightEn="account access"
      topPromptFa="رمز عبور را به یاد آوردید؟"
      topPromptEn="Remembered your password?"
      topLinkLabelFa="بازگشت به ورود"
      topLinkLabelEn="Back to Sign in"
      topLinkHref="/login"
      cardTitleFa={step === 'email' ? 'فراموشی رمز عبور' : 'کد بازیابی و رمز تازه'}
      cardTitleEn={step === 'email' ? 'Forgot your password?' : 'Enter OTP & New Password'}
      cardSubtitleFa={
        step === 'email'
          ? 'ایمیل حساب خود را وارد کنید تا کد ۶ رقمی بازیابی برایتان ارسال شود.'
          : 'کد ایمیل را وارد کنید و رمز عبور جدید خود را تنظیم نمایید.'
      }
      cardSubtitleEn={
        step === 'email'
          ? 'Enter your account email to receive a 6-digit recovery code.'
          : 'Enter the 6-digit code and set your new password.'
      }
      backdrop={
        <DarkVeil
          color={paletteConfig.primary}
          speed={0.45}
          glow={0.45}
          grain={0.03}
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

      {step === 'email' ? (
        <form noValidate onSubmit={handleEmailSubmit} className="space-y-4">
          <label className="grid gap-1.5 text-xs font-semibold text-[var(--text-primary)]">
            <span>{fa ? 'ایمیل حساب' : 'Account Email'}</span>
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

          <TurnstileWidget
            action="send-code"
            onToken={setTurnstileToken}
            resetKey={turnstileReset}
          />

          <button type="submit" disabled={busy || !turnstileToken} className="pimx-cta-primary w-full justify-center py-3 text-sm font-bold disabled:opacity-60">
            {busy ? (fa ? 'در حال ارسال…' : 'Sending…') : fa ? 'ارسال کد بازیابی' : 'Send Recovery Code'}
          </button>
        </form>
      ) : (
        <form noValidate onSubmit={handleResetSubmit} className="space-y-4">
          <div className="flex justify-center">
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
              accentColor={paletteConfig.primary}
              inkColor={paletteConfig.textPrimary}
              slotColor={isDark ? '#1c1c21' : '#eceae4'}
              digitColor={isDark ? '#09090b' : '#ffffff'}
              dangerColor="#ef4444"
              slotSize={44}
              gap={8}
              radius={12}
            />
          </div>

          <label className="grid gap-1.5 text-xs font-semibold text-[var(--text-primary)]">
            <span>{fa ? 'رمز عبور جدید (حداقل ۱۲ کاراکتر)' : 'New Password (min 12 chars)'}</span>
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

          <label className="grid gap-1.5 text-xs font-semibold text-[var(--text-primary)]">
            <span>{fa ? 'تکرار رمز عبور جدید' : 'Confirm New Password'}</span>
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
                  ? fa ? 'رمز عبور جدید و تکرار آن مطابقت دارند.' : 'Passwords match.'
                  : fa ? 'تکرار رمز عبور با رمز جدید یکسان نیست.' : 'Passwords do not match.'}
              </span>
            )}
          </label>

          <button type="submit" disabled={busy || otp.length !== 6} className="pimx-cta-primary w-full justify-center py-3 text-sm font-bold disabled:opacity-60">
            {busy ? (fa ? 'در حال ثبت…' : 'Updating…') : fa ? 'تغییر رمز عبور' : 'Update Password'}
          </button>

          {cooldown === 0 && (
            <TurnstileWidget
              action="send-code"
              onToken={setTurnstileToken}
              resetKey={turnstileReset}
            />
          )}

          <div className="flex items-center justify-between text-xs">
            <button
              type="button"
              onClick={() => {
                setStep('email');
                setError('');
                setNotice('');
                setTurnstileToken(null);
                setTurnstileReset((k) => k + 1);
              }}
              className="inline-flex items-center gap-1 font-semibold text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
            >
              <ArrowRight className="h-3.5 w-3.5 ltr:rotate-180" />
              <span>{fa ? 'تغییر ایمیل' : 'Change email'}</span>
            </button>
            <button
              type="button"
              disabled={busy || cooldown > 0 || !turnstileToken}
              onClick={() => void sendResetOtp()}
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
        </form>
      )}
    </AuthShell>
  );
}
