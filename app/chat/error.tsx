'use client';

import { useEffect } from 'react';
import { BookOpen } from 'lucide-react';
import { SiteStatus } from '@/components/SiteStatus';

const RECOVERY_KEY = 'pimx-chat-recovery-at';

function looksLikeStaleBundle(message: string) {
  return /ChunkLoadError|Loading chunk|Failed to fetch dynamically imported module|Importing a module script failed|error loading dynamically imported module/i.test(
    message
  );
}

export default function ChatErrorPage({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  // A stale cached chunk after a deploy is the usual cause of this screen.
  // Reload once automatically, then fall back to the manual recovery actions.
  useEffect(() => {
    const message = `${error?.name ?? ''} ${error?.message ?? ''}`;
    if (!looksLikeStaleBundle(message)) return;
    try {
      const last = Number(sessionStorage.getItem(RECOVERY_KEY) || 0);
      if (Date.now() - last < 30_000) return;
      sessionStorage.setItem(RECOVERY_KEY, String(Date.now()));
      window.location.reload();
    } catch {
      // sessionStorage can be blocked; the visible retry buttons still work.
    }
  }, [error]);

  return (
    <SiteStatus
      code="CHAT-ERR"
      icon={BookOpen}
      title="فضای چت درسی باز نشد"
      text="نسخهٔ تازهٔ چت در حال بارگذاری است. دوباره تلاش کن؛ تاریخچه، کلیدها و تنظیمات ذخیره‌شده دست‌نخورده می‌مانند."
      errorDigest={error?.digest}
      retry={reset}
      home="/chat"
    />
  );
}
