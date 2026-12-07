'use client';

import { memo, useEffect, useId, useMemo, useRef, useState } from 'react';
import { Brain, ChevronDown } from 'lucide-react';
import type { Language } from '@/lib/types';
import { AiLoader } from '@/components/ui/ai-loader';

/** Strips markdown noise from a raw model reasoning trace and drops repeated paragraphs,
 *  so the panel never shows a wall of `**Hmm, but...**` blocks. */
export function cleanReasoningTrace(raw: string): string {
  const text = raw
    .replace(/```[a-zA-Z0-9_+-]*\s*\n?/g, '')
    .replace(/`+/g, '')
    .replace(/\*\*|__|~~/g, '')
    .replace(/^\s{0,3}#{1,6}\s*/gm, '')
    .replace(/[ \t]+\n/g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
  if (!text) return '';
  const seen = new Set<string>();
  return text
    .split(/\n{2,}/)
    .map((paragraph) => paragraph.trim())
    .filter((paragraph) => {
      if (!paragraph) return false;
      const key = paragraph.replace(/\s+/g, ' ').toLowerCase();
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    })
    .join('\n\n');
}

function formatElapsed(seconds: number): string {
  if (seconds < 60) return `${seconds.toFixed(seconds < 10 ? 1 : 0)}s`;
  return `${Math.floor(seconds / 60)}m ${String(Math.round(seconds % 60)).padStart(2, '0')}s`;
}

export const ThinkingPanel = memo(function ThinkingPanel({ progress, reasoning, active, stage, language }: {
  progress?: string;
  reasoning?: string;
  active: boolean;
  stage?: string;
  language: Language;
}) {
  const fa = language === 'fa';
  const [open, setOpen] = useState(false);
  const [elapsed, setElapsed] = useState(0);
  const startedAt = useRef<number | null>(null);
  const bodyId = useId();

  useEffect(() => {
    if (!active) return undefined;
    if (startedAt.current === null) startedAt.current = Date.now();
    const tick = () => setElapsed((Date.now() - (startedAt.current ?? Date.now())) / 1000);
    tick();
    const id = setInterval(tick, 500);
    return () => clearInterval(id);
  }, [active]);

  const trace = useMemo(() => (reasoning ? cleanReasoningTrace(reasoning) : ''), [reasoning]);
  const liveTail = useMemo(() => {
    if (!trace) return '';
    const flat = trace.replace(/\s+/g, ' ').trim();
    return flat.length > 150 ? `…${flat.slice(-150)}` : flat;
  }, [trace]);

  // Nothing to report: keep the answer clean.
  if (!active && !trace) return null;

  const waitingLabel = fa ? 'در حال بررسی سؤال…' : 'Reading the question…';
  const doneLabel = fa ? 'روش پاسخ' : 'Answer approach';
  const headline = active
    ? progress || stage || waitingLabel
    : progress || doneLabel;
  const toggleLabel = fa ? 'تفکر مدل' : 'Model thinking';

  return (
    <div
      className={`pimx-thinking-shell study-thinking w-full ${active ? 'study-thinking-active' : ''}`}
      data-thinking={active ? 'true' : undefined}
      dir={fa ? 'rtl' : 'ltr'}
    >
      <div className="pimx-thinking-inner study-thinking-inner relative overflow-hidden">
        <div className="study-thinking-row flex items-center gap-3 px-4 py-3" role={active ? 'status' : undefined}>
          {active ? <span aria-hidden="true"><AiLoader variant="pulse-ring" /></span> : null}
          <Brain className="h-4 w-4 shrink-0 text-[var(--accent)]" aria-hidden="true" />
          <span className="min-w-0 flex-1 truncate text-sm font-semibold text-[var(--text-secondary)]" dir="auto">
            {headline}
          </span>
          {elapsed > 0 && (
            <span className="font-mono text-[11px] tabular-nums text-[var(--text-muted)]" dir="ltr" aria-hidden="true">
              {formatElapsed(elapsed)}
            </span>
          )}
          {trace && (
            <button
              type="button"
              onClick={() => setOpen((value) => !value)}
              aria-expanded={open}
              aria-controls={bodyId}
              className="study-thinking-toggle"
            >
              <span>{toggleLabel}</span>
              <ChevronDown className="h-3.5 w-3.5 transition-transform duration-200" style={open ? { transform: 'rotate(180deg)' } : undefined} aria-hidden="true" />
            </button>
          )}
          {active ? <span className="study-thinking-dots" aria-hidden="true"><AiLoader variant="dots" /></span> : null}
        </div>

        {active && liveTail && !open && (
          <p className="px-4 pb-2.5 text-[11px] leading-relaxed text-[var(--text-muted)]" dir="auto">
            <span className="block truncate">{liveTail}</span>
          </p>
        )}

        {trace && open && (
          <div id={bodyId} className="study-thinking-body">
            <p className="study-thinking-scroll" dir="auto">{trace}</p>
          </div>
        )}

        {active ? <span className="study-thinking-line" aria-hidden="true" /> : null}
      </div>
    </div>
  );
});
