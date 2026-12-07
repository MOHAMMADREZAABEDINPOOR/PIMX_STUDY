'use client';

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from 'react';
import { AnimatePresence } from 'motion/react';
import { usePathname } from 'next/navigation';
import type { Language, ThemeMode } from '@/lib/types';
import type { AccentPreset } from '@/lib/avatars';
import { SITE_THEMES, type SiteThemeConfig, type SiteThemeId } from '@/lib/themes';
import { StudyLoader } from './StudyLoader';
import { NotificationStack } from '@/components/ui/notification-stack';

interface SitePrefsContextValue {
  language: Language;
  theme: ThemeMode;
  palette: SiteThemeId;
  paletteConfig: SiteThemeConfig;
  accent: AccentPreset;
  fa: boolean;
  isDark: boolean;
  setLanguage: (lang: Language) => void;
  setTheme: (theme: ThemeMode) => void;
  setPalette: (palette: SiteThemeId) => void;
  setAccent: (accent: AccentPreset) => void;
  toggleTheme: () => void;
  toggleLanguage: () => void;
}

const SitePrefsContext = createContext<SitePrefsContextValue | null>(null);

const PREFS_EVENT = 'darsai-site-prefs';

function readStoredLang(): Language {
  if (typeof window === 'undefined') return 'fa';
  try {
    return localStorage.getItem('darsai-lang') === 'en' ? 'en' : 'fa';
  } catch {
    return 'fa';
  }
}

function readStoredTheme(): ThemeMode {
  if (typeof window === 'undefined') return 'dark';
  try {
    const stored = localStorage.getItem('darsai-theme');
    if (stored === 'light') return 'light';
    if (stored === 'system') {
      return window.matchMedia?.('(prefers-color-scheme: light)')?.matches ? 'light' : 'dark';
    }
    return 'dark';
  } catch {
    return 'dark';
  }
}

const subscribeEmpty = (cb: () => void) => {
  if (typeof window === 'undefined') return () => undefined;
  window.addEventListener('storage', cb);
  window.addEventListener(PREFS_EVENT, cb);
  return () => {
    window.removeEventListener('storage', cb);
    window.removeEventListener(PREFS_EVENT, cb);
  };
};

async function waitForPagePaintAndAssets(timeoutMs = 4500): Promise<void> {
  if (typeof window === 'undefined') return;
  const loadDone =
    document.readyState === 'complete'
      ? Promise.resolve()
      : new Promise<void>((res) => window.addEventListener('load', () => res(), { once: true }));
  const fontsDone = document.fonts?.ready
    ? document.fonts.ready.catch(() => undefined)
    : Promise.resolve();
  const timeout = new Promise<void>((res) => window.setTimeout(res, timeoutMs));

  await Promise.race([Promise.all([loadDone, fontsDone]), timeout]);

  await new Promise<void>((resolve) => {
    window.requestAnimationFrame(() => {
      window.requestAnimationFrame(() => resolve());
    });
  });
}

export function SitePrefsProvider({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const language = useSyncExternalStore(subscribeEmpty, readStoredLang, () => 'fa' as Language);
  const theme = useSyncExternalStore(subscribeEmpty, readStoredTheme, () => 'dark' as ThemeMode);

  // Top-level initial boot preloader: stays mounted until hydration + fonts.ready + window.load + painted frames
  const [booting, setBooting] = useState(true);
  const [transitionKind, setTransitionKind] = useState<'theme' | 'language' | 'route' | null>(null);
  const transitionTimerRef = useRef<number | null>(null);
  const routeClickPathRef = useRef<string | null>(null);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get('autostart') === '1' || pathname === '/chat') {
      setBooting(false);
      return;
    }

    let cancelled = false;
    const hardTimeout = window.setTimeout(() => {
      if (!cancelled) setBooting(false);
    }, 4500);

    void waitForPagePaintAndAssets(4200).then(() => {
      if (cancelled) return;
      window.setTimeout(() => {
        if (!cancelled) setBooting(false);
      }, 140);
    });

    return () => {
      cancelled = true;
      window.clearTimeout(hardTimeout);
    };
    // Only run on initial mount
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (transitionKind !== 'route') return;
    let cancelled = false;

    const hardFallback = window.setTimeout(() => {
      if (!cancelled) {
        routeClickPathRef.current = null;
        setTransitionKind((prev) => (prev === 'route' ? null : prev));
      }
    }, 4500);

    // Ensure the new route has mounted, fonts are ready, and at least 2 animation frames painted
    void waitForPagePaintAndAssets(4000).then(() => {
      if (cancelled) return;
      window.setTimeout(() => {
        if (!cancelled) {
          routeClickPathRef.current = null;
          setTransitionKind((prev) => (prev === 'route' ? null : prev));
        }
      }, 160);
    });

    return () => {
      cancelled = true;
      window.clearTimeout(hardFallback);
    };
  }, [pathname, transitionKind]);

  const triggerTransition = useCallback((kind: 'theme' | 'language' | 'route', durationMs = 520) => {
    setTransitionKind(kind);
    if (transitionTimerRef.current !== null) {
      window.clearTimeout(transitionTimerRef.current);
      transitionTimerRef.current = null;
    }
    if (kind !== 'route') {
      transitionTimerRef.current = window.setTimeout(() => {
        setTransitionKind(null);
        transitionTimerRef.current = null;
      }, durationMs);
    } else {
      // Safety fallback cap for route transitions (4.5s)
      transitionTimerRef.current = window.setTimeout(() => {
        setTransitionKind((prev) => (prev === 'route' ? null : prev));
        transitionTimerRef.current = null;
      }, 4500);
    }
  }, []);

  useEffect(() => {
    const onDocumentClick = (e: MouseEvent) => {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) {
        return;
      }
      const target = e.target as HTMLElement | null;
      const anchor = target?.closest?.('a');
      if (!anchor) return;
      const href = anchor.getAttribute('href');
      if (!href || href.startsWith('#') || anchor.target === '_blank' || anchor.hasAttribute('download')) {
        return;
      }
      try {
        const nextUrl = new URL(href, window.location.origin);
        if (nextUrl.origin !== window.location.origin) return;
        if (nextUrl.pathname === window.location.pathname && nextUrl.search === window.location.search) {
          return;
        }
        routeClickPathRef.current = nextUrl.pathname;
        triggerTransition('route', 4500);
      } catch {
        // Ignore malformed URLs
      }
    };

    const onPageShow = () => {
      setTransitionKind((prev) => (prev === 'route' ? null : prev));
    };

    document.addEventListener('click', onDocumentClick);
    window.addEventListener('pageshow', onPageShow);
    return () => {
      document.removeEventListener('click', onDocumentClick);
      window.removeEventListener('pageshow', onPageShow);
      if (transitionTimerRef.current !== null) {
        window.clearTimeout(transitionTimerRef.current);
      }
    };
  }, [triggerTransition]);

  const palette: SiteThemeId = theme === 'light' ? 'minimal-light' : 'modern-dark';
  const paletteConfig = SITE_THEMES[palette];

  useEffect(() => {
    const html = document.documentElement;
    html.setAttribute('data-palette', palette);
    html.setAttribute('data-theme', theme);
    if (theme === 'dark') html.classList.add('dark');
    else html.classList.remove('dark');
    html.lang = language;
    html.dir = language === 'fa' ? 'rtl' : 'ltr';
  }, [language, palette, theme]);

  const setLanguage = useCallback(
    (lang: Language) => {
      if (lang !== language) triggerTransition('language');
      try {
        localStorage.setItem('darsai-lang', lang);
      } catch {
        // Ignore storage error
      }
      window.dispatchEvent(new CustomEvent(PREFS_EVENT));
    },
    [language, triggerTransition]
  );

  const setTheme = useCallback(
    (next: ThemeMode) => {
      try {
        localStorage.setItem('darsai-theme', next);
        localStorage.setItem('pimx-palette', next === 'light' ? 'minimal-light' : 'modern-dark');
      } catch {
        // Ignore storage error
      }
      window.dispatchEvent(new CustomEvent(PREFS_EVENT));
    },
    []
  );

  const setPalette = useCallback(
    (next: SiteThemeId) => {
      setTheme(next === 'minimal-light' ? 'light' : 'dark');
    },
    [setTheme]
  );

  const noop = useCallback(() => {}, []);

  const toggleTheme = useCallback(() => {
    setTheme(theme === 'dark' ? 'light' : 'dark');
  }, [theme, setTheme]);

  const toggleLanguage = useCallback(() => {
    setLanguage(language === 'fa' ? 'en' : 'fa');
  }, [language, setLanguage]);

  const activeLoaderKind = booting ? 'boot' : transitionKind;

  return (
    <SitePrefsContext.Provider
      value={{
        language,
        theme,
        palette,
        paletteConfig,
        accent: 'amber',
        fa: language === 'fa',
        isDark: theme === 'dark',
        setLanguage,
        setTheme,
        setPalette,
        setAccent: noop,
        toggleTheme,
        toggleLanguage,
      }}
    >
      {children}
      <AnimatePresence>
        {activeLoaderKind && (
          <StudyLoader
            key={
              activeLoaderKind === 'boot'
                ? 'boot-preloader'
                : `${activeLoaderKind}-${theme}-${language}`
            }
            overlay
            immediate={activeLoaderKind === 'boot'}
            language={language}
            code={
              activeLoaderKind === 'boot'
                ? 'INIT'
                : activeLoaderKind === 'route'
                  ? 'NAVIGATE'
                  : activeLoaderKind === 'theme'
                    ? theme === 'dark'
                      ? 'DARK'
                      : 'LIGHT'
                    : language.toUpperCase()
            }
            title={
              activeLoaderKind === 'boot'
                ? 'در حال آماده‌سازی PIMXSTUDY'
                : activeLoaderKind === 'route'
                  ? 'در حال باز کردن صفحه'
                  : activeLoaderKind === 'theme'
                    ? theme === 'dark'
                      ? 'هماهنگ‌سازی تم تاریک'
                      : 'هماهنگ‌سازی تم روشن'
                    : 'تغییر زبان به فارسی'
            }
            titleEn={
              activeLoaderKind === 'boot'
                ? 'Initializing PIMXSTUDY'
                : activeLoaderKind === 'route'
                  ? 'Opening Page'
                  : activeLoaderKind === 'theme'
                    ? theme === 'dark'
                      ? 'Syncing Dark Theme'
                      : 'Syncing Light Theme'
                    : 'Switching to English'
            }
            text={
              activeLoaderKind === 'boot'
                ? 'فونت‌ها، گرافیک سه‌بعدی و رابط درسی در حال آماده‌سازی هستند...'
                : activeLoaderKind === 'route'
                  ? 'صفحهٔ درخواستی در حال بارگذاری است...'
                  : 'رابط کاربری و فضای مطالعه با تنظیمات تازه هماهنگ شد.'
            }
            textEn={
              activeLoaderKind === 'boot'
                ? 'Loading typography, shaders, and study studio...'
                : activeLoaderKind === 'route'
                  ? 'Loading requested page...'
                  : 'Interface and study workspace synced with your preference.'
            }
          />
        )}
      </AnimatePresence>
    </SitePrefsContext.Provider>
  );
}

export function useOptionalSitePrefs(): SitePrefsContextValue | null {
  return useContext(SitePrefsContext);
}

export function useSitePrefs(): SitePrefsContextValue {
  const ctx = useContext(SitePrefsContext);
  if (!ctx) {
    throw new Error('useSitePrefs must be used inside SitePrefsProvider');
  }
  return ctx;
}
