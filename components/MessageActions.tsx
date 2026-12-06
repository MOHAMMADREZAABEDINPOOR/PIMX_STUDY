'use client';

import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { createPortal } from 'react-dom';
import {
  Clipboard,
  CornerUpLeft,
  FileDown,
  GitBranch,
  Mail,
  MoreHorizontal,
  Pencil,
  Pin,
  RotateCcw,
  Smile,
  Trash2,
} from 'lucide-react';
import { STUDY_REACTIONS } from '@/lib/reactions';
import type { ChatMessage, Language } from '@/lib/types';

type MenuKind = 'none' | 'reactions' | 'actions';

interface Anchor {
  mobile: boolean;
  left: number;
  top?: number;
  bottom?: number;
  width: number;
}

const ACTIONS_WIDTH = 220;
const REACTIONS_WIDTH = 300;

function measureAnchor(triggerEl: HTMLElement, width: number): Anchor {
  const rect = triggerEl.getBoundingClientRect();
  const vw = window.innerWidth;
  const vh = window.innerHeight;
  const mobile = vw <= 639;
  if (mobile) return { mobile, left: 12, width: vw - 24 };
  const clampedWidth = Math.min(width, vw - 24);
  let left = rect.right - clampedWidth;
  if (left < 12) left = 12;
  if (left + clampedWidth > vw - 12) left = vw - 12 - clampedWidth;
  const spaceBelow = vh - rect.bottom;
  if (spaceBelow < 300) {
    return { mobile, left, bottom: vh - rect.top + 6, width: clampedWidth };
  }
  return { mobile, left, top: rect.bottom + 6, width: clampedWidth };
}

export function MessageActions({
  message,
  language,
  onCopy,
  onReply,
  onEdit,
  onExportPdf,
  onPatch,
  onDelete,
  onBranch,
}: {
  message: ChatMessage;
  language: Language;
  onCopy: () => void;
  onReply: () => void;
  onEdit?: () => void;
  onExportPdf?: () => void;
  onPatch: (patch: Partial<ChatMessage>) => void;
  onDelete: () => void;
  onBranch: () => void;
}) {
  const fa = language === 'fa';
  const [openMenu, setOpenMenu] = useState<MenuKind>('none');
  const [anchor, setAnchor] = useState<Anchor | null>(null);
  const rootRef = useRef<HTMLDivElement>(null);
  const popoverRef = useRef<HTMLDivElement>(null);
  const actionsTriggerRef = useRef<HTMLButtonElement>(null);
  const reactionsTriggerRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (openMenu === 'none') return;
    const onPointerDown = (event: PointerEvent) => {
      const target = event.target as Node;
      if (rootRef.current?.contains(target) || popoverRef.current?.contains(target)) return;
      setOpenMenu('none');
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setOpenMenu('none');
      }
    };
    const onViewportChange = () => setOpenMenu('none');
    document.addEventListener('pointerdown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    window.addEventListener('resize', onViewportChange);
    return () => {
      document.removeEventListener('pointerdown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('resize', onViewportChange);
    };
  }, [openMenu]);

  // Allow a parent (message right-click) to open the actions menu.
  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    const openActions = () => {
      const trigger = actionsTriggerRef.current;
      if (!trigger) return;
      setAnchor(measureAnchor(trigger, ACTIONS_WIDTH));
      setOpenMenu('actions');
    };
    root.addEventListener('message-actions:open', openActions);
    return () => root.removeEventListener('message-actions:open', openActions);
  }, []);

  const toggleMenu = (target: 'reactions' | 'actions') => {
    if (openMenu === target) {
      setOpenMenu('none');
      return;
    }
    const triggerEl = target === 'reactions' ? reactionsTriggerRef.current : actionsTriggerRef.current;
    if (!triggerEl) return;
    setAnchor(measureAnchor(triggerEl, target === 'reactions' ? REACTIONS_WIDTH : ACTIONS_WIDTH));
    setOpenMenu(target);
  };

  useEffect(() => {
    if (openMenu === 'none') return;
    const frame = window.requestAnimationFrame(() => {
      const first = popoverRef.current?.querySelector<HTMLElement>('button');
      first?.focus({ preventScroll: true });
    });
    return () => window.cancelAnimationFrame(frame);
  }, [openMenu]);

  const actions = [
    { Icon: CornerUpLeft, label: fa ? 'پاسخ به پیام' : 'Reply', run: onReply },
    { Icon: Clipboard, label: fa ? 'کپی پیام' : 'Copy message', run: onCopy },
    ...(onEdit ? [{ Icon: Pencil, label: fa ? 'ویرایش پیام' : 'Edit message', run: onEdit }] : []),
    ...(message.role === 'assistant' && onExportPdf
      ? [{ Icon: FileDown, label: fa ? 'خروجی PDF' : 'Export PDF', run: onExportPdf }]
      : []),
    {
      Icon: Pin,
      label: message.pinned ? (fa ? 'برداشتن سنجاق' : 'Unpin') : fa ? 'سنجاق کردن' : 'Pin',
      run: () => onPatch({ pinned: !message.pinned }),
    },
    ...(message.role === 'assistant'
      ? [
          { Icon: GitBranch, label: fa ? 'ساخت شاخه از اینجا' : 'Branch from here', run: onBranch },
          {
            Icon: message.unread ? RotateCcw : Mail,
            label: message.unread
              ? fa
                ? 'علامت خوانده‌شده'
                : 'Mark read'
              : fa
                ? 'علامت خوانده‌نشده'
                : 'Mark unread',
            run: () => onPatch({ unread: !message.unread }),
          },
        ]
      : []),
    { Icon: Trash2, label: fa ? 'حذف پیام' : 'Delete', run: onDelete, danger: true },
  ];

  const popoverStyle: CSSProperties | undefined = anchor
    ? anchor.mobile
      ? undefined
      : {
          left: anchor.left,
          width: anchor.width,
          ...(anchor.top !== undefined ? { top: anchor.top, bottom: 'auto' } : {}),
          ...(anchor.bottom !== undefined ? { bottom: anchor.bottom, top: 'auto' } : {}),
        }
    : undefined;

  const popover =
    openMenu !== 'none' && anchor ? (
      <div
        ref={popoverRef}
        className={`darsai-scroll message-popover-portal ${
          openMenu === 'reactions' ? 'message-reactions-popover' : 'message-actions-popover'
        }`}
        style={popoverStyle}
        role={openMenu === 'reactions' ? 'group' : 'menu'}
        aria-label={
          openMenu === 'reactions'
            ? fa
              ? 'انتخاب واکنش'
              : 'Pick reaction'
            : fa
              ? 'منوی پیام'
              : 'Message actions'
        }
      >
        {openMenu === 'reactions' ? (
          <div className="message-reactions-grid">
            {STUDY_REACTIONS.map((emoji) => {
              const active = message.reaction === emoji;
              return (
                <button
                  key={emoji}
                  type="button"
                  aria-pressed={active}
                  onClick={() => {
                    onPatch({ reaction: active ? undefined : emoji });
                    setOpenMenu('none');
                  }}
                  className={active ? 'is-active' : undefined}
                >
                  {emoji}
                </button>
              );
            })}
          </div>
        ) : (
          actions.map(({ Icon, label, run, danger }) => (
            <button
              type="button"
              key={label}
              role="menuitem"
              onClick={() => {
                setOpenMenu('none');
                run();
              }}
              data-danger={danger || undefined}
            >
              <Icon size={16} aria-hidden />
              {label}
            </button>
          ))
        )}
      </div>
    ) : null;

  return (
    <div ref={rootRef} className="flex items-center gap-1">
      {/* 50-Emoji Reaction Picker */}
      <div className="message-actions relative">
        <button
          ref={reactionsTriggerRef}
          type="button"
          aria-expanded={openMenu === 'reactions'}
          aria-haspopup="dialog"
          aria-label={fa ? 'واکنش به پیام' : 'React to message'}
          title={fa ? 'واکنش به پیام' : 'React to message'}
          onClick={() => toggleMenu('reactions')}
          className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-lg text-[var(--text-muted)] transition-colors hover:bg-[var(--bg-surface)] hover:text-[var(--text-primary)]"
        >
          <Smile size={17} aria-hidden />
        </button>
      </div>

      {/* Main Message Actions Menu */}
      <div className="message-actions relative">
        <button
          ref={actionsTriggerRef}
          type="button"
          data-message-actions-trigger
          aria-expanded={openMenu === 'actions'}
          aria-haspopup="menu"
          aria-label={fa ? 'منوی پیام' : 'Message actions'}
          title={fa ? 'منوی پیام' : 'Message actions'}
          onClick={() => toggleMenu('actions')}
          className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-lg text-[var(--text-muted)] transition-colors hover:bg-[var(--bg-surface)] hover:text-[var(--text-primary)]"
        >
          <MoreHorizontal size={18} aria-hidden />
        </button>
      </div>

      {typeof document !== 'undefined' && popover ? createPortal(popover, document.body) : null}
    </div>
  );
}
