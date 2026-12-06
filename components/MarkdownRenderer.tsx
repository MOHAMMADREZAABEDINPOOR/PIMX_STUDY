'use client';

import React, { useState, memo } from 'react';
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

function CodeBlock({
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
      className="my-3.5 overflow-hidden rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-left"
    >
      <div className="flex items-center justify-between border-b border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3.5 py-2 text-xs text-[var(--text-secondary)]">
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
      <div className="darsai-scroll overflow-x-auto p-3.5 text-[13px] leading-relaxed">
        <Highlight
          theme={theme === 'dark' ? themes.vsDark : themes.github}
          code={code.replace(/\n$/, '')}
          language={languageName || 'text'}
        >
          {({ tokens, getLineProps, getTokenProps }) => (
            <pre className="m-0 bg-transparent p-0 font-mono-tabular">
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
}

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
      out = out.split(/(\$\$[\s\S]*?\$\$|\$[^\n$]+\$)/g).map((part, index) => {
        if (index % 2) return part;
        return part.replace(/^[ \t]*(\S[^\n]*?)[ \t]*$/gm, (line, expression: string) => {
          if (/[^\x20-\x7e−×÷≤≥≠≈π√∞∑]/u.test(expression) || /^(?:[#>]|[-*+]\s|\d+\.\s)/.test(expression)) return line;
          const hasTex = /\\(?:overline|underline|frac|dfrac|sqrt|sum|int|ln|arg|left|right|mathbb|mathrm|begin|cdot|times|approx|quad|sin|cos|tan|arctan)\b/.test(expression);
          const algebra = /^[\w\s^_{}()[\]|=+*/.,:;<>!−×÷≤≥≠≈π√∞∑-]+$/u.test(expression) && /[=≈≤≥]/.test(expression) && /[_^{}+*|]|\d\s*[-/]|\d[ij]\b/.test(expression) && !/[a-z]{3,}\s+[a-z]{3,}/i.test(expression);
          return hasTex || algebra ? `\n$$\n${expression}\n$$\n` : line;
        });
      }).join('');

      // Convert inline parenthesized TeX only after preserving whole equations.
      out = out.split(/(\$\$[\s\S]*?\$\$|\$[^\n$]+\$)/g).map((part, index) => index % 2 ? part : part.replace(
        /\(\s*([^()\n]*\\(?:mathrm|frac|Delta|vec|bar|hat|approx|cdot|times|sqrt|theta|pi|alpha|beta|gamma|le|ge|neq)[^()\n]*)\s*\)/g,
        (_, inner: string) => `$${inner.trim()}$`,
      )).join('');

      return out;
    })
    .join('');
}

export const MarkdownRenderer = memo(function MarkdownRenderer({
  content,
  theme,
  language,
  fontSize = 'md',
  renderLatex = true,
  isStreaming,
}: MarkdownRendererProps) {
  const remarkPlugins = renderLatex ? [remarkGfm, [remarkMath, { singleDollarTextMath: true }] as [typeof remarkMath, { singleDollarTextMath: boolean }]] : [remarkGfm];
  const rehypePlugins = renderLatex ? [[rehypeKatex, { strict: false, throwOnError: false, trust: false, maxExpand: 250, maxSize: 10 }] as [typeof rehypeKatex, { strict: boolean; throwOnError: boolean; trust: boolean; maxExpand: number; maxSize: number }]] : [];
  const renderedContent = renderLatex ? normalizeLatexDelimiters(content) : content;

  return (
    <div className={`darsai-prose ${FONT_SIZE_CLASS[fontSize]}`} dir="auto">
      <ReactMarkdown
        skipHtml
        remarkPlugins={remarkPlugins}
        rehypePlugins={rehypePlugins}
        components={{
          img: ({ alt }) => alt ? <span>{alt}</span> : null,
          p: ({ children }) => <p dir="auto">{children}</p>,
          li: ({ children }) => <li dir="auto">{children}</li>,
          table: ({ children }) => (
            <div className="darsai-scroll my-3.5 overflow-x-auto rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)]/40">
              <table className="m-0 w-full border-collapse text-sm">{children}</table>
            </div>
          ),
          a: ({ href, children }) => {
            const safe = sanitizeHref(href);
            if (!safe) return <span>{children}</span>;
            return (
              <a href={safe} target="_blank" rel="noopener noreferrer">
                {children}
              </a>
            );
          },
          code: ({ className, children }) => {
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
            return (
              <code className={className}>
                {children}
              </code>
            );
          },
        }}
      >
        {renderedContent}
      </ReactMarkdown>
      {isStreaming && content.trim() ? <span className="darsai-stream-cursor" data-pdf-skip aria-hidden="true" /> : null}
    </div>
  );
});
