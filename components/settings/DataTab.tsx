'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { Download, HardDrive, Trash2, Upload } from 'lucide-react';
import type {
  AppSettings,
  ChatMessage,
  Conversation,
  FallbackCombo,
  Language,
  MemoryItem,
  ProviderConfig,
} from '@/lib/types';
import type { UsageRecord } from '@/lib/usage';
import { getTranslations } from '@/lib/i18n';
import { buildBackupPayload, parseBackupPayload } from '@/lib/db';
import { formatBytes } from '@/lib/attachments';
import FuseButton from '@/components/react-bits/FuseButton';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '@/components/ui/animate-primitives';

interface DataTabProps {
  language: Language;
  providers: ProviderConfig[];
  combos: FallbackCombo[];
  memories: MemoryItem[];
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
  onClearHistory: () => void | Promise<void>;
  onToast: (msg: string, tone?: 'info' | 'success' | 'warning' | 'danger') => void;
}

export function DataTab({
  language,
  providers,
  combos,
  memories,
  onImportBackup,
  onExportFullBackup,
  onClearHistory,
  onToast,
}: DataTabProps) {
  const t = getTranslations(language);
  const fa = language === 'fa';
  const importRef = useRef<HTMLInputElement>(null);
  const [includeKeys, setIncludeKeys] = useState(true);
  const [storageEstimate, setStorageEstimate] = useState<{ usage: number; quota: number } | null>(
    null
  );

  const refreshStorageEstimate = useCallback(async () => {
    if (typeof navigator === 'undefined' || !navigator.storage?.estimate) return;
    try {
      const est = await navigator.storage.estimate();
      setStorageEstimate({ usage: est.usage ?? 0, quota: est.quota ?? 0 });
    } catch {
      // Storage estimates are optional and may be unavailable in private mode.
    }
  }, []);

  useEffect(() => {
    void refreshStorageEstimate();
  }, [refreshStorageEstimate]);

  const clearHistoryAndRefreshStorage = async () => {
    await onClearHistory();
    await new Promise((resolve) => window.setTimeout(resolve, 150));
    await refreshStorageEstimate();
  };

  const handleExport = () => {
    if (onExportFullBackup) {
      onExportFullBackup(includeKeys);
      return;
    }
    const payload = buildBackupPayload(providers, combos, includeKeys, memories);
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `pimxstudy-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    onToast(t.backupExportedToast, 'success');
  };

  const handleImportFile = async (file: File) => {
    if (file.size > 15 * 1024 * 1024) {
      onToast(fa ? 'سقف فایل پشتیبان ۱۵ مگابایت است.' : 'Backup files are limited to 15 MB.', 'danger');
      return;
    }
    const text = await file.text().catch(() => '');
    const res = parseBackupPayload(text);
    if (!res.ok) {
      onToast(res.error, 'danger');
      return;
    }
    onImportBackup({
      providers: res.providers,
      combos: res.combos,
      memories: res.memories,
      conversations: res.conversations,
      messagesByConversation: res.messagesByConversation,
      settings: res.settings,
      usageRecords: res.usageRecords,
    });
    onToast(t.backupImportedToast, 'success');
  };

  return (
    <div className="space-y-5">
      <div>
        <h3 className="text-base font-semibold text-[var(--text-primary)]">{t.dataHeading}</h3>
        <p className="mt-1 text-xs leading-relaxed text-[var(--text-secondary)]">
          {t.dataSubtitle}
        </p>
      </div>

      {/* Backup Card */}
      <div className="space-y-4 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-4">
        <div>
          <h4 className="text-sm font-semibold text-[var(--text-primary)]">{t.backupTitle}</h4>
          <p className="mt-1 text-xs leading-relaxed text-[var(--text-secondary)]">
            {t.backupDesc}
          </p>
        </div>

        <label className="flex cursor-pointer items-center gap-2 text-xs text-[var(--text-secondary)]">
          <input
            type="checkbox"
            checked={includeKeys}
            onChange={(e) => setIncludeKeys(e.target.checked)}
            className="h-4 w-4 rounded border-[var(--border-strong)] accent-[var(--accent)]"
          />
          <span>
            {fa
              ? 'شامل کلیدهای API و گفتگوها (برای انتقال کامل به دستگاه دیگر)'
              : 'Include API keys & chats (for full device transfer)'}
          </span>
        </label>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={handleExport}
            className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl bg-[var(--accent-cta)] px-4 py-2 text-xs font-medium text-[var(--accent-cta-fg)] hover:opacity-95"
          >
            <Download className="h-3.5 w-3.5" strokeWidth={1.75} />
            <span>{fa ? 'خروجی کامل دیتا (Export)' : 'Export Full Backup'}</span>
          </button>

          <input
            ref={importRef}
            type="file"
            accept="application/json,.json"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) void handleImportFile(f);
              e.target.value = '';
            }}
            className="hidden"
          />
          <button
            type="button"
            onClick={() => importRef.current?.click()}
            className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3.5 py-2 text-xs font-medium text-[var(--text-primary)] hover:bg-[var(--bg-elevated)]"
          >
            <Upload className="h-3.5 w-3.5" strokeWidth={1.75} />
            <span>{t.importBackupBtn}</span>
          </button>
        </div>
      </div>

      {/* Storage Usage & Clear History */}
      <div className="space-y-4 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-4">
        <div className="flex items-start gap-2.5">
          <HardDrive className="mt-0.5 h-4 w-4 shrink-0 text-[var(--accent)]" strokeWidth={1.75} />
          <div>
            <h4 className="text-sm font-semibold text-[var(--text-primary)]">{t.storageTitle}</h4>
            <p className="mt-1 text-xs leading-relaxed text-[var(--text-secondary)]">
              {t.storageDesc}
            </p>
            <p className="mt-1 text-[11px] leading-relaxed text-[var(--text-muted)]">
              {fa
                ? 'پاک‌سازی تاریخچه فقط گفتگوها و پیام‌ها را حذف می‌کند؛ سرویس‌ها، کلیدها و حافظه‌های ذخیره‌شده باقی می‌مانند و در مصرف فضای مرورگر حساب می‌شوند.'
                : 'Clearing chat history removes conversations and messages only. Providers, keys, and saved memories remain and still count toward browser storage.'}
            </p>
          </div>
        </div>

        {storageEstimate && (
          <div className="space-y-1.5">
            <div className="flex justify-between font-mono-tabular text-xs text-[var(--text-secondary)]">
              <span dir="ltr">{formatBytes(storageEstimate.usage)}</span>
              <span dir="ltr">
                {storageEstimate.quota > 0 ? formatBytes(storageEstimate.quota) : '—'}
              </span>
            </div>
            <div className="h-2 overflow-hidden rounded-full bg-[var(--bg-elevated)]">
              <div
                className="h-full rounded-full bg-[var(--accent-cta)] transition-all"
                style={{
                  width: `${Math.min(
                    100,
                    storageEstimate.quota > 0
                      ? Math.max(2, (storageEstimate.usage / storageEstimate.quota) * 100)
                      : 5
                  )}%`,
                }}
              />
            </div>
          </div>
        )}

        <div className="grid grid-cols-3 gap-2 pt-1">
          <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2 text-center">
            <p className="font-mono text-base font-black text-[var(--text-primary)]">{providers.length}</p>
            <p className="text-[11px] text-[var(--text-secondary)]">{language === 'fa' ? 'سرویس‌ها' : 'Providers'}</p>
          </div>
          <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2 text-center">
            <p className="font-mono text-base font-black text-[var(--text-primary)]">{combos.length}</p>
            <p className="text-[11px] text-[var(--text-secondary)]">{language === 'fa' ? 'ترکیب‌ها' : 'Combos'}</p>
          </div>
          <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2 text-center">
            <p className="font-mono text-base font-black text-[var(--text-primary)]">{memories.length}</p>
            <p className="text-[11px] text-[var(--text-secondary)]">{language === 'fa' ? 'حافظه‌ها' : 'Memories'}</p>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border-subtle)] pt-3">
          <FuseButton
            label={t.clearChatHistory}
            undoLabel={language === 'fa' ? 'لغو پاک‌سازی (در حال تایید…)' : 'Undo clear history'}
            doneLabel={language === 'fa' ? 'تاریخچه پاک شد' : 'History cleared'}
            icon={<Trash2 className="h-3.5 w-3.5" strokeWidth={1.75} />}
            size="sm"
            fuse="outline"
            fuseColor="#ef4444"
            color="var(--danger)"
            background="var(--danger-soft)"
            commitOn="fuseEnd"
            undoWindow={4000}
            settle="reset"
            radius={12}
            onCommit={() => {
              void clearHistoryAndRefreshStorage();
            }}
          />

          <AlertDialog>
            <AlertDialogTrigger className="inline-flex min-h-9 cursor-pointer items-center gap-1.5 rounded-xl border border-rose-500/35 bg-rose-500/10 px-3.5 py-1.5 text-xs font-bold text-rose-400 transition-colors hover:bg-rose-500/20">
              <Trash2 className="h-3.5 w-3.5" />
              <span>{language === 'fa' ? 'حذف فوری تاریخچه (با تأیید)' : 'Clear History Now'}</span>
            </AlertDialogTrigger>
            <AlertDialogContent dir={language === 'fa' ? 'rtl' : 'ltr'}>
              <AlertDialogHeader>
                <AlertDialogTitle>{t.clearChatHistory}</AlertDialogTitle>
                <AlertDialogDescription>
                  {language === 'fa'
                    ? 'تمام مکالمات و پیام‌های ذخیره‌شده روی این مرورگر به‌طور کامل حذف می‌شوند و قابل بازگشت نیستند.'
                    : 'All saved conversations and messages in this browser will be permanently removed.'}
                </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel className="inline-flex min-h-9 cursor-pointer items-center justify-center rounded-xl border border-[var(--border-strong)] bg-[var(--bg-canvas)] px-4 text-xs font-semibold text-[var(--text-secondary)] hover:text-[var(--text-primary)]">
                  {t.cancel}
                </AlertDialogCancel>
                <AlertDialogAction onClick={() => void clearHistoryAndRefreshStorage()}>
                  {language === 'fa' ? 'بله، حذف شود' : 'Delete History'}
                </AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        </div>
      </div>
    </div>
  );
}
