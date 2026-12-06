'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { MessageSquare, Plus, Search, X } from 'lucide-react';
import type { Conversation, Language } from '@/lib/types';
import { getTranslations } from '@/lib/i18n';
import { resolveComposerDir } from '@/lib/utils';

interface CommandPaletteProps {
  open: boolean;
  onClose: () => void;
  conversations: Conversation[];
  activeConversationId: string | null;
  language: Language;
  onSelectConversation: (id: string) => void;
  onNewChat: () => void;
}

export function CommandPalette({
  open,
  onClose,
  conversations,
  activeConversationId,
  language,
  onSelectConversation,
  onNewChat,
}: CommandPaletteProps) {
  const [query, setQuery] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);
  const t = getTranslations(language);

  const handleClose = () => {
    setQuery('');
    onClose();
  };

  useEffect(() => {
    if (open) {
      const timer = setTimeout(() => inputRef.current?.focus(), 40);
      return () => clearTimeout(timer);
    }
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setQuery('');
        onClose();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return conversations;
    return conversations.filter((c) => c.title.toLowerCase().includes(q));
  }, [conversations, query]);

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.16 }}
          className="fixed inset-0 z-50 flex items-start justify-center bg-black/50 p-4 pt-[12vh] backdrop-blur-xs"
          onClick={handleClose}
          role="dialog"
          aria-modal="true"
          aria-label={t.searchChats}
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.97, y: -8 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.97, y: -6 }}
            transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-lg overflow-hidden rounded-2xl border border-[var(--border-strong)] bg-[var(--bg-surface)] shadow-[var(--shadow-soft)]"
          >
            <div className="flex items-center gap-3 border-b border-[var(--border-subtle)] px-4 py-3">
              <Search className="h-4 w-4 shrink-0 text-[var(--text-muted)]" strokeWidth={1.75} />
              <input
                ref={inputRef}
                type="text"
                dir={resolveComposerDir(query, language)}
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={t.searchPlaceholder}
                aria-label={t.searchChats}
                className="w-full bg-transparent text-start text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none"
              />
              <button
                type="button"
                onClick={handleClose}
                aria-label={t.close}
                className="flex h-7 w-7 items-center justify-center rounded-lg text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)]"
              >
                <X className="h-4 w-4" strokeWidth={1.75} />
              </button>
            </div>

            <div className="darsai-scroll max-h-80 overflow-y-auto p-2">
              <button
                type="button"
                onClick={() => {
                  onNewChat();
                  onClose();
                }}
                className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-sm font-medium text-[var(--accent)] transition-colors hover:bg-[var(--accent-soft)]"
              >
                <Plus className="h-4 w-4" strokeWidth={1.75} />
                <span>{t.newChat}</span>
              </button>

              {filtered.length === 0 ? (
                <p className="px-3 py-8 text-center text-xs text-[var(--text-muted)]">
                  {t.noChatsYet}
                </p>
              ) : (
                <div className="mt-1 space-y-0.5">
                  {filtered.map((conv) => {
                    const active = conv.id === activeConversationId;
                    return (
                      <button
                        key={conv.id}
                        type="button"
                        onClick={() => {
                          onSelectConversation(conv.id);
                          onClose();
                        }}
                        className={`flex w-full items-center justify-between gap-3 rounded-xl px-3 py-2.5 text-start text-sm transition-colors ${
                          active
                            ? 'bg-[var(--bg-elevated)] font-medium text-[var(--text-primary)]'
                            : 'text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)]/70 hover:text-[var(--text-primary)]'
                        }`}
                      >
                        <span className="flex min-w-0 items-center gap-2.5">
                          <MessageSquare className="h-4 w-4 shrink-0 text-[var(--text-muted)]" strokeWidth={1.75} />
                          <span className="truncate" dir="auto">
                            {conv.title}
                          </span>
                        </span>
                        <span className="shrink-0 font-mono-tabular text-[11px] text-[var(--text-muted)]">
                          {new Date(conv.updatedAt).toLocaleDateString(
                            language === 'fa' ? 'fa-IR' : 'en-US',
                            { month: 'short', day: 'numeric' }
                          )}
                        </span>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
