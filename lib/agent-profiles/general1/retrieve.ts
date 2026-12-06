export interface GeneralMathSourcePage {
  page: number;
  printedPage: number | null;
  chapter: number;
  chapterName: string;
  text: string;
}

const STOP_WORDS = new Set([
  'از', 'به', 'با', 'در', 'برای', 'را', 'و', 'یا', 'که', 'این', 'آن', 'یک', 'است', 'چیست', 'چگونه',
  'حساب', 'کن', 'کنید', 'بدست', 'آور', 'آورید', 'توضیح', 'بده', 'جزوه', 'فصل', 'مثال', 'سوال', 'سؤال',
  'های', 'هایش', 'توجه', 'مناسب', 'طبق', 'the', 'and', 'for', 'with', 'this', 'that', 'find', 'solve',
  'show', 'using', 'from', 'what', 'how', 'chapter', 'notes', 'explain', 'of', 'it', 'by', 'to', 'a', 'an',
]);

const ENGLISH_TOPICS: ReadonlyArray<readonly [RegExp, string]> = [
  [/\bcomplex numbers?\b/g, 'عدد مختلط'],
  [/\bconjugates?\b/g, 'مزدوج'],
  [/\bpolar\b/g, 'قطبی'],
  [/\bexponential\b/g, 'نمایی'],
  [/\bdomain\b/g, 'دامنه'],
  [/\brange\b/g, 'برد'],
  [/\bfunctions?\b/g, 'تابع'],
  [/\b(?:derivatives?|differentiat(?:e|ion))\b/g, 'مشتق'],
  [/\bcritical points?\b/g, 'نقاط بحرانی'],
  [/\b(?:increase|increasing)\b/g, 'صعودی'],
  [/\b(?:decrease|decreasing)\b/g, 'نزولی'],
  [/\b(?:integrals?|integrat(?:e|ion))\b/g, 'انتگرال'],
  [/\bsubstitution\b/g, 'تغییر متغیر'],
  [/\bby parts\b/g, 'جزء به جزء'],
  [/\barea\b/g, 'مساحت'],
  [/\bvolumes?\b/g, 'حجم'],
];

export function normalizeSourceSearchText(value: string): string {
  return value
    .toLocaleLowerCase('fa')
    .replace(/[يى]/g, 'ی')
    .replace(/ك/g, 'ک')
    .replace(/[۰-۹]/g, (digit) => String('۰۱۲۳۴۵۶۷۸۹'.indexOf(digit)))
    .replace(/[٠-٩]/g, (digit) => String('٠١٢٣٤٥٦٧٨٩'.indexOf(digit)))
    .replace(/[\u064B-\u065F\u0670\u200B-\u200F\uFEFF]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

function compact(value: string): string {
  return normalizeSourceSearchText(value).replace(/[\s\p{P}\p{S}]+/gu, '');
}

function queryTerms(query: string): string[] {
  const keywords = ENGLISH_TOPICS.reduce((text, [pattern, equivalent]) => text.replace(pattern, equivalent), normalizeSourceSearchText(query));
  const terms = keywords.match(/[a-z\u0600-\u06ff]+/gi) ?? [];
  const persian = terms.filter((term) => /[\u0600-\u06ff]/.test(term));
  return [...new Set((persian.length ? persian : terms).filter((term) => term.length > 1 && !STOP_WORDS.has(term)))].slice(0, 14);
}

/** Return a small, relevant excerpt set; never put the full course archive in every model prompt. */
export function retrieveGeneralMathPages(
  pages: readonly GeneralMathSourcePage[],
  query: string,
  limit = 5,
): GeneralMathSourcePage[] {
  const terms = queryTerms(query);
  if (!terms.length || !pages.length) return [];

  const normalized = pages.map((page) => ({
    page,
    text: normalizeSourceSearchText(page.text),
    compact: compact(page.text),
  }));
  const flatTerms = terms.map(compact).filter(Boolean);
  const queryPhrase = compact(query);
  const ranked = normalized.map(({ page, text, compact: flat }) => {
    let score = 0;
    let matched = 0;
    for (const term of terms) {
      const flatTerm = compact(term);
      if (!flatTerm) continue;
      const exactCount = text.split(term).length - 1;
      const contains = flat.includes(flatTerm);
      if (contains) {
        score += Math.min(2, exactCount || 1);
        matched++;
      }
    }
    if (queryPhrase.length >= 5 && flat.includes(queryPhrase)) score += 5;
    return { page, score, matched };
  }).filter(({ score }) => score > 0)
    .sort((a, b) => b.score - a.score || a.page.page - b.page.page);

  // Prefer pages that contain every meaningful query term; a single shared word
  // such as "انتگرال" is too weak to call a page relevant. When no page covers
  // the full query (e.g. a paraphrase), keep only the strongest matches instead.
  const fullMatches = ranked.filter(({ matched }) => matched === flatTerms.length);
  const topScore = ranked[0]?.score ?? 0;
  const pool = fullMatches.length
    ? fullMatches
    : ranked.filter(({ score }) => score >= Math.max(2, topScore * 0.6));

  const chosen: GeneralMathSourcePage[] = [];
  for (const row of pool) {
    if (chosen.some((item) => Math.abs(item.page - row.page.page) <= 1)) continue;
    chosen.push(row.page);
    if (chosen.length >= Math.max(1, Math.min(8, limit))) break;
  }
  return chosen;
}
