import { readFileSync, writeFileSync } from 'node:fs';
import { buildAccountMailHtml, type AccountMailKind } from '../lib/account-mail-templates';

const kinds: AccountMailKind[] = ['register', 'welcome', 'reset', 'login', 'logout', 'password', 'weekly_digest', 'milestone'];
const labels: Record<AccountMailKind, string> = {
  register: 'تأیید ایمیل ثبت‌نام', welcome: 'خوش‌آمدگویی', reset: 'بازیابی رمز', login: 'اطلاعیهٔ ورود', logout: 'اطلاعیهٔ خروج',
  password: 'تغییر رمز', weekly_digest: 'گزارش هفتگی فعالیت', milestone: 'دستاورد ۱۰۰ دقیقه‌ای',
};
const sampleDetails: Partial<Record<AccountMailKind, string>> = {
  register: '123456', reset: '654321', login: 'Chrome on Windows · IR · 2026-12-05 07:30 UTC', logout: 'Chrome on Windows · IR · 2026-12-05 07:45 UTC',
};
const sampleSummary = {
  weekly_digest: { activeSeconds: 8_160, tokens: 24_680, requests: 31, unmeasuredRequests: 4, periodLabel: '2026-11-23 – 2026-11-29 UTC' },
  milestone: { milestoneMinutes: 100 },
};
const escAttr = (value: string) => value.replaceAll('&', '&amp;').replaceAll('"', '&quot;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');
const fontBase64 = readFileSync('public/fonts/vazirmatn-arabic.woff2').toString('base64');
const previews = kinds.flatMap((kind) => (['fa', 'en'] as const).map((lang) => {
  const mail = buildAccountMailHtml({
    kind, lang, siteUrl: 'https://pimxstudy.pages.dev',
    username: lang === 'fa' ? 'دانشجوی نمونه' : 'Sample Student',
    details: sampleDetails[kind],
    summary: sampleSummary[kind as keyof typeof sampleSummary],
  });
  const label = `${lang.toUpperCase()} — ${labels[kind]} — ${mail.subject}`;
  const previewHtml = mail.html.replace(
    'https://pimxstudy.pages.dev/fonts/vazirmatn-arabic.woff2',
    `data:font/woff2;base64,${fontBase64}`,
  );
  return `<section class="preview"><header><strong>${label}</strong><span>نمونهٔ ساختگی · ارسال نشده</span></header><iframe title="${escAttr(label)}" srcdoc="${escAttr(previewHtml)}" loading="lazy"></iframe></section>`;
})).join('\n');

const html = `<!doctype html><html lang="fa" dir="rtl"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>پیش‌نمایش ایمیل‌های PIMXSTUDY</title><style>*{box-sizing:border-box}body{margin:0;background:#080811;color:#eee;font-family:Segoe UI,Tahoma,Arial,sans-serif;padding:28px}.intro{max-width:900px;margin:0 auto 24px;padding:20px;border:1px solid #37374a;border-radius:16px;background:#12121d}.intro h1{margin:0 0 8px;font-size:24px}.intro p{color:#b8b8c8;line-height:1.8;margin:6px 0}.grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,520px),1fr));gap:22px;max-width:1500px;margin:auto}.preview{overflow:hidden;border:1px solid #343448;border-radius:16px;background:#11111b}.preview header{padding:12px 16px;display:flex;justify-content:space-between;gap:12px;align-items:center;flex-wrap:wrap}.preview header span{font-size:12px;color:#aaa}.preview iframe{width:100%;height:760px;border:0;background:#07070c}@media(max-width:600px){body{padding:12px}.preview iframe{height:700px}}</style></head><body><main class="intro"><h1>پیش‌نمایش قالب‌های ایمیل PIMXSTUDY</h1><p>۱۶ نمونه از ۸ نوع ایمیل، هرکدام به فارسی و انگلیسی. همهٔ کدها، نام‌ها و آمار ساختگی‌اند و هیچ ایمیلی ارسال نشده است.</p><p>فونت Vazirmatn در همین فایل تعبیه شده تا فارسی دقیق نمایش داده شود. قالب اصلی سربرگ ساده دارد؛ این نمونه فقط برای بررسی ظاهر ایمیل‌هاست.</p></main><main class="grid">${previews}</main></body></html>`;
writeFileSync('email-template-previews.html', html, 'utf8');
console.log(`Generated ${kinds.length * 2} email previews.`);
