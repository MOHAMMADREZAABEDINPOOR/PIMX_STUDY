import sourceData from './source-sections.json';
import { normalizePersianSearchText, retrievePersianSections, type PersianSourceSection } from './retrieve';

const sections = sourceData.sections as PersianSourceSection[];

const PERSIAN_NUMBER_WORDS: ReadonlyArray<readonly [RegExp, number]> = [
  [/فصل\s*(?:اول|یکم|1)\b/u, 1],
  [/فصل\s*(?:دوم|2)\b/u, 2],
  [/فصل\s*(?:سوم|3)\b/u, 3],
  [/فصل\s*(?:چهارم|4)\b/u, 4],
  [/فصل\s*(?:پنجم|5)\b/u, 5],
  [/فصل\s*(?:ششم|6)\b/u, 6],
  [/فصل\s*(?:هفتم|7)\b/u, 7],
  [/فصل\s*(?:هشتم|8)\b/u, 8],
  [/فصل\s*(?:نهم|9)\b/u, 9],
  [/فصل\s*(?:دهم|10)\b/u, 10],
  [/فصل\s*(?:یازدهم|11)\b/u, 11],
  [/فصل\s*(?:دوازدهم|12)\b/u, 12],
  [/فصل\s*(?:سیزدهم|13)\b/u, 13],
  [/فصل\s*(?:چهاردهم|14)\b/u, 14],
  [/فصل\s*(?:پانزدهم|15)\b/u, 15],
  [/فصل\s*(?:شانزدهم|16)\b/u, 16],
  [/فصل\s*(?:هفدهم|17)\b/u, 17],
  [/فصل\s*(?:هجدهم|18)\b/u, 18],
  [/فصل\s*(?:نوزدهم|19)\b/u, 19],
  [/فصل\s*(?:بیستم|20)\b/u, 20],
  [/فصل\s*(?:بیست\s*و\s*یکم|21)\b/u, 21],
  [/فصل\s*(?:بیست\s*و\s*دوم|22)\b/u, 22],
  [/فصل\s*(?:بیست\s*و\s*سوم|23)\b/u, 23],
  [/فصل\s*(?:بیست\s*و\s*چهارم|24)\b/u, 24],
  [/فصل\s*(?:بیست\s*و\s*پنجم|25)\b/u, 25],
];

function detectChapter(query: string): number | null {
  for (const [pattern, num] of PERSIAN_NUMBER_WORDS) {
    if (pattern.test(query)) return num;
  }
  const m = query.match(/(?:فصل|chapter)\s*(\d+)/u);
  return m ? Number(m[1]) : null;
}

function detectBookPage(query: string): number | null {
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

export function persianSourceContext(rawQuery: string): string {
  const query = normalizePersianSearchText(rawQuery.slice(0, 600));
  const chapterNum = detectChapter(query);
  const pageNum = detectBookPage(query);

  let matches: PersianSourceSection[] = [];
  if (chapterNum !== null) {
    matches = sections.filter((s) => s.chapter === chapterNum);
  } else if (pageNum !== null) {
    matches = sections.filter((s) => pageInRange(pageNum, s.bookPages) || pageInRange(pageNum, s.pdfPages));
  }
  if (!matches.length) {
    matches = retrievePersianSections(sections, query, 4);
  }

  const toc = sections.map(
    (s) => `${s.chapter === 0 ? 'مقدمه' : `فصل ${s.chapter}`}: ${s.title} (ص. ${s.bookPages} کتاب)`
  );

  return [
    `منبع درسی: ${sourceData.source} — مؤلفان: ${sourceData.authors} (${sourceData.edition}).`,
    'فهرست کامل ۲۵ فصل کتاب در ۴ بخش:',
    ...toc,
    ...(matches.length
      ? [
          'محتوای دقیق بخش‌های مرتبط از کتاب «شکارستان ادب» برای پاسخ به این پرسش:',
          JSON.stringify(matches.map(({ chapter, title, bookPages, pdfPages, text }) => ({ chapter, title, bookPages, pdfPages, text }))),
        ]
      : [
          'برای این پیام فصل خاصی از فهرست بازیابی نشد (مثلاً چون سؤال داخل تصویر پیوست است یا پرسش کلی ادبی/نگارشی است). با تکیه بر ساختار کتاب «شکارستان ادب» و دانش دقیق زبان و ادبیات فارسی، مستقیم و کامل پاسخ بده.',
        ]),
  ].join('\n');
}
