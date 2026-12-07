'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  CalendarDays,
  Check,
  ChevronDown,
  Eye,
  Layers,
  Menu,
  Moon,
  PanelLeftOpen,
  Search,
  Shield,
  SlidersHorizontal,
  Sun,
  WifiOff,
} from 'lucide-react';
import type {
  ActiveTarget,
  FallbackCombo,
  Language,
  ModelConfig,
  ProviderConfig,
  ThemeMode,
} from '@/lib/types';
import { getTranslations } from '@/lib/i18n';
import { isProviderConfigured } from '@/lib/key-rotation';
import { resolveComposerDir } from '@/lib/utils';
import { ProviderLogo } from './ProviderLogo';
import { ModelLogo } from './ModelLogo';
import SwitchButton from './ui/switch-button';
import { LiveStatusButton, type LiveSystemStatus } from './ui/animated-buttons';

interface TopHeaderProps {
  providers: ProviderConfig[];
  combos: FallbackCombo[];
  activeTarget: ActiveTarget | null;
  language: Language;
  resolvedTheme: ThemeMode;
  isOnline: boolean;
  desktopSidebarCollapsed: boolean;
  selectorOpen: boolean;
  onSelectorOpenChange: (open: boolean) => void;
  onOpenMobileMenu: () => void;
  onExpandDesktopSidebar: () => void;
  onSelectTarget: (target: ActiveTarget) => void;
  onOpenProviders: () => void;
  onOpenTokenCalendar?: () => void;
  isAdmin?: boolean;
  systemStatus?: LiveSystemStatus;
  onChangeTheme: (theme: ThemeMode) => void;
  onChangeLanguage: (lang: Language) => void;
}

function HealthIndicator({ status }: { status?: ModelConfig['testStatus'] }) {
  if (status === 'passed') {
    return (
      <span
        className="h-2 w-2 shrink-0 rounded-full bg-[var(--success)]"
        aria-label="Passed health check"
      />
    );
  }
  if (status === 'failed') {
    return (
      <span
        className="h-2 w-2 shrink-0 rounded-full bg-[var(--danger)]"
        aria-label="Failed health check"
      />
    );
  }
  if (status === 'testing') {
    return (
      <span
        className="h-2 w-2 shrink-0 rounded-full bg-[var(--warning)] animate-pulse"
        aria-label="Testing"
      />
    );
  }
  return (
    <span
      className="h-2 w-2 shrink-0 rounded-full bg-[var(--text-muted)]/50"
      aria-label="Untested"
    />
  );
}

export function TopHeader({
  providers,
  combos,
  activeTarget,
  language,
  resolvedTheme,
  isOnline,
  desktopSidebarCollapsed,
  selectorOpen,
  onSelectorOpenChange,
  onOpenMobileMenu,
  onExpandDesktopSidebar,
  onSelectTarget,
  onOpenProviders,
  onOpenTokenCalendar,
  isAdmin = false,
  systemStatus = 'idle',
  onChangeTheme,
  onChangeLanguage,
}: TopHeaderProps) {
  const t = getTranslations(language);
  const [search, setSearch] = useState('');
  const selectorRef = useRef<HTMLDivElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (selectorOpen) {
      const timer = setTimeout(() => searchInputRef.current?.focus(), 40);
      return () => clearTimeout(timer);
    }
  }, [selectorOpen]);

  useEffect(() => {
    const onPointerDown = (e: MouseEvent) => {
      if (selectorRef.current && !selectorRef.current.contains(e.target as Node)) {
        onSelectorOpenChange(false);
      }
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onSelectorOpenChange(false);
      }
    };
    document.addEventListener('mousedown', onPointerDown);
    window.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onPointerDown);
      window.removeEventListener('keydown', onKey);
    };
  }, [onSelectorOpenChange]);

  const activeInfo = useMemo(() => {
    if (!activeTarget) return null;
    if (activeTarget.type === 'combo') {
      const combo = combos.find((c) => c.id === activeTarget.comboId);
      if (!combo) return null;
      return {
        isCombo: true as const,
        label: combo.name,
        status: 'passed' as const,
        vision: false,
      };
    }
    const provider = providers.find((p) => p.id === activeTarget.providerId);
    const model = provider?.models.find((m) => m.id === activeTarget.modelId && m.enabled);
    if (!provider || !model) return null;
    return {
      isCombo: false as const,
      label: model.name,
      provider,
      status: model.testStatus,
      vision: model.capabilities.vision,
    };
  }, [activeTarget, providers, combos]);

  const filteredProviders = useMemo(() => {
    const q = search.trim().toLowerCase();
    return providers
      .map((p) => ({
        provider: p,
        models: p.models.filter((m) => {
          if (!m.enabled) return false;
          if (!q) return true;
          return (
            m.name.toLowerCase().includes(q) ||
            m.id.toLowerCase().includes(q) ||
            p.name.toLowerCase().includes(q)
          );
        }),
      }))
      .filter((entry) => entry.models.length > 0);
  }, [providers, search]);

  const filteredCombos = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return combos;
    return combos.filter((c) => c.name.toLowerCase().includes(q));
  }, [combos, search]);

  return (
    <header className="relative z-30 flex h-14 w-full shrink-0 items-center justify-between gap-1.5 border-b border-[var(--border-subtle)] bg-[var(--bg-glass)] px-2 backdrop-blur-md sm:gap-3 sm:px-5 pt-safe">
      {/* Start Zone: Mobile Menu / Sidebar Expand + Model/Combo Selector Pill */}
      <div className="flex min-w-0 flex-1 items-center gap-1.5 sm:gap-2">
        <button
          type="button"
          onClick={onOpenMobileMenu}
          aria-label="Open menu"
          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)] sm:h-10 sm:w-10 md:hidden"
        >
          <Menu className="h-5 w-5" strokeWidth={1.75} />
        </button>

        {desktopSidebarCollapsed && (
          <button
            type="button"
            onClick={onExpandDesktopSidebar}
            aria-label="Expand sidebar"
            className="hidden h-9 w-9 shrink-0 items-center justify-center rounded-xl text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)] md:flex"
          >
            <PanelLeftOpen className="h-4 w-4 rtl:rotate-180" strokeWidth={1.75} />
          </button>
        )}

        {/* Quick Model / Combo Selector Pill with Real ProviderLogo */}
        <div className="relative min-w-0 flex-1 sm:flex-initial" ref={selectorRef}>
          <button
            type="button"
            onClick={() => {
              setSearch('');
              onSelectorOpenChange(!selectorOpen);
            }}
            aria-expanded={selectorOpen}
            aria-haspopup="listbox"
            className="flex min-h-[36px] w-full max-w-full items-center gap-1.5 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-1.5 text-xs font-medium text-[var(--text-primary)] transition-colors hover:border-[var(--border-strong)] sm:min-h-[38px] sm:w-auto sm:max-w-[330px] sm:gap-2 sm:px-3 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]"
          >
            {activeInfo ? (
              <>
                {activeInfo.isCombo ? (
                  <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[var(--accent-soft)] text-[var(--accent)]">
                    <Layers className="h-3 w-3" strokeWidth={2} />
                  </span>
                ) : (
                  <ModelLogo
                    modelId={activeTarget?.type === 'model' ? activeTarget.modelId : undefined}
                    modelName={activeInfo.label}
                    providerId={activeInfo.provider.id}
                    providerLogoSlug={activeInfo.provider.logoSlug}
                    providerFallbackLogoSlug={activeInfo.provider.fallbackLogoSlug}
                    providerInvertInDark={activeInfo.provider.invertLogoInDark}
                    size={16}
                  />
                )}
                <span
                  dir={activeInfo.isCombo ? 'auto' : 'ltr'}
                  className="truncate whitespace-nowrap"
                >
                  {activeInfo.label}
                </span>
                {!activeInfo.isCombo && <HealthIndicator status={activeInfo.status} />}
                {!activeInfo.isCombo && activeInfo.vision && (
                  <Eye
                    className="hidden h-3.5 w-3.5 shrink-0 text-[var(--text-muted)] sm:inline"
                    strokeWidth={1.75}
                    aria-label={t.visionCap}
                  />
                )}
              </>
            ) : (
              <span className="truncate text-[var(--text-secondary)]">{t.selectModelOrCombo}</span>
            )}
            <ChevronDown
              className={`h-3.5 w-3.5 shrink-0 text-[var(--text-muted)] transition-transform duration-150 ${
                selectorOpen ? 'rotate-180' : ''
              }`}
              strokeWidth={1.75}
            />
          </button>

          <AnimatePresence>
            {selectorOpen && (
              <motion.div
                initial={{ opacity: 0, y: 6, scale: 0.98 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: 4, scale: 0.98 }}
                transition={{ duration: 0.16, ease: [0.22, 1, 0.36, 1] }}
                className="fixed inset-x-3 top-14 z-40 mt-1.5 overflow-hidden rounded-2xl border border-[var(--border-strong)] bg-[var(--bg-surface)] shadow-[var(--shadow-soft)] sm:absolute sm:inset-x-auto sm:start-0 sm:top-full sm:mt-2 sm:w-[360px] sm:max-w-[calc(100vw-24px)]"
              >
                <div className="relative border-b border-[var(--border-subtle)] p-2">
                  <Search
                    className="pointer-events-none absolute start-5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[var(--text-muted)]"
                    strokeWidth={1.75}
                  />
                  <input
                    ref={searchInputRef}
                    type="text"
                    dir={resolveComposerDir(search, language)}
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder={t.searchModels}
                    aria-label={t.searchModels}
                    className="w-full rounded-xl bg-[var(--bg-canvas)] py-2 pe-3 ps-9 text-start text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none"
                  />
                </div>

                <div className="darsai-scroll max-h-[340px] overflow-y-auto p-2">
                  {filteredCombos.length > 0 && (
                    <div className="mb-2.5">
                      <p className="px-2.5 py-1 text-[11px] font-medium text-[var(--text-muted)]">
                        {t.combosSection}
                      </p>
                      <div className="space-y-0.5">
                        {filteredCombos.map((combo) => {
                          const selected =
                            activeTarget?.type === 'combo' && activeTarget.comboId === combo.id;
                          return (
                            <button
                              key={combo.id}
                              type="button"
                              onClick={() => {
                                onSelectTarget({ type: 'combo', comboId: combo.id });
                                setSearch('');
                                onSelectorOpenChange(false);
                              }}
                              className={`flex w-full items-center justify-between gap-2 rounded-xl px-2.5 py-2 text-start text-xs transition-colors ${
                                selected
                                  ? 'bg-[var(--accent-soft)] font-medium text-[var(--text-primary)]'
                                  : 'text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)]'
                              }`}
                            >
                              <span className="flex min-w-0 items-center gap-2">
                                <Layers
                                  className="h-3.5 w-3.5 shrink-0 text-[var(--accent)]"
                                  strokeWidth={1.75}
                                />
                                <span className="truncate">{combo.name}</span>
                              </span>
                              <span className="flex shrink-0 items-center gap-2 font-mono-tabular text-[11px] text-[var(--text-muted)]">
                                <span>{combo.steps.length}</span>
                                {selected && <Check className="h-3.5 w-3.5 text-[var(--accent)]" />}
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  {filteredProviders.length === 0 ? (
                    <div className="px-4 py-6 text-center text-xs leading-relaxed text-[var(--text-muted)]">
                      {t.noEnabledModels}
                    </div>
                  ) : (
                    filteredProviders.map(({ provider, models }) => (
                      <div key={provider.id} className="mb-2 last:mb-0">
                        <div className="flex items-center justify-between gap-2 px-2.5 py-1.5 text-[11px] font-medium text-[var(--text-muted)]">
                          <span className="flex min-w-0 items-center gap-1.5">
                            <ProviderLogo
                              providerId={provider.id}
                              slug={provider.logoSlug}
                              fallbackSlug={provider.fallbackLogoSlug}
                              invertInDark={provider.invertLogoInDark}
                              name={provider.name}
                              size={14}
                              framed={false}
                            />
                            <span dir="ltr" className="truncate font-semibold">
                              {provider.name}
                            </span>
                          </span>
                          <span className="shrink-0 font-mono-tabular text-[10px]">
                            {isProviderConfigured(provider)
                              ? t.connectedBadge
                              : t.notConfiguredBadge}
                          </span>
                        </div>
                        <div className="space-y-0.5">
                          {models.map((m) => {
                            const selected =
                              activeTarget?.type === 'model' &&
                              activeTarget.providerId === provider.id &&
                              activeTarget.modelId === m.id;
                            return (
                              <button
                                key={`${provider.id}:${m.id}`}
                                type="button"
                                onClick={() => {
                                  onSelectTarget({
                                    type: 'model',
                                    providerId: provider.id,
                                    modelId: m.id,
                                  });
                                  setSearch('');
                                  onSelectorOpenChange(false);
                                }}
                                className={`flex w-full items-center justify-between gap-2 rounded-xl px-2.5 py-2 text-start text-xs transition-colors ${
                                  selected
                                    ? 'bg-[var(--accent-soft)] font-medium text-[var(--text-primary)]'
                                    : 'text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)]'
                                }`}
                              >
                                <span className="flex min-w-0 items-center gap-2">
                                  <ModelLogo
                                    modelId={m.id}
                                    modelName={m.name}
                                    providerId={provider.id}
                                    providerLogoSlug={provider.logoSlug}
                                    providerFallbackLogoSlug={provider.fallbackLogoSlug}
                                    providerInvertInDark={provider.invertLogoInDark}
                                    size={16}
                                  />
                                  <span dir="ltr" className="truncate">
                                    {m.name}
                                  </span>
                                  <HealthIndicator status={m.testStatus} />
                                </span>
                                <span className="flex shrink-0 items-center gap-2 text-[11px] text-[var(--text-muted)]">
                                  {m.latencyMs ? (
                                    <span dir="ltr" className="font-mono-tabular">
                                      {m.latencyMs} ms
                                    </span>
                                  ) : null}
                                  {m.capabilities.vision && (
                                    <Eye
                                      className="h-3 w-3"
                                      strokeWidth={1.75}
                                      aria-label={t.visionCap}
                                    />
                                  )}
                                  {selected && <Check className="h-3.5 w-3.5 text-[var(--accent)]" />}
                                </span>
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    ))
                  )}
                </div>

                <div className="border-t border-[var(--border-subtle)] p-2">
                  <button
                    type="button"
                    onClick={() => {
                      setSearch('');
                      onSelectorOpenChange(false);
                      onOpenProviders();
                    }}
                    className="flex min-h-[36px] w-full items-center justify-center gap-2 rounded-xl bg-[var(--bg-elevated)] px-3 py-1.5 text-xs font-medium text-[var(--text-primary)] transition-colors hover:bg-[var(--accent-soft)] hover:text-[var(--accent)]"
                  >
                    <SlidersHorizontal className="h-3.5 w-3.5" strokeWidth={1.75} />
                    <span>{t.openProviderSetup}</span>
                  </button>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>

      {/* End Zone: LiveStatusButton + Token Calendar + Language + SwitchButton */}
      <div className="flex shrink-0 items-center gap-1 sm:gap-1.5">
        {isAdmin && (
          <a
            href="/admin"
            title={language === 'fa' ? 'ورود به پنل مدیریت' : 'Open admin panel'}
            className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-xl border border-[var(--accent)]/45 bg-[var(--accent-soft)] px-2.5 text-xs font-semibold text-[var(--accent)] transition-colors hover:bg-[var(--accent)] hover:text-[var(--accent-cta-fg)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]"
          >
            <Shield className="h-4 w-4" strokeWidth={1.9} />
            <span className="hidden sm:inline">{language === 'fa' ? 'پنل مدیریت' : 'Admin'}</span>
          </a>
        )}
        <LiveStatusButton
          status={systemStatus}
          language={language}
          onClick={onOpenProviders}
          className="hidden sm:inline-flex"
        />
        {!isOnline && (
          <span className="me-1 inline-flex items-center gap-1.5 whitespace-nowrap text-xs font-medium text-[var(--warning)]">
            <WifiOff className="h-3.5 w-3.5" strokeWidth={1.75} />
            <span className="hidden sm:inline">{language === 'fa' ? 'آفلاین' : 'Offline'}</span>
          </span>
        )}
        {onOpenTokenCalendar && (
          <button
            type="button"
            onClick={onOpenTokenCalendar}
            aria-label={language === 'fa' ? 'تقویم مصرف توکن' : 'Token Usage Calendar'}
            title={language === 'fa' ? 'تقویم مصرف توکن' : 'Token Usage Calendar'}
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)] transition-colors hover:border-[var(--border-strong)] hover:text-[var(--text-primary)] sm:h-9 sm:w-9 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]"
          >
            <CalendarDays className="h-4 w-4" strokeWidth={1.75} />
          </button>
        )}
        <button
          type="button"
          onClick={() => onChangeLanguage(language === 'fa' ? 'en' : 'fa')}
          aria-label={language === 'fa' ? 'Switch to English' : 'تغییر زبان به فارسی'}
          title={language === 'fa' ? 'Switch to English' : 'تغییر به فارسی'}
          className="flex h-8 min-w-[32px] items-center justify-center whitespace-nowrap rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2 text-xs font-semibold text-[var(--text-secondary)] transition-colors hover:border-[var(--border-strong)] hover:text-[var(--text-primary)] sm:h-9 sm:min-w-[38px] sm:px-2.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]"
        >
          {language === 'fa' ? 'EN' : 'فا'}
        </button>
        <SwitchButton
          size="default"
          theme={resolvedTheme === 'light' ? 'light' : 'dark'}
          onThemeChange={onChangeTheme}
          language={language}
          className="!h-8 !w-8 sm:!h-9 sm:!w-9"
        />
      </div>
    </header>
  );
}
