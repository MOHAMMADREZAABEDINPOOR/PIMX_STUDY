'use client';

import { useEffect, useState } from 'react';
import Image from 'next/image';
import { Download, Share, Smartphone, X } from 'lucide-react';
import { usePWAInstall } from '@/hooks/use-pwa';
import { useSitePrefs } from './SiteContext';

const DISMISS_KEY = 'pimxstudy_pwa_banner_dismissed_v2';

export function PwaInstallBanner() {
  const { fa } = useSitePrefs();
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [dismissed, setDismissed] = useState(true);
  const [showIosGuide, setShowIosGuide] = useState(false);

  useEffect(() => {
    if (typeof window === 'undefined') return;

    if ('serviceWorker' in navigator && window.isSecureContext) {
      navigator.serviceWorker.register('/sw.js', { scope: '/', updateViaCache: 'none' }).catch(() => {
        // Ignore in restricted preview environments
      });
    }

    try {
      setDismissed(window.localStorage.getItem(DISMISS_KEY) === '1');
    } catch {
      setDismissed(false);
    }
  }, []);

  if (isInstalled || dismissed) return null;
  if (!isInstallable && !isIOS) return null;

  const handleInstall = async () => {
    if (isInstallable) {
      const ok = await install();
      if (ok) setDismissed(true);
    } else if (isIOS) {
      setShowIosGuide((v) => !v);
    }
  };

  const handleDismiss = () => {
    setDismissed(true);
    try {
      window.localStorage.setItem(DISMISS_KEY, '1');
    } catch {
      // Ignore storage error
    }
  };

  return (
    <aside
      aria-label={fa ? 'نصب اپلیکیشن PIMXSTUDY' : 'Install PIMXSTUDY app'}
      className="no-print fixed inset-x-3 bottom-3 z-50 mx-auto max-w-xl rounded-2xl border border-[var(--border-strong)] bg-[var(--bg-surface)]/95 p-3.5 shadow-[var(--shadow-soft)] backdrop-blur-xl sm:inset-x-6 sm:bottom-5"
    >
      <div className="flex items-center justify-between gap-3">
        <div className="flex min-w-0 items-center gap-3">
          <div className="relative h-11 w-11 shrink-0 overflow-hidden rounded-xl border border-[var(--accent)]/40">
            <Image
              src="/pwa-192x192.png"
              alt="PIMXSTUDY"
              width={44}
              height={44}
              className="h-full w-full object-cover"
            />
          </div>
          <div className="min-w-0">
            <p className="truncate text-xs font-extrabold text-[var(--text-primary)] sm:text-sm">
              {fa ? 'نصب اپلیکیشن PIMXSTUDY روی گوشی' : 'Install PIMXSTUDY App'}
            </p>
            <p className="truncate text-[11px] text-[var(--text-secondary)]">
              {fa
                ? 'اجرای تمام‌صفحه، سریع و با آیکون اصلی در لیست برنامه‌ها'
                : 'Full-screen app in your App Drawer with official brand icon'}
            </p>
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-1.5">
          <button
            type="button"
            onClick={() => void handleInstall()}
            className="pimx-cta-primary !min-h-[38px] !px-3.5 !text-xs"
          >
            {isIOS && !isInstallable ? <Smartphone className="h-3.5 w-3.5" /> : <Download className="h-3.5 w-3.5" />}
            <span>{isIOS && !isInstallable ? (fa ? 'راهنمای آیفون' : 'iOS Guide') : fa ? 'نصب برنامه' : 'Install'}</span>
          </button>
          <button
            type="button"
            onClick={handleDismiss}
            aria-label={fa ? 'بستن' : 'Dismiss'}
            className="flex h-9 w-9 items-center justify-center rounded-xl text-[var(--text-muted)] transition-colors hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      </div>

      {showIosGuide && isIOS && (
        <div className="mt-2.5 border-t border-[var(--border-subtle)] pt-2.5 text-xs leading-relaxed text-[var(--text-secondary)]">
          {fa ? (
            <>
              در Safari روی <Share className="inline h-3.5 w-3.5 text-[var(--accent)]" /> (Share) بزن و{' '}
              <strong lang="en" className="text-[var(--text-primary)]">Add to Home Screen</strong> را انتخاب کن.
            </>
          ) : (
            <>
              In Safari, tap <Share className="inline h-3.5 w-3.5 text-[var(--accent)]" /> Share and choose{' '}
              <strong className="text-[var(--text-primary)]">Add to Home Screen</strong>.
            </>
          )}
        </div>
      )}
    </aside>
  );
}
