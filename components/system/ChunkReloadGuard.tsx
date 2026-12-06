'use client';

import { useEffect } from 'react';

const RECOVERY_KEY = 'pimx-chunk-recovery-at';
const STALE_BUNDLE =
  /ChunkLoadError|Loading chunk|Failed to fetch dynamically imported module|Importing a module script failed|error loading dynamically imported module/i;

function recover() {
  try {
    const last = Number(sessionStorage.getItem(RECOVERY_KEY) || 0);
    if (Date.now() - last < 30_000) return;
    sessionStorage.setItem(RECOVERY_KEY, String(Date.now()));
  } catch {
    // If storage is blocked a reload could loop, so don't reload at all.
    return;
  }
  window.location.reload();
}

/**
 * After a new deployment the old HTML can reference chunks that no longer
 * exist. Browsers then raise ChunkLoadError and the route error screen appears
 * "sometimes". Reloading once picks up the fresh manifest and fixes it.
 */
export function ChunkReloadGuard() {
  useEffect(() => {
    const onError = (event: ErrorEvent) => {
      const message = `${event.message ?? ''} ${event.error?.message ?? ''}`;
      if (STALE_BUNDLE.test(message)) recover();
    };
    const onRejection = (event: PromiseRejectionEvent) => {
      const reason = event.reason;
      const message = typeof reason === 'string' ? reason : `${reason?.name ?? ''} ${reason?.message ?? ''}`;
      if (STALE_BUNDLE.test(message)) recover();
    };

    window.addEventListener('error', onError);
    window.addEventListener('unhandledrejection', onRejection);
    const clear = window.setTimeout(() => {
      try {
        sessionStorage.removeItem(RECOVERY_KEY);
      } catch {
        // Ignore restricted storage.
      }
    }, 15_000);

    return () => {
      window.clearTimeout(clear);
      window.removeEventListener('error', onError);
      window.removeEventListener('unhandledrejection', onRejection);
    };
  }, []);

  return null;
}
