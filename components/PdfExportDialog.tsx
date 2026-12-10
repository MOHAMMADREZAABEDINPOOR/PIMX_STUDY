'use client';

import { useEffect, useState } from 'react';
import { FileDown, X } from 'lucide-react';
import {
  DEFAULT_PDF_OPTIONS,
  PDF_EXPORT_EVENT,
  exportMessageToPdf,
  type PdfExportOptions,
  type PdfExportRequest,
} from '@/lib/pdf-export';
import { Switch } from '@/components/ui/animate-primitives';
import type { Language } from '@/lib/types';

export function PdfExportDialog({ language }: { language: Language }) {
  const fa = language === 'fa';
  const [request, setRequest] = useState<PdfExportRequest | null>(null);
  const [options, setOptions] = useState<PdfExportOptions>(DEFAULT_PDF_OPTIONS);
  const [preparing, setPreparing] = useState(false);
  const [exportFailed, setExportFailed] = useState(false);

  useEffect(() => {
    const onRequest = (event: Event) => {
      const detail = (event as CustomEvent<PdfExportRequest>).detail;
      if (!detail) return;
      setOptions(DEFAULT_PDF_OPTIONS);
      setExportFailed(false);
      setRequest(detail);
    };
    window.addEventListener(PDF_EXPORT_EVENT, onRequest);
    return () => window.removeEventListener(PDF_EXPORT_EVENT, onRequest);
  }, []);

  useEffect(() => {
    if (!request) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setRequest(null);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [request]);

  if (!request) return null;

  const isTextCourse = request.agentId === 'persian' || request.agentId === 'english';
  const rows: Array<{ key: keyof PdfExportOptions; label: string; desc: string }> = [
    ...(!isTextCourse
      ? [
          {
            key: 'includeFormulas' as const,
            label: fa ? 'نمایش فرمول‌ها' : 'Include formulas',
            desc: fa
              ? 'فرمول‌های ریاضی در فایل چاپی نمایش داده شوند. اگر خاموش باشد، فرمول‌ها از خروجی حذف می‌شوند.'
              : 'Render mathematical formulas in the printed file. Turn off to remove them.',
          },
        ]
      : []),
    {
      key: 'includeAnswers',
      label: isTextCourse
        ? (fa ? 'نمایش پاسخ و تحلیل' : 'Include answers & analysis')
        : (fa ? 'نمایش پاسخ و حل' : 'Include answers & solutions'),
      desc: fa
        ? 'برای برگهٔ تمرین چاپی خاموش کنید تا فقط سؤال‌ها چاپ شوند و جای پاسخ خالی بماند.'
        : 'Turn off to print only the questions and leave blank answer space.',
    },
  ];

  return (
    <div
      className="fixed inset-0 z-[95] flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="pdf-export-title"
      onClick={() => setRequest(null)}
    >
      <div
        className="w-full max-w-md overflow-hidden rounded-3xl border border-[var(--border-strong)] bg-[var(--bg-surface)] shadow-[0_24px_70px_rgba(0,0,0,0.45)]"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3 border-b border-[var(--border-subtle)] p-5">
          <div>
            <h2 id="pdf-export-title" className="text-sm font-bold text-[var(--text-primary)]">
              {fa ? 'تنظیمات خروجی PDF' : 'PDF export options'}
            </h2>
            <p className="mt-1 text-xs leading-relaxed text-[var(--text-secondary)]">
              {isTextCourse
                ? (fa
                    ? 'نسخهٔ A4 با قلم فارسی خوانا آماده می‌شود. در پنجرهٔ چاپ، «ذخیره به‌صورت PDF» را انتخاب کنید.'
                    : 'An A4 printable copy with clean typography is prepared. Choose “Save as PDF” in the print dialog.')
                : (fa
                    ? 'نسخهٔ A4 با قلم فارسی و فرمول‌های خوانا آماده می‌شود. در پنجرهٔ چاپ، «ذخیره به‌صورت PDF» را انتخاب کنید.'
                    : 'An A4 copy with typeset formulas is prepared. Choose “Save as PDF” in the print dialog.')}
            </p>
          </div>
          <button
            type="button"
            onClick={() => setRequest(null)}
            aria-label={fa ? 'بستن' : 'Close'}
            className="rounded-lg p-1.5 text-[var(--text-secondary)] transition-colors hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
        {exportFailed && <p role="alert" className="px-5 pb-3 text-sm text-[var(--text-primary)]">{fa ? 'پیش‌نمایش باز نشد. دوباره تلاش کنید یا در مرورگر دیگری امتحان کنید.' : 'The print preview did not open. Try again or use another browser.'}</p>}

        <div className="space-y-3 p-5">
          {rows.map((row) => (
            <div
              key={row.key}
              className="flex items-start justify-between gap-4 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3.5"
            >
              <div className="min-w-0">
                <p className="text-xs font-semibold text-[var(--text-primary)]">{row.label}</p>
                <p className="mt-1 text-[11px] leading-relaxed text-[var(--text-secondary)]">
                  {row.desc}
                </p>
              </div>
              <Switch
                checked={options[row.key]}
                onCheckedChange={(checked) =>
                  setOptions((prev) => ({ ...prev, [row.key]: checked }))
                }
                aria-label={row.label}
                className="mt-0.5"
              />
            </div>
          ))}
        </div>

        <div className="flex items-center justify-end gap-2 border-t border-[var(--border-subtle)] p-4">
          <button
            type="button"
            onClick={() => setRequest(null)}
            className="rounded-xl border border-[var(--border-subtle)] px-4 py-2 text-xs font-semibold text-[var(--text-secondary)] transition-colors hover:text-[var(--text-primary)]"
          >
            {fa ? 'انصراف' : 'Cancel'}
          </button>
          <button
            type="button"
            disabled={preparing}
            onClick={async () => {
              setPreparing(true);
              setExportFailed(false);
              const opened = await exportMessageToPdf({ ...request, options }).catch(() => false);
              setPreparing(false);
              if (opened) setRequest(null);
              else setExportFailed(true);
            }}
            className="inline-flex items-center gap-2 rounded-xl bg-[var(--accent-cta)] px-4 py-2 text-xs font-bold text-[var(--accent-cta-fg)] transition-opacity hover:opacity-90"
          >
            <FileDown className="h-3.5 w-3.5" />
            {preparing ? (fa ? 'در حال آماده‌سازی…' : 'Preparing…') : (fa ? 'پیش‌نمایش و ذخیرهٔ PDF' : 'Preview and save PDF')}
          </button>
        </div>
      </div>
    </div>
  );
}

export default PdfExportDialog;
