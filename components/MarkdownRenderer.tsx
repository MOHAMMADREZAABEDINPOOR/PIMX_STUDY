'use client';

import React, { useState, useMemo, memo } from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import remarkMath from 'remark-math';
import rehypeKatex from 'rehype-katex';
import { Highlight, themes } from 'prism-react-renderer';
import { Check, Copy } from 'lucide-react';
import type { ChatFontSize, Language, ThemeMode } from '@/lib/types';
import { getTranslations } from '@/lib/i18n';
import { sanitizeHref } from '@/lib/url-security';

interface MarkdownRendererProps {
  content: string;
  theme: ThemeMode;
  language: Language;
  fontSize?: ChatFontSize;
  renderLatex?: boolean;
  isStreaming?: boolean;
}

const REMARK_PLUGINS_PLAIN = [remarkGfm];
const REMARK_PLUGINS_LATEX = [
  remarkGfm,
  [remarkMath, { singleDollarTextMath: true }] as [typeof remarkMath, { singleDollarTextMath: boolean }],
];
const REHYPE_PLUGINS_PLAIN: never[] = [];
const REHYPE_PLUGINS_LATEX = [
  [
    rehypeKatex,
    { strict: false, throwOnError: false, trust: false, maxExpand: 250, maxSize: 10 },
  ] as [
    typeof rehypeKatex,
    { strict: boolean; throwOnError: boolean; trust: boolean; maxExpand: number; maxSize: number },
  ],
];

const CodeBlock = memo(function CodeBlock({
  code,
  languageName,
  theme,
  uiLang,
}: {
  code: string;
  languageName: string;
  theme: ThemeMode;
  uiLang: Language;
}) {
  const [copied, setCopied] = useState(false);
  const t = getTranslations(uiLang);
  const isRtlTextBlock =
    /^(?:|text|txt|plaintext|md|markdown)$/i.test(languageName || '') &&
    /[\u0600-\u06FF]/.test(code);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Ignore clipboard permission errors
    }
  };

  return (
    <div
      dir="ltr"
      data-pdf-code-card=""
      className="my-3.5 overflow-hidden rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-left"
    >
      <div
        data-pdf-code-header=""
        className="flex items-center justify-between border-b border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3.5 py-2 text-xs text-[var(--text-secondary)]"
      >
        <span className="font-mono-tabular font-medium lowercase">
          {languageName || 'code'}
        </span>
        <button
          type="button"
          onClick={handleCopy}
          className="inline-flex items-center gap-1.5 rounded-md px-2 py-1 text-xs font-medium text-[var(--text-secondary)] transition-colors hover:bg-[var(--bg-surface)] hover:text-[var(--text-primary)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]"
          aria-label={copied ? t.copied : t.copy}
        >
          {copied ? (
            <>
              <Check className="h-3.5 w-3.5 text-[var(--success)]" strokeWidth={1.75} />
              <span className="text-[var(--success)]">{t.copied}</span>
            </>
          ) : (
            <>
              <Copy className="h-3.5 w-3.5" strokeWidth={1.75} />
              <span>{t.copy}</span>
            </>
          )}
        </button>
      </div>
      <div
        data-pdf-code-body=""
        data-pdf-rtl={isRtlTextBlock ? 'true' : undefined}
        data-rtl-text={isRtlTextBlock ? 'true' : undefined}
        dir={isRtlTextBlock ? 'rtl' : 'ltr'}
        className={`darsai-scroll overflow-x-auto px-4 py-3.5 text-[13px] leading-relaxed ${isRtlTextBlock ? 'text-right' : 'text-left'}`}
      >
        <Highlight
          theme={theme === 'dark' ? themes.vsDark : themes.github}
          code={code.replace(/\n$/, '')}
          language={languageName || 'text'}
        >
          {({ tokens, getLineProps, getTokenProps }) => (
            <pre
              dir={isRtlTextBlock ? 'rtl' : 'ltr'}
              className={`m-0 bg-transparent p-0 ${isRtlTextBlock ? 'font-sans text-right' : 'font-mono-tabular text-left'}`}
            >
              {tokens.map((line, i) => (
                <div key={i} {...getLineProps({ line })}>
                  {line.map((token, key) => (
                    <span key={key} {...getTokenProps({ token })} />
                  ))}
                </div>
              ))}
            </pre>
          )}
        </Highlight>
      </div>
    </div>
  );
});

const FONT_SIZE_CLASS: Record<ChatFontSize, string> = {
  sm: 'text-[14px]',
  md: 'text-[15px]',
  lg: 'text-[16.5px]',
};

/**
 * Normalize \[...\], \(...\), and bare LaTeX bracketed expressions outside code spans/fences
 * so remark-math + rehype-katex render all standard LLM math outputs cleanly.
 */
function normalizeLatexDelimiters(raw: string): string {
  const segments = raw.split(/((?:```|~~~)[\s\S]*?(?:```|~~~|$)|`+[^`\n]+`+)/g);
  return segments
    .map((segment, index) => {
      if (index % 2 === 1) return segment;
      let out = segment
        .replace(/\\\[([\s\S]*?)\\\]/g, (_, inner: string) => `\n$$\n${inner.trim()}\n$$\n`)
        .replace(/\\\(([\s\S]*?)\\\)/g, (_, inner: string) => `$${inner.trim()}$`)
        .replace(/^(\s*)\$\$[ \t]*([^\n$]+?)[ \t]*\$\$[ \t]*$/gm, (_, _indent: string, inner: string) => `\n$$\n${inner.trim()}\n$$\n`)
        .replace(
          /^\s*\[\s*([^\n\]]*\\(?:frac|Delta|sum|int|sqrt|vec|bar|hat|approx|cdot|times|mathrm|text|quad|alpha|beta|gamma|theta|pi|sigma|omega|le|ge|neq)[^\n\]]*)\s*\]\s*$/gm,
          (_, inner: string) => `\n$$\n${inner.trim()}\n$$\n`,
        )
        .replace(/(^|\s)\$\s+([^\n$]+?)\s+\$(?=$|[\s.,;:!?،؛)»\]])/g, (_, pre: string, inner: string) => `${pre}$${inner.trim()}$`);

      // Some providers emit a whole equation as a plain Markdown paragraph.
      // Only promote math-only lines; leave prose, code and explicit math alone.
      out = out.split(/(\$\$[\s\S]*?\$\$|\$[^\n$]+\$)/g).map((part, idx) => {
        if (idx % 2) return part;
        return part.replace(/^[ \t]*(\S[^\n]*?)[ \t]*$/gm, (line, expression: string) => {
          if (/[^\x20-\x7e−×÷≤≥≠≈π√∞∑]/u.test(expression) || /^(?:[#>]|[-*+]\s|\d+\.\s)/.test(expression)) return line;
          const hasTex = /\\(?:overline|underline|frac|dfrac|sqrt|sum|int|ln|arg|left|right|mathbb|mathrm|begin|cdot|times|approx|quad|sin|cos|tan|arctan)\b/.test(expression);
          const algebra = /^[\w\s^_{}()[\]|=+*/.,:;<>!−×÷≤≥≠≈π√∞∑-]+$/u.test(expression) && /[=≈≤≥]/.test(expression) && /[_^{}+*|]|\d\s*[-/]|\d[ij]\b/.test(expression) && !/[a-z]{3,}\s+[a-z]{3,}/i.test(expression);
          return hasTex || algebra ? `\n$$\n${expression}\n$$\n` : line;
        });
      }).join('');

      // Convert inline parenthesized TeX only after preserving whole equations.
      out = out.split(/(\$\$[\s\S]*?\$\$|\$[^\n$]+\$)/g).map((part, idx) => idx % 2 ? part : part.replace(
        /\(\s*([^()\n]*\\(?:mathrm|frac|Delta|vec|bar|hat|approx|cdot|times|sqrt|theta|pi|alpha|beta|gamma|le|ge|neq)[^()\n]*)\s*\)/g,
        (_, inner: string) => `$${inner.trim()}$`,
      )).join('');

      // Preserve spaces in Persian/Arabic phrases inside KaTeX math blocks by wrapping bare runs in \text{...}.
      out = out.split(/(\$\$[\s\S]*?\$\$|\$[^\n$]+\$)/g).map((part, idx) => {
        if (idx % 2 === 0 || !/[\u0600-\u06FF]/.test(part)) return part;
        const isDisplay = part.startsWith('$$');
        const inner = isDisplay ? part.slice(2, -2) : part.slice(1, -1);
        const fixedInner = inner
          .split(/(\\(?:text|textrm|textbf|textit|mathrm|mathbf|operatorname)\{[^{}]*\})/g)
          .map((sub, subIdx) =>
            subIdx % 2 === 1
              ? sub
              : sub.replace(/[\u0600-\u06FF\u200C]+(?:\s+[\u0600-\u06FF\u200C]+)*/g, (phrase) => `\\text{${phrase}}`),
          )
          .join('');
        return isDisplay ? `$$${fixedInner}$$` : `$${fixedInner}$`;
      }).join('');

      return out;
    })
    .join('');
}

/**
 * Splits Markdown into top-level blocks on blank lines while keeping fenced code blocks,
 * display math blocks ($$...$$ and \[...\]), and consecutive list/table blocks intact.
 * During streaming, completed blocks stay referentially unchanged and skip Markdown/KaTeX re-parsing.
 */
function splitMarkdownBlocks(raw: string): string[] {
  const lines = raw.split('\n');
  const blocks: string[] = [];
  let buf: string[] = [];
  let fenceChar: string | null = null;
  let inDollarMath = false;
  let inBracketMath = false;

  const flush = () => {
    if (buf.length > 0) {
      const joined = buf.join('\n').trim();
      if (joined) blocks.push(joined);
      buf = [];
    }
  };

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const trimmed = line.trim();

    if (fenceChar) {
      buf.push(line);
      if (trimmed.startsWith(fenceChar)) {
        fenceChar = null;
      }
      continue;
    }

    const fenceMatch = trimmed.match(/^(`{3,}|~{3,})/);
    if (fenceMatch && !inDollarMath && !inBracketMath) {
      fenceChar = fenceMatch[1][0].repeat(3);
      buf.push(line);
      continue;
    }

    if (inDollarMath) {
      buf.push(line);
      if (trimmed === '$$' || trimmed.endsWith('$$')) {
        inDollarMath = false;
      }
      continue;
    }

    if (inBracketMath) {
      buf.push(line);
      if (trimmed.includes('\\]')) {
        inBracketMath = false;
      }
      continue;
    }

    if (trimmed === '$$' || (trimmed.startsWith('$$') && !trimmed.slice(2).includes('$$'))) {
      inDollarMath = true;
      buf.push(line);
      continue;
    }

    if (trimmed.startsWith('\\[') && !trimmed.includes('\\]')) {
      inBracketMath = true;
      buf.push(line);
      continue;
    }

    if (trimmed === '') {
      flush();
      continue;
    }

    buf.push(line);
  }

  flush();
  return blocks;
}

const MarkdownBlock = memo(function MarkdownBlock({
  source,
  theme,
  language,
  renderLatex,
}: {
  source: string;
  theme: ThemeMode;
  language: Language;
  renderLatex: boolean;
}) {
  const remarkPlugins = renderLatex ? REMARK_PLUGINS_LATEX : REMARK_PLUGINS_PLAIN;
  const rehypePlugins = renderLatex ? REHYPE_PLUGINS_LATEX : REHYPE_PLUGINS_PLAIN;

  const renderedContent = useMemo(
    () => (renderLatex ? normalizeLatexDelimiters(source) : source),
    [source, renderLatex],
  );

  const blockDir = /[\u0600-\u06FF\u0750-\u077F\uFB50-\uFDFF\uFE70-\uFEFF]/.test(source) ? 'rtl' : 'auto';

  const components = useMemo(
    () => ({
      img: ({ alt }: { alt?: string }) => (alt ? <span>{alt}</span> : null),
      p: ({ children }: { children?: React.ReactNode }) => <p dir={blockDir}>{children}</p>,
      ul: ({ children }: { children?: React.ReactNode }) => <ul dir={blockDir}>{children}</ul>,
      ol: ({ children }: { children?: React.ReactNode }) => <ol dir={blockDir}>{children}</ol>,
      li: ({ children }: { children?: React.ReactNode }) => <li dir={blockDir}>{children}</li>,
      blockquote: ({ children }: { children?: React.ReactNode }) => <blockquote dir={blockDir}>{children}</blockquote>,
      h1: ({ children }: { children?: React.ReactNode }) => <h1 dir={blockDir}>{children}</h1>,
      h2: ({ children }: { children?: React.ReactNode }) => <h2 dir={blockDir}>{children}</h2>,
      h3: ({ children }: { children?: React.ReactNode }) => <h3 dir={blockDir}>{children}</h3>,
      h4: ({ children }: { children?: React.ReactNode }) => <h4 dir={blockDir}>{children}</h4>,
      table: ({ children }: { children?: React.ReactNode }) => (
        <div className="darsai-scroll my-3.5 overflow-x-auto rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)]/40">
          <table className="m-0 w-full border-collapse text-sm">{children}</table>
        </div>
      ),
      a: ({ href, children }: { href?: string; children?: React.ReactNode }) => {
        const safe = sanitizeHref(href);
        if (!safe) return <span>{children}</span>;
        return (
          <a href={safe} target="_blank" rel="noopener noreferrer">
            {children}
          </a>
        );
      },
      pre: ({ children }: { children?: React.ReactNode }) => <>{children}</>,
      code: ({ className, children }: { className?: string; children?: React.ReactNode }) => {
        const match = /language-([\w-]+)/.exec(className || '');
        const text = String(children ?? '');
        const isBlock = Boolean(match) || text.includes('\n');
        if (isBlock) {
          return (
            <CodeBlock
              code={text}
              languageName={match ? match[1] : 'text'}
              theme={theme}
              uiLang={language}
            />
          );
        }
        return <code className={className}>{children}</code>;
      },
    }),
    [theme, language, blockDir],
  );

  return (
    <ReactMarkdown
      skipHtml
      remarkPlugins={remarkPlugins}
      rehypePlugins={rehypePlugins}
      components={components}
    >
      {renderedContent}
    </ReactMarkdown>
  );
});

export const MarkdownRenderer = memo(function MarkdownRenderer({
  content,
  theme,
  language,
  fontSize = 'md',
  renderLatex = true,
  isStreaming,
}: MarkdownRendererProps) {
  const blocks = useMemo(() => {
    if (!isStreaming) return [content];
    return splitMarkdownBlocks(content);
  }, [content, isStreaming]);

  return (
    <div className={`darsai-prose ${FONT_SIZE_CLASS[fontSize]}`} dir={/[\u0600-\u06FF]/.test(content) ? 'rtl' : 'auto'}>
      {blocks.map((block, index) => (
        <MarkdownBlock
          key={isStreaming ? `s-${index}` : 'full'}
          source={block}
          theme={theme}
          language={language}
          renderLatex={renderLatex}
        />
      ))}
      {isStreaming && content.trim() ? <span className="darsai-stream-cursor" data-pdf-skip aria-hidden="true" /> : null}
    </div>
  );
});
