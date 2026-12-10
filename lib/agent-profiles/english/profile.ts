import sourceData from './source-sections.json';
import { normalizeEnglishSearchText, retrieveEnglishSections, type EnglishSourceSection } from './retrieve';

const sections = sourceData.sections as EnglishSourceSection[];

const GUIDE_PATTERN = /(?:منبع|منابع|بودجه|سرفصل|پیش\s*دانشگاهی|ترکیبی|میان\s*ترم|پایان\s*ترم|تاریخ\s*امتحان|امتحان|آزمون|نمره|بارم|حذف|واحد|کد\s*درس|کاتب|وادانا|سامد|سیما|داستان\s*کمکی|آفلاین|حضوری|syllabus|exam\s*date|grading|course\s*guide)/u;

const PERSIAN_UNIT_WORDS: ReadonlyArray<readonly [RegExp, number]> = [
  [/(?:فصل|درس|یونیت)\s*(?:اول|یکم|1)\b/u, 1],
  [/(?:فصل|درس|یونیت)\s*(?:دوم|2)\b/u, 2],
  [/(?:فصل|درس|یونیت)\s*(?:سوم|3)\b/u, 3],
  [/(?:فصل|درس|یونیت)\s*(?:چهارم|4)\b/u, 4],
  [/(?:فصل|درس|یونیت)\s*(?:پنجم|5)\b/u, 5],
  [/(?:فصل|درس|یونیت)\s*(?:ششم|6)\b/u, 6],
  [/(?:فصل|درس|یونیت)\s*(?:هفتم|7)\b/u, 7],
  [/(?:فصل|درس|یونیت)\s*(?:هشتم|8)\b/u, 8],
  [/(?:فصل|درس|یونیت)\s*(?:نهم|9)\b/u, 9],
  [/(?:فصل|درس|یونیت)\s*(?:دهم|10)\b/u, 10],
  [/(?:فصل|درس|یونیت)\s*(?:یازدهم|11)\b/u, 11],
  [/(?:فصل|درس|یونیت)\s*(?:دوازدهم|12)\b/u, 12],
  [/(?:فصل|درس|یونیت)\s*(?:سیزدهم|13)\b/u, 13],
  [/(?:فصل|درس|یونیت)\s*(?:چهاردهم|14)\b/u, 14],
  [/(?:فصل|درس|یونیت)\s*(?:پانزدهم|15)\b/u, 15],
  [/(?:فصل|درس|یونیت)\s*(?:شانزدهم|16)\b/u, 16],
];

function detectUnit(query: string): number | null {
  for (const [pattern, num] of PERSIAN_UNIT_WORDS) {
    if (pattern.test(query)) return num;
  }
  const m = query.match(/(?:unit|chapter|lesson|فصل|درس|یونیت)\s*(\d+)/u);
  return m ? Number(m[1]) : null;
}

export function englishSourceContext(rawQuery: string): string {
  const query = normalizeEnglishSearchText(rawQuery.slice(0, 600));
  const unitNum = detectUnit(query);
  const wantsGuide = GUIDE_PATTERN.test(query);

  const matches: EnglishSourceSection[] = [];
  const pushUnique = (item: EnglishSourceSection | undefined) => {
    if (item && !matches.some((m) => m.id === item.id)) matches.push(item);
  };

  if (wantsGuide) {
    pushUnique(sections.find((s) => s.id === 'course-guide'));
  }
  if (unitNum !== null) {
    pushUnique(sections.find((s) => s.kind === 'unit' && s.unit === unitNum));
  }
  if (matches.length < 4) {
    for (const s of retrieveEnglishSections(sections, query, 4)) {
      pushUnique(s);
      if (matches.length >= 4) break;
    }
  }

  return [
    `منبع درسی اصلی: ${sourceData.source} — مؤلف: ${sourceData.author}.`,
    `راهنمای رسمی منابع و امتحانات: ${sourceData.guideSource}.`,
    'نقشهٔ سریع کتاب Real Reading 1 (۱۶ درس): Units 1–11 (Social and Travel: Airports, Food, Shopping, Money, Hotels, Chemist, Cards, Parking, Bergen [حذفی در ترکیبی ۱], Medical Centre, TV Guide) + Review 1 | Units 12–16 (Work and Study: Language School, Graded Readers, KET Exam, Workplace Noticeboard, Hotel Porters) + Review 2 + Appendices 1–3 + Answer Key.',
    ...(matches.length
      ? [
          'محتوای دقیق بخش‌های مرتبط از کتاب Real Reading 1 و راهنمای رسمی دروس ترکیبی برای پاسخ به این پرسش:',
          JSON.stringify(matches.map(({ id, unit, kind, title, pages, text }) => ({ id, unit, kind, title, pages, text }))),
        ]
      : [
          'برای این پیام بخش خاصی بازیابی نشد (مثلاً چون سؤال داخل تصویر پیوست است یا پرسش عمومی زبان انگلیسی است). با تکیه بر ساختار Real Reading 1، راهنمای دروس ترکیبی و دانش دقیق زبان انگلیسی، مستقیم و کامل پاسخ بده.',
        ]),
  ].join('\n');
}
