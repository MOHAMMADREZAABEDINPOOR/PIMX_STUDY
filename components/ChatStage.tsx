'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import dynamic from 'next/dynamic';
import { AnimatePresence, motion } from 'motion/react';
import {
  ArrowDown,
  ArrowRight,
  Cpu,
  Pin,
  Check,
  Copy,
  FileCode,
  FileDown,
  Flame,
  FileText,
  KeyRound,
  Layers,
  Pencil,
  RefreshCw,
  Trash2,
  X,
} from 'lucide-react';
import type { ActiveTarget, ChatFontSize, ChatMessage, Language, ProviderConfig, StudyMode, ThemeMode } from '@/lib/types';
import { getTranslations } from '@/lib/i18n';
import { formatBytes } from '@/lib/attachments';
import { requestPdfExport } from '@/lib/pdf-export';
import { resolveComposerDir } from '@/lib/utils';
import { MarkdownRenderer } from './MarkdownRenderer';
import { ErrorCard } from './ErrorCard';
import { AGENTS, type AgentId } from '@/lib/agents';
import { useAgentAvatarSelection } from '@/lib/avatars';
import { AgentAvatar } from './AgentAvatar';
import { LiveStudyAvatar } from './LiveStudyAvatar';
import { MessageActions } from './MessageActions';
import { QuestionBox } from './QuestionBox';
import { ThinkingPanel } from './ThinkingPanel';
import { studyProgressLanguage } from '@/lib/study-progress';
import FuseButton from '@/components/react-bits/FuseButton';
import { MessageBranches } from '@/components/ui/message-branches';
import { RegenerateMenu } from '@/components/ui/regenerate-menu';
import { StoppedRun } from '@/components/ui/stopped-run';
import { MemoryChips } from '@/components/ui/memory-chips';
import { UserAvatarBadge, useUserAvatarProfile } from '@/components/ui/avatar-picker';
import type { TeamStage } from '@/lib/study-team';

function formatDayHeader(ts: number, language: Language): string {
  const d = new Date(ts);
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  const target = new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
  if (target === today) return language === 'fa' ? 'امروز' : 'Today';
  if (target === today - 86400000) return language === 'fa' ? 'دیروز' : 'Yesterday';
  return new Intl.DateTimeFormat(language === 'fa' ? 'fa-IR' : 'en-US', {
    month: 'short',
    day: 'numeric',
  }).format(d);
}

function formatMessageTime(ts: number, language: Language): string {
  return new Intl.DateTimeFormat(language === 'fa' ? 'fa-IR' : 'en-US', {
    hour: '2-digit',
    minute: '2-digit',
  }).format(new Date(ts));
}


interface ChatStageProps {
  agent: AgentId;
  providers?: ProviderConfig[];
  onReply: (message: ChatMessage) => void;
  onPatch: (message: ChatMessage, patch: Partial<ChatMessage>) => void;
  onDelete: (message: ChatMessage) => void;
  onBranch: (message: ChatMessage) => void;
  onSelectBranch?: (assistantMessageId: string, branchIndex: number) => void;
  onForgetMemory?: (memoryId: string, messageId: string) => void;
  onAnswer: (message: ChatMessage, text: string) => void;
  messages: ChatMessage[];
  language: Language;
  theme: ThemeMode;
  fontSize: ChatFontSize;
  renderLatex: boolean;
  isStreaming: boolean;
  teamStage?: TeamStage | null;
  showStarters?: boolean;
  autoScroll?: boolean;
  onToast?: (msg: string, tone?: 'info' | 'success' | 'warning' | 'danger') => void;
  onUseStarter: (prompt: string, mode: StudyMode) => void;
  onRegenerate: (assistantMessageId: string, targetOverride?: ActiveTarget) => void;
  onContinue: (assistantMessageId: string) => void;
  onEditAndResend: (userMessageId: string, newText: string) => void;
  onEditProviderKey: (providerId?: string) => void;
  onSwitchModel: () => void;
  onOpenCombos: () => void;
  onOpenMemory: () => void;
  onStartNewChat: () => void;
  onManageStorage: () => void;
  onTestProvider: (providerId?: string) => void;
}

const USER_FONT_CLASS: Record<ChatFontSize, string> = {
  sm: 'text-[14px]',
  md: 'text-[15px]',
  lg: 'text-[16.5px]',
};

export function ChatStage({
  agent, providers = [], onReply, onPatch, onDelete, onBranch, onSelectBranch, onForgetMemory, onAnswer,
  messages,
  language,
  theme,
  fontSize,
  renderLatex,
  isStreaming,
  teamStage,
  showStarters = true,
  autoScroll = true,
  onToast,
  onUseStarter,
  onRegenerate,
  onContinue,
  onEditAndResend,
  onEditProviderKey,
  onSwitchModel,
  onOpenCombos,
  onOpenMemory,
  onStartNewChat,
  onManageStorage,
  onTestProvider,
}: ChatStageProps) {
  const t = getTranslations(language);
  const fa = language === 'fa';
  const course = AGENTS[agent];
  const avatarCfg = useAgentAvatarSelection(agent);
  const userAvatar = useUserAvatarProfile();
  const courseDisplayName = avatarCfg.customName?.trim() || course.name[language];
  const scrollContainerRef = useRef<HTMLElement>(null);
  const bottomRef = useRef<HTMLDivElement>(null);
  const emptyCardRef = useRef<HTMLDivElement>(null);
  const isNearBottomRef = useRef(true);
  const [showScrollDown, setShowScrollDown] = useState(false);
  const [canScrollUp, setCanScrollUp] = useState(false);
  const [canScrollDown, setCanScrollDown] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [editingMsgId, setEditingMsgId] = useState<string | null>(null);
  const [editingDraft, setEditingDraft] = useState('');
  const [pendingDeleteMsgId, setPendingDeleteMsgId] = useState<string | null>(null);
  const [lightboxImage, setLightboxImage] = useState<{ src: string; name: string } | null>(null);

  const hasConfiguredProvider = useMemo(
    () =>
      providers.some(
        (p) =>
          p.models.some((m) => m.enabled) &&
          (p.managedId || p.protocol === 'ollama' || p.apiKeys.some((k) => k.enabled && k.value.trim()) || Boolean(p.apiKey?.trim()))
      ),
    [providers]
  );

  const lastMessage = messages[messages.length - 1];
  const activeStreamSig = `${lastMessage?.id ?? ''}:${lastMessage?.content?.length ?? 0}:${lastMessage?.reasoning?.length ?? 0}`;

  const syncScrollEdges = () => {
    const el = scrollContainerRef.current;
    if (!el) return;
    const distance = el.scrollHeight - el.scrollTop - el.clientHeight;
    const near = distance < 88;
    isNearBottomRef.current = near;
    setShowScrollDown(!near);
    setCanScrollUp(el.scrollTop > 8);
    setCanScrollDown(distance > 8);
  };

  const handleStageScroll = () => {
    syncScrollEdges();
  };

  const scrollToBottom = (smooth = true) => {
    isNearBottomRef.current = true;
    setShowScrollDown(false);
    bottomRef.current?.scrollIntoView({ behavior: smooth ? 'smooth' : 'auto' });
  };

  useEffect(() => {
    const raf = requestAnimationFrame(() => {
      const el = scrollContainerRef.current;
      if (autoScroll && isNearBottomRef.current) {
        if (isStreaming && el) {
          el.scrollTop = el.scrollHeight;
        } else {
          bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
        }
      }
      syncScrollEdges();
    });
    return () => cancelAnimationFrame(raf);
  }, [messages.length, activeStreamSig, isStreaming, autoScroll]);

  const handleCopy = async (id: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      onToast?.(t.copied, 'success');
      setTimeout(() => setCopiedId(null), 1800);
    } catch {
      onToast?.(fa ? 'دسترسی به کلیپ‌بورد مسدود است.' : 'Clipboard access unavailable.', 'warning');
    }
  };

  if (messages.length === 0) {
    const isDark = theme === 'dark';
    const laserHex = agent === 'discrete' ? '#f59e0b' : '#10b981';
    return (
      <main className="darsai-scroll relative flex-1 overflow-y-auto px-4 py-5 sm:px-6 sm:py-10">
        {/* Lightweight ambient spotlight behind the welcome card (no WebGL, cannot break layout) */}
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
          <div
            className="absolute left-1/2 top-[38%] h-[560px] w-[560px] max-w-[130vw] -translate-x-1/2 -translate-y-1/2 rounded-full blur-3xl"
            style={{
              opacity: isDark ? 0.5 : 0.32,
              background: `radial-gradient(circle, ${laserHex}55 0%, ${laserHex}1f 46%, transparent 72%)`,
            }}
          />
        </div>
        <div className="relative z-10 mx-auto flex min-h-full max-w-[780px] flex-col items-center justify-center py-3 sm:py-6">
          <motion.div
            ref={emptyCardRef}
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.36, ease: [0.22, 1, 0.36, 1] }}
            className="mb-4 w-full max-w-xl rounded-3xl border border-[var(--border-strong)] bg-[var(--bg-surface)]/90 px-5 py-5 text-center shadow-[var(--shadow-soft)] sm:mb-7 sm:px-9 sm:py-7"
          >
            <div className="relative mb-3 inline-flex items-center justify-center sm:mb-4">
              <span
                aria-hidden="true"
                className="pointer-events-none absolute -inset-4 rounded-full bg-[radial-gradient(circle,var(--accent-glow)_0%,var(--accent-soft)_48%,transparent_72%)]"
              />
              <span
                aria-hidden="true"
                className="pimx-orbit-ring-outer pointer-events-none absolute -inset-2 rounded-full border border-[var(--accent)]/25"
              />
              <LiveStudyAvatar agent={agent} working={isStreaming} />
            </div>
            <h1 className="text-balance text-xl font-extrabold tracking-tight text-[var(--text-primary)] sm:text-3xl">
              {courseDisplayName}
            </h1>
            <p className="mt-2 text-xs leading-relaxed text-[var(--text-secondary)] sm:mt-3 sm:text-sm">
              {course.description[language]}
            </p>
          </motion.div>

          {/* Zero-Friction Onboarding Banner if no active API key or model exists */}
          {!hasConfiguredProvider && (
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.35, delay: 0.08 }}
              className="mb-6 w-full max-w-xl rounded-2xl border border-amber-500/35 bg-amber-500/10 p-4 text-start backdrop-blur-md sm:p-5"
            >
              <div className="flex items-start gap-3">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-amber-500/20 text-amber-400">
                  <KeyRound className="h-4 w-4" />
                </span>
                <div className="min-w-0 flex-1">
                  <h2 className="text-sm font-bold text-[var(--text-primary)]">
                    {fa ? 'راه‌اندازی سریع مدل هوشمند برای شروع' : 'Quick Model Setup to Start Studying'}
                  </h2>
                  <p className="mt-1 text-xs leading-relaxed text-[var(--text-secondary)]">
                    {fa
                      ? 'هنوز کلید API یا مدل فعالی تنظیم نشده است. با یک کلیک کلید رایگان اضافه کن یا به Ollama محلی وصل شو:'
                      : 'No active API key or model is enabled yet. Add a free API key or connect local Ollama in one click:'}
                  </p>
                  <div className="mt-3 flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => onEditProviderKey()}
                      className="inline-flex min-h-9 items-center gap-1.5 rounded-xl bg-[var(--accent-cta)] px-3.5 py-1.5 text-xs font-bold text-[var(--accent-cta-fg)] shadow-xs hover:opacity-95"
                    >
                      <KeyRound className="h-3.5 w-3.5" />
                      <span>{fa ? 'افزودن کلید API' : 'Add API Key'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => onEditProviderKey('ollama')}
                      className="inline-flex min-h-9 items-center gap-1.5 rounded-xl border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3.5 py-1.5 text-xs font-semibold text-[var(--text-primary)] hover:bg-[var(--bg-elevated)]"
                    >
                      <Cpu className="h-3.5 w-3.5 text-[var(--accent)]" />
                      <span>{fa ? 'اتصال Ollama محلی' : 'Connect Ollama'}</span>
                    </button>
                    <a
                      href="/api-sources"
                      className="inline-flex min-h-9 items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-1.5 text-xs font-semibold text-[var(--accent)] hover:border-[var(--accent)]"
                    >
                      <span>{fa ? 'دریافت کلید رایگان' : 'Get Free Keys'}</span>
                    </a>
                  </div>
                </div>
              </div>
            </motion.div>
          )}

          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.32, delay: 0.06 }}
            className="mb-4 w-full max-w-[600px]"
          >
            <button
              type="button"
              onClick={() =>
                onUseStarter(
                  fa
                    ? `جزوهٔ کامل و فشردهٔ شب امتحان درس «${courseDisplayName}» را آماده کن تا با خواندن سریع آن بتوانم امتحان را قبول شوم؛ شامل مهم‌ترین مباحث، فرمول‌ها/قواعد قطعی، تیپ‌سؤال‌های پرتکرار با پاسخ، تله‌های امتحانی و چک‌لیست ۱۵ دقیقه‌ای آمادهٔ خروجی PDF.`
                    : `Create a complete, high-yield exam-night crash guide for "${courseDisplayName}" so I can review fast and pass—including priority topics, must-know formulas/rules, top exam archetypes with solutions, common traps, and a 15-minute checklist ready for PDF export.`,
                  'exam-night'
                )
              }
              className="group flex w-full items-center justify-between gap-3 rounded-2xl border border-amber-500/40 bg-gradient-to-l from-amber-500/12 via-rose-500/8 to-[var(--bg-surface)] px-4 py-3.5 text-start transition-all hover:border-amber-400 hover:shadow-[0_0_24px_-6px_rgba(245,158,11,0.35)]"
            >
              <span className="flex min-w-0 items-center gap-3">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-amber-500/20 text-amber-400">
                  <Flame className="h-5 w-5" strokeWidth={2} />
                </span>
                <span className="min-w-0">
                  <span className="block text-sm font-bold text-[var(--text-primary)]">
                    {fa ? 'پکیج شب امتحان (آمادهٔ ذخیره PDF)' : 'Exam-Night Pass Guide (PDF Ready)'}
                  </span>
                  <span className="mt-0.5 block text-xs leading-relaxed text-[var(--text-secondary)]">
                    {fa
                      ? `مهم‌ترین مباحث، نکات قطعی و تیپ‌سؤال‌های ${courseDisplayName} برای قبولی سریع`
                      : `Must-know topics, rules & exam archetypes for ${courseDisplayName} to pass fast`}
                  </span>
                </span>
              </span>
              <span className="inline-flex shrink-0 items-center gap-1 rounded-xl bg-amber-500/20 px-2.5 py-1.5 text-[11px] font-bold text-amber-300">
                <FileDown className="h-3.5 w-3.5" />
                <span>PDF</span>
              </span>
            </button>
          </motion.div>

          {showStarters && (
            <div className="agent-starters">
              <h2>{fa ? 'پیشنهادهایی از جزوهٔ درس برای شروع' : 'From your course notes'}</h2>
              {course.starters[language].slice(0, 3).map((prompt, index) => (
                <button key={prompt} type="button" onClick={() => onUseStarter(prompt, index === 2 ? 'quiz' : 'default')}>
                  <span>{prompt}</span><ArrowRight size={16} aria-hidden />
                </button>
              ))}
            </div>
          )}
        </div>
      </main>
    );
  }

  return (
    <div className="relative flex min-h-0 flex-1 flex-col overflow-hidden">
      {/* Crisp Top Edge Scroll-Fade (only visible when scrolled down) */}
      <div
        aria-hidden="true"
        className={`pointer-events-none absolute inset-x-0 top-0 z-10 h-10 bg-gradient-to-b from-[var(--bg-canvas)] via-[var(--bg-canvas)]/75 to-transparent transition-opacity duration-200 ${
          canScrollUp ? 'opacity-100' : 'opacity-0'
        }`}
      />
      <main
        ref={scrollContainerRef}
        onScroll={handleStageScroll}
        className="darsai-scroll flex-1 overflow-y-auto px-4 py-8 sm:px-6"
      >
          <div className="mx-auto max-w-[780px] space-y-7 pb-8">
          <h1 className="sr-only">{course.name[language]}</h1>
          {messages.some((msg) => msg.pinned || msg.unread) && <nav className="agent-bookmarks" aria-label={fa ? 'پیام‌های علامت‌دار' : 'Marked messages'}>
            {messages.filter((msg) => msg.pinned || msg.unread).map((msg) => <button key={msg.id} type="button" onClick={() => document.getElementById(`chat-${msg.id}`)?.scrollIntoView({ block: 'center' })}>
              {msg.pinned && <Pin size={14} aria-hidden />}{msg.unread && <span>{fa ? 'خوانده‌نشده' : 'Unread'}</span>}
              <span dir="auto">{(msg.clarification?.question ?? (msg.content || msg.attachments?.[0]?.name || '')).slice(0, 70)}</span>
            </button>)}
          </nav>}
          {messages.map((msg, index) => {
            let progressLanguage = language;
            if (msg.role === 'assistant') {
              for (let previous = index - 1; previous >= 0; previous--) {
                if (messages[previous].role !== 'user') continue;
                progressLanguage = studyProgressLanguage(messages[previous].content, language);
                break;
              }
            }
            const isUser = msg.role === 'user';
            const isEditing = editingMsgId === msg.id;
            const prevDay = index > 0 ? new Date(messages[index - 1].createdAt).toDateString() : null;
            const curDay = new Date(msg.createdAt).toDateString();
            const showDayDivider = curDay !== prevDay;
            const followingReplies = messages.slice(index + 1).filter((m) => m.role === 'assistant').length;

            return (
              <div key={msg.id} className="space-y-4">
                {showDayDivider && (
                  <div className="flex items-center gap-3 py-1" aria-label={formatDayHeader(msg.createdAt, language)}>
                    <span className="h-px flex-1 bg-[var(--border-subtle)]" />
                    <span className="font-mono-tabular text-[11px] font-medium text-[var(--text-muted)]">
                      {formatDayHeader(msg.createdAt, language)}
                    </span>
                    <span className="h-px flex-1 bg-[var(--border-subtle)]" />
                  </div>
                )}
              <motion.article
                id={`chat-${msg.id}`}
                onContextMenu={(event) => {
                  if (window.getSelection()?.toString()) return;
                  const actionsRoot = event.currentTarget.querySelector<HTMLElement>('.message-actions');
                  if (actionsRoot) {
                    event.preventDefault();
                    actionsRoot.dispatchEvent(new Event('message-actions:open', { bubbles: true }));
                  }
                }}
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
                className={`group flex flex-col ${
                  isUser ? (fa ? 'items-start' : 'items-end') : 'items-start'
                }`}
              >
                {/* Automatic API Key Rotation Subtle Notice */}
                {!isUser && msg.keyRotationNotice && (
                  <div className="mb-2 inline-flex items-center gap-2 rounded-xl border border-[var(--accent)]/25 bg-[var(--accent-soft)] px-2.5 py-1 text-[11px] font-medium text-[var(--accent)]">
                    <KeyRound className="h-3.5 w-3.5 shrink-0" strokeWidth={1.75} />
                    <span>
                      {t.keyRotatedNotice(
                        msg.keyRotationNotice.toKeyLabel,
                        msg.keyRotationNotice.providerName
                      )}
                    </span>
                  </div>
                )}

                {/* Fallback Switch Inline Notice */}
                {!isUser && msg.fallbackNotice && (
                  <div className="mb-2 flex items-center gap-2 text-xs text-[var(--warning)]">
                    <Layers className="h-3.5 w-3.5 shrink-0" strokeWidth={1.75} />
                    <span>
                      {t.fallbackSwitched(
                        msg.fallbackNotice.toModel,
                        msg.fallbackNotice.fromModel,
                        msg.fallbackNotice.reason
                      )}
                    </span>
                  </div>
                )}

                {msg.replyTo && <blockquote className="agent-quote" dir="auto">{msg.replyTo.excerpt}</blockquote>}
                {isUser ? (
                  <div className="flex max-w-[90%] items-end gap-2 sm:max-w-[78%]">
                    <UserAvatarBadge avatarId={userAvatar.avatarId} size="sm" className="mb-1" />
                    <div className="min-w-0 flex-1 space-y-2">
                    {/* User Attachments */}
                    {msg.attachments && msg.attachments.length > 0 && (
                      <div className={`flex flex-wrap gap-2.5 ${fa ? 'justify-start' : 'justify-end'}`}>
                        {msg.attachments.map((att) =>
                          att.kind === 'image' && att.dataUrl ? (
                            <button
                              key={att.id}
                              type="button"
                              onClick={() =>
                                setLightboxImage({ src: att.dataUrl!, name: att.name })
                              }
                              className="group/img relative h-28 w-28 overflow-hidden rounded-2xl border border-[var(--border-strong)] bg-[var(--bg-surface)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]"
                              aria-label={att.name}
                            >
                              {/* eslint-disable-next-line @next/next/no-img-element */}
                              <img
                                src={att.dataUrl}
                                alt={att.name}
                                className="h-full w-full object-cover transition-transform duration-200 group-hover/img:scale-105"
                              />
                              <span className="pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/80 to-transparent px-2 pb-1.5 pt-3 text-start text-[10px] font-medium text-white truncate">
                                {att.name}
                              </span>
                            </button>
                          ) : (
                            <div
                              key={att.id}
                              className="relative flex h-28 w-28 flex-col items-center justify-center gap-1.5 overflow-hidden rounded-2xl border border-[var(--border-strong)] bg-[var(--bg-surface)] p-2.5 text-center text-xs text-[var(--text-primary)]"
                            >
                              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[var(--accent-soft)] text-[var(--accent)]">
                                {att.kind === 'pdf' ? (
                                  <FileText className="h-5 w-5" strokeWidth={1.75} />
                                ) : (
                                  <FileCode className="h-5 w-5" strokeWidth={1.75} />
                                )}
                              </div>
                              <span className="w-full truncate text-[11px] font-semibold">{att.name}</span>
                              <span className="font-mono-tabular text-[10px] text-[var(--text-muted)]">
                                {formatBytes(att.size)}
                              </span>
                            </div>
                          )
                        )}
                      </div>
                    )}

                    {/* Refined Elevated User Pill / Card */}
                    {isEditing ? (
                      <form
                        noValidate
                        onSubmit={(e) => {
                          e.preventDefault();
                          if (editingDraft.trim()) {
                            onEditAndResend(msg.id, editingDraft.trim());
                            setEditingMsgId(null);
                          }
                        }}
                        className="w-full min-w-[min(260px,75vw)] space-y-2 rounded-2xl border border-[var(--accent)] bg-[var(--bg-surface)] p-3 sm:min-w-[420px]"
                      >
                        <textarea
                          value={editingDraft}
                          onChange={(e) => setEditingDraft(e.target.value)}
                          rows={3}
                          dir={resolveComposerDir(editingDraft, language)}
                          aria-label={t.editAndResend}
                          className="w-full resize-none bg-transparent text-start text-sm text-[var(--text-primary)] focus:outline-none"
                        />
                        {followingReplies > 0 && (
                          <p className="text-[11px] text-[var(--text-muted)]">
                            {fa
                              ? `ارسال ویرایش شاخهٔ تازه می‌سازد؛ ${followingReplies} پاسخ بعدی در تاریخچه می‌مانند.`
                              : `Sending starts a new branch; ${followingReplies} repl${followingReplies === 1 ? 'y stays' : 'ies stay'} in history.`}
                          </p>
                        )}
                        <div className="flex justify-end gap-2">
                          <button
                            type="button"
                            onClick={() => setEditingMsgId(null)}
                            className="rounded-lg px-3 py-1.5 text-xs font-medium text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)]"
                          >
                            {t.cancel}
                          </button>
                          <button
                            type="submit"
                            className="rounded-lg bg-[var(--accent-cta)] px-3 py-1.5 text-xs font-medium text-[var(--accent-cta-fg)] hover:opacity-95"
                          >
                            {t.send}
                          </button>
                        </div>
                      </form>
                    ) : (
                      <div
                        dir="auto"
                        className={`rounded-2xl bg-[var(--bg-elevated)] px-4 py-3 leading-relaxed text-[var(--text-primary)] whitespace-pre-wrap [overflow-wrap:anywhere] ${USER_FONT_CLASS[fontSize]}`}
                      >
                        {msg.content}
                      </div>
                    )}

                    {/* User Message Actions */}
                    {!isEditing && !isStreaming && (
                      <div className={`flex gap-1 opacity-0 transition-opacity group-hover:opacity-100 focus-within:opacity-100 ${fa ? 'justify-start' : 'justify-end'}`}>
                        <button
                          type="button"
                          onClick={() => handleCopy(msg.id, msg.content)}
                          aria-label={t.copy}
                          className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[11px] text-[var(--text-muted)] hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)]"
                        >
                          {copiedId === msg.id ? (
                            <Check className="h-3 w-3 text-[var(--success)]" />
                          ) : (
                            <Copy className="h-3 w-3" />
                          )}
                          <span>{copiedId === msg.id ? t.copied : t.copy}</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setEditingMsgId(msg.id);
                            setEditingDraft(msg.content);
                          }}
                          aria-label={t.editAndResend}
                          className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[11px] text-[var(--text-muted)] hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)]"
                        >
                          <Pencil className="h-3 w-3" />
                          <span>{t.editAndResend}</span>
                        </button>
                      </div>
                    )}
                    </div>
                  </div>
                ) : (
                  <div className="w-full space-y-2.5">
                    {/* Quiet Unboxed Editorial Assistant Header Metadata */}
                    <div className="flex flex-wrap items-center gap-2 text-xs text-[var(--text-muted)]">
                       {msg.isStreaming ? <LiveStudyAvatar agent={agent} size={31} working /> : <AgentAvatar agent={agent} size={31} />}
                      <span className="text-sm font-semibold text-[var(--text-primary)]">{courseDisplayName}</span>
                      {msg.modelId && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="font-mono-tabular text-[11px]">
                            {msg.providerName ? `${msg.providerName} / ` : ''}
                            {msg.modelId}
                          </span>
                        </>
                      )}
                      {msg.reportedModelId && msg.reportedModelId !== msg.modelId && (
                        <span className="rounded-md border border-[var(--border-subtle)] px-2 py-1 text-[var(--text-secondary)]">
                          {language === 'fa' ? 'مدل اعلام‌شدهٔ سرویس:' : 'Provider-reported model:'} <bdi>{msg.reportedModelId}</bdi>
                        </span>
                      )}
                      {msg.latencyMs && !msg.isStreaming && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="font-mono-tabular text-[11px]">{msg.latencyMs} ms</span>
                        </>
                      )}
                      <span className="ms-auto font-mono-tabular text-[10px] text-[var(--text-muted)] opacity-0 transition-opacity group-hover:opacity-100">
                        {formatMessageTime(msg.createdAt, language)}
                      </span>
                    </div>

                    {/* Streamed / Rendered Academic Content */}
                    {!msg.error && (
                      <ThinkingPanel
                        progress={msg.studyProgress}
                        reasoning={msg.reasoning}
                        active={Boolean(msg.isStreaming)}
                        stage={msg.content ? (progressLanguage === 'fa' ? 'پاسخ در حال نوشته‌شدن است…' : 'Writing the answer…') : teamStage === 'solver' || teamStage === 'reviewer'
                          ? (progressLanguage === 'fa' ? 'در انتظار بررسی حل‌گر و بازبین…' : 'Waiting for solver and reviewer…')
                          : teamStage === 'collaborate'
                            ? (progressLanguage === 'fa' ? 'در انتظار بازبینی پاسخ‌ها…' : 'Waiting for cross-review…')
                            : undefined}
                        language={progressLanguage}
                      />
                    )}

                    {/* Assistant Edit Mode or Rendered Markdown */}
                    {editingMsgId === msg.id ? (
                      <form
                        noValidate
                        onSubmit={(e) => {
                          e.preventDefault();
                          if (editingDraft.trim()) {
                            onPatch(msg, { content: editingDraft.trim() });
                            setEditingMsgId(null);
                          }
                        }}
                        className="w-full space-y-2 rounded-2xl border border-[var(--accent)] bg-[var(--bg-surface)] p-3"
                      >
                        <textarea
                          value={editingDraft}
                          onChange={(e) => setEditingDraft(e.target.value)}
                          rows={5}
                          dir={resolveComposerDir(editingDraft, language)}
                          aria-label={t.edit}
                          className="w-full resize-y bg-transparent text-start text-sm text-[var(--text-primary)] focus:outline-none"
                        />
                        <div className="flex justify-end gap-2">
                          <button
                            type="button"
                            onClick={() => setEditingMsgId(null)}
                            className="rounded-lg px-3 py-1.5 text-xs font-medium text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)]"
                          >
                            {t.cancel}
                          </button>
                          <button
                            type="submit"
                            className="rounded-lg bg-[var(--accent-cta)] px-3 py-1.5 text-xs font-medium text-[var(--accent-cta-fg)] hover:opacity-95"
                          >
                            {t.save}
                          </button>
                        </div>
                      </form>
                    ) : (
                      msg.content && (
                        <div id={`msg-prose-${msg.id}`} className="min-h-[24px] space-y-2">
                            <MarkdownRenderer
                              content={msg.content}
                              theme={theme}
                              language={language}
                              fontSize={fontSize}
                              renderLatex={renderLatex}
                              isStreaming={msg.isStreaming}
                            />
                        </div>
                      )
                    )}

                    {msg.clarification && (
                      <QuestionBox data={msg.clarification} language={language}
                        answered={messages[index + 1]?.role === 'user' ? messages[index + 1].content : undefined}
                        disabled={isStreaming || index < messages.length - 1}
                        onAnswer={(text) => onAnswer(msg, text)} />
                    )}

                    {/* Auto-Saved Memory Chips (remembered N + Forget button) */}
                    {!msg.isStreaming && msg.savedMemories && msg.savedMemories.length > 0 && (
                      <MemoryChips
                        chips={msg.savedMemories.map((item) => ({
                          id: item.id,
                          text: item.content,
                          category: item.category,
                          change: 'added',
                        }))}
                        onForget={
                          onForgetMemory ? (memId) => onForgetMemory(memId, msg.id) : undefined
                        }
                        onOpenMemory={onOpenMemory}
                        language={language}
                      />
                    )}

                    {/* Stopped / Cancelled Run Banner with Continue + Discard */}
                    {!msg.isStreaming && msg.wasInterrupted && !msg.error && (
                      <StoppedRun
                        reason={fa ? 'متوقف‌شده توسط شما' : 'stopped by you'}
                        onContinue={() => onContinue(msg.id)}
                        onDiscard={() => onDelete(msg)}
                        language={language}
                      />
                    )}

                    {/* Designed Error Card (preserves partial content above) */}
                    {msg.error && (
                      <ErrorCard
                        error={msg.error}
                        language={language}
                        onEditProviderKey={onEditProviderKey}
                        onSwitchModel={onSwitchModel}
                        onOpenCombos={onOpenCombos}
                        onRetry={() => onRegenerate(msg.id)}
                        onStartNewChat={onStartNewChat}
                        onManageStorage={onManageStorage}
                        onTestProvider={onTestProvider}
                      />
                    )}

                    {/* Assistant Hover / Focus Action Bar + Message Branches + Regenerate With */}
                    {!msg.isStreaming && (msg.content || msg.wasInterrupted) && (
                      <div className="flex flex-wrap items-center gap-1.5 pt-0.5 opacity-85 transition-opacity group-hover:opacity-100">
                        {msg.branches && msg.branches.length > 1 && onSelectBranch && (
                          <MessageBranches
                            activeBranch={msg.activeBranchIndex ?? msg.branches.length - 1}
                            branchCount={msg.branches.length}
                            onSelectBranch={(bIdx) => onSelectBranch(msg.id, bIdx)}
                            language={language}
                          />
                        )}
                        {msg.content && (
                          <button
                            type="button"
                            onClick={() => handleCopy(msg.id, msg.content)}
                            aria-label={t.copy}
                            className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs text-[var(--text-muted)] transition-colors hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)]"
                          >
                            {copiedId === msg.id ? (
                              <Check className="h-3.5 w-3.5 text-[var(--success)]" strokeWidth={1.75} />
                            ) : (
                              <Copy className="h-3.5 w-3.5" strokeWidth={1.75} />
                            )}
                            <span>{copiedId === msg.id ? t.copied : t.copy}</span>
                          </button>
                        )}
                        {!isStreaming && (
                          <>
                            <button
                              type="button"
                              onClick={() => onRegenerate(msg.id)}
                              aria-label={t.regenerate}
                              className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs text-[var(--text-muted)] transition-colors hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)]"
                            >
                              <RefreshCw className="h-3.5 w-3.5" strokeWidth={1.75} />
                              <span>{t.regenerate}</span>
                            </button>
                            <RegenerateMenu
                              providers={providers}
                              currentModelId={msg.modelId}
                              currentProviderId={msg.providerId}
                              onPickModel={(providerId, modelId) =>
                                onRegenerate(msg.id, { type: 'model', providerId, modelId })
                              }
                              language={language}
                            />
                          </>
                        )}
                        {msg.content && !isStreaming && (
                          <button
                            type="button"
                            onClick={() =>
                              requestPdfExport({
                                elementId: `msg-prose-${msg.id}`,
                                agentId: agent,
                                agentName: course.name[language],
                                createdAt: msg.createdAt,
                                language,
                                isExamNight: /شب امتحان|چک‌لیست مرور ۱۵ دقیقه‌ای|نقشهٔ اولویت شب امتحان|Exam-Night/i.test(msg.content),
                              })
                            }
                            aria-label={fa ? 'خروجی PDF' : 'Export PDF'}
                            className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs text-[var(--text-muted)] transition-colors hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)]"
                          >
                            <FileDown className="h-3.5 w-3.5" strokeWidth={1.75} />
                            <span>PDF</span>
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                )}
                {!isStreaming && (msg.content || msg.attachments?.length) && <div className="message-utility">
                  {msg.aiReaction && (
                    <span className="message-reaction-pill" title={fa ? 'واکنش دستیار' : 'Tutor reaction'}>
                      <span aria-hidden="true">{msg.aiReaction}</span>
                    </span>
                  )}
                  {msg.reaction && (
                    <button
                      type="button"
                      onClick={() => onPatch(msg, { reaction: undefined })}
                      className="message-reaction-pill hover:border-[var(--accent)]"
                      title={fa ? 'حذف واکنش' : 'Remove reaction'}
                    >
                      <span>{msg.reaction === 'helpful' ? '👍' : msg.reaction}</span>
                    </button>
                  )}
                  {pendingDeleteMsgId === msg.id ? (
                    <FuseButton
                      startArmed={true}
                      label={fa ? 'حذف پیام' : 'Delete message'}
                      undoLabel={fa ? 'لغو حذف (در حال پاک‌سازی…)' : 'Undo delete…'}
                      doneLabel={fa ? 'پیام حذف شد' : 'Message deleted'}
                      icon={<Trash2 className="h-3.5 w-3.5" strokeWidth={1.75} />}
                      size="sm"
                      fuse="bottom"
                      fuseColor="#ef4444"
                      color="var(--danger)"
                      background="var(--danger-soft)"
                      commitOn="fuseEnd"
                      undoWindow={3600}
                      settle="reset"
                      radius={12}
                      onUndo={() => setPendingDeleteMsgId(null)}
                      onCommit={() => {
                        setPendingDeleteMsgId(null);
                        onDelete(msg);
                      }}
                    />
                  ) : (
                    <MessageActions
                      message={msg}
                      language={language}
                      onCopy={() => void handleCopy(msg.id, msg.clarification?.question ?? (msg.content || msg.attachments?.map((item) => item.name).join(', ') || ''))}
                      onReply={() => onReply(msg)}
                      onEdit={msg.content ? () => { setEditingMsgId(msg.id); setEditingDraft(msg.content); } : undefined}
                      onExportPdf={msg.role === 'assistant' && msg.content ? () => requestPdfExport({ elementId: `msg-prose-${msg.id}`, agentId: agent, agentName: course.name[language], createdAt: msg.createdAt, language, isExamNight: /شب امتحان|چک‌لیست مرور ۱۵ دقیقه‌ای|نقشهٔ اولویت شب امتحان|Exam-Night/i.test(msg.content) }) : undefined}
                      onPatch={(patch) => onPatch(msg, patch)}
                      onDelete={() => setPendingDeleteMsgId(msg.id)}
                      onBranch={() => onBranch(msg)}
                    />
                  )}
                </div>}
              </motion.article>
              </div>
            );
          })}
          <div ref={bottomRef} />
        </div>
      </main>

      {/* Crisp Bottom Edge Scroll-Fade (only visible when scrollable content remains below) */}
      <div
        aria-hidden="true"
        className={`pointer-events-none absolute inset-x-0 bottom-0 z-10 h-11 bg-gradient-to-t from-[var(--bg-canvas)] via-[var(--bg-canvas)]/80 to-transparent transition-opacity duration-200 ${
          canScrollDown ? 'opacity-100' : 'opacity-0'
        }`}
      />

      {/* Smart Floating Scroll-to-Bottom Pill (Appears Only When User Scrolls Up) */}
      <AnimatePresence>
        {showScrollDown && (
          <motion.button
            type="button"
            initial={{ opacity: 0, y: 12, scale: 0.92 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 10, scale: 0.92 }}
            transition={{ duration: 0.18 }}
            onClick={() => scrollToBottom(true)}
            aria-label={fa ? 'بازگشت به پایین گفتگو' : 'Scroll to bottom'}
            className="absolute bottom-4 left-1/2 z-20 inline-flex -translate-x-1/2 items-center gap-1.5 rounded-full border border-[var(--border-strong)] bg-[var(--bg-surface)]/92 px-3.5 py-2 text-xs font-bold text-[var(--text-primary)] shadow-[0_10px_28px_rgba(0,0,0,0.28)] backdrop-blur-xl transition-colors hover:border-[var(--accent)] hover:text-[var(--accent)]"
          >
            <ArrowDown className="h-3.5 w-3.5 text-[var(--accent)]" />
            <span>{fa ? 'بازگشت به پایین' : 'Scroll to bottom'}</span>
          </motion.button>
        )}
      </AnimatePresence>

      {/* Image Lightbox Preview */}
      <AnimatePresence>
        {lightboxImage && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setLightboxImage(null)}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-xs"
            role="dialog"
            aria-modal="true"
            aria-label={lightboxImage.name}
          >
            <button
              type="button"
              onClick={() => setLightboxImage(null)}
              aria-label={t.close}
              className="absolute end-4 top-4 flex h-10 w-10 items-center justify-center rounded-full bg-white/10 text-white hover:bg-white/20"
            >
              <X className="h-5 w-5" strokeWidth={1.75} />
            </button>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={lightboxImage.src}
              alt={lightboxImage.name}
              onClick={(e) => e.stopPropagation()}
              className="max-h-[86vh] max-w-[92vw] rounded-2xl object-contain shadow-2xl"
            />
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
