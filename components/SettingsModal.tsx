'use client';

import { useEffect, useRef } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  Brain,
  ChartNoAxesColumn,
  Users,
  Database,
  Layers,
  Server,
  Settings2,
  Sliders,
  UserCog,
  X,
} from 'lucide-react';
import type {
  ActiveTarget,
  AppSettings,
  ChatMessage,
  Conversation,
  FallbackCombo,
  MemoryCategory,
  MemoryItem,
  ModelIdChange,
  ProviderConfig,
} from '@/lib/types';
import type { UsageRecord } from '@/lib/usage';
import { getTranslations } from '@/lib/i18n';
import { GeneralTab } from './settings/GeneralTab';
import { PersonalizeTab } from './settings/PersonalizeTab';
import { ProvidersTab } from './settings/ProvidersTab';
import { CombosTab } from './settings/CombosTab';
import { MemoryTab } from './settings/MemoryTab';
import { BehaviorTab } from './settings/BehaviorTab';
import { DataTab } from './settings/DataTab';
import { TeamTab } from './settings/TeamTab';
import { UsageTab, type UsageTabProps } from './settings/UsageTab';
import type { AgentId } from '@/lib/agents';
import type { AgentMemoryReviewState } from '@/lib/memory-engine';

export type SettingsTabId =
  | 'general'
  | 'personalize'
  | 'providers'
  | 'combos'
  | 'memory'
  | 'team'
  | 'usage'
  | 'behavior'
  | 'data';

interface SettingsModalProps {
  open: boolean;
  activeTab: SettingsTabId;
  selectedProviderId: string | null;
  settings: AppSettings;
  providers: ProviderConfig[];
  combos: FallbackCombo[];
  memories: MemoryItem[];
  agentId: AgentId;
  memoryReview?: AgentMemoryReviewState;
  usageRecords: UsageTabProps['records'];
  usageLoading: boolean;
  usageLoadError: boolean;
  getPricing: UsageTabProps['getPricing'];
  onSavePricing: UsageTabProps['onSavePricing'];
  onClose: () => void;
  onChangeTab: (tab: SettingsTabId) => void;
  onSelectProvider: (providerId: string | null) => void;
  onUpdateSettings: (patch: Partial<AppSettings>) => void;
  isAdmin?: boolean;
  onPublishAgentDefaults?: () => Promise<boolean> | boolean | void;
  onUpdateProviders: (next: ProviderConfig[], modelIdChange?: ModelIdChange) => void;
  onSaveCombo: (combo: FallbackCombo) => void;
  onDeleteCombo: (comboId: string) => void;
  onSelectTarget: (target: ActiveTarget) => void;
  onAddMemory: (content: string, category: MemoryCategory) => void | Promise<boolean>;
  onUpdateMemory: (item: MemoryItem) => void;
  onDeleteMemory: (id: string) => void;
  onClearAllMemories: () => void;
  onImportBackup: (data: {
    providers: ProviderConfig[];
    combos: FallbackCombo[];
    memories: MemoryItem[];
    conversations?: Conversation[];
    messagesByConversation?: Record<string, ChatMessage[]>;
    settings?: Partial<AppSettings>;
    usageRecords?: UsageRecord[];
  }) => void;
  onExportFullBackup?: (includeKeys: boolean) => void;
  onClearHistory: () => void;
  onToast: (msg: string, tone?: 'info' | 'success' | 'warning' | 'danger') => void;
}

export function SettingsModal({
  open,
  activeTab,
  selectedProviderId,
  settings,
  providers,
  combos,
  memories,
  agentId, memoryReview, usageRecords, usageLoading, usageLoadError, getPricing, onSavePricing,
  onClose,
  onChangeTab,
  onSelectProvider,
  onUpdateSettings,
  isAdmin = false,
  onPublishAgentDefaults,
  onUpdateProviders,
  onSaveCombo,
  onDeleteCombo,
  onSelectTarget,
  onAddMemory,
  onUpdateMemory,
  onDeleteMemory,
  onClearAllMemories,
  onImportBackup,
  onExportFullBackup,
  onClearHistory,
  onToast,
}: SettingsModalProps) {
  const t = getTranslations(settings.language);
  const fa = settings.language === 'fa';

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  const navItems: Array<{ id: SettingsTabId; label: string; Icon: typeof Settings2; count?: number }> = [
    { id: 'general', label: t.tabGeneral, Icon: Settings2 },
    { id: 'personalize', label: fa ? 'شخصی‌سازی' : 'Personalize', Icon: UserCog },
    { id: 'providers', label: t.tabProviders, Icon: Server },
    { id: 'combos', label: t.tabCombos, Icon: Layers, count: combos.length || undefined },
    { id: 'memory', label: t.tabMemory, Icon: Brain, count: memories.length || undefined },
    { id: 'team', label: fa ? 'تیم و تفکر' : 'Team & reasoning', Icon: Users },
    { id: 'usage', label: fa ? 'مصرف و هزینه' : 'Usage & cost', Icon: ChartNoAxesColumn },
    { id: 'behavior', label: t.tabBehavior, Icon: Sliders },
    { id: 'data', label: t.tabData, Icon: Database },
  ];

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          role="dialog"
          aria-modal="true"
          aria-labelledby="chat-settings-title"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.16 }}
          onClick={onClose}
          className="fixed inset-0 z-[9000] flex items-center justify-center bg-black/65 backdrop-blur-xs sm:p-4"
        >
          <motion.div
            initial={{ opacity: 0, y: 12, scale: 0.985 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 8, scale: 0.985 }}
            transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
            onClick={(e) => e.stopPropagation()}
            className="flex h-[100dvh] w-full flex-col overflow-hidden bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-[0_24px_80px_rgba(0,0,0,0.55)] sm:h-[min(88dvh,820px)] sm:w-[min(96vw,1080px)] sm:rounded-2xl sm:border sm:border-[var(--border-strong)]"
          >
            {/* Modal Top Header */}
            <div className="flex shrink-0 items-center justify-between gap-4 border-b border-[var(--border-subtle)] bg-[var(--bg-surface)]/95 px-5 py-4 backdrop-blur-xl sm:px-6">
              <div className="flex min-w-0 items-center gap-3">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-[var(--border-subtle)] bg-[var(--accent-soft)] text-[var(--accent)]">
                  <Settings2 className="h-4.5 w-4.5" strokeWidth={1.85} />
                </span>
                <div className="min-w-0">
                  <h2 id="chat-settings-title" className="text-base font-extrabold tracking-tight text-[var(--text-primary)] sm:text-lg">
                    {t.settingsTitle}
                  </h2>
                  <p className="truncate text-[11px] text-[var(--text-secondary)] sm:text-xs">
                    {fa ? 'مدل، شخصی‌سازی، مصرف، روش مطالعه و داده‌های محلی' : 'Models, personalize, usage, study behavior, and local data'}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label={t.close}
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)]/70 text-[var(--text-secondary)] transition-colors hover:border-[var(--border-strong)] hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)]"
              >
                <X className="h-4.5 w-4.5" strokeWidth={1.75} />
              </button>
            </div>

            {/* Mobile Horizontal Tabs */}
            <div className="darsai-scroll flex shrink-0 gap-1 overflow-x-auto border-b border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 md:hidden">
              {navItems.map(({ id, label, Icon }) => {
                const active = activeTab === id;
                return (
                  <button
                    key={id}
                    type="button"
                    aria-pressed={active}
                    onClick={() => {
                      if (id === 'providers') onSelectProvider(null);
                      onChangeTab(id);
                    }}
                    className={`inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-xl px-3 py-1.5 text-xs font-medium transition-colors ${
                      active
                        ? 'bg-[var(--accent-cta)] text-[var(--accent-cta-fg)]'
                        : 'text-[var(--text-secondary)] hover:bg-[var(--bg-surface)] hover:text-[var(--text-primary)]'
                    }`}
                  >
                    <Icon className="h-3.5 w-3.5 shrink-0" strokeWidth={1.75} />
                    <span>{label}</span>
                  </button>
                );
              })}
            </div>

            {/* Main Split Body: Sidebar Nav + Content */}
            <div className="flex min-h-0 flex-1 overflow-hidden">
              {/* Desktop Settings Sidebar */}
              <nav
                aria-label={fa ? 'بخش‌های تنظیمات' : 'Settings sections'}
                className="hidden w-[228px] shrink-0 flex-col gap-1 border-e border-[var(--border-subtle)] bg-[var(--bg-canvas)]/60 p-3 md:flex"
              >
                {navItems.map(({ id, label, Icon, count }) => {
                  const active = activeTab === id;
                  return (
                    <button
                      key={id}
                      type="button"
                      aria-pressed={active}
                      onClick={() => {
                        if (id === 'providers') onSelectProvider(null);
                        onChangeTab(id);
                      }}
                      className={`relative flex min-h-[40px] w-full items-center justify-between gap-2 rounded-xl px-3 py-2 text-start text-xs font-medium transition-colors ${
                        active
                          ? 'text-[var(--text-primary)]'
                          : 'text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)]/60 hover:text-[var(--text-primary)]'
                      }`}
                    >
                      {active && (
                        <motion.span
                          layoutId="settings-sidebar-pill"
                          transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                          className="absolute inset-0 rounded-xl border border-[var(--border-strong)] bg-[var(--bg-surface)] shadow-xs"
                        />
                      )}
                      <span className="relative z-10 flex min-w-0 items-center gap-2.5">
                        <Icon
                          className={`h-4 w-4 shrink-0 ${
                            active ? 'text-[var(--accent)]' : 'text-[var(--text-muted)]'
                          }`}
                          strokeWidth={1.75}
                        />
                        <span className="truncate font-semibold">{label}</span>
                      </span>
                      {count !== undefined && (
                        <span className="relative z-10 rounded-full bg-[var(--bg-elevated)] px-2 py-0.5 font-mono-tabular text-[10px] font-bold text-[var(--text-secondary)]">
                          {count}
                        </span>
                      )}
                    </button>
                  );
                })}
              </nav>

              {/* Tab Content Pane */}
              <div className="darsai-scroll min-w-0 flex-1 overflow-y-auto p-5 sm:p-7 pb-safe">
                <AnimatePresence mode="wait">
                  <motion.div
                    key={activeTab}
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -4 }}
                    transition={{ duration: 0.16 }}
                  >
                    {activeTab === 'general' && (
                      <GeneralTab
                        settings={settings}
                        onUpdateSettings={onUpdateSettings}
                        isAdmin={isAdmin}
                        onPublishAgentDefaults={onPublishAgentDefaults}
                      />
                    )}

                    {activeTab === 'personalize' && (
                      <PersonalizeTab language={settings.language} onToast={onToast} />
                    )}

                {activeTab === 'providers' && (
                  <ProvidersTab
                    language={settings.language}
                    providers={providers}
                    selectedProviderId={selectedProviderId}
                    globalCorsProxyUrl={settings.globalCorsProxyUrl}
                    onSelectProvider={onSelectProvider}
                    onUpdateProviders={onUpdateProviders}
                    onToast={onToast}
                  />
                )}

                {activeTab === 'combos' && (
                  <CombosTab
                    language={settings.language}
                    providers={providers}
                    combos={combos}
                    onSaveCombo={onSaveCombo}
                    onDeleteCombo={onDeleteCombo}
                    onSelectTarget={onSelectTarget}
                    onCloseModal={onClose}
                    onToast={onToast}
                  />
                )}

                {activeTab === 'memory' && (
                  <MemoryTab
                    agentId={agentId}
                    memoryReview={memoryReview}
                    settings={settings}
                    memories={memories}
                    onUpdateSettings={onUpdateSettings}
                    onAddMemory={onAddMemory}
                    onUpdateMemory={onUpdateMemory}
                    onDeleteMemory={onDeleteMemory}
                    onClearAllMemories={onClearAllMemories}
                  />
                )}

                {activeTab === 'team' && <TeamTab settings={settings} providers={providers} onChange={onUpdateSettings} />}
                {activeTab === 'usage' && <UsageTab language={settings.language} records={usageRecords} providers={providers} loading={usageLoading} loadError={usageLoadError} getPricing={getPricing} onSavePricing={onSavePricing} />}
                {activeTab === 'behavior' && (
                  <BehaviorTab settings={settings} onUpdateSettings={onUpdateSettings} />
                )}

                    {activeTab === 'data' && (
                      <DataTab
                        language={settings.language}
                        providers={providers}
                        combos={combos}
                        memories={memories}
                        onImportBackup={onImportBackup}
                        onExportFullBackup={onExportFullBackup}
                        onClearHistory={onClearHistory}
                        onToast={onToast}
                      />
                    )}
                  </motion.div>
                </AnimatePresence>
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
