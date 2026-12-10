'use client';

import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Wifi, WifiOff, X } from 'lucide-react';
import type { Language } from '@/lib/types';

interface NetworkConnectionLike {
  effectiveType?: string;
  downlink?: number;
  rtt?: number;
  saveData?: boolean;
  addEventListener?: (type: string, cb: () => void) => void;
  removeEventListener?: (type: string, cb: () => void) => void;
}

export function NetworkBanner({
  language = 'fa',
  isOnline,
  showWeakHints = true,
}: {
  language?: Language;
  isOnline: boolean;
  showWeakHints?: boolean;
}) {
  const [weakState, setWeakState] = useState<'none' | 'slow' | 'save-data'>('none');
  const [dismissed, setDismissed] = useState(false);

  useEffect(() => {
    if (!showWeakHints) return;
    const conn = (navigator as Navigator & { connection?: NetworkConnectionLike }).connection;
    if (!conn) return;

    const evaluate = () => {
      if (conn.saveData) {
        setWeakState('save-data');
        return;
      }
      if (
        conn.effectiveType === 'slow-2g' ||
        (typeof conn.downlink === 'number' && conn.downlink > 0 && conn.downlink < 0.25) ||
        (typeof conn.rtt === 'number' && conn.rtt > 2200)
      ) {
        setWeakState('slow');
        return;
      }
      setWeakState('none');
    };

    evaluate();
    conn.addEventListener?.('change', evaluate);
    return () => conn.removeEventListener?.('change', evaluate);
  }, [showWeakHints]);

  const fa = language === 'fa';
  const showOffline = !isOnline;
  const showWeak = showWeakHints && isOnline && weakState !== 'none' && !dismissed;

  if (!showOffline && !showWeak) return null;

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0, y: -10 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: -10 }}
        role="status"
        className={`flex items-center justify-between gap-3 border-b px-4 py-2 text-xs ${
          showOffline
            ? 'border-[var(--danger)]/35 bg-[var(--danger-soft)] text-[var(--danger)]'
            : 'border-[var(--warning)]/35 bg-[var(--warning-soft)] text-[var(--warning)]'
        }`}
      >
        <div className="flex min-w-0 items-center gap-2.5">
          {showOffline ? (
            <WifiOff className="h-4 w-4 shrink-0" />
          ) : (
            <Wifi className="h-4 w-4 shrink-0" />
          )}
          <span className="truncate font-medium">
            {showOffline
              ? fa
                ? 'اتصال اینترنت قطع شده است؛ تاریخچهٔ گفتگوها همچنان قابل مشاهده است. پس از برقراری مجدد اینترنت می‌توانی پیام ارسال کنی.'
                : 'You are offline. Saved chat history remains readable; reconnect to send new messages.'
              : weakState === 'save-data'
                ? fa
                  ? 'حالت صرفه‌جویی دیتا (Save-Data) روشن است؛ تصاویر با فشرده‌سازی ارسال می‌شوند.'
                  : 'Data Saver mode detected. Image compression is recommended.'
                : fa
                  ? 'اتصال اینترنت ضعیف یا ناپایدار تشخیص داده شد؛ برای جلوگیری از قطع استریم، شدت تفکر را روی کم/متوسط بگذار.'
                  : 'Weak connection detected. Consider setting reasoning effort to Low or Medium to avoid timeouts.'}
          </span>
        </div>

        {!showOffline && (
          <button
            type="button"
            onClick={() => setDismissed(true)}
            aria-label={fa ? 'بستن هشدار' : 'Dismiss'}
            className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md hover:bg-black/10 dark:hover:bg-white/10"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        )}
      </motion.div>
    </AnimatePresence>
  );
}
