'use client';

import { useEffect, useState, useCallback, useSyncExternalStore } from 'react';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
}

declare global {
  interface Window {
    __pimxInstallPrompt?: BeforeInstallPromptEvent | null;
    __pimxAppInstalled?: boolean;
  }
}

type InstallListener = () => void;

const installListeners = new Set<InstallListener>();
let installEventsBound = false;

function emitInstallChange() {
  installListeners.forEach((listener) => listener());
}

function bindGlobalInstallEvents() {
  if (typeof window === 'undefined' || installEventsBound) return;
  installEventsBound = true;

  window.addEventListener('beforeinstallprompt', (e: Event) => {
    e.preventDefault();
    window.__pimxInstallPrompt = e as BeforeInstallPromptEvent;
    emitInstallChange();
  });

  window.addEventListener('appinstalled', () => {
    window.__pimxAppInstalled = true;
    window.__pimxInstallPrompt = null;
    emitInstallChange();
  });
}

function subscribeInstallState(listener: InstallListener) {
  bindGlobalInstallEvents();
  installListeners.add(listener);
  return () => {
    installListeners.delete(listener);
  };
}

function getDeferredPromptSnapshot(): BeforeInstallPromptEvent | null {
  if (typeof window === 'undefined') return null;
  return window.__pimxInstallPrompt ?? null;
}

function getInstalledNowSnapshot(): boolean {
  if (typeof window === 'undefined') return false;
  return Boolean(window.__pimxAppInstalled);
}

function subscribeNoop() {
  return () => undefined;
}

function getIsStandaloneSnapshot() {
  return (
    window.matchMedia('(display-mode: standalone)').matches ||
    window.matchMedia('(display-mode: minimal-ui)').matches ||
    (window.navigator as unknown as { standalone?: boolean }).standalone === true
  );
}

function getIsIOSSnapshot() {
  return /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
}

function getIsInAppBrowserSnapshot() {
  return /Telegram|Instagram|FBAN|FBAV|Line\/|WhatsApp|WebView|; wv\)/i.test(navigator.userAgent);
}

export function usePWAInstall() {
  const deferredPrompt = useSyncExternalStore(subscribeInstallState, getDeferredPromptSnapshot, () => null);
  const installedNow = useSyncExternalStore(subscribeInstallState, getInstalledNowSnapshot, () => false);
  const isStandalone = useSyncExternalStore(subscribeNoop, getIsStandaloneSnapshot, () => false);
  const isIOS = useSyncExternalStore(subscribeNoop, getIsIOSSnapshot, () => false);
  const isInAppBrowser = useSyncExternalStore(subscribeNoop, getIsInAppBrowserSnapshot, () => false);

  useEffect(() => {
    bindGlobalInstallEvents();
  }, []);

  const install = useCallback(async () => {
    const promptEvent = typeof window !== 'undefined' ? window.__pimxInstallPrompt : null;
    if (!promptEvent) return false;
    window.__pimxInstallPrompt = null;
    emitInstallChange();
    await promptEvent.prompt();
    const { outcome } = await promptEvent.userChoice;
    if (outcome === 'accepted') {
      window.__pimxAppInstalled = true;
      emitInstallChange();
      return true;
    }
    return false;
  }, []);

  return {
    isInstallable: Boolean(deferredPrompt),
    isInstalled: isStandalone || installedNow,
    isIOS,
    isInAppBrowser,
    install,
  };
}

function subscribeOnline(callback: () => void) {
  window.addEventListener('online', callback);
  window.addEventListener('offline', callback);
  return () => {
    window.removeEventListener('online', callback);
    window.removeEventListener('offline', callback);
  };
}

export function useOnlineStatus(onReconnected?: () => void) {
  const isOnline = useSyncExternalStore(
    subscribeOnline,
    () => navigator.onLine,
    () => true
  );

  useEffect(() => {
    if (!onReconnected) return;
    const handleOnline = () => onReconnected();
    window.addEventListener('online', handleOnline);
    return () => window.removeEventListener('online', handleOnline);
  }, [onReconnected]);

  return { isOnline };
}

export function useServiceWorker() {
  const [updateWaiting, setUpdateWaiting] = useState(false);
  const [waitingWorker, setWaitingWorker] = useState<ServiceWorker | null>(null);

  useEffect(() => {
    if (typeof window === 'undefined' || !('serviceWorker' in navigator) || !window.isSecureContext) return;
    if (process.env.NODE_ENV !== 'production') return;

    let mounted = true;
    let regRef: ServiceWorkerRegistration | undefined;
    let hadController = Boolean(navigator.serviceWorker.controller);
    const onFound = () => {
      const installing = regRef?.installing;
      installing?.addEventListener('statechange', () => {
        if (mounted && installing.state === 'installed' && navigator.serviceWorker.controller) {
          setWaitingWorker(installing);
          setUpdateWaiting(true);
        }
      });
    };
    navigator.serviceWorker
      .register('/sw.js', { scope: '/', updateViaCache: 'none' })
      .then((reg) => {
        if (!mounted) return;
        regRef = reg;
        if (reg.waiting) {
          setWaitingWorker(reg.waiting);
          setUpdateWaiting(true);
        }
        reg.addEventListener('updatefound', onFound);
        onFound();
      })
      .catch(() => {
        // Ignore SW registration failures in restricted sandbox frames
      });

    let reloaded = false;
    const onControllerChange = () => {
      if (!hadController) { hadController = true; return; }
      if (reloaded) return;
      reloaded = true;
      window.location.reload();
    };
    navigator.serviceWorker.addEventListener('controllerchange', onControllerChange);
    return () => {
      mounted = false;
      regRef?.removeEventListener('updatefound', onFound);
      navigator.serviceWorker.removeEventListener('controllerchange', onControllerChange);
    };
  }, []);

  const applyUpdate = useCallback(() => {
    if (waitingWorker) {
      waitingWorker.postMessage({ type: 'SKIP_WAITING' });
    } else {
      window.location.reload();
    }
  }, [waitingWorker]);

  return { updateWaiting, applyUpdate };
}
