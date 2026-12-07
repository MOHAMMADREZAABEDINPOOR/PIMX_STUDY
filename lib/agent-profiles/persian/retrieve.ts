export interface PersianSourceSection {
  id: string;
  part: number;
  partName: string;
  chapter: number;
  title: string;
  bookPages: string;
  pdfPages: string;
  keywords: string[];
  text: string;
}

const STOP_WORDS = new Set([
  'از', 'به', 'با', 'در', 'برای', 'را', 'رو', 'و', 'یا', 'که', 'این', 'آن', 'یک', 'است', 'هست', 'چیست', 'چگونه',
  'توضیح', 'بده', 'بدهید', 'کتاب', 'جزوه', 'فصل', 'بخش', 'مثال', 'سوال', 'سؤال', 'سوالها', 'سؤالها', 'سوالات',
  'سؤالات', 'هارو', 'ها', 'تمرین', 'کامل', 'بنویس', 'بنویسید', 'حل', 'جواب', 'پاسخ', 'صورت', 'متن', 'عکس',
  'تصویر', 'برام', 'لطفا', 'ممنون', 'میخوام', 'بگو', 'بگید', 'زیر', 'های', 'طبق', 'درباره', 'مورد', 'شکارستان',
  'ادب', 'فارسی', 'عمومی', 'the', 'and', 'for', 'with', 'this', 'that', 'what', 'how', 'explain', 'of', 'in',
]);

export function normalizePersianSearchText(value: string): string {
  return value
    .toLocaleLowerCase('fa')
    .replace(/[يى]/g, 'ی')
    .replace(/ك/g, 'ک')
    .replace(/ة/g, 'ه')
    .replace(/[أإآ]/g, 'ا')
    .replace(/[۰-۹]/g, (digit) => String('۰۱۲۳۴۵۶۷۸۹'.indexOf(digit)))
    .replace(/[٠-٩]/g, (digit) => String('٠١٢٣٤٥٦٧٨٩'.indexOf(digit)))
    .replace(/[\u064B-\u065F\u0670\u200B-\u200F\uFEFF]/g, '')
    .replace(/\u200c/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function compact(value: string): string {
  return normalizePersianSearchText(value).replace(/[\s\p{P}\p{S}]+/gu, '');
}

function queryTerms(query: string): string[] {
  const norm = normalizePersianSearchText(query);
  const terms = norm.match(/[a-z\u0600-\u06ff]+/gi) ?? [];
  return [...new Set(terms.filter((term) => term.length > 1 && !STOP_WORDS.has(term)))].slice(0, 14);
}

export function retrievePersianSections(
  sections: readonly PersianSourceSection[],
  query: string,
  limit = 4,
): PersianSourceSection[] {
  const terms = queryTerms(query);
  if (!terms.length || !sections.length) return [];

  const queryPhrase = compact(query);
  const ranked = sections
    .map((section) => {
      const titleNorm = normalizePersianSearchText(section.title);
      const kwNorm = section.keywords.map(normalizePersianSearchText).join(' ');
      const bodyNorm = normalizePersianSearchText(section.text);
      const flatAll = compact(`${section.title} ${kwNorm} ${section.text}`);
      let score = 0;

      for (const term of terms) {
        const flatTerm = compact(term);
        if (!flatTerm) continue;
        if (titleNorm.includes(term)) score += 5;
        if (kwNorm.includes(term)) score += 4;
        if (bodyNorm.includes(term)) score += 2;
        else if (flatAll.includes(flatTerm)) score += 1;
      }
      if (queryPhrase.length >= 4 && flatAll.includes(queryPhrase)) score += 6;
      return { section, score };
    })
    .filter(({ score }) => score > 0)
    .sort((a, b) => b.score - a.score || a.section.chapter - b.section.chapter);

  return ranked.slice(0, Math.max(1, Math.min(6, limit))).map((row) => row.section);
}
