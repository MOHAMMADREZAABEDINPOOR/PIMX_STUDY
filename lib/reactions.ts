export const STUDY_REACTIONS = [
  '👍', '❤️', '🔥', '🎯', '🧠', '💡', '✅', '👏', '🎉', '🤔',
  '🤯', '📚', '✏️', '🧪', '⚡', '🌟', '💯', '🚀', '🙌', '👀',
  '😅', '😭', '🤝', '📌', '⭐', '🏆', '🔬', '📐', '🧮', '💻',
  '📖', '🎓', '💪', '🫡', '🥳', '😎', '🤓', '🧐', '✍️', '🙏',
  '💥', '🌈', '☀️', '🍀', '🫶', '👌', '🪄', '⚙️', '📊', '🔍',
] as const;

const AI_REACT_TAG_REGEX = /<ai_react>([\s\S]*?)<\/ai_react>/gi;

export function stripStreamingAiReaction(raw: string): string {
  let cleaned = raw.replace(AI_REACT_TAG_REGEX, '');
  const partialIdx = cleaned.search(/<ai_react\b[^>]*>?[\s\S]*$/i);
  if (partialIdx !== -1) {
    cleaned = cleaned.slice(0, partialIdx);
  } else {
    const prefixMatch = cleaned.match(/<a(?:i(?:_(?:r(?:e(?:a(?:c(?:t)?)?)?)?)?)?)?$/i);
    if (prefixMatch && prefixMatch.index !== undefined) {
      cleaned = cleaned.slice(0, prefixMatch.index);
    }
  }
  return cleaned.trimEnd();
}

export function extractAiReaction(raw: string): { cleanText: string; aiReaction?: string } {
  let picked: string | undefined;
  const cleanText = raw
    .replace(AI_REACT_TAG_REGEX, (_, inner: string) => {
      const candidate = inner.trim();
      if (candidate && candidate.length <= 8 && !picked) {
        picked = candidate;
      }
      return '';
    })
    .replace(/\n{3,}/g, '\n\n')
    .trim();

  return { cleanText, aiReaction: picked };
}

const GREETING_ONLY =
  /^(?:سلام|درود|hi|hello|hey)(?=$|[\s,،!.:؛…-])[\s,،!.:؛…-]*(?:[A-Za-zآ-ی][\p{L}\p{M}'’-]{0,20})?[\s,،!.:؛…-]*$/iu;
const HELP_OFFER =
  /^(?:(?:سلام|درود|hi|hello|hey)(?=$|[\s,،!.:؛…-])[\s,،!.:؛…-]*(?:[A-Za-zآ-ی][\p{L}\p{M}'’-]{0,20})?[\s,،!.:؛…-]*)?(?:چطور|چگونه|چجوری|how can i|how may i|چه کاری|چه کمکی|کمکت|کمکتون|help you)/iu;

const GREETING_PREFIX =
  /^(?:سلام|درود|hi|hello|hey)(?=$|[\s,،!.:؛…-])[\s,،!.:؛…-]+(?:[A-Za-zآ-ی][\p{L}\p{M}'’-]{0,20})?[\s,،!.:؛…-]+/iu;

/**
 * Removes a standalone opening greeting (and the student's name) from a
 * follow-up answer. The first answer of a conversation is left untouched.
 */
export function stripRepeatedGreeting(text: string, hasPriorAssistant: boolean): string {
  if (!hasPriorAssistant) return text;
  const lines = text.split('\n');
  const index = lines.findIndex((line) => line.trim().length > 0);
  if (index < 0) return text;
  const line = lines[index].trim();
  const isOpener = GREETING_ONLY.test(line) || (line.length < 160 && HELP_OFFER.test(line));
  if (isOpener) {
    lines.splice(index, 1);
    const rest = lines.join('\n').trimStart();
    return rest.length >= 4 ? rest : text;
  }
  const prefix = line.match(GREETING_PREFIX);
  if (prefix && prefix[0].length < 80) {
    const restOfLine = line.slice(prefix[0].length).trimStart();
    if (restOfLine.length >= 4) {
      lines[index] = restOfLine;
      return lines.join('\n').trimStart();
    }
  }
  return text;
}

export function pickFallbackStudyReaction(userText: string, agent: 'discrete' | 'physics' | 'general1' | 'persian' | 'cs1' | 'english'): string {
  const text = userText.trim();
  if (!text) return agent === 'physics' ? '📐' : agent === 'general1' ? '∫' : agent === 'persian' ? '📖' : agent === 'cs1' ? '💻' : agent === 'english' ? '📚' : '🧮';
  if (/[\?؟]|چرا|چطور|چیست|کدام|توضیح/.test(text)) {
    return agent === 'physics' ? '🔬' : agent === 'general1' ? '📘' : agent === 'persian' ? '📚' : agent === 'cs1' ? '💻' : agent === 'english' ? '📖' : '🤔';
  }
  if (/امتحان|تمرین|نمونه|آزمون|کوئیز|quiz|exam/i.test(text)) return '🎯';
  if (/اثبات|برهان|ماتریس|گراف|رابطه|مجموعه|منطق/.test(text)) return '🧮';
  if (/انتگرال|مشتق|حد|پیوستگی|عدد مختلط|تابع|ریاضی عمومی/.test(text)) return '∫';
  if (/سرعت|شتاب|نیرو|بردار|انرژی|نمودار|حرکت|فیزیک/.test(text)) return '⚡';
  if (/پایتون|python|cpu|alu|ram|gpu|کد|الگوریتم|فلوچارت|کامپیوتر|برنامه/i.test(text)) return '💻';
  if (/unit|reading|grammar|vocab|ترجمه|انگلیسی|منابع|ترکیبی|پیش.?دانشگاهی/i.test(text)) return '📖';
  if (/آرایه|شعر|غزل|مثنوی|قصیده|حافظ|سعدی|فردوسی|مولوی|نظامی|بیت|قافیه|دستور|املا|نگارش|ادبیات|فارسی/.test(text)) return '📖';
  if (/درست|چک|بررسی|غلط|اشتباه|حل من/.test(text)) return '🧐';
  return agent === 'physics' ? '📐' : agent === 'general1' ? '∫' : agent === 'persian' ? '✍️' : agent === 'cs1' ? '💻' : agent === 'english' ? '✍️' : '💡';
}
