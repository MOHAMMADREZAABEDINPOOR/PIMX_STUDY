'use client';

import { useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { AnimatePresence, motion } from 'motion/react';
import {
  Check,
  Download,
  Home,
  Menu,
  MessageSquare,
  PanelLeftClose,
  PanelLeftOpen,
  Pencil,
  Pin,
  Plus,
  Search,
  Settings2,
  Share,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import type { Conversation, Language } from '@/lib/types';
import { getTranslations } from '@/lib/i18n';
import { resolveComposerDir } from '@/lib/utils';
import { usePWAInstall } from '@/hooks/use-pwa';
import { AGENT_IDS, AGENTS, type AgentId } from '@/lib/agents';
import { AgentSwitcher } from './AgentSwitcher';
import { AgentAvatar } from './AgentAvatar';
import { PimxLogo } from './PimxLogo';
import FuseButton from '@/components/react-bits/FuseButton';
import {
  PinnedList,
  PinnedListItem,
  PinnedListItems,
  PinnedListLabel,
  PinnedListPinned,
  PinnedListTrigger,
  PinnedListUnpinned,
} from '@animate-ui/react/primitives/pinned-list';
import { ScrollFade } from '@/components/ui/motion-primitives';
import {
  ContextMenu,
  ContextMenuContent,
  ContextMenuItem,
  ContextMenuSeparator,
  ContextMenuTrigger,
  Sheet,
  SheetContent,
  SheetTitle,
} from '@/components/ui/animate-primitives';

interface SidebarProps {
  agent: AgentId;
  busy: boolean;
  onChangeAgent: (agent: AgentId) => void;
  conversations: Conversation[];
  activeConversationId: string | null;
  language: Language;
  enabledModelCount: number;
  passedModelCount: number;
  mobileOpen: boolean;
  desktopCollapsed: boolean;
  onCloseMobile: () => void;
  onToggleDesktopCollapse: () => void;
  onNewChat: () => void;
  onSelectConversation: (id: string) => void;
  onRenameConversation: (id: string, nextTitle: string) => void;
  onTogglePinConversation: (id: string) => void;
  onDeleteConversation: (id: string) => void;
  onOpenSearch: () => void;
  onOpenSettings: () => void;
  onExportData?: () => void;
  onImportDataFile?: (file: File) => void;
}

function groupConversations(convs: Conversation[]) {
  const now = new Date();
  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  const startOfYesterday = startOfToday - 24 * 60 * 60 * 1000;

  const today: Conversation[] = [];
  const yesterday: Conversation[] = [];
  const earlier: Conversation[] = [];

  for (const c of convs) {
    if (c.updatedAt >= startOfToday) today.push(c);
    else if (c.updatedAt >= startOfYesterday) yesterday.push(c);
    else earlier.push(c);
  }
  return { today, yesterday, earlier };
}

export function Sidebar({
  agent,
  busy,
  onChangeAgent,
  conversations,
  activeConversationId,
  language,
  enabledModelCount,
  passedModelCount,
  mobileOpen,
  desktopCollapsed,
  onCloseMobile,
  onToggleDesktopCollapse,
  onNewChat,
  onSelectConversation,
  onRenameConversation,
  onTogglePinConversation,
  onDeleteConversation,
  onOpenSearch,
  onOpenSettings,
  onExportData,
  onImportDataFile,
}: SidebarProps) {
  const t = getTranslations(language);
  const fa = language === 'fa';
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editingTitle, setEditingTitle] = useState('');
  const [pendingDeleteConvId, setPendingDeleteConvId] = useState<string | null>(null);
  const importInputRef = useRef<HTMLInputElement>(null);

  const pinnedConvs = useMemo(
    () => conversations.filter((c) => Boolean(c.pinned)),
    [conversations],
  );
  const unpinnedConvs = useMemo(
    () => conversations.filter((c) => !c.pinned),
    [conversations],
  );
  const grouped = useMemo(() => groupConversations(unpinnedConvs), [unpinnedConvs]);

  const startRename = (conv: Conversation) => {
    setEditingId(conv.id);
    setEditingTitle(conv.title);
  };

  const commitRename = () => {
    if (editingId && editingTitle.trim()) {
      onRenameConversation(editingId, editingTitle.trim());
    }
    setEditingId(null);
  };

  const renderConversationRow = (conv: Conversation) => {
    const active = conv.id === activeConversationId;
    const isEditing = editingId === conv.id;
    const isDeleting = pendingDeleteConvId === conv.id;

    return (
      <PinnedListItem key={conv.id} id={conv.id} customTrigger>
        <ContextMenu>
          <ContextMenuTrigger
            className={`group flex items-center gap-1 rounded-xl px-2 py-1 transition-colors ${
              active
                ? 'bg-[var(--bg-elevated)] text-[var(--text-primary)]'
                : 'text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)]/65 hover:text-[var(--text-primary)]'
            }`}
          >
              {isDeleting ? (
                <div className="flex w-full items-center justify-between gap-2 py-0.5">
                  <span className="min-w-0 truncate text-xs text-[var(--danger)]" dir="auto">
                    {conv.title}
                  </span>
                  <FuseButton
                    startArmed={true}
                    label={t.delete}
                    undoLabel={fa ? 'لغو حذف' : 'Undo'}
                    doneLabel={fa ? 'حذف شد' : 'Deleted'}
                    icon={<Trash2 className="h-3 w-3" strokeWidth={1.75} />}
                    size="sm"
                    fuse="bottom"
                    fuseColor="#ef4444"
                    color="var(--danger)"
                    background="var(--danger-soft)"
                    commitOn="fuseEnd"
                    undoWindow={3500}
                    settle="reset"
                    radius={10}
                    onUndo={() => setPendingDeleteConvId(null)}
                    onCommit={() => {
                      setPendingDeleteConvId(null);
                      onDeleteConversation(conv.id);
                    }}
                  />
                </div>
              ) : isEditing ? (
                <form
                  noValidate
                  onSubmit={(e) => {
                    e.preventDefault();
                    commitRename();
                  }}
                  className="flex flex-1 items-center gap-1 py-0.5"
                >
                  <input
                    type="text"
                    dir={resolveComposerDir(editingTitle, language)}
                    value={editingTitle}
                    onChange={(e) => setEditingTitle(e.target.value)}
                    onBlur={commitRename}
                    autoFocus
                    aria-label={t.rename}
                    className="w-full rounded-md border border-[var(--accent)] bg-[var(--bg-surface)] px-2 py-1 text-start text-xs text-[var(--text-primary)] focus:outline-none"
                  />
                  <button
                    type="submit"
                    aria-label={t.save}
                    className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md text-[var(--success)] hover:bg-[var(--bg-surface)]"
                  >
                    <Check className="h-3.5 w-3.5" strokeWidth={1.75} />
                  </button>
                </form>
              ) : (
                <>
                  <button
                    type="button"
                    disabled={busy}
                    aria-current={active ? 'true' : undefined}
                    onClick={() => {
                      onSelectConversation(conv.id);
                      onCloseMobile();
                    }}
                    className="flex min-h-[36px] min-w-0 flex-1 items-center gap-2.5 px-1 text-start text-[13px]"
                  >
                    <MessageSquare
                      className={conv.pinned ? 'h-3.5 w-3.5 shrink-0 text-[var(--accent)]' : 'h-3.5 w-3.5 shrink-0 text-[var(--text-muted)]'}
                      strokeWidth={1.75}
                    />
                    <span className="truncate" dir="auto">
                      {conv.title}
                    </span>
                  </button>
                  <div
                    className={`flex shrink-0 items-center gap-0.5 transition-opacity ${
                      conv.pinned
                        ? 'opacity-100'
                        : 'opacity-0 group-hover:opacity-100 focus-within:opacity-100'
                    }`}
                  >
                    <PinnedListTrigger
                      aria-label={conv.pinned ? (fa ? 'برداشتن سنجاق' : 'Unpin chat') : (fa ? 'سنجاق گفتگو' : 'Pin chat')}
                      title={conv.pinned ? (fa ? 'برداشتن سنجاق' : 'Unpin') : (fa ? 'سنجاق' : 'Pin')}
                      className={`flex h-7 w-7 cursor-pointer items-center justify-center rounded-md transition-colors ${
                        conv.pinned
                          ? 'text-[var(--accent)] hover:bg-[var(--bg-surface)]'
                          : 'text-[var(--text-muted)] hover:bg-[var(--bg-surface)] hover:text-[var(--accent)]'
                      }`}
                    >
                      <Pin className={conv.pinned ? 'h-3 w-3 fill-current' : 'h-3 w-3'} strokeWidth={1.75} />
                    </PinnedListTrigger>
                    <button
                      type="button"
                      onClick={() => startRename(conv)}
                      aria-label={`${t.rename} "${conv.title}"`}
                      className="flex h-7 w-7 items-center justify-center rounded-md text-[var(--text-muted)] opacity-0 transition-opacity group-hover:opacity-100 hover:bg-[var(--bg-surface)] hover:text-[var(--text-primary)] focus-visible:opacity-100"
                    >
                      <Pencil className="h-3 w-3" strokeWidth={1.75} />
                    </button>
                    <button
                      type="button"
                      onClick={() => setPendingDeleteConvId(conv.id)}
                      aria-label={`${t.delete} "${conv.title}"`}
                      className="flex h-7 w-7 items-center justify-center rounded-md text-[var(--text-muted)] opacity-0 transition-opacity group-hover:opacity-100 hover:bg-[var(--danger-soft)] hover:text-[var(--danger)] focus-visible:opacity-100"
                    >
                      <Trash2 className="h-3 w-3" strokeWidth={1.75} />
                    </button>
                  </div>
                </>
              )}
          </ContextMenuTrigger>
          <ContextMenuContent dir={fa ? 'rtl' : 'ltr'}>
            <ContextMenuItem onClick={() => onTogglePinConversation(conv.id)}>
              <span>{conv.pinned ? (fa ? 'برداشتن سنجاق' : 'Unpin Chat') : (fa ? 'سنجاق کردن گفتگو' : 'Pin Chat')}</span>
              <Pin className="h-3.5 w-3.5 text-[var(--accent)]" />
            </ContextMenuItem>
            <ContextMenuItem onClick={() => startRename(conv)}>
              <span>{t.rename}</span>
              <Pencil className="h-3.5 w-3.5 text-[var(--text-muted)]" />
            </ContextMenuItem>
            <ContextMenuSeparator />
            <ContextMenuItem tone="destructive" onClick={() => setPendingDeleteConvId(conv.id)}>
              <span>{t.delete}</span>
              <Trash2 className="h-3.5 w-3.5" />
            </ContextMenuItem>
          </ContextMenuContent>
        </ContextMenu>
      </PinnedListItem>
    );
  };

  const renderGroup = (label: string, items: Conversation[]) => {
    if (items.length === 0) return null;
    return (
      <div className="mb-4">
        <p className="mb-1.5 px-2.5 text-[11px] font-medium text-[var(--text-muted)]">{label}</p>
        <PinnedListItems className="space-y-0.5">
          {items.map((conv) => renderConversationRow(conv))}
        </PinnedListItems>
      </div>
    );
  };

  const workingBadge = passedModelCount > 0 ? passedModelCount : enabledModelCount;

  const sidebarInner = (
    <div className="flex h-full flex-col bg-[var(--bg-surface)] text-[var(--text-primary)]">
      {/* Top: Minimal Brand Mark + Collapse Icon */}
      <div className="flex h-14 shrink-0 items-center justify-between gap-2 border-b border-[var(--border-subtle)] px-3.5">
        <Link href="/" className="flex min-w-0 items-center gap-2.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] rounded-lg">
          <PimxLogo size={32} withWordmark={false} />
          <span className="truncate whitespace-nowrap text-[14px] font-bold tracking-[0.12em]" dir="ltr">
            {t.appName}
          </span>
        </Link>

        <button
          type="button"
          onClick={mobileOpen ? onCloseMobile : onToggleDesktopCollapse}
          aria-label={mobileOpen ? t.close : 'Collapse sidebar'}
          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-[var(--text-secondary)] transition-colors hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]"
        >
          {mobileOpen ? (
            <X className="h-4 w-4" strokeWidth={1.75} />
          ) : (
            <PanelLeftClose className="h-4 w-4 rtl:rotate-180" strokeWidth={1.75} />
          )}
        </button>
      </div>

      <AgentSwitcher value={agent} language={language} onChange={onChangeAgent} disabled={busy} />

      {/* Primary Actions: Single Sleek New Chat + Compact Search Trigger */}
      <div className="shrink-0 space-y-2 p-3">
        <button
          type="button"
          disabled={busy}
          onClick={() => {
            onNewChat();
            onCloseMobile();
          }}
          className="flex min-h-[42px] w-full items-center justify-center gap-2 whitespace-nowrap rounded-xl bg-[var(--accent-cta)] px-3.5 py-2 text-xs font-medium text-[var(--accent-cta-fg)] shadow-xs transition-opacity hover:opacity-95 active:scale-[0.99] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]"
        >
          <Plus className="h-4 w-4 shrink-0" strokeWidth={2} />
          <span>{t.newChat}</span>
        </button>

        <button
          type="button"
          onClick={() => {
            onOpenSearch();
            onCloseMobile();
          }}
          className="flex min-h-[38px] w-full items-center justify-between gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-1.5 text-xs text-[var(--text-secondary)] transition-colors hover:border-[var(--border-strong)] hover:text-[var(--text-primary)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]"
        >
          <span className="flex items-center gap-2 truncate">
            <Search className="h-3.5 w-3.5 shrink-0 text-[var(--text-muted)]" strokeWidth={1.75} />
            <span className="truncate">{t.searchChats}</span>
          </span>
          <kbd
            dir="ltr"
            className="hidden shrink-0 font-mono-tabular text-[10px] text-[var(--text-muted)] sm:inline"
          >
            ⌘K
          </kbd>
        </button>
      </div>

      {/* Middle: ScrollFade + PinnedList History */}
      <ScrollFade orientation="vertical" size={40} shrink={0.03} blur={4} asChild>
        <nav aria-label="Study history" className="darsai-scroll flex-1 overflow-y-auto px-2.5 py-1">
          {conversations.length === 0 ? (
            <div className="px-3 py-10 text-center text-xs text-[var(--text-muted)]">
              {t.noChatsYet}
            </div>
          ) : (
            <PinnedList onPinnedChange={(id) => onTogglePinConversation(id)}>
              <PinnedListPinned className={pinnedConvs.length > 0 ? 'mb-4' : ''}>
                <PinnedListLabel
                  hide={pinnedConvs.length === 0}
                  className="mb-1.5 flex items-center gap-1.5 px-2.5 text-[11px] font-semibold text-[var(--accent)]"
                >
                  <Pin className="h-3 w-3" />
                  <span>{fa ? 'سنجاق‌شده' : 'Pinned'}</span>
                </PinnedListLabel>
                <PinnedListItems className="space-y-0.5">
                  {pinnedConvs.map((conv) => renderConversationRow(conv))}
                </PinnedListItems>
              </PinnedListPinned>

              <PinnedListUnpinned>
                {pinnedConvs.length > 0 && unpinnedConvs.length > 0 && (
                  <PinnedListLabel className="mb-1.5 px-2.5 text-[11px] font-semibold text-[var(--text-muted)]">
                    {fa ? 'همه گفتگوها' : 'All Chats'}
                  </PinnedListLabel>
                )}
                {renderGroup(t.today, grouped.today)}
                {renderGroup(t.yesterday, grouped.yesterday)}
                {renderGroup(t.earlier, grouped.earlier)}
              </PinnedListUnpinned>
            </PinnedList>
          )}
        </nav>
      </ScrollFade>

      {/* Bottom: Export/Import + Unified Settings + Subtle Install/Home Row */}
      <div className="shrink-0 space-y-2 border-t border-[var(--border-subtle)] p-3 pb-safe">
        {(onExportData || onImportDataFile) && (
          <div className="grid grid-cols-2 gap-1.5">
            {onExportData && (
              <button
                type="button"
                onClick={onExportData}
                className="flex min-h-[34px] items-center justify-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-2.5 text-[11px] font-medium text-[var(--text-secondary)] transition-colors hover:border-[var(--border-strong)] hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)]"
              >
                <Download className="h-3.5 w-3.5 shrink-0 text-[var(--accent)]" strokeWidth={1.75} />
                <span className="truncate">{fa ? 'خروجی دیتا' : 'Export'}</span>
              </button>
            )}
            {onImportDataFile && (
              <>
                <input
                  ref={importInputRef}
                  type="file"
                  accept="application/json,.json"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) onImportDataFile(f);
                    e.target.value = '';
                  }}
                  className="hidden"
                />
                <button
                  type="button"
                  onClick={() => importInputRef.current?.click()}
                  className="flex min-h-[34px] items-center justify-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-2.5 text-[11px] font-medium text-[var(--text-secondary)] transition-colors hover:border-[var(--border-strong)] hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)]"
                >
                  <Upload className="h-3.5 w-3.5 shrink-0 text-[var(--accent)]" strokeWidth={1.75} />
                  <span className="truncate">{fa ? 'ورود دیتا' : 'Import'}</span>
                </button>
              </>
            )}
          </div>
        )}
        <button
          type="button"
          onClick={() => {
            onOpenSettings();
            onCloseMobile();
          }}
          className="flex min-h-[44px] w-full items-center justify-between gap-2.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-start transition-colors hover:border-[var(--border-strong)] hover:bg-[var(--bg-elevated)]/70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]"
        >
          <span className="flex min-w-0 items-center gap-2.5">
            <Settings2 className="h-4 w-4 shrink-0 text-[var(--accent)]" strokeWidth={1.75} />
            <span className="truncate text-xs font-medium text-[var(--text-primary)]">
              {t.settings}
            </span>
          </span>
          <span
            className={`shrink-0 rounded-lg px-2 py-0.5 font-mono-tabular text-[11px] font-medium ${
              workingBadge > 0
                ? 'bg-[var(--success-soft)] text-[var(--success)]'
                : 'bg-[var(--bg-elevated)] text-[var(--text-muted)]'
            }`}
            title={t.activeModelsCount(enabledModelCount, passedModelCount)}
          >
            {workingBadge}
          </span>
        </button>

        {!isInstalled && (
          <div className="flex items-center justify-between gap-1.5 px-0.5">
            <button
              type="button"
              onClick={() => {
                if (isInstallable) {
                  void install();
                } else {
                  setShowIOSGuide(true);
                }
              }}
              className="flex min-h-[34px] flex-1 items-center justify-center gap-1.5 whitespace-nowrap rounded-lg px-2.5 text-[11px] font-medium text-[var(--text-muted)] transition-colors hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)]"
            >
              <Download className="h-3.5 w-3.5 shrink-0" strokeWidth={1.75} />
              <span>{isIOS ? t.installOnIOS : t.installApp}</span>
            </button>
            <span className="h-3.5 w-px bg-[var(--border-subtle)]" aria-hidden="true" />
            <Link
              href="/"
              aria-label={t.websiteHome}
              title={t.websiteHome}
              className="flex min-h-[34px] items-center justify-center gap-1.5 whitespace-nowrap rounded-lg px-2.5 text-[11px] font-medium text-[var(--text-muted)] transition-colors hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)]"
            >
              <Home className="h-3.5 w-3.5 shrink-0" strokeWidth={1.75} />
              <span>{t.landing.navHome}</span>
            </Link>
          </div>
        )}
      </div>
    </div>
  );

  const collapsedRail = (
    <div className="flex h-full flex-col items-center justify-between bg-[var(--bg-surface)] py-3 text-[var(--text-primary)]">
      <div className="flex flex-col items-center gap-2.5">
        <button
          type="button"
          onClick={onToggleDesktopCollapse}
          aria-label={language === 'fa' ? 'باز کردن منو' : 'Expand sidebar'}
          title={language === 'fa' ? 'باز کردن منو' : 'Expand sidebar'}
          className="flex h-10 w-10 items-center justify-center rounded-xl text-[var(--text-secondary)] transition-colors hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)]"
        >
          <PanelLeftOpen className="h-4.5 w-4.5 rtl:rotate-180" strokeWidth={1.85} />
        </button>

        <Link
          href="/"
          aria-label={t.websiteHome}
          title="PIMXSTUDY"
          className="flex h-10 w-10 items-center justify-center rounded-xl transition-transform hover:scale-105"
        >
          <PimxLogo size={32} withWordmark={false} />
        </Link>

        <div className="my-1 h-px w-8 bg-[var(--border-subtle)]" aria-hidden="true" />

        <button
          type="button"
          disabled={busy}
          onClick={() => onNewChat()}
          aria-label={t.newChat}
          title={t.newChat}
          className="flex h-10 w-10 items-center justify-center rounded-xl bg-[var(--accent-cta)] text-[var(--accent-cta-fg)] shadow-xs transition-transform hover:scale-105 active:scale-95 disabled:opacity-50"
        >
          <Plus className="h-4.5 w-4.5" strokeWidth={2.2} />
        </button>

        <button
          type="button"
          onClick={() => onOpenSearch()}
          aria-label={t.searchChats}
          title={`${t.searchChats} (⌘K)`}
          className="flex h-10 w-10 items-center justify-center rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-[var(--text-secondary)] transition-colors hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]"
        >
          <Search className="h-4 w-4" strokeWidth={1.8} />
        </button>

        <div className="my-1 h-px w-8 bg-[var(--border-subtle)]" aria-hidden="true" />

        {/* Quick Agent Switcher Avatars in Rail */}
        <div className="flex flex-col items-center gap-2">
          {AGENT_IDS.map((aid) => {
            const active = agent === aid;
            return (
              <button
                key={aid}
                type="button"
                disabled={busy}
                onClick={() => onChangeAgent(aid)}
                aria-label={AGENTS[aid].name[language]}
                aria-pressed={active}
                title={AGENTS[aid].name[language]}
                className={`group flex h-11 w-11 items-center justify-center rounded-xl border transition-all ${
                  active
                    ? 'border-[var(--accent)] bg-[var(--accent-soft)]'
                    : 'border-transparent hover:bg-[var(--bg-elevated)]'
                }`}
              >
                <AgentAvatar agent={aid} size={32} active={active} working={busy && active} />
              </button>
            );
          })}
        </div>
      </div>

      <div className="flex flex-col items-center gap-2 pb-safe">
        <button
          type="button"
          onClick={() => onOpenSettings()}
          aria-label={t.settings}
          title={`${t.settings} (${workingBadge})`}
          className="relative flex h-10 w-10 items-center justify-center rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-[var(--accent)] transition-colors hover:border-[var(--border-strong)] hover:bg-[var(--bg-elevated)]"
        >
          <Settings2 className="h-4.5 w-4.5" strokeWidth={1.8} />
          {workingBadge > 0 && (
            <span className="absolute -end-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-[var(--success)] px-1 font-mono-tabular text-[9px] font-bold text-white">
              {workingBadge}
            </span>
          )}
        </button>

        <Link
          href="/"
          aria-label={t.websiteHome}
          title={t.websiteHome}
          className="flex h-10 w-10 items-center justify-center rounded-xl text-[var(--text-muted)] transition-colors hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)]"
        >
          <Home className="h-4 w-4" strokeWidth={1.8} />
        </Link>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop Persistent Collapsible Sidebar / Mini Rail (Never vanishes to 0!) */}
      <aside
        aria-label="Workspace sidebar"
        className={`hidden h-full shrink-0 border-e border-[var(--border-subtle)] transition-[width] duration-200 ease-out md:block ${
          desktopCollapsed ? 'w-[68px]' : 'w-[272px]'
        }`}
      >
        {desktopCollapsed ? collapsedRail : <div className="h-full w-[272px]">{sidebarInner}</div>}
      </aside>

      {/* Mobile RTL/LTR Base-UI Sheet Drawer */}
      <div className="md:hidden">
        <Sheet
          open={mobileOpen}
          onOpenChange={(open) => {
            if (!open) onCloseMobile();
          }}
          side={fa ? 'right' : 'left'}
        >
          <SheetContent
            dir={fa ? 'rtl' : 'ltr'}
            side={fa ? 'right' : 'left'}
            className="p-0"
          >
            <SheetTitle className="sr-only">
              {fa ? 'منوی گفتگوها' : 'Conversations menu'}
            </SheetTitle>
            {sidebarInner}
          </SheetContent>
        </Sheet>
      </div>

      {/* iOS / Manual PWA Install Guide Modal */}
      <AnimatePresence>
        {showIOSGuide && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setShowIOSGuide(false)}
            className="fixed inset-0 z-50 flex items-end justify-center bg-black/55 p-4 backdrop-blur-xs sm:items-center"
            role="dialog"
            aria-modal="true"
            aria-label={t.iosInstallTitle}
          >
            <motion.div
              initial={{ opacity: 0, y: 20, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 12, scale: 0.98 }}
              transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-sm rounded-2xl border border-[var(--border-strong)] bg-[var(--bg-surface)] p-5 shadow-[var(--shadow-soft)]"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[var(--accent-soft)] text-[var(--accent)]">
                    <Share className="h-4 w-4" strokeWidth={1.75} />
                  </div>
                  <h3 className="text-sm font-semibold text-[var(--text-primary)]">
                    {t.iosInstallTitle}
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setShowIOSGuide(false)}
                  aria-label={t.close}
                  className="flex h-8 w-8 items-center justify-center rounded-lg text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)]"
                >
                  <X className="h-4 w-4" strokeWidth={1.75} />
                </button>
              </div>

              <ol className="mt-4 space-y-2.5 text-xs leading-relaxed text-[var(--text-secondary)]">
                <li className="flex gap-2.5">
                  <span className="font-mono-tabular font-semibold text-[var(--accent)]">1.</span>
                  <span>{t.iosInstallStep1}</span>
                </li>
                <li className="flex gap-2.5">
                  <span className="font-mono-tabular font-semibold text-[var(--accent)]">2.</span>
                  <span>{t.iosInstallStep2}</span>
                </li>
                <li className="flex gap-2.5">
                  <span className="font-mono-tabular font-semibold text-[var(--accent)]">3.</span>
                  <span>{t.iosInstallStep3}</span>
                </li>
              </ol>

              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                className="mt-5 flex min-h-[40px] w-full items-center justify-center rounded-xl bg-[var(--accent-cta)] px-4 py-2 text-xs font-medium text-[var(--accent-cta-fg)] hover:opacity-95"
              >
                {t.close}
              </button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
