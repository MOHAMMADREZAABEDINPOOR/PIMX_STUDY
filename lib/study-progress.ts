const PROGRESS = /^\s*<study_progress>\s*([^<>\r\n]{1,160})\s*<\/study_progress>\s*/i;

export function studyProgressLanguage(prompt: string | undefined, fallback: 'fa' | 'en') {
  if (prompt && /\p{Script=Arabic}/u.test(prompt)) return 'fa';
  if (prompt && /[a-z]{3,}\s+[a-z]{2,}/i.test(prompt)) return 'en';
  return fallback;
}

export function publicStudyProgress(progress: string | undefined, language: 'fa' | 'en') {
  if (!progress) return undefined;
  if (language === 'fa' && !/\p{Script=Arabic}/u.test(progress)) return undefined;
  if (language === 'en' && /\p{Script=Arabic}/u.test(progress)) return undefined;
  return progress;
}

export function splitStudyProgress(raw: string) {
  const match = raw.match(PROGRESS);
  if (match) return { answer: raw.slice(match[0].length), progress: match[1].trim() };
  const start = raw.trimStart().toLowerCase();
  if ('<study_progress>'.startsWith(start) || start.startsWith('<study_progress>')) {
    const end = start.indexOf('</study_progress>');
    return { answer: end < 0 ? '' : raw.trimStart().slice(end + '</study_progress>'.length) };
  }
  return { answer: raw };
}
