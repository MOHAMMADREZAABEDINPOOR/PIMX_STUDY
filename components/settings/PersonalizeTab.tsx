'use client';

import { useEffect, useState, type FormEvent } from 'react';
import { motion } from 'motion/react';
import {
  AlertCircle,
  CheckCircle2,
  Eye,
  EyeOff,
  KeyRound,
  Lock,
  LogOut,
  Server,
  Shield,
  ShieldCheck,
  Sparkles,
  UserCheck,
} from 'lucide-react';
import type { Language } from '@/lib/types';
import { accountPost, useAccount } from '@/components/site/AccountContext';
import {
  AvatarPicker,
  UserAvatarBadge,
  loadUserAvatarProfile,
  type UserAvatarProfile,
} from '@/components/ui/avatar-picker';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '@/components/ui/animate-primitives';
import { GlowButton, LiquidButton } from '@/components/ui/animated-buttons';

interface PersonalizeTabProps {
  language: Language;
  onToast: (msg: string, tone?: 'info' | 'success' | 'warning' | 'danger') => void;
}

export function PersonalizeTab({ language, onToast }: PersonalizeTabProps) {
  const fa = language === 'fa';
  const { account, checking, providers, refresh } = useAccount();
  const [profile, setProfile] = useState<UserAvatarProfile>(() => loadUserAvatarProfile());
  const [showCurrentPass, setShowCurrentPass] = useState(false);
  const [showNewPass, setShowNewPass] = useState(false);
  const [showConfirmPass, setShowConfirmPass] = useState(false);
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [activityEmails, setActivityEmails] = useState(true);
  const [activityEmailsLoaded, setActivityEmailsLoaded] = useState(false);
  const [notice, setNotice] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const accountId = account?.id;

  useEffect(() => {
    if (!accountId) return;
    let active = true;
    fetch('/api/account/activity-emails', { cache: 'no-store' })
      .then((response) => response.ok ? response.json() : null)
      .then((data) => {
        if (active && data && typeof data.enabled === 'boolean') setActivityEmails(data.enabled);
      })
      .catch(() => {})
      .finally(() => { if (active) setActivityEmailsLoaded(true); });
    return () => { active = false; };
  }, [accountId]);

  const passStrength = Math.min(4, Math.floor(newPassword.length / 4));

  async function runAccountAction(action: string, payload: Record<string, unknown> = {}) {
    setBusy(true);
    setNotice(null);
    try {
      const response = await accountPost(action, { ...payload, language });
      const data = await response.json().catch(() => null);
      if (!response.ok) {
        const msg = data?.error || (fa ? 'درخواست انجام نشد.' : 'Request failed.');
        setNotice({ type: 'error', text: msg });
        onToast(msg, 'danger');
        return false;
      }

      if (action === 'logout') {
        await refresh();
        window.location.href = '/';
        return true;
      }

      if (action === 'password') {
        const msg = fa ? 'رمز عبور با موفقیت تغییر یافت.' : 'Password updated successfully.';
        setNotice({ type: 'success', text: msg });
        onToast(msg, 'success');
        setNewPassword('');
        setConfirmPassword('');
        return true;
      }

      if (action === 'revoke') {
        const msg = fa ? 'نشست سایر دستگاه‌ها با موفقیت بسته شد.' : 'Other active sessions signed out.';
        setNotice({ type: 'success', text: msg });
        onToast(msg, 'success');
        return true;
      }

      return true;
    } catch {
      const msg = fa ? 'خطا در ارتباط با سرور.' : 'Network connection failed.';
      setNotice({ type: 'error', text: msg });
      onToast(msg, 'danger');
      return false;
    } finally {
      setBusy(false);
    }
  }

  function handlePasswordSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const raw = Object.fromEntries(new FormData(form));
    const cur = typeof raw.currentPassword === 'string' ? raw.currentPassword : '';
    const next = typeof raw.password === 'string' ? raw.password : '';
    const confirm = typeof raw.confirmPassword === 'string' ? raw.confirmPassword : '';
    if (!cur) {
      setNotice({ type: 'error', text: fa ? 'لطفاً رمز عبور فعلی را وارد کن.' : 'Please enter your current password.' });
      return;
    }
    if (next.length < 12) {
      setNotice({ type: 'error', text: fa ? 'رمز جدید باید دست‌کم ۱۲ کاراکتر باشد.' : 'New password must be at least 12 characters.' });
      return;
    }
    if (!confirm) {
      setNotice({ type: 'error', text: fa ? 'لطفاً تکرار رمز عبور جدید را وارد کن.' : 'Please confirm your new password.' });
      return;
    }
    if (next !== confirm) {
      setNotice({ type: 'error', text: fa ? 'رمز عبور جدید و تکرار آن یکسان نیستند.' : 'New passwords do not match.' });
      return;
    }
    void runAccountAction('password', raw).then((ok) => {
      if (ok) form.reset();
    });
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h3 className="text-base font-bold text-[var(--text-primary)]">
            {fa ? 'شخصی‌سازی، پروفایل و امنیت حساب' : 'Personalize, Profile & Account Security'}
          </h3>
          <p className="mt-1 text-xs leading-relaxed text-[var(--text-secondary)]">
            {fa
              ? 'نام نمایشی، آواتار اختصاصی، رمز عبور، نشست دستگاه‌ها و سرویس‌های متصل حساب خودت را یکجا مدیریت کن.'
              : 'Manage your display name, custom avatar, password, active device sessions, and assigned services.'}
          </p>
        </div>

        {account?.role === 'admin' && (
          <GlowButton href="/admin" className="min-h-9 rounded-xl px-4 py-1.5 text-xs">
            <ShieldCheck className="h-3.5 w-3.5" />
            <span>{fa ? 'ورود به پنل مدیریت' : 'Admin Dashboard'}</span>
          </GlowButton>
        )}
      </div>

      {notice && (
        <motion.div
          initial={{ opacity: 0, y: -6 }}
          animate={{ opacity: 1, y: 0 }}
          role={notice.type === 'error' ? 'alert' : 'status'}
          className={`flex items-center gap-2.5 rounded-2xl border px-4 py-3 text-xs font-medium ${
            notice.type === 'error'
              ? 'border-rose-500/35 bg-rose-500/10 text-rose-400'
              : 'border-emerald-500/35 bg-emerald-500/10 text-emerald-400'
          }`}
        >
          {notice.type === 'error' ? (
            <AlertCircle className="h-4 w-4 shrink-0" />
          ) : (
            <CheckCircle2 className="h-4 w-4 shrink-0" />
          )}
          <span>{notice.text}</span>
        </motion.div>
      )}

      {/* Identity Overview Banner */}
      <div className="rounded-2xl border border-[var(--border-strong)] bg-[var(--bg-canvas)] p-4 sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex min-w-0 items-center gap-3.5">
            <UserAvatarBadge avatarId={profile.avatarId} size="lg" />
            <div className="min-w-0">
              {(() => {
                const shownName = profile.displayName || account?.username || (fa ? 'کاربر PIMXSTUDY' : 'PIMXSTUDY Student');
                const persianName = /[\u0600-\u06FF]/.test(shownName);
                return (
                  <div className={`flex flex-wrap items-center gap-2 ${persianName ? 'justify-start' : 'justify-start'}`}>
                    <h4
                      dir={persianName ? 'rtl' : 'ltr'}
                      className={`truncate text-base text-[var(--text-primary)] ${
                        persianName
                          ? 'text-right font-extrabold'
                          : 'rounded-lg bg-white/[0.04] px-2 py-0.5 text-left font-sans font-bold tracking-tight'
                      }`}
                    >
                      {shownName}
                    </h4>
                    {account && (
                      <span className="inline-flex items-center gap-1 rounded-full border border-[var(--accent)]/40 bg-[var(--accent-soft)] px-2.5 py-0.5 text-[11px] font-bold text-[var(--accent)]">
                        <Sparkles className="h-3 w-3" />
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
                    )}
                  </div>
                );
              })()}
              <p dir="ltr" className="mt-1 truncate text-start font-mono text-xs text-[var(--text-secondary)]">
                {checking
                  ? fa
                    ? 'در حال بررسی نشست…'
                    : 'Checking session…'
                  : account?.email || (fa ? 'حالت محلی بدون حساب ابری' : 'Local guest session')}
              </p>
            </div>
          </div>

          {!checking && !account && (
            <LiquidButton href="/login?next=/chat?settings=personalize" className="min-h-9 rounded-xl px-4 py-1.5 text-xs">
              <UserCheck className="h-3.5 w-3.5" />
              <span>{fa ? 'ورود / ثبت‌نام حساب' : 'Sign In / Create Account'}</span>
            </LiquidButton>
          )}
        </div>
      </div>

      {account && (
        <section className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-indigo-500/25 bg-gradient-to-br from-indigo-500/10 via-[var(--bg-canvas)] to-violet-500/10 p-4 sm:p-5">
          <div className="max-w-xl">
            <h4 className="text-sm font-bold text-[var(--text-primary)]">
              {fa ? 'ایمیل‌های زندهٔ فعالیت و دستاورد' : 'Activity & milestone emails'}
            </h4>
            <p className="mt-1 text-xs leading-relaxed text-[var(--text-secondary)]">
              {fa ? 'گزارش هفتگی زمان فعال و توکن‌های ثبت‌شده، به‌علاوهٔ تبریک اولین ۱۰۰ دقیقهٔ مطالعه. این پیام‌ها پیش‌فرض روشن‌اند و هر زمان خواستی می‌توانی خاموششان کنی.' : 'A weekly recap of active time and reported tokens, plus a note for your first 100 minutes. On by default; turn them off whenever you like.'}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              disabled={busy || !activityEmailsLoaded}
              aria-pressed={activityEmails}
              onClick={() => void runAccountAction('activity-emails', { enabled: !activityEmails }).then((ok) => {
                if (ok) {
                  setActivityEmails((value) => !value);
                  onToast(fa ? 'تنظیم ایمیل‌های فعالیتی ذخیره شد.' : 'Activity email preference saved.', 'success');
                }
              })}
              className={`inline-flex min-h-10 items-center gap-2 rounded-full border px-4 text-xs font-bold transition disabled:opacity-50 ${activityEmails ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-400' : 'border-[var(--border-strong)] bg-[var(--bg-surface)] text-[var(--text-secondary)]'}`}
            >
              <span className={`h-2 w-2 rounded-full ${activityEmails ? 'bg-emerald-400' : 'bg-[var(--text-muted)]'}`} />
              {activityEmails ? (fa ? 'روشن' : 'On') : (fa ? 'خاموش' : 'Off')}
            </button>
            <button
              type="button"
              disabled={busy || !activityEmails}
              onClick={() => void runAccountAction('test-activity-email', {}).then((ok) => {
                if (ok) {
                  onToast(fa ? 'ایمیل آزمایشی به جیمیل شما ارسال شد (پوشهٔ Spam را هم چک کنید).' : 'Test email sent to your inbox.', 'success');
                }
              })}
              className="inline-flex min-h-10 items-center gap-1.5 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3.5 text-xs font-semibold text-[var(--text-secondary)] transition hover:border-[var(--accent)] hover:text-[var(--text-primary)] disabled:opacity-40"
            >
              {fa ? 'ارسال ایمیل تست' : 'Send test email'}
            </button>
          </div>
        </section>
      )}

      {/* Avatar & Custom Display Name Picker */}
      <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-4 sm:p-5">
        <AvatarPicker
          language={language}
          initialName={account?.username || ''}
          onSaved={(saved) => {
            setProfile(saved);
            onToast(
              fa ? 'آواتار و نام نمایشی ذخیره شد.' : 'Avatar & display name updated.',
              'success'
            );
          }}
        />
      </div>

      {account && (
        <div className="grid gap-5 lg:grid-cols-2">
          {/* Assigned Managed Services */}
          <div className="flex flex-col justify-between rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-4 sm:p-5">
            <div>
              <div className="mb-3 flex items-center gap-2">
                <Server className="h-4 w-4 text-[var(--accent)]" />
                <h4 className="text-sm font-bold text-[var(--text-primary)]">
                  {fa ? 'سرویس‌های اختصاص‌یافته به حساب' : 'Assigned Account Services'}
                </h4>
              </div>

              {providers.length > 0 ? (
                <ul className="space-y-2">
                  {providers.map((p) => (
                    <li
                      key={p.id}
                      className="flex items-center justify-between gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3.5 py-2.5 text-xs"
                    >
                      <span className="font-bold text-[var(--text-primary)]">{p.name}</span>
                      <span dir="ltr" className="truncate font-mono text-[11px] text-[var(--accent)]">
                        {p.models[0]?.name}
                      </span>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="rounded-xl border border-dashed border-[var(--border-subtle)] bg-[var(--bg-surface)]/50 p-4 text-xs leading-relaxed text-[var(--text-muted)]">
                  {fa
                    ? 'هنوز سرویس اختصاصی از سوی مدیر فعال نشده است. می‌توانید کلید API شخصی خودتان را در تب «ارائه‌دهندگان» اضافه کنید.'
                    : 'No managed providers assigned yet. You can add your own API keys in Providers.'}
                </p>
              )}
            </div>

            <div className="mt-5 flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border-subtle)] pt-4">
              <AlertDialog>
                <AlertDialogTrigger className="inline-flex min-h-9 cursor-pointer items-center gap-1.5 rounded-xl border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3.5 py-1.5 text-xs font-semibold text-[var(--text-primary)] transition-colors hover:bg-[var(--bg-elevated)]">
                  <Shield className="h-3.5 w-3.5 text-[var(--accent)]" />
                  <span>{fa ? 'بستن نشست سایر دستگاه‌ها' : 'Revoke Other Sessions'}</span>
                </AlertDialogTrigger>
                <AlertDialogContent dir={fa ? 'rtl' : 'ltr'}>
                  <AlertDialogHeader>
                    <AlertDialogTitle>
                      {fa ? 'بستن نشست سایر دستگاه‌ها' : 'Sign out other active devices?'}
                    </AlertDialogTitle>
                    <AlertDialogDescription>
                      {fa
                        ? 'نشست فعال روی این مرورگر باز می‌ماند اما تمام دستگاه‌ها و مرورگرهای دیگر فوراً خارج می‌شوند.'
                        : 'Your current session stays active, while all other browsers and devices will be signed out immediately.'}
                    </AlertDialogDescription>
                  </AlertDialogHeader>
                  <AlertDialogFooter>
                    <AlertDialogCancel className="inline-flex min-h-9 cursor-pointer items-center justify-center rounded-xl border border-[var(--border-strong)] bg-[var(--bg-canvas)] px-4 text-xs font-semibold text-[var(--text-secondary)] hover:text-[var(--text-primary)]">
                      {fa ? 'انصراف' : 'Cancel'}
                    </AlertDialogCancel>
                    <AlertDialogAction
                      disabled={busy}
                      onClick={() => void runAccountAction('revoke')}
                    >
                      {fa ? 'تأیید و خروج سایر دستگاه‌ها' : 'Confirm Sign Out Others'}
                    </AlertDialogAction>
                  </AlertDialogFooter>
                </AlertDialogContent>
              </AlertDialog>

              <button
                type="button"
                disabled={busy}
                onClick={() => void runAccountAction('logout')}
                className="inline-flex min-h-9 items-center gap-1.5 rounded-xl border border-rose-500/35 bg-rose-500/10 px-3.5 py-1.5 text-xs font-bold text-rose-400 transition hover:bg-rose-500/20 disabled:opacity-50"
              >
                <LogOut className="h-3.5 w-3.5" />
                <span>{fa ? 'خروج از حساب' : 'Sign Out'}</span>
              </button>
            </div>
          </div>

          {/* Change Password Form */}
          <form
            noValidate
            onSubmit={handlePasswordSubmit}
            className="flex flex-col justify-between space-y-4 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-4 sm:p-5"
          >
            <div className="space-y-3.5">
              <div className="flex items-center gap-2">
                <KeyRound className="h-4 w-4 text-[var(--accent)]" />
                <div>
                  <h4 className="text-sm font-bold text-[var(--text-primary)]">
                    {fa ? 'تغییر رمز عبور' : 'Change Password'}
                  </h4>
                  <p className="text-[11px] text-[var(--text-secondary)]">
                    {fa
                      ? 'با تغییر رمز، سایر دستگاه‌ها نیاز به ورود مجدد دارند.'
                      : 'Updating your password revokes other devices.'}
                  </p>
                </div>
              </div>

              <label className="grid gap-1.5 text-xs font-semibold text-[var(--text-secondary)]">
                <span>{fa ? 'رمز عبور فعلی' : 'Current Password'}</span>
                <div className="relative">
                  <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--text-muted)]" />
                  <input
                    dir="ltr"
                    name="currentPassword"
                    type={showCurrentPass ? 'text' : 'password'}
                    autoComplete="current-password"
                    className="h-10 w-full rounded-xl border border-[var(--border-strong)] bg-[var(--bg-surface)] pl-11 pr-11 text-left text-xs text-[var(--text-primary)] outline-none transition focus:border-[var(--accent)] focus:ring-2 focus:ring-[var(--accent)]/25 placeholder:text-[var(--text-muted)]"
                  />
                  <button
                    type="button"
                    onClick={() => setShowCurrentPass((v) => !v)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                    aria-label="Toggle current password"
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
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    className="h-10 w-full rounded-xl border border-[var(--border-strong)] bg-[var(--bg-surface)] pl-11 pr-11 text-left text-xs text-[var(--text-primary)] outline-none transition focus:border-[var(--accent)] focus:ring-2 focus:ring-[var(--accent)]/25 placeholder:text-[var(--text-muted)]"
                  />
                  <button
                    type="button"
                    onClick={() => setShowNewPass((v) => !v)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                    aria-label="Toggle new password"
                  >
                    {showNewPass ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
                {newPassword.length > 0 && (
                  <div dir="ltr" className="grid grid-cols-4 gap-1 pt-0.5">
                    {[1, 2, 3, 4].map((seg) => (
                      <span
                        key={seg}
                        className={`h-1 rounded-full transition-colors ${
                          passStrength >= seg
                            ? seg >= 3
                              ? 'bg-emerald-500'
                              : 'bg-amber-400'
                            : 'bg-[var(--border-strong)]'
                        }`}
                      />
                    ))}
                  </div>
                )}
              </label>

              <label className="grid gap-1.5 text-xs font-semibold text-[var(--text-secondary)]">
                <span>{fa ? 'تکرار رمز عبور جدید' : 'Confirm New Password'}</span>
                <div className="relative">
                  <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--text-muted)]" />
                  <input
                    dir="ltr"
                    name="confirmPassword"
                    type={showConfirmPass ? 'text' : 'password'}
                    autoComplete="new-password"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    className={`h-10 w-full rounded-xl border bg-[var(--bg-surface)] pl-11 pr-11 text-left text-xs text-[var(--text-primary)] outline-none transition placeholder:text-[var(--text-muted)] ${
                      confirmPassword.length > 0 && confirmPassword !== newPassword
                        ? 'border-rose-500/60 focus:border-rose-500 focus:ring-2 focus:ring-rose-500/25'
                        : confirmPassword.length > 0 && confirmPassword === newPassword
                          ? 'border-emerald-500/60 focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/25'
                          : 'border-[var(--border-strong)] focus:border-[var(--accent)] focus:ring-2 focus:ring-[var(--accent)]/25'
                    }`}
                  />
                  <button
                    type="button"
                    onClick={() => setShowConfirmPass((v) => !v)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                    aria-label="Toggle confirm password"
                  >
                    {showConfirmPass ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
                {confirmPassword.length > 0 && (
                  <span className={`text-[11px] font-medium ${confirmPassword === newPassword ? 'text-emerald-400' : 'text-rose-400'}`}>
                    {confirmPassword === newPassword
                      ? fa ? 'رمز عبور جدید و تکرار آن مطابقت دارند.' : 'Passwords match.'
                      : fa ? 'تکرار رمز عبور با رمز جدید یکسان نیست.' : 'Passwords do not match.'}
                  </span>
                )}
              </label>
            </div>

            <button
              type="submit"
              disabled={busy}
              className="min-h-10 w-full rounded-xl bg-[var(--accent-cta)] px-4 text-xs font-bold text-[var(--accent-cta-fg)] shadow-sm transition-opacity hover:opacity-95 disabled:opacity-50"
            >
              {busy
                ? fa
                  ? 'در حال ذخیره…'
                  : 'Updating…'
                : fa
                  ? 'به‌روزرسانی رمز عبور'
                  : 'Update Password'}
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
