import sourceData from './source-sections.json';
import { normalizeCs1SearchText, retrieveCs1Sections, type Cs1SourceSection } from './retrieve';

const sections = sourceData.sections as Cs1SourceSection[];

const CHAPTER_PATTERNS: ReadonlyArray<readonly [RegExp, number]> = [
  [/فصل\s*(?:اول|یکم|1)\b/u, 1],
  [/فصل\s*(?:دوم|2)\b/u, 2],
];

function detectChapter(query: string): number | null {
  for (const [pattern, num] of CHAPTER_PATTERNS) {
    if (pattern.test(query)) return num;
  }
  const m = query.match(/(?:فصل|chapter)\s*(\d+)/u);
  return m ? Number(m[1]) : null;
}

function detectPage(query: string): number | null {
  const m = query.match(/(?:صفحه(?:ی)?|ص\.?|page)\s*(\d+)/u);
  return m ? Number(m[1]) : null;
}

function pageInRange(page: number, rangeStr: string): boolean {
  const parts = rangeStr.split(/[–-]/).map((n) => Number(n.trim()));
  if (parts.length === 1) return parts[0] === page;
  if (parts.length === 2 && !Number.isNaN(parts[0]) && !Number.isNaN(parts[1])) {
    return page >= parts[0] && page <= parts[1];
  }
  return false;
}

export function cs1SourceContext(rawQuery: string): string {
  const query = normalizeCs1SearchText(rawQuery.slice(0, 600));
  const chapterNum = detectChapter(query);
  const pageNum = detectPage(query);

  let matches: Cs1SourceSection[] = [];
  if (pageNum !== null) {
    matches = sections.filter((s) => pageInRange(pageNum, s.pages));
  }
  if (!matches.length && chapterNum !== null && (chapterNum === 1 || chapterNum === 2)) {
    const chMatches = retrieveCs1Sections(
      sections.filter((s) => s.chapter === chapterNum),
      query,
      4,
    );
    matches = chMatches.length ? chMatches : sections.filter((s) => s.chapter === chapterNum).slice(0, 4);
  }
  if (!matches.length) {
    matches = retrieveCs1Sections(sections, query, 4);
  }

  return [
    `منبع درسی: ${sourceData.source} — مؤلف: ${sourceData.author}.`,
    'سرفصل کامل ۱۶ فصل کتاب (۵ بخش): بخش ۱ (فصل ۱: کامپیوتر چیست؟، فصل ۲: ساختار و اجزای کامپیوتر، فصل ۳: داده و نمایش اطلاعات، فصل ۴: نرم‌افزار، سیستم‌عامل و محیط‌های محاسباتی) | بخش ۲ (فصل ۵: تفکر محاسباتی و حل مسئله، فصل ۶: الگوریتم، شبه‌کد و فلوچارت) | بخش ۳ (فصل ۷ تا ۱۲: آموزش مقدماتی پایتون — متغیرها، انواع داده، عملگرها، شرط‌ها، حلقه‌ها، توابع) | بخش ۴ (فصل ۱۳: رشته‌ها و ساختارهای داده پایه، فصل ۱۴: فایل، جست‌وجو، مرتب‌سازی و کارایی) | بخش ۵ (فصل ۱۵: برنامه‌نویسی با کمک هوش مصنوعی، فصل ۱۶: پروژه نهایی).',
    ...(matches.length
      ? [
          'محتوای دقیق بخش‌های مرتبط از کتاب دکتر فرهاد عابدینی (فصل‌های ۱ و ۲ — ۴۲ صفحه پیوست) برای پاسخ به این پرسش:',
          JSON.stringify(matches.map(({ chapter, title, pages, text }) => ({ chapter, title, pages, text }))),
        ]
      : [
          'برای این پیام بخش مستقیمی از فصل‌های ۱ یا ۲ پیوست بازیابی نشد (مثلاً چون سؤال دربارهٔ فصل‌های ۳ تا ۱۶ پایتون/الگوریتم یا داخل تصویر پیوست است). با تکیه بر سرفصل کتاب و دانش دقیق مبانی کامپیوتر و پایتون، مستقیم و کامل پاسخ بده.',
        ]),
  ].join('\n');
}
