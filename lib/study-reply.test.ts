import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { MarkdownRenderer } from '../components/MarkdownRenderer';
import { publicStudyProgress, splitStudyProgress, studyProgressLanguage } from './study-progress';
import { parseOpenAISseLine } from './stream-parsers';

test('stream status stays out of the answer and missing status stays absent', () => {
  assert.equal(splitStudyProgress('<study_pro').answer, '');
  assert.equal(splitStudyProgress('<study_progress>دارم سؤال را').answer, '');
  assert.deepEqual(splitStudyProgress('<study_progress>صورت تمرین را می‌خوانم.</study_progress>\nپاسخ'), {
    progress: 'صورت تمرین را می‌خوانم.', answer: 'پاسخ',
  });
  assert.deepEqual(splitStudyProgress('اسمت علی است.'), { answer: 'اسمت علی است.' });
  assert.equal(parseOpenAISseLine('data: {"choices":[{"delta":{"content":[{"type":"text","text":"پاسخ"},{"type":"thinking","text":"ignore"}]}}]}').delta, 'پاسخ');
});

test('a Persian prompt does not display an English model status', () => {
  const language = studyProgressLanguage('من چند سالمه؟', 'en');
  assert.equal(language, 'fa');
  assert.equal(publicStudyProgress('Planning the solution', language), undefined);
  assert.equal(publicStudyProgress('سن ذخیره‌شده را بررسی می‌کنم.', language), 'سن ذخیره‌شده را بررسی می‌کنم.');
});

test('bare equations from the complex-numbers worksheet render as math', () => {
  const html = renderToStaticMarkup(createElement(MarkdownRenderer, {
    language: 'fa', theme: 'dark',
    content: '## عبارت‌های جبری\n\n\\overline{z_2}=-2-5i,\\qquad(4-3i)(-2-5i)=-23-14i\n\n\\frac{1}{z_2}=\\frac{-2-5i}{29}\n\nz_2^2=(-2+5i)^2=-21-20i\n\n|z_1z_2|=\\sqrt{49+676}=5\\sqrt{29}\n\n\\mathrm{Ln}(z_1z_2)=\\ln(5\\sqrt{29})+i(\\arctan\\frac{26}{7}+2k\\pi)\n\nپاسخ: این جمله باید متن باقی بماند.\n\n`\\frac{1}{z}`',
  }));
  assert.equal(html.match(/class="katex-display"/g)?.length, 5);
  assert.doesNotMatch(html, /katex-error/);
  assert.match(html, /<p dir="auto">پاسخ:/);
  assert.match(html, /<code>\\frac\{1\}\{z\}<\/code>/);
});

test('the chat displays inline and block formulas in Persian, while preserving code', () => {
  const html = renderToStaticMarkup(createElement(MarkdownRenderer, {
    language: 'fa', theme: 'dark', isStreaming: true,
    content: 'تندی متوسط $v$:\n\n$$ v=\\frac{d}{t} $$\n\nسرعت \\(x_2-x_1\\) و `$$example$$`.',
  }));
  assert.match(html, /class="katex-display"/);
  assert.equal(html.match(/class="katex"/g)?.length, 3);
  assert.match(html, /<code>\$\$example\$\$<\/code>/);
});
