import assert from 'node:assert/strict';
import test from 'node:test';
import { retrieveGeneralMathPages, type GeneralMathSourcePage } from './retrieve';
import { generalMathSourceContext } from './profile';
import { buildStudySystemPrompt } from '../../study-prompt';

const page = (number: number, text: string): GeneralMathSourcePage => ({
  page: number,
  printedPage: number,
  chapter: number,
  chapterName: 'fixture',
  text,
});

const pages = [
  page(4, 'اعداد مختلط و تعریف عدد مختلط z=x+iy'),
  page(5, 'مزدوج عدد مختلط و اعمال جبری'),
  page(43, 'قواعد مشتق و مشتق تابع نمایی'),
  page(97, 'روش تغییر متغیر در انتگرال'),
  page(98, 'تمرین دیگر تغییر متغیر'),
  page(142, 'کاربرد انتگرال و محاسبه مساحت'),
];

test('retrieval ranks topic-specific lecture pages, not the whole archive', () => {
  assert.deepEqual(retrieveGeneralMathPages(pages, 'تعریف عدد مختلط z=x+iy').map((item) => item.page), [4]);
  assert.deepEqual(retrieveGeneralMathPages(pages, 'روش تغییر متغیر انتگرال').map((item) => item.page), [97]);
  assert.deepEqual(retrieveGeneralMathPages(pages, 'محاسبه مساحت با کاربرد انتگرال').map((item) => item.page), [142]);
});

test('retrieval omits empty queries, de-duplicates nearby pages and bounds result count', () => {
  assert.deepEqual(retrieveGeneralMathPages(pages, 'به و از'), []);
  const result = retrieveGeneralMathPages(pages, 'تغییر متغیر انتگرال', 99);
  assert.ok(result.length <= 2);
  assert.ok(result.every((item) => item.text.length > 0));
});

test('Mizani retrieval distinguishes printed and PDF pages and includes the transcribed table', () => {
  const fromBook = generalMathSourceContext('صفحهٔ ۱۴ فصل ۱');
  assert.equal(fromBook, generalMathSourceContext('صفحه ۱۷ پی دی اف'));
  assert.match(fromBook, /"pdfPage":17,"printedPage":14,"chapter":1/);
  assert.match(fromBook, /جدول نسبت‌های مثلثاتی/);
  assert.match(generalMathSourceContext('صفحهٔ ۱۴'), /شمارهٔ فصل یا شمارهٔ صفحهٔ PDF را بپرس/);
  assert.match(generalMathSourceContext('PDF ۲۰۰'), /متن مطابقی بازیابی نشد/);
});

test('Mizani retrieval handles English topics and reports missing evidence', () => {
  const context = generalMathSourceContext('Explain the polar form of a complex number.');
  assert.match(context, /"chapter":1,/);
  assert.match(generalMathSourceContext('نظریه نسبیت چیست؟'), /متن مطابقی بازیابی نشد/);
});

test('the General I model prompt has no external-source fallback', () => {
  const prompt = buildStudySystemPrompt('auto', { agentId: 'general1' });
  assert.match(prompt, /Mizani General Mathematics I/);
  assert.doesNotMatch(prompt, /ask the student via a darsai-question card whether to use/);
  assert.doesNotMatch(buildStudySystemPrompt('auto', { agentId: 'physics' }), /whether to use general textbook/);
  assert.match(buildStudySystemPrompt('auto', { agentId: 'physics' }), /solve directly with the standard method from general knowledge/);
});
