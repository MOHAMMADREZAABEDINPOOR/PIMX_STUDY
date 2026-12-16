import type { AgentId } from './agents';
import type { Language } from './types';

export const SITE_NAME = 'PIMXSTUDY';
export const PDF_LOGO_PATH = '/pwa-192x192.png';

export interface PdfExportOptions {
  includeFormulas: boolean;
  includeAnswers: boolean;
}

export const DEFAULT_PDF_OPTIONS: PdfExportOptions = {
  includeFormulas: true,
  includeAnswers: true,
};

export interface PdfExportRequest {
  elementId: string;
  agentId?: AgentId;
  agentName: string;
  createdAt: number;
  language: Language;
  isExamNight?: boolean;
}

export const PDF_EXPORT_EVENT = 'pimx:pdf-export-request';

/** Opens the shared export dialog (mounted once in the workspace). */
export function requestPdfExport(request: PdfExportRequest) {
  if (typeof window === 'undefined') return;
  window.dispatchEvent(new CustomEvent<PdfExportRequest>(PDF_EXPORT_EVENT, { detail: request }));
}

const ANSWER_HEADING =
  /^(?:پاسخ(?:‌ها|ها)?|حل|جواب(?:‌ها|ها)?|پاسخنامه|answer(?:s| key)?|solution(?:s)?)(?=$|[\s:：.\-–—])/i;
const ANSWER_LINE = /^(?:پاسخ|جواب|answer|solution)\s*[:：]/i;

function stripAnswerSections(root: HTMLElement) {
  const headings = Array.from(
    root.querySelectorAll<HTMLElement>('h1, h2, h3, h4, h5, h6'),
  ).filter((heading) => ANSWER_HEADING.test((heading.textContent || '').trim()));

  for (const heading of headings) {
    let node: Element | null = heading;
    const level = Number(heading.tagName.slice(1));
    while (node) {
      const next: Element | null = node.nextElementSibling;
      node.remove();
      if (!next) break;
      const nextLevel = /^H[1-6]$/.test(next.tagName) ? Number(next.tagName.slice(1)) : 99;
      if (nextLevel <= level) break;
      node = next;
    }
  }

  root.querySelectorAll<HTMLElement>('li, p').forEach((node) => {
    const text = (node.textContent || '').trim();
    if (ANSWER_LINE.test(text) && text.length < 600) node.remove();
  });
}

function prepareArticle(elementId: string, options: PdfExportOptions): string {
  const source = document.getElementById(elementId);
  if (!source) return '';
  const holder = document.createElement('div');
  holder.className = 'pdf-article';
  holder.style.setProperty('font-family', 'StudyPrint, Tahoma, Arial, sans-serif', 'important');
  holder.innerHTML = source.innerHTML;

  holder.querySelectorAll<HTMLElement>('button, .message-utility, .message-actions, [data-pdf-skip]').forEach((node) => node.remove());

  if (!options.includeFormulas) {
    holder
      .querySelectorAll<HTMLElement>('.katex, .katex-display, mjx-container, .pdf-math-fallback')
      .forEach((node) => node.remove());
  }

  if (!options.includeAnswers) {
    stripAnswerSections(holder.querySelector('.darsai-prose') ?? holder);
  }

  holder.querySelectorAll('.darsai-prose').forEach((node) => node.removeAttribute('class'));

  holder.querySelectorAll<HTMLElement>('table').forEach((table) => {
    if (table.querySelectorAll('tr').length <= 8) {
      table.style.breakInside = 'avoid';
    }
  });

  return holder.outerHTML;
}

const escapeHtml = (value: string) => value.replace(/[&<>"']/g, (character) => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
})[character] ?? character);

export async function exportMessageToPdf(
  params: PdfExportRequest & { options?: PdfExportOptions },
) {
  if (typeof document === 'undefined' || typeof window === 'undefined') return false;
  const source = document.getElementById(params.elementId);
  if (!source) return false;

  const options = { ...DEFAULT_PDF_OPTIONS, ...(params.options ?? {}) };
  const fa = params.language === 'fa';
  const origin = window.location.origin;
  const article = prepareArticle(params.elementId, options);

  const html = `<!doctype html>
<html lang="${fa ? 'fa' : 'en'}" dir="${fa ? 'rtl' : 'ltr'}">
<head>
  <meta charset="utf-8" />
  <base href="${origin}/" />
  <title>${escapeHtml(params.agentName)} - ${SITE_NAME}</title>
  <link rel="stylesheet" href="/fonts/katex-print.css">
  <style>
    @font-face { font-family: StudyPrint; src: url('/fonts/vazirmatn-regular.woff2') format('woff2'); font-weight: 400; font-style: normal; font-display: swap; }
    @font-face { font-family: StudyPrint; src: url('/fonts/vazirmatn-bold.woff2') format('woff2'); font-weight: 700; font-style: normal; font-display: swap; }
    @font-face { font-family: StudyPrint; src: url('/fonts/noto-arabic-regular.woff2') format('woff2'); font-weight: 400; font-style: normal; font-display: swap; unicode-range: U+0600-06FF,U+0750-077F,U+0870-08FF,U+200C-200F,U+FB50-FDFF,U+FE70-FEFF; }
    @font-face { font-family: StudyPrint; src: url('/fonts/noto-arabic-bold.woff2') format('woff2'); font-weight: 700; font-style: normal; font-display: swap; unicode-range: U+0600-06FF,U+0750-077F,U+0870-08FF,U+200C-200F,U+FB50-FDFF,U+FE70-FEFF; }
    @page {
      size: A4;
      margin: 15mm 17mm;
      @top-left { content: ""; } @top-center { content: ""; } @top-right { content: ""; }
      @bottom-left { content: ""; } @bottom-center { content: ""; } @bottom-right { content: ""; }
    }
    * { box-sizing: border-box; }
    html, body {
      background: #ffffff !important;
      color: #111827 !important;
      font-family: StudyPrint, Tahoma, Arial, sans-serif !important;
      font-size: 11pt;
      font-weight: 400;
      font-synthesis: none;
      text-rendering: geometricPrecision;
      -webkit-font-smoothing: antialiased;
      padding: 0;
      margin: 0;
      -webkit-print-color-adjust: exact;
      print-color-adjust: exact;
    }
    main { max-width: 176mm; margin-inline: auto; }
    .pdf-header {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
      border-bottom: 1.5px solid #1b4053;
      padding-bottom: 5mm;
      margin-bottom: 7mm;
      break-inside: avoid;
      break-after: avoid;
    }
    .pdf-brand { display: flex; align-items: center; gap: 10px; }
    .pdf-brand img { width: 34px; height: 34px; border-radius: 50%; object-fit: cover; }
    .pdf-brand-name { font-size: 15px; font-weight: 700; letter-spacing: 0.02em; color: #111827; }
    .pdf-brand-sub { font-size: 11px; color: #6b7280; margin-top: 2px; }
    .pdf-meta { text-align: ${fa ? 'left' : 'right'}; font-size: 11px; color: #4b5563; }
    .pdf-agent { font-size: 13px; font-weight: 700; color: #111827; }
    .pdf-article { color: #111827; font: inherit; line-height: 1.85; overflow-wrap: anywhere; }
    .pdf-article p { margin: 0.45em 0 0.8em; orphans: 2; widows: 2; }
    .pdf-article :is(h1,h2,h3,h4,h5,h6) { font-weight: 700; color: #1b4053; line-height: 1.55; margin: 1.2em 0 .35em; break-after: avoid; }
    .pdf-article strong, .pdf-article b { font-weight: 700; }
    .pdf-article h1 { font-size: 18pt; } .pdf-article h2 { font-size: 15pt; } .pdf-article h3 { font-size: 12pt; }
    .pdf-article :is(ol,ul) { padding-inline-start: 1.6em; margin-block: .6em; }
    .pdf-article ul { list-style: disc; } .pdf-article ol { list-style: decimal; }
    .pdf-article blockquote { margin: .9em 0; padding-inline: .9em; border-inline-start: 2px solid #94a8b4; }
    .pdf-article [data-pdf-code-card] {
      direction: ltr !important;
      text-align: left !important;
      margin: 0.7em 0;
      border: 1px solid #1e293b;
      border-radius: 8px;
      overflow: hidden;
      background: #0b111a !important;
      break-inside: avoid;
    }
    .pdf-article [data-pdf-code-header] {
      display: flex;
      align-items: center;
      padding: 6px 18px !important;
      background: #131c29 !important;
      border-bottom: 1px solid #1e293b;
      color: #94a3b8 !important;
      font-family: "JetBrains Mono", "Consolas", "Courier New", monospace !important;
      font-size: 8.5pt;
      font-weight: 600;
      text-transform: lowercase;
    }
    .pdf-article [data-pdf-code-body] {
      padding: 12px 18px !important;
      background: #0b111a !important;
      overflow: visible !important;
    }
    .pdf-article [data-pdf-rtl="true"],
    .pdf-article [data-pdf-rtl="true"] pre,
    .pdf-article [data-pdf-rtl="true"] code {
      direction: rtl !important;
      text-align: right !important;
      unicode-bidi: isolate !important;
      font-family: StudyPrint, Tahoma, Arial, sans-serif !important;
      font-size: 10pt;
      line-height: 1.85;
    }
    .pdf-article [data-pdf-rtl="true"] pre,
    .pdf-article [data-pdf-rtl="true"] pre code,
    .pdf-article [data-pdf-rtl="true"] pre .token.plain {
      color: #e2e8f0 !important;
    }
    .pdf-article pre, .pdf-article code {
      font-family: "JetBrains Mono", "Consolas", "Courier New", monospace, StudyPrint !important;
      direction: ltr !important;
      unicode-bidi: isolate;
      white-space: pre-wrap;
      overflow-wrap: anywhere;
    }
    .pdf-article pre {
      padding: 10px 13px;
      margin: 0.6em 0;
      background: #0b111a !important;
      color: #9cdcfe !important;
      border: 1px solid #1e293b;
      border-radius: 8px;
      text-align: left !important;
      font-size: 9.5pt;
      line-height: 1.6;
      break-inside: avoid;
    }
    .pdf-article [data-pdf-code-card] pre {
      margin: 0 !important;
      padding: 0 !important;
      border: 0 !important;
      border-radius: 0 !important;
      background: transparent !important;
    }
    .pdf-article pre code,
    .pdf-article pre .token-line {
      background: transparent !important;
      border: 0 !important;
      padding: 0 !important;
    }
    .pdf-article pre,
    .pdf-article pre code,
    .pdf-article pre .token.plain { color: #9cdcfe !important; }
    .pdf-article pre .token.comment,
    .pdf-article pre .token.prolog,
    .pdf-article pre .token.doctype,
    .pdf-article pre .token.cdata { color: #6a9955 !important; }
    .pdf-article pre .token.punctuation,
    .pdf-article pre .token.operator { color: #d4d4d4 !important; }
    .pdf-article pre .token.keyword,
    .pdf-article pre .token.boolean,
    .pdf-article pre .token.constant,
    .pdf-article pre .token.important,
    .pdf-article pre .token.builtin { color: #569cd6 !important; }
    .pdf-article pre .token.string,
    .pdf-article pre .token.char,
    .pdf-article pre .token.attr-value,
    .pdf-article pre .token.regex { color: #ce9178 !important; }
    .pdf-article pre .token.number { color: #b5cea8 !important; }
    .pdf-article pre .token.function,
    .pdf-article pre .token.function-name { color: #dcdcaa !important; }
    .pdf-article pre .token.class-name,
    .pdf-article pre .token.tag { color: #4ec9b0 !important; }
    .pdf-article pre .token.variable,
    .pdf-article pre .token.parameter,
    .pdf-article pre .token.property,
    .pdf-article pre .token.attr-name { color: #9cdcfe !important; }
    .pdf-article :not(pre) > code {
      background: #f1f5f9 !important;
      color: #0f172a !important;
      border: 1px solid #e2e8f0;
      border-radius: 4px;
      padding: 1px 4px;
      font-size: 0.9em;
    }
    .pdf-article a { color: #1b4053; text-decoration: underline; }
    .pdf-article .overflow-x-auto:not([data-pdf-code-body]) {
      overflow: visible !important;
      padding-inline: 1.5px !important;
      border: 0 !important;
      background: transparent !important;
    }
    .pdf-article table {
      border-collapse: separate;
      border-spacing: 0;
      width: calc(100% - 2px);
      margin-inline: auto;
      margin-block: 4mm;
      font-size: 9.5pt;
      line-height: 1.7;
    }
    .pdf-article thead { display: table-header-group; }
    .pdf-article tr { break-inside: avoid; }
    .pdf-article th, .pdf-article td {
      border-inline-end: 1px solid #cbd5e1;
      border-bottom: 1px solid #cbd5e1;
      border-top: 0;
      border-inline-start: 0;
      padding: 6px 10px;
      text-align: start;
      vertical-align: top;
    }
    .pdf-article th:first-child,
    .pdf-article td:first-child {
      border-inline-start: 1px solid #cbd5e1;
    }
    .pdf-article thead tr:first-child th,
    .pdf-article table > tbody:first-child > tr:first-child > td,
    .pdf-article table > tr:first-child > th,
    .pdf-article table > tr:first-child > td {
      border-top: 1px solid #cbd5e1;
    }
    .pdf-article th {
      background: #eef3f6;
      color: #1b4053;
      font-weight: 700;
    }
    .pdf-article tbody tr:nth-child(even) td {
      background: #f8fafc;
    }
    .pdf-article .katex:is(span) { color: #111827 !important; font-size: 1.07em; direction: ltr; unicode-bidi: isolate; }
    .pdf-article .katex-display { direction: ltr; unicode-bidi: isolate; overflow: visible !important; margin: .7em 0; break-inside: avoid; }
  </style>
</head>
<body style="font-family: StudyPrint, Tahoma, Arial, sans-serif !important">
  <main>
    <header class="pdf-header">
      <div class="pdf-brand">
        <img src="${origin}${PDF_LOGO_PATH}" alt="${SITE_NAME}" />
        <div>
          <div class="pdf-brand-name">${SITE_NAME}</div>
          ${params.isExamNight ? `<div class="pdf-brand-sub">${fa ? 'جزوهٔ فشردهٔ شب امتحان — مرور سریع برای قبولی' : 'Exam-Night Crash Guide — Rapid Pass Sheet'}</div>` : ''}
        </div>
      </div>
      <div class="pdf-meta">
        <div class="pdf-agent">${escapeHtml(params.agentName)}</div>
      </div>
    </header>
    ${article || '<p></p>'}
  </main>
</body>
</html>`;

  const iframe = document.createElement('iframe');
  iframe.setAttribute('aria-hidden', 'true');
  iframe.title = fa ? 'نسخهٔ چاپی پاسخ' : 'Printable answer';
  iframe.tabIndex = -1;
  iframe.style.cssText = 'position:fixed;left:-10000px;top:0;width:210mm;height:297mm;border:0;pointer-events:none';
  const load = new Promise<boolean>((resolve) => {
    const timeout = window.setTimeout(() => resolve(false), 10000);
    iframe.addEventListener('load', () => { window.clearTimeout(timeout); resolve(true); }, { once: true });
  });
  iframe.srcdoc = html;
  document.body.appendChild(iframe);
  const loaded = await load;
  const doc = iframe.contentDocument;
  const frame = iframe.contentWindow;
  if (!loaded || !doc || !frame || !doc.querySelector('.pdf-article')) { iframe.remove(); return false; }
  try {
    await Promise.all([
      doc.fonts.load('400 11pt StudyPrint', fa ? 'نمونهٔ فارسی PIMXSTUDY' : 'PIMXSTUDY').catch(() => []),
      doc.fonts.load('700 11pt StudyPrint', fa ? 'نمونهٔ فارسی PIMXSTUDY' : 'PIMXSTUDY').catch(() => []),
    ]);
    await doc.fonts.ready;
    doc.querySelectorAll<HTMLElement>('.katex-display > .katex').forEach((formula) => {
      const math = formula.querySelector<HTMLElement>('.katex-html');
      if (!math || !formula.parentElement) return;
      const width = math.scrollWidth;
      const available = formula.parentElement.clientWidth;
      if (available && width > available) formula.style.fontSize = `${1.07 * (available / width) * 0.98}em`;
    });
    frame.addEventListener('afterprint', () => window.setTimeout(() => iframe.remove(), 400), { once: true });
    window.setTimeout(() => iframe.remove(), 10 * 60_000);
    frame.focus();
    frame.print();
    return true;
  } catch {
    iframe.remove();
    return false;
  }
}
