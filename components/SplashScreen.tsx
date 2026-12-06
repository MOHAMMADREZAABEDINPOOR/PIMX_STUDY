'use client';

import { useEffect, useState, useSyncExternalStore } from 'react';
import type { Language } from '@/lib/types';
import { getTranslations } from '@/lib/i18n';
import { Loader } from '@/components/ui/loader';

interface SplashScreenProps {
  ready: boolean;
  language: Language;
}

function subscribeNoop() {
  return () => undefined;
}

function getAutostartSnapshot() {
  return new URLSearchParams(window.location.search).get('autostart') === '1';
}

export function SplashScreen({ ready, language }: SplashScreenProps) {
  const [dismissed, setDismissed] = useState(false);
  const [unmounted, setUnmounted] = useState(false);
  const skipInstant = useSyncExternalStore(subscribeNoop, getAutostartSnapshot, () => false);
  const t = getTranslations(language);

  useEffect(() => {
    if (!ready || skipInstant) return;
    let cancelled = false;
    let raf1 = 0;
    let raf2 = 0;
    let unmountTimer: number | null = null;

    const reveal = () => {
      if (cancelled) return;
      raf1 = window.requestAnimationFrame(() => {
        raf2 = window.requestAnimationFrame(() => {
          if (cancelled) return;
          setDismissed(true);
          unmountTimer = window.setTimeout(() => {
            if (!cancelled) setUnmounted(true);
          }, 460);
        });
      });
    };

    const waitFontsAndLoad = async () => {
      // Do not wait for window `load` (which can stall on videos/images elsewhere).
      // The workspace is already hydrated, so only give the UI font a short head start.
      const fontsDone = document.fonts?.ready ? document.fonts.ready.catch(() => undefined) : Promise.resolve();
      const timeoutFallback = new Promise<void>((res) => window.setTimeout(res, 1600));
      await Promise.race([fontsDone, timeoutFallback]);
      reveal();
    };

    void waitFontsAndLoad();

    return () => {
      cancelled = true;
      window.cancelAnimationFrame(raf1);
      window.cancelAnimationFrame(raf2);
      if (unmountTimer !== null) window.clearTimeout(unmountTimer);
    };
  }, [ready, skipInstant]);

  if (unmounted || skipInstant) return null;

  return (
    <div
      id="darsai-boot-splash"
      data-dismissed={dismissed ? 'true' : 'false'}
      role="status"
      aria-live="polite"
      aria-label={t.splashSubtitle}
    >
      <div className="flex flex-col items-center gap-4 px-6 text-center">
        <Loader
          size="lg"
          title="PIMXSTUDY"
          subtitle={t.splashSubtitle}
        />
      </div>
    </div>
  );
}
