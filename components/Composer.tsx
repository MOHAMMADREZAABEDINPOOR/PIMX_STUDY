'use client';

import React, { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion } from 'motion/react';
import { PromptComposer } from '@/components/ui/prompt-composer';
import { ReasoningEffortControl, type ReasoningEffortLevel } from '@/components/ui/reasoning-effort';
import {
  AlertTriangle,
  ArrowUp,
  BookMarked,
  Brain,
  Check,
  CheckCircle2,
  ClipboardCheck,
  Compass,
  FileCode,
  FileSpreadsheet,
  FileText,
  Flame,
  GraduationCap,
  HelpCircle,
  Lightbulb,
  ListChecks,
  Paperclip,
  Sparkles,
  Square,
  Wand2,
  X,
} from 'lucide-react';
import {
  REASONING_EFFORTS,
  type AttachmentItem,
  type ChatMessage,
  type Language,
  type ModelConfig,
  type ReasoningEffort,
  type StudyMode,
} from '@/lib/types';
import { getTranslations } from '@/lib/i18n';
import { checkAttachmentCompatibility, formatBytes, processStudyFile, MAX_ATTACHMENTS, MAX_FILE_SIZE_BYTES, MAX_TEXT_LENGTH } from '@/lib/attachments';
import { resolveComposerDir } from '@/lib/utils';
import StatusMark, { type StatusMarkStatus } from '@/components/react-bits/StatusMark';
import { MessageQueue, type QueuedMessageItem } from '@/components/ui/message-queue';

interface UploadTaskTile {
  id: string;
  name: string;
  kind: AttachmentItem['kind'];
  previewUrl?: string;
  size: number;
  status: StatusMarkStatus;
  progress?: number;
}

interface ComposerProps {
  replyTo?: ChatMessage | null;
  onCancelReply: () => void;
  language: Language;
  studyMode: StudyMode;
  reasoningEffort?: ReasoningEffort;
  sendWithEnter: boolean;
  isStreaming: boolean;
  isOnline: boolean;
  compressImages: boolean;
  activeModel: ModelConfig | null;
  hasVisionAlternative: boolean;
  onChangeStudyMode: (mode: StudyMode) => void;
  onChangeReasoningEffort: (effort?: ReasoningEffort) => void;
  onSend: (text: string, attachments: AttachmentItem[]) => void;
  onStop: () => void;
  queuedMessages?: QueuedMessageItem[];
  runningPromptText?: string;
  restoredDraft?: { id: string; text: string; attachments: AttachmentItem[] } | null;
  onRemoveQueued?: (id: string) => void;
  onSwitchToVisionModel: () => void;
  onFileError: (message: string) => void;
}

const MODE_META: Record<
  StudyMode,
  {
    Icon: typeof GraduationCap;
    dotColor: string;
    badgeBg: string;
    badgeText: string;
    badgeBorder: string;
  }
> = {
  auto: {
    Icon: Wand2,
    dotColor: 'bg-indigo-500',
    badgeBg: 'bg-indigo-500/15',
    badgeText: 'text-indigo-600 dark:text-indigo-300',
    badgeBorder: 'border-indigo-500/40',
  },
  default: {
    Icon: GraduationCap,
    dotColor: 'bg-[var(--accent)]',
    badgeBg: 'bg-[var(--bg-elevated)]',
    badgeText: 'text-[var(--text-secondary)]',
    badgeBorder: 'border-[var(--border-subtle)]',
  },
  concept: {
    Icon: Lightbulb,
    dotColor: 'bg-fuchsia-500',
    badgeBg: 'bg-fuchsia-500/14',
    badgeText: 'text-fuchsia-600 dark:text-fuchsia-300',
    badgeBorder: 'border-fuchsia-500/35',
  },
  'step-by-step': {
    Icon: ListChecks,
    dotColor: 'bg-emerald-500',
    badgeBg: 'bg-emerald-500/14',
    badgeText: 'text-emerald-600 dark:text-emerald-300',
    badgeBorder: 'border-emerald-500/35',
  },
  quiz: {
    Icon: HelpCircle,
    dotColor: 'bg-orange-500',
    badgeBg: 'bg-orange-500/14',
    badgeText: 'text-orange-600 dark:text-orange-300',
    badgeBorder: 'border-orange-500/35',
  },
  summarize: {
    Icon: FileSpreadsheet,
    dotColor: 'bg-teal-500',
    badgeBg: 'bg-teal-500/14',
    badgeText: 'text-teal-600 dark:text-teal-300',
    badgeBorder: 'border-teal-500/35',
  },
  'exam-prep': {
    Icon: ClipboardCheck,
    dotColor: 'bg-rose-500',
    badgeBg: 'bg-rose-500/14',
    badgeText: 'text-rose-600 dark:text-rose-300',
    badgeBorder: 'border-rose-500/35',
  },
  'exam-night': {
    Icon: Flame,
    dotColor: 'bg-amber-500',
    badgeBg: 'bg-amber-500/16',
    badgeText: 'text-amber-600 dark:text-amber-300',
    badgeBorder: 'border-amber-500/45',
  },
  'error-check': {
    Icon: CheckCircle2,
    dotColor: 'bg-cyan-500',
    badgeBg: 'bg-cyan-500/14',
    badgeText: 'text-cyan-600 dark:text-cyan-300',
    badgeBorder: 'border-cyan-500/35',
  },
  'cheat-sheet': {
    Icon: BookMarked,
    dotColor: 'bg-yellow-500',
    badgeBg: 'bg-yellow-500/14',
    badgeText: 'text-yellow-700 dark:text-yellow-300',
    badgeBorder: 'border-yellow-500/35',
  },
  socratic: {
    Icon: Compass,
    dotColor: 'bg-pink-500',
    badgeBg: 'bg-pink-500/14',
    badgeText: 'text-pink-600 dark:text-pink-300',
    badgeBorder: 'border-pink-500/35',
  },
};

const MODE_ORDER: StudyMode[] = [
  'auto',
  'exam-night',
  'default',
  'concept',
  'step-by-step',
  'quiz',
  'summarize',
  'exam-prep',
  'error-check',
  'cheat-sheet',
  'socratic',
];

const EFFORT_LABELS_FA: Record<ReasoningEffort, string> = {
  none: 'بدون تفکر',
  minimal: 'حداقلی',
  low: 'کم',
  medium: 'متوسط',
  high: 'زیاد',
  xhigh: 'خیلی زیاد',
  max: 'حداکثر',
};

const EFFORT_LABELS_EN: Record<ReasoningEffort, string> = {
  none: 'None',
  minimal: 'Minimal',
  low: 'Low',
  medium: 'Medium',
  high: 'High',
  xhigh: 'X-High',
  max: 'Max',
};

const REASONING_BUDGETS: Record<'auto' | ReasoningEffort, number> = {
  auto: 16_000,
  none: 0,
  minimal: 1_000,
  low: 2_000,
  medium: 8_000,
  high: 24_000,
  xhigh: 32_000,
  max: 64_000,
};

function ThinkingEffortGlyph({ effort }: { effort?: ReasoningEffort }) {
  const rank =
    effort === 'none'
      ? 0
      : effort === 'minimal'
        ? 1
        : effort === 'low'
          ? 2
          : effort === 'medium'
            ? 3
            : effort === 'high'
              ? 4
              : effort === 'xhigh'
                ? 5
                : effort === 'max'
                  ? 6
                  : 3;

  if (rank === 0) {
    return (
      <span
        aria-hidden="true"
        className="inline-flex h-3.5 w-3.5 items-center justify-center rounded-full border border-current/45 opacity-60"
      >
        <span className="h-1 w-1 rounded-full bg-current" />
      </span>
    );
  }

  const barCount = Math.min(5, Math.max(2, rank));
  return (
    <span className="inline-flex h-3.5 items-center gap-[2px]" aria-hidden="true">
      {Array.from({ length: barCount }).map((_, idx) => (
        <motion.span
          key={idx}
          animate={{
            scaleY:
              rank >= 5
                ? [0.35, 1, 0.45, 0.95, 0.35]
                : rank >= 3
                  ? [0.45, 0.92, 0.45]
                  : [0.55, 0.85, 0.55],
            opacity: effort ? [0.6, 1, 0.6] : [0.45, 0.85, 0.45],
          }}
          transition={{
            duration: rank >= 5 ? 0.85 : rank >= 3 ? 1.25 : 1.75,
            repeat: Infinity,
            ease: 'easeInOut',
            delay: idx * 0.12,
          }}
          className="h-3 w-[2.5px] origin-center rounded-full bg-current"
        />
      ))}
    </span>
  );
}

export function Composer({
  replyTo,
  onCancelReply,
  language,
  studyMode,
  reasoningEffort,
  sendWithEnter,
  isStreaming,
  isOnline,
  compressImages,
  activeModel,
  hasVisionAlternative,
  onChangeStudyMode,
  onChangeReasoningEffort,
  onSend,
  onStop,
  queuedMessages = [],
  runningPromptText,
  restoredDraft,
  onRemoveQueued,
  onSwitchToVisionModel,
  onFileError,
}: ComposerProps) {
  const t = getTranslations(language);
  const fa = language === 'fa';
  const availableEfforts = useMemo(() =>
    activeModel?.reasoningEfforts && activeModel.reasoningEfforts.length > 0
      ? activeModel.reasoningEfforts
      : activeModel?.capabilities.reasoning ? REASONING_EFFORTS : [], [activeModel]);
  const [text, setText] = useState('');
  const [attachments, setAttachments] = useState<AttachmentItem[]>([]);
  const [uploadTasks, setUploadTasks] = useState<UploadTaskTile[]>([]);
  const ingesting = useRef(false);
  const [readingFiles, setReadingFiles] = useState(false);
  const [isFocused, setIsFocused] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [modeMenuOpen, setModeMenuOpen] = useState(false);
  const [effortBarOpen, setEffortBarOpen] = useState(false);
  const [modeBurstKey, setModeBurstKey] = useState(0);
  const [dismissedVisionWarn, setDismissedVisionWarn] = useState(false);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const modeMenuRef = useRef<HTMLDivElement>(null);
  const effortRef = useRef<HTMLDivElement>(null);
  const effortBtnRef = useRef<HTMLButtonElement>(null);
  const effortPortalRef = useRef<HTMLDivElement>(null);
  const lastRestoredId = useRef<string | null>(null);
  const [effortAnchor, setEffortAnchor] = useState<{ left: number; bottom: number; width: number } | null>(null);

  const effortLevels = useMemo<ReasoningEffortLevel[]>(() => {
    const base: ReasoningEffortLevel[] = [
      {
        key: 'auto',
        label: fa ? 'خودکار' : 'Auto',
        budget: REASONING_BUDGETS.auto,
      },
    ];
    for (const lvl of availableEfforts) {
      base.push({
        key: lvl,
        label: fa ? EFFORT_LABELS_FA[lvl] : EFFORT_LABELS_EN[lvl],
        budget: REASONING_BUDGETS[lvl],
      });
    }
    return base;
  }, [availableEfforts, fa]);

  const selectedEffortKey =
    reasoningEffort && availableEfforts.includes(reasoningEffort)
      ? reasoningEffort
      : 'auto';

  useLayoutEffect(() => {
    if (!effortBarOpen) return;
    const updateAnchor = () => {
      const btn = effortBtnRef.current;
      if (!btn) return;
      const rect = btn.getBoundingClientRect();
      const width = Math.min(410, window.innerWidth - 24);
      const centeredLeft = rect.left + rect.width / 2 - width / 2;
      const clampedLeft = Math.max(12, Math.min(window.innerWidth - width - 12, centeredLeft));
      const bottom = Math.max(88, window.innerHeight - rect.top + 10);
      setEffortAnchor({ left: clampedLeft, bottom, width });
    };
    updateAnchor();
    window.addEventListener('resize', updateAnchor);
    window.addEventListener('scroll', updateAnchor, true);
    return () => {
      window.removeEventListener('resize', updateAnchor);
      window.removeEventListener('scroll', updateAnchor, true);
    };
  }, [effortBarOpen]);

  useEffect(() => {
    if (!restoredDraft || lastRestoredId.current === restoredDraft.id) return;
    lastRestoredId.current = restoredDraft.id;
    setText((prev) => (prev.trim() ? prev : restoredDraft.text));
    setAttachments((prev) => (prev.length > 0 ? prev : restoredDraft.attachments));
    textareaRef.current?.focus();
  }, [restoredDraft]);

  useEffect(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = `${Math.min(el.scrollHeight, 180)}px`;
  }, [text]);

  useEffect(() => {
    if (!modeMenuOpen && !effortBarOpen) return;
    const onPointerDown = (e: MouseEvent) => {
      if (modeMenuOpen && modeMenuRef.current && !modeMenuRef.current.contains(e.target as Node)) {
        setModeMenuOpen(false);
      }
      if (
        effortBarOpen &&
        effortRef.current &&
        !effortRef.current.contains(e.target as Node) &&
        (!effortPortalRef.current || !effortPortalRef.current.contains(e.target as Node))
      ) {
        setEffortBarOpen(false);
      }
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setModeMenuOpen(false);
        setEffortBarOpen(false);
      }
    };
    document.addEventListener('mousedown', onPointerDown);
    window.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onPointerDown);
      window.removeEventListener('keydown', onKey);
    };
  }, [modeMenuOpen, effortBarOpen]);

  const compatibility = checkAttachmentCompatibility(attachments, activeModel);
  const showVisionWarning = compatibility.hasImageWarning && !dismissedVisionWarn;
  const activeModeMeta = MODE_META[studyMode];
  const isSpecialMode = studyMode !== 'default';

  const ingestFiles = async (files: FileList | File[]) => {
    const arr = Array.from(files);
    if (!arr.length || ingesting.current || isStreaming) return;
    ingesting.current = true;
    setReadingFiles(true);
    setDismissedVisionWarn(false);
    let count = attachments.length, size = attachments.reduce((sum,a)=>sum+a.size,0);
    try {
      for (const file of arr) {
        if (count >= MAX_ATTACHMENTS || size + file.size > MAX_FILE_SIZE_BYTES) {
          onFileError(language === 'fa' ? 'سقف پیوست هر پیام: ۴ فایل با مجموع ۷ مگابایت.' : 'Attach at most 4 files, 7 MB total.');
          break;
        }
        const taskId = `up-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
        const isImg = file.type.startsWith('image/');
        const kind: AttachmentItem['kind'] = isImg ? 'image' : file.type === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf') ? 'pdf' : 'text';
        const tempPreview = isImg ? URL.createObjectURL(file) : undefined;
        setUploadTasks((prev) => [
          ...prev,
          { id: taskId, name: file.name, kind, previewUrl: tempPreview, size: file.size, status: 'running', progress: 0.25 },
        ]);
        const tickTimer = window.setInterval(() => {
          setUploadTasks((prev) =>
            prev.map((task) =>
              task.id === taskId && task.status === 'running'
                ? { ...task, progress: Math.min(0.88, (task.progress ?? 0.25) + 0.18) }
                : task
            )
          );
        }, 120);

        const res = await processStudyFile(file, { compressImages });
        window.clearInterval(tickTimer);
        if (tempPreview) URL.revokeObjectURL(tempPreview);

        if (res.ok) {
          count++; size += res.item.size;
          if (size > MAX_FILE_SIZE_BYTES) {
            setUploadTasks((prev) => prev.filter((task) => task.id !== taskId));
            onFileError('Attachments exceed 7 MB total.');
            break;
          }
          setUploadTasks((prev) => prev.filter((task) => task.id !== taskId));
          setAttachments((prev) => [...prev, res.item]);
        } else {
          setUploadTasks((prev) =>
            prev.map((task) => (task.id === taskId ? { ...task, status: 'failed', progress: undefined } : task))
          );
          onFileError(res.error);
          window.setTimeout(() => {
            setUploadTasks((prev) => prev.filter((task) => task.id !== taskId));
          }, 1600);
        }
      }
    } finally { ingesting.current = false; setReadingFiles(false); }
  };

  const handleSubmit = () => {
    if (!isOnline || ingesting.current) return;
    const trimmed = text.trim();
    if (!trimmed && attachments.length === 0) return;
    onSend(trimmed, attachments);
    setText('');
    setAttachments([]);
    setDismissedVisionWarn(false);
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto';
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (sendWithEnter && e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSubmit();
    } else if (!sendWithEnter && e.key === 'Enter' && (e.ctrlKey || e.metaKey)) {
      e.preventDefault();
      handleSubmit();
    }
  };

  const handlePaste = (e: React.ClipboardEvent<HTMLTextAreaElement>) => {
    const items = e.clipboardData?.items;
    if (!items) return;
    const pastedFiles: File[] = [];
    for (let i = 0; i < items.length; i++) {
      if (items[i].kind === 'file') {
        const file = items[i].getAsFile();
        if (file) pastedFiles.push(file);
      }
    }
    if (pastedFiles.length > 0) {
      e.preventDefault();
      void ingestFiles(pastedFiles);
    }
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(false);
    if (e.dataTransfer?.files?.length) {
      void ingestFiles(e.dataTransfer.files);
    }
  };

  const canSend = isOnline && !readingFiles && (text.trim().length > 0 || attachments.length > 0);

  return (
    <div
      className="shrink-0 bg-gradient-to-t from-[var(--bg-canvas)] via-[var(--bg-canvas)]/95 to-transparent px-3 pb-3 pt-2 sm:px-6 sm:pb-4 pb-safe"
      onDragOver={(e) => {
        e.preventDefault();
        setIsDragging(true);
      }}
      onDragLeave={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node)) {
          setIsDragging(false);
        }
      }}
      onDrop={handleDrop}
    >
      <div className="mx-auto max-w-[780px] space-y-2">
        {queuedMessages.length > 0 && onRemoveQueued && (
          <MessageQueue
            runningText={runningPromptText}
            items={queuedMessages}
            onRemove={onRemoveQueued}
            language={language}
          />
        )}
        {replyTo && <div className="agent-reply-preview">
          <span dir="auto">{language === 'fa' ? 'در پاسخ به: ' : 'Replying to: '}{replyTo.clarification?.question ?? (replyTo.content || replyTo.attachments?.[0]?.name)}</span>
          <button type="button" onClick={onCancelReply} aria-label={t.cancel}><X size={16} aria-hidden /></button>
        </div>}
        {/* Smart Capability Guard Warning */}
        {showVisionWarning && (
          <div
            role="status"
            className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-[var(--warning)]/30 bg-[var(--warning-soft)] px-3.5 py-2 text-xs"
          >
            <span className="flex items-center gap-2 text-[var(--text-primary)]">
              <AlertTriangle className="h-4 w-4 shrink-0 text-[var(--warning)]" strokeWidth={1.75} />
              <span>{t.visionWarning}</span>
            </span>
            <div className="flex items-center gap-2">
              {hasVisionAlternative && (
                <button
                  type="button"
                  onClick={onSwitchToVisionModel}
                  className="whitespace-nowrap rounded-lg bg-[var(--accent-cta)] px-2.5 py-1 text-xs font-medium text-[var(--accent-cta-fg)] hover:opacity-95"
                >
                  {t.switchToVisionModel}
                </button>
              )}
              <button
                type="button"
                onClick={() => setDismissedVisionWarn(true)}
                className="whitespace-nowrap rounded-lg px-2 py-1 text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
              >
                {t.sendAnyway}
              </button>
            </div>
          </div>
        )}

        {/* Relative Anchor for Living Study Mode Popover + Composer Frame */}
        <div className="relative" ref={modeMenuRef}>
          {/* Animated Study Mode Popover ABOVE Composer */}
          <AnimatePresence>
            {modeMenuOpen && (
              <motion.div
                initial={{ opacity: 0, y: 14, scale: 0.95, filter: 'blur(4px)' }}
                animate={{ opacity: 1, y: 0, scale: 1, filter: 'blur(0px)' }}
                exit={{ opacity: 0, y: 14, scale: 0.94, filter: 'blur(4px)' }}
                transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
                role="menu"
                aria-label={t.studyModeLabel}
                className="darsai-scroll origin-bottom absolute bottom-full start-0 z-40 mb-2.5 max-h-[60vh] w-full max-w-[350px] overflow-y-auto rounded-2xl border border-[var(--border-strong)] bg-[var(--bg-surface)] p-2 shadow-[var(--shadow-soft)] backdrop-blur-xl"
              >
                <p className="px-2.5 pb-1.5 pt-1 text-[11px] font-semibold text-[var(--text-muted)]">
                  {t.studyModeLabel}
                </p>
                <div className="space-y-1">
                  {MODE_ORDER.map((mode) => {
                    const meta = MODE_META[mode];
                    const Icon = meta.Icon;
                    const selected = studyMode === mode;
                    return (
                      <motion.button
                        key={mode}
                        type="button"
                        role="menuitemradio"
                        aria-checked={selected}
                        whileTap={{ scale: 0.98 }}
                        onClick={() => {
                          onChangeStudyMode(mode);
                          setModeBurstKey((k) => k + 1);
                          window.setTimeout(() => setModeMenuOpen(false), 90);
                        }}
                        className={`flex w-full items-start gap-3 rounded-xl px-2.5 py-2.5 text-start transition-colors ${
                          selected
                            ? 'bg-[var(--accent-soft)] text-[var(--text-primary)]'
                            : 'text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)]'
                        }`}
                      >
                        <span
                          className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border ${
                            selected
                              ? `${meta.badgeBg} ${meta.badgeText} ${meta.badgeBorder}`
                              : 'border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-[var(--text-secondary)]'
                          }`}
                        >
                          <Icon className="h-4 w-4" strokeWidth={1.75} />
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="flex items-center justify-between gap-2">
                            <span className="text-xs font-semibold text-[var(--text-primary)]">
                              {t.studyModes[mode].label}
                            </span>
                            {selected && (
                              <Check className="h-3.5 w-3.5 shrink-0 text-[var(--accent)]" />
                            )}
                          </span>
                          <span className="mt-0.5 block text-[11px] leading-relaxed text-[var(--text-muted)]">
                            {t.studyModes[mode].desc}
                          </span>
                        </span>
                      </motion.button>
                    );
                  })}
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Living Composer Container with Always-On Rotating Conic-Gradient Beam & PromptComposer */}
          <PromptComposer isStreaming={isStreaming}>
          <div
            className="composer-beam-wrap"
            data-active={isStreaming || isFocused ? 'true' : 'false'}
            data-study-mode={studyMode}
          >
            <div className="composer-beam-clip" aria-hidden="true" />
            <div className="composer-beam-inner relative rounded-[20px] p-2.5 backdrop-blur-xl sm:p-3">
              {/* Kinetic Shockwave & Particle Sparks when switching Study Mode */}
              {modeBurstKey > 0 && (
                <motion.div
                  key={`burst-${modeBurstKey}`}
                  initial={{ opacity: 0.9, scale: 0.85 }}
                  animate={{ opacity: 0, scale: 1.06 }}
                  transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 z-10 rounded-[20px] border-2 border-[var(--mode-c1)]"
                />
              )}
              {/* Drag & Drop Overlay */}
              {isDragging && (
                <div className="absolute inset-1 z-20 flex items-center justify-center rounded-2xl border-2 border-dashed border-[var(--accent)] bg-[var(--bg-surface)]/95 backdrop-blur-xs">
                  <p className="text-xs font-semibold text-[var(--accent)]">{t.dropFilesHere}</p>
                </div>
              )}

              {/* Active Special Study Mode Living Banner Bar */}
              <AnimatePresence>
                {isSpecialMode && (
                  <motion.div
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: 'auto' }}
                    exit={{ opacity: 0, height: 0 }}
                    transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
                    className="mb-2 overflow-hidden"
                  >
                    <div
                      className={`inline-flex items-center gap-2 rounded-xl border px-2.5 py-1 text-xs font-medium ${activeModeMeta.badgeBg} ${activeModeMeta.badgeText} ${activeModeMeta.badgeBorder}`}
                    >
                      <span
                        className={`darsai-mode-pulse h-2 w-2 shrink-0 rounded-full ${activeModeMeta.dotColor}`}
                        aria-hidden="true"
                      />
                      <span>{t.studyModes[studyMode].label}</span>
                      <button
                        type="button"
                        onClick={() => onChangeStudyMode('default')}
                        aria-label={t.studyModeResetLabel}
                        title={t.studyModeResetLabel}
                        className="flex h-4.5 w-4.5 items-center justify-center rounded-full hover:bg-black/10 dark:hover:bg-white/10"
                      >
                        <X className="h-3 w-3" strokeWidth={2.2} />
                      </button>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>

              {/* Square Rounded-Radius File Upload Grid with Circular StatusMark Overlay */}
              {(attachments.length > 0 || uploadTasks.length > 0) && (
                <div className="mb-2.5 flex flex-wrap gap-2.5 border-b border-[var(--border-subtle)] pb-3">
                  {attachments.map((att) => (
                    <motion.div
                      key={att.id}
                      initial={{ opacity: 0, scale: 0.9 }}
                      animate={{ opacity: 1, scale: 1 }}
                      transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
                      className="group/tile relative h-[88px] w-[88px] shrink-0 overflow-hidden rounded-2xl border border-[var(--border-strong)] bg-[var(--bg-elevated)] shadow-sm"
                    >
                      {att.kind === 'image' && att.dataUrl ? (
                        /* eslint-disable-next-line @next/next/no-img-element */
                        <img
                          src={att.dataUrl}
                          alt={att.name}
                          className="h-full w-full object-cover transition-transform duration-200 group-hover/tile:scale-105"
                        />
                      ) : (
                        <div className="flex h-full w-full flex-col items-center justify-center gap-1 bg-gradient-to-br from-[var(--bg-elevated)] to-[var(--bg-surface)] p-2 text-center">
                          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[var(--accent-soft)] text-[var(--accent)]">
                            {att.kind === 'pdf' ? (
                              <FileText className="h-4.5 w-4.5" strokeWidth={1.75} />
                            ) : (
                              <FileCode className="h-4.5 w-4.5" strokeWidth={1.75} />
                            )}
                          </div>
                        </div>
                      )}

                      {/* Bottom dark pill caption inside rounded square */}
                      <div className="pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/85 via-black/55 to-transparent px-2 pb-1.5 pt-4">
                        <p className="truncate text-[10px] font-semibold text-white">{att.name}</p>
                        <p className="font-mono-tabular text-[9px] text-zinc-300">{formatBytes(att.size)}</p>
                      </div>

                      {/* Circular StatusMark overlay badge cleanly anchored on square tile */}
                      <div className="pointer-events-none absolute start-1.5 top-1.5 flex h-6 w-6 items-center justify-center rounded-full bg-black/65 backdrop-blur-sm">
                        <StatusMark status="done" size={16} strokeWidth={2.2} doneColor="#22c55e" />
                      </div>

                      <button
                        type="button"
                        onClick={() =>
                          setAttachments((prev) => prev.filter((item) => item.id !== att.id))
                        }
                        aria-label={`Remove ${att.name}`}
                        className="absolute end-1.5 top-1.5 flex h-5 w-5 items-center justify-center rounded-full bg-black/75 text-white transition-colors hover:bg-[var(--danger)]"
                      >
                        <X className="h-3 w-3" strokeWidth={2.2} />
                      </button>
                    </motion.div>
                  ))}

                  {uploadTasks.map((task) => (
                    <motion.div
                      key={task.id}
                      initial={{ opacity: 0, scale: 0.9 }}
                      animate={{ opacity: 1, scale: 1 }}
                      className="relative h-[88px] w-[88px] shrink-0 overflow-hidden rounded-2xl border border-[var(--accent)]/60 bg-[var(--bg-elevated)] shadow-sm"
                    >
                      {task.previewUrl ? (
                        /* eslint-disable-next-line @next/next/no-img-element */
                        <img
                          src={task.previewUrl}
                          alt={task.name}
                          className="h-full w-full object-cover opacity-45 blur-[1px]"
                        />
                      ) : (
                        <div className="flex h-full w-full items-center justify-center bg-[var(--bg-surface)] opacity-45">
                          <FileText className="h-5 w-5 text-[var(--text-muted)]" />
                        </div>
                      )}
                      <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/55 backdrop-blur-[2px]">
                        <StatusMark
                          status={task.status}
                          progress={task.progress}
                          size={30}
                          strokeWidth={2.5}
                          color="#f59e0b"
                          doneColor="#22c55e"
                          errorColor="#ef4444"
                        />
                        <span className="mt-1 max-w-[76px] truncate px-1 text-[9px] font-medium text-white">
                          {task.name}
                        </span>
                      </div>
                    </motion.div>
                  ))}
                </div>
              )}

              {/* Hidden Single Unified File Input (Images, PDFs, Text, Code) */}
              <input
                ref={fileInputRef}
                type="file"
                multiple
                accept=".pdf,.txt,.md,.csv,.json,.py,.js,.jsx,.ts,.tsx,.cpp,.cc,.c,.h,.java,.html,.css,.sql,.tex,image/png,image/jpeg,image/webp"
                onChange={(e) => {
                  if (e.target.files) void ingestFiles(e.target.files);
                  e.target.value = '';
                }}
                className="hidden"
              />

              {/* Textarea */}
              <textarea
                maxLength={MAX_TEXT_LENGTH}
                ref={textareaRef}
                value={text}
                onChange={(e) => setText(e.target.value)}
                onFocus={() => setIsFocused(true)}
                onBlur={() => setIsFocused(false)}
                onKeyDown={handleKeyDown}
                onPaste={handlePaste}
                disabled={!isOnline}
                rows={1}
                dir={resolveComposerDir(text, language)}
                placeholder={isOnline ? t.composerPlaceholder : t.offlineBanner}
                aria-label={t.composerPlaceholder}
                className="darsai-scroll max-h-[180px] min-h-[44px] w-full resize-none bg-transparent px-2 py-1 text-start text-[15px] leading-relaxed text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none disabled:cursor-not-allowed disabled:opacity-60"
              />

              {/* Bottom Controls Toolbar */}
              <div className="mt-1.5 flex items-center justify-between gap-2">
                <div className="flex items-center gap-1">
                  {/* Single Paperclip Attachment Trigger */}
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    disabled={!isOnline}
                    aria-label={t.attachFile}
                    title={t.attachFile}
                    className="flex h-9 w-9 items-center justify-center rounded-xl text-[var(--text-secondary)] transition-colors hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)] disabled:opacity-40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]"
                  >
                    <Paperclip className="h-4 w-4" strokeWidth={1.75} />
                  </button>

                  {/* Living Study Mode Popover Trigger Button with Particle Burst */}
                  <motion.button
                    key={`mode-btn-${studyMode}-${modeBurstKey}`}
                    type="button"
                    initial={modeBurstKey > 0 ? { scale: 0.92 } : false}
                    animate={{ scale: 1 }}
                    transition={{ type: 'spring', stiffness: 460, damping: 20 }}
                    onClick={() => {
                      setModeMenuOpen((v) => !v);
                      setEffortBarOpen(false);
                    }}
                    aria-expanded={modeMenuOpen}
                    aria-haspopup="menu"
                    aria-label={t.studyModeLabel}
                    className={`relative inline-flex h-9 items-center gap-1.5 whitespace-nowrap rounded-xl border px-2.5 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] ${
                      isSpecialMode
                        ? `${activeModeMeta.badgeBg} ${activeModeMeta.badgeText} ${activeModeMeta.badgeBorder}`
                        : 'border-transparent text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)]'
                    }`}
                  >
                    {modeBurstKey > 0 && (
                      <>
                        {[-24, -12, 0, 12, 24].map((dx, i) => (
                          <motion.span
                            key={`sp-${i}`}
                            initial={{ opacity: 1, x: 0, y: 0, scale: 1 }}
                            animate={{ opacity: 0, x: dx * 1.4, y: i % 2 === 0 ? -18 : 16, scale: 0.2 }}
                            transition={{ duration: 0.45, ease: 'easeOut' }}
                            className={`pointer-events-none absolute start-1/2 top-1/2 h-1.5 w-1.5 rounded-full ${activeModeMeta.dotColor}`}
                          />
                        ))}
                      </>
                    )}
                    <Sparkles className="h-3.5 w-3.5 shrink-0" strokeWidth={1.8} />
                    <span>
                      {isSpecialMode ? t.studyModes[studyMode].short : t.studyModeButtonLabel}
                    </span>
                  </motion.button>

                  {/* Assistant-UI ReasoningEffort Portal Popover Trigger */}
                  <div ref={effortRef} className="relative">
                    <button
                      ref={effortBtnRef}
                      type="button"
                      onClick={() => {
                        setEffortBarOpen((v) => !v);
                        setModeMenuOpen(false);
                      }}
                      aria-expanded={effortBarOpen}
                      aria-label={fa ? 'میزان تفکر مدل' : 'Thinking effort'}
                      className={`inline-flex h-9 items-center gap-2 whitespace-nowrap rounded-xl border px-3 text-xs font-medium transition-all ${
                        reasoningEffort === 'max' || reasoningEffort === 'xhigh'
                          ? 'border-[var(--accent)]/60 bg-[var(--accent-soft)] text-[var(--accent)] shadow-[0_0_16px_var(--accent-glow)]'
                          : reasoningEffort === 'high' || reasoningEffort === 'medium'
                            ? 'border-[var(--accent)]/40 bg-[var(--accent-soft)] text-[var(--accent)]'
                            : reasoningEffort === 'low' || reasoningEffort === 'minimal'
                              ? 'border-[var(--success)]/35 bg-[var(--success-soft)] text-[var(--success)]'
                              : 'border-[var(--border-subtle)] text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)]'
                      }`}
                    >
                      <ThinkingEffortGlyph effort={reasoningEffort} />
                      <span className={reasoningEffort === 'max' ? 'font-bold text-[var(--accent)]' : ''}>
                        {reasoningEffort
                          ? fa
                            ? EFFORT_LABELS_FA[reasoningEffort]
                            : EFFORT_LABELS_EN[reasoningEffort]
                          : fa
                            ? 'تفکر: خودکار'
                            : 'Think: Auto'}
                      </span>
                    </button>

                    {typeof document !== 'undefined' &&
                      createPortal(
                        <AnimatePresence>
                          {effortBarOpen && effortAnchor && (
                            <motion.div
                              ref={effortPortalRef}
                              initial={{ opacity: 0, y: 10, scale: 0.96 }}
                              animate={{ opacity: 1, y: 0, scale: 1 }}
                              exit={{ opacity: 0, y: 8, scale: 0.96 }}
                              transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
                              role="dialog"
                              aria-label={fa ? 'انتخاب سطح تفکر' : 'Select thinking level'}
                              style={{
                                position: 'fixed',
                                left: effortAnchor.left,
                                bottom: effortAnchor.bottom,
                                width: effortAnchor.width,
                              }}
                              className="z-[100] rounded-2xl border border-[var(--border-strong)] bg-[var(--bg-surface)]/95 p-4 shadow-[0_20px_60px_rgba(0,0,0,0.45)] backdrop-blur-xl"
                            >
                              <ReasoningEffortControl
                                locale={language}
                                levels={effortLevels}
                                selectedKey={selectedEffortKey}
                                label={fa ? 'میزان تفکر مدل' : 'Thinking Effort'}
                                subtitle={
                                  availableEfforts.length
                                    ? fa
                                      ? 'سطح بالاتر پاسخ دقیق‌تر با توکن بیشتر می‌سازد.'
                                      : 'Higher effort allocates more thinking tokens.'
                                    : fa
                                      ? 'مدل فعلی در حالت خودکار کار می‌کند.'
                                      : 'Current model uses automatic thinking budget.'
                                }
                                onSelect={(key) => {
                                  onChangeReasoningEffort(
                                    key === 'auto' ? undefined : (key as ReasoningEffort),
                                  );
                                }}
                              />
                            </motion.div>
                          )}
                        </AnimatePresence>,
                        document.body,
                      )}
                  </div>
                </div>

                {/* Circular Send / Queue / Stop Controls */}
                <div className="flex items-center gap-1.5">
                  {isStreaming && canSend && (
                    <button
                      type="button"
                      onClick={handleSubmit}
                      aria-label={fa ? 'افزودن به صف ارسال' : 'Queue next message'}
                      title={fa ? 'افزودن به صف ارسال' : 'Queue next message'}
                      className="inline-flex h-9 items-center gap-1 rounded-full border border-[var(--accent)]/40 bg-[var(--accent-soft)] px-2.5 text-[11px] font-bold text-[var(--accent)] transition-all hover:opacity-90 active:scale-95"
                    >
                      <ArrowUp aria-hidden className="h-3.5 w-3.5" strokeWidth={2.2} />
                      <span>{fa ? 'صف' : 'Queue'}</span>
                    </button>
                  )}
                  {isStreaming ? (
                    <button
                      type="button"
                      onClick={onStop}
                      aria-label={t.stop}
                      className="inline-flex h-9 w-9 items-center justify-center rounded-full bg-[var(--danger)] text-white transition-transform hover:opacity-90 active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--danger)]"
                    >
                      <Square aria-hidden className="pointer-events-none h-3.5 w-3.5 fill-current" strokeWidth={1.75} />
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={handleSubmit}
                      disabled={!canSend}
                      aria-label={t.send}
                      className="inline-flex h-9 w-9 items-center justify-center rounded-full bg-[var(--accent-cta)] text-[var(--accent-cta-fg)] transition-all hover:opacity-95 active:scale-95 disabled:cursor-not-allowed disabled:bg-[var(--bg-elevated)] disabled:text-[var(--text-muted)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]"
                    >
                      <ArrowUp aria-hidden className="pointer-events-none h-4 w-4" strokeWidth={2.2} />
                    </button>
                  )}
                </div>
              </div>
            </div>
          </div>
          </PromptComposer>

          <p className="pt-1.5 text-center text-[11px] font-medium text-[var(--text-muted)]">
            {fa ? 'PIMXSTUDY ممکن است خطا کند.' : 'PIMXSTUDY can make mistakes.'}
          </p>
        </div>
      </div>
    </div>
  );
}
