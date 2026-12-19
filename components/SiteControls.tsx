'use client';

import { useEffect, useState, useSyncExternalStore } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import Link from 'next/link';
import {
  ArrowUpLeft,
  Check,
  Download,
  Globe,
  Menu,
  Moon,
  Palette,
  Plus,
  Share,
  Sun,
  X,
} from 'lucide-react';
import { usePWAInstall, useServiceWorker } from '@/hooks/use-pwa';
import { useSitePrefs } from '@/components/site/SiteContext';
import { SITE_THEME_LIST } from '@/lib/themes';
import SwitchButton from '@/components/ui/switch-button';

const MotionLink = motion.create(Link);

export function SiteWorker() {
  useServiceWorker();
  return null;
}

export function SiteHeaderPrefs() {
  const { language, theme, fa, setTheme, toggleLanguage } = useSitePrefs();

  return (
    <div className="relative flex items-center gap-1.5">
      {/* Dark / Light Circular View-Transition Theme Toggle */}
      <SwitchButton
        size="default"
        theme={theme === 'light' ? 'light' : 'dark'}
        onThemeChange={setTheme}
        language={language}
      />

      {/* Language Toggle */}
      <button
        type="button"
        onClick={toggleLanguage}
        aria-label={fa ? 'Switch language to English' : 'تغییر زبان به فارسی'}
        className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 text-xs font-bold text-[var(--text-primary)] transition-colors hover:border-[var(--accent)]"
      >
        <Globe className="h-3.5 w-3.5 text-[var(--accent)]" />
        <span dir="ltr">{language === 'fa' ? 'EN' : 'FA'}</span>
      </button>
    </div>
  );
}

export function MobileNavDrawer({
  links,
  active,
  chatHref = '/chat',
  hidePrefs = false,
}: {
  links: ReadonlyArray<{ href: string; fa: string; en: string }>;
  active: string;
  chatHref?: string;
  hidePrefs?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const { fa } = useSitePrefs();

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    const onResize = () => {
      if (window.innerWidth >= 1024) setOpen(false);
    };
    window.addEventListener('keydown', onKey);
    window.addEventListener('resize', onResize);
    return () => {
      window.removeEventListener('keydown', onKey);
      window.removeEventListener('resize', onResize);
    };
  }, [open]);

  return (
    <div className="flex items-center gap-2 lg:hidden">
      {!hidePrefs && <SiteHeaderPrefs />}
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        aria-label={open ? (fa ? 'بستن منو' : 'Close menu') : (fa ? 'باز کردن منو' : 'Open menu')}
        className={`relative z-50 flex h-9 w-9 sm:h-10 sm:w-10 items-center justify-center rounded-xl border transition-colors ${
          open
            ? 'border-[var(--accent)] bg-[var(--accent)] text-[var(--accent-cta-fg)]'
            : 'border-[var(--border-strong)] bg-[var(--bg-surface)] text-[var(--text-primary)]'
        }`}
      >
        {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
      </button>

      <AnimatePresence>
        {open && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2 }}
              onClick={() => setOpen(false)}
              className="fixed inset-0 z-40 bg-black/65"
            />
            <motion.nav
              initial={{ opacity: 0, y: -14, scale: 0.97 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -10, scale: 0.97 }}
              transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
              aria-label={fa ? 'صفحه‌ها در موبایل' : 'Mobile pages'}
              className="fixed inset-x-4 top-[78px] z-50 rounded-3xl border border-[var(--border-strong)] bg-[var(--bg-surface)] p-4 shadow-[var(--shadow-soft)]"
            >
              <div className="grid gap-1">
                {links.map((item, idx) => {
                  const isCurrent = active === item.href;
                  return (
                    <MotionLink
                      key={item.href}
                      href={item.href}
                      onClick={() => setOpen(false)}
                      initial={{ opacity: 0, x: 10 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: idx * 0.04, duration: 0.2 }}
                      aria-current={isCurrent ? 'page' : undefined}
                      className={`flex min-h-[44px] items-center justify-between rounded-xl px-4 text-sm font-semibold transition-colors ${
                        isCurrent
                          ? 'bg-[var(--accent-soft)] text-[var(--accent)]'
                          : 'text-[var(--text-primary)] hover:bg-[var(--bg-elevated)]'
                      }`}
                    >
                      <span>{fa ? item.fa : item.en}</span>
                      {isCurrent && <span className="h-2 w-2 rounded-full bg-[var(--accent)]" />}
                    </MotionLink>
                  );
                })}
              </div>

              <div className="mt-4 border-t border-[var(--border-subtle)] pt-4">
                <Link
                  href={chatHref}
                  onClick={() => setOpen(false)}
                  className="pimx-cta-primary flex min-h-[46px] w-full items-center justify-center gap-2 rounded-xl px-5 text-sm font-bold"
                >
                  <span>{fa ? 'ورود به فضای چت' : 'Open Study Workspace'}</span>
                  <ArrowUpLeft className="h-4 w-4" />
                </Link>
              </div>
            </motion.nav>
          </>
        )}
      </AnimatePresence>
    </div>
  );
}

export function InstallControl({ detailed = false }: { detailed?: boolean }) {
  const { isInstallable, isInstalled, isIOS, isInAppBrowser, install } = usePWAInstall();
  const { fa } = useSitePrefs();
  const [open, setOpen] = useState(detailed);
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState('');

  async function act() {
    if (!isInstallable) {
      setOpen((prev) => !prev || detailed);
      return;
    }
    setBusy(true);
    try {
      if (!(await install())) {
        setNote(
          fa
            ? 'نصب تأیید نشد. می‌توانی از منوی مرورگر دوباره امتحان کنی.'
            : 'Install was dismissed. You can retry from the browser menu.'
        );
        setOpen(true);
      }
    } catch {
      setNote(
        fa
          ? 'پنجرهٔ نصب باز نشد. از راهنمای مرورگر استفاده کن.'
          : 'Browser install prompt could not open. Use manual menu steps below.'
      );
      setOpen(true);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="site-install-control relative">
      <button
        type="button"
        className={detailed ? 'pimx-cta-primary' : 'pimx-cta-secondary'}
        disabled={busy || isInstalled}
        aria-expanded={open}
        aria-controls={detailed ? 'install-steps-detail' : 'install-steps'}
        onClick={() => void act()}
      >
        {isInstalled ? <Check className="h-4 w-4" /> : <Download className="h-4 w-4" />}
        <span>
          {isInstalled
            ? fa
              ? 'نصب شده'
              : 'Installed'
            : busy
              ? fa
                ? 'منتظر تأیید مرورگر…'
                : 'Waiting for browser…'
              : fa
                ? 'نصب وب‌اپ با لوگوی اصلی'
                : 'Install Web App'}
        </span>
      </button>
      {!isInstalled && open && (
        <div
          className={
            detailed
              ? 'mt-5 max-w-xl rounded-2xl border border-[var(--border-strong)] bg-[var(--bg-surface)] p-5 text-sm text-[var(--text-secondary)]'
              : 'absolute inset-e-0 top-[calc(100%+10px)] z-30 w-[min(360px,calc(100vw-32px))] rounded-2xl border border-[var(--border-strong)] bg-[var(--bg-surface)] p-5 text-sm text-[var(--text-secondary)] shadow-[var(--shadow-soft)]'
          }
          id={detailed ? 'install-steps-detail' : 'install-steps'}
        >
          {!detailed && (
            <div className="mb-2 flex items-center justify-between">
              <strong className="text-xs font-bold text-[var(--accent)]">
                {fa ? 'راهنمای نصب PIMXSTUDY' : 'Install PIMXSTUDY PWA'}
              </strong>
              <button
                type="button"
                className="flex h-8 w-8 items-center justify-center rounded-lg text-[var(--text-muted)] hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)]"
                aria-label={fa ? 'بستن راهنمای نصب' : 'Close install guide'}
                onClick={() => setOpen(false)}
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          )}
          {note && (
            <p role="status" className="mb-3 rounded-xl bg-[var(--accent-soft)] px-3 py-2 text-xs text-[var(--accent)]">
              {note}
            </p>
          )}
          {isIOS ? (
            <p className="leading-relaxed">
              {fa ? (
                <>
                  صفحه را در Safari باز کن. <Share className="inline h-4 w-4 text-[var(--accent)]" /> اشتراک‌گذاری
                  را بزن، بعد <strong lang="en">Add to Home Screen</strong> را انتخاب کن و{' '}
                  <Plus className="inline h-4 w-4 text-[var(--accent)]" /> افزودن را بزن.
                </>
              ) : (
                <>
                  Open in Safari, tap Share <Share className="inline h-4 w-4 text-[var(--accent)]" />, then choose{' '}
                  <strong>Add to Home Screen</strong> and tap Add.
                </>
              )}
            </p>
          ) : (
            <ul className="list-disc space-y-2 ps-5 leading-relaxed">
              <li>
                <strong className="text-[var(--text-primary)]">{fa ? 'اندروید:' : 'Android:'}</strong>{' '}
                {fa
                  ? isInAppBrowser
                    ? 'ابتدا صفحه را از منوی بالا در مرورگر Google Chrome باز کن، سپس روی «نصب برنامه» بزن (نه «ایجاد میانبر») تا بدون لوگوی کروم در لیست برنامه‌های گوشی نصب شود.'
                    : 'در Chrome روی دکمهٔ «نصب وب‌اپ» یا از منوی سه‌نقطه گزینهٔ «نصب برنامه / Install app» را بزن (اگر «افزودن به صفحهٔ اصلی» را زدی حتماً «نصب / Install» را انتخاب کن، نه «ایجاد میانبر / Create shortcut») تا بدون لوگوی کروم در لیست برنامه‌های گوشی نصب شود.'
                  : isInAppBrowser
                    ? 'Open this page in Google Chrome first, then tap Install app (not Create shortcut) so Android installs it cleanly in your App Drawer without a Chrome badge.'
                    : 'Tap Install Web App or choose "Install app" in Chrome menu (if using Add to Home screen, pick "Install", not "Create shortcut") so Android installs PIMXSTUDY into your App Drawer with no Chrome badge.'}
              </li>
              <li>
                <strong className="text-[var(--text-primary)]">{fa ? 'رایانه:' : 'Desktop:'}</strong>{' '}
                {fa
                  ? 'در Chrome یا Edge روی نشانگر نصب در نوار آدرس بزن؛ در Safari مک از File → Add to Dock استفاده کن.'
                  : 'Click the install icon in Chrome/Edge address bar, or File → Add to Dock in Safari macOS.'}
              </li>
            </ul>
          )}
        </div>
      )}
    </div>
  );
}

const CHOICE_KEY = 'darsai-analytics-choice-v1';
const subscribeStorage = (callback: () => void) => {
  window.addEventListener('storage', callback);
  return () => window.removeEventListener('storage', callback);
};
function readChoice() {
  try {
    return localStorage.getItem(CHOICE_KEY);
  } catch {
    return null;
  }
}

export function CookieChoice({ enabled, path }: { enabled: boolean; path: string }) {
  const stored = useSyncExternalStore(subscribeStorage, readChoice, () => 'pending');
  const { fa } = useSitePrefs();
  const [decision, setDecision] = useState<string>();
  const choice = decision ?? stored;
  const [open, setOpen] = useState<boolean>();
  const visible = open ?? choice === null;

  useEffect(() => {
    if (!enabled || choice !== 'allow' || !path) return;
    if (navigator.doNotTrack === '1') return;
    fetch('/api/analytics', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ path }),
      keepalive: true,
    }).catch(() => {});
  }, [choice, enabled, path]);

  function save(value: 'essential' | 'allow') {
    try {
      localStorage.setItem(CHOICE_KEY, value);
    } catch {
      // Ignore storage error
    }
    setDecision(value);
    setOpen(false);
  }

  return (
    <div className="inline-flex items-center gap-3">
      <button
        type="button"
        className="text-xs text-[var(--text-muted)] underline decoration-[var(--border-strong)] underline-offset-4 transition-colors hover:text-[var(--accent)]"
        onClick={() => setOpen((v) => !v)}
      >
        {fa ? 'تنظیمات داده و کوکی' : 'Data & cookies'}
      </button>
      {visible && (
        <aside
          className="fixed inset-x-4 bottom-20 z-40 mx-auto flex max-w-2xl flex-wrap items-center justify-between gap-4 rounded-2xl border border-[var(--border-strong)] bg-[var(--bg-surface)] p-4 shadow-[var(--shadow-soft)] md:bottom-5"
          aria-label={fa ? 'انتخاب ذخیرهٔ داده و تحلیل' : 'Data and analytics preference'}
        >
          <div className="min-w-0 flex-1">
            <strong className="block text-sm text-[var(--text-primary)]">
              {fa ? 'ذخیرهٔ داده روی همین دستگاه' : 'Local browser storage'}
            </strong>
            <p className="mt-1 text-xs leading-relaxed text-[var(--text-secondary)]">
              {fa ? (
                <>
                  تنظیمات و گفت‌وگو برای کارکرد برنامه در مرورگر ذخیره می‌شوند.{' '}
                  {enabled
                    ? 'تحلیل بازدید فقط با اجازهٔ تو فعال می‌شود.'
                    : 'تحلیل بازدید در این نسخه فعال نیست.'}{' '}
                  <a href="/privacy" className="text-[var(--accent)] underline underline-offset-4">
                    سیاست حریم خصوصی
                  </a>
                </>
              ) : (
                <>
                  Chats and keys stay strictly in your browser IndexedDB.{' '}
                  <a href="/privacy" className="text-[var(--accent)] underline underline-offset-4">
                    Privacy policy
                  </a>
                </>
              )}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              className="pimx-cta-secondary !min-h-[40px] !px-4 !text-xs"
              onClick={() => save('essential')}
            >
              {enabled ? (fa ? 'فقط ضروری' : 'Essential only') : fa ? 'متوجه شدم' : 'Got it'}
            </button>
            {enabled && (
              <button
                type="button"
                className="pimx-cta-primary !min-h-[40px] !px-4 !text-xs"
                onClick={() => save('allow')}
              >
                {fa ? 'اجازهٔ تحلیل' : 'Allow analytics'}
              </button>
            )}
          </div>
        </aside>
      )}
    </div>
  );
}
