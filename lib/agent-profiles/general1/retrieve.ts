export interface GeneralMathSourcePage {
  page: number;
  printedPage: number | null;
  chapter: number;
  chapterName: string;
  text: string;
}

const STOP_WORDS = new Set([
  'از', 'به', 'با', 'در', 'برای', 'را', 'رو', 'و', 'یا', 'که', 'این', 'آن', 'یک', 'است', 'هست', 'چیست', 'چگونه',
  'حساب', 'کن', 'کنید', 'بدست', 'آور', 'آورید', 'توضیح', 'بده', 'بدهید', 'جزوه', 'فصل', 'مثال', 'سوال', 'سؤال',
  'سوالها', 'سؤالها', 'سوالات', 'سؤالات', 'هارو', 'ها', 'تمرین', 'تمرینها', 'تمرینات', 'کامل', 'بنویس', 'بنویسید',
  'حل', 'جواب', 'پاسخ', 'صورت', 'متن', 'عکس', 'تصویر', 'برام', 'لطفا', 'ممنون', 'میخوام', 'بگو', 'بگید', 'زیر',
  'های', 'هایش', 'توجه', 'مناسب', 'طبق', 'the', 'and', 'for', 'with', 'this', 'that', 'find', 'solve',
  'show', 'using', 'from', 'what', 'how', 'chapter', 'notes', 'explain', 'of', 'it', 'by', 'to', 'a', 'an',
  'write', 'full', 'question', 'questions', 'answer', 'image', 'photo', 'please',
]);

const ENGLISH_TOPICS: ReadonlyArray<readonly [RegExp, string]> = [
  [/\bcomplex numbers?\b/g, 'عدد مختلط'],
  [/\bconjugates?\b/g, 'مزدوج'],
  [/\bpolar\b/g, 'قطبی'],
  [/\bexponential\b/g, 'نمایی'],
  [/\bcis\b/g, 'قطبی مثلثاتی'],
  [/\bdomain\b/g, 'دامنه'],
  [/\brange\b/g, 'برد'],
  [/\bfunctions?\b/g, 'تابع'],
  [/\b(?:derivatives?|differentiat(?:e|ion))\b/g, 'مشتق'],
  [/\btaylor\b/g, 'تیلور'],
  [/\bmaclaurin\b/g, 'مک لورن'],
  [/\bcritical points?\b/g, 'نقاط بحرانی'],
  [/\b(?:increase|increasing)\b/g, 'صعودی'],
  [/\b(?:decrease|decreasing)\b/g, 'نزولی'],
  [/\b(?:integrals?|integrat(?:e|ion))\b/g, 'انتگرال'],
  [/\bsubstitution\b/g, 'تغییر متغیر'],
  [/\bby parts\b/g, 'جزبجز'],
  [/\bweierstrass\b/g, 'وایرشتراس'],
  [/\bimproper\b/g, 'غیرعادی'],
  [/\barea\b/g, 'مساحت'],
  [/\bvolumes?\b/g, 'حجم'],
  [/\barc length\b/g, 'طول منحنی'],
];

function normalizeMathAlphanumerics(value: string): string {
  let out = '';
  for (const ch of value) {
    const cp = ch.codePointAt(0) ?? 0;
    if (cp >= 0x1d400 && cp <= 0x1d7ff) {
      // Map common mathematical bold/italic ASCII letters & digits back to ASCII
      if (cp >= 0x1d400 && cp <= 0x1d419) out += String.fromCharCode(65 + (cp - 0x1d400));
      else if (cp >= 0x1d41a && cp <= 0x1d433) out += String.fromCharCode(97 + (cp - 0x1d41a));
      else if (cp >= 0x1d434 && cp <= 0x1d44d) out += String.fromCharCode(65 + (cp - 0x1d434));
      else if (cp >= 0x1d44e && cp <= 0x1d467) out += String.fromCharCode(97 + (cp - 0x1d44e));
      else if (cp >= 0x1d468 && cp <= 0x1d481) out += String.fromCharCode(65 + (cp - 0x1d468));
      else if (cp >= 0x1d482 && cp <= 0x1d49b) out += String.fromCharCode(97 + (cp - 0x1d482));
      else if (cp >= 0x1d7ce && cp <= 0x1d7d7) out += String.fromCharCode(48 + (cp - 0x1d7ce));
      else out += ch;
    } else {
      out += ch;
    }
  }
  return out;
}

export function normalizeSourceSearchText(value: string): string {
  return normalizeMathAlphanumerics(value)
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
