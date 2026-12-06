import { readFileSync, writeFileSync } from 'node:fs';
import { buildAccountMailHtml } from '../lib/account-mail-templates';

const siteUrl = 'https://pimxstudy.pages.dev';
const fontData = readFileSync('public/fonts/vazirmatn-arabic.woff2').toString('base64');
const esc = (value: string) => value.replaceAll('&', '&amp;').replaceAll('"', '&quot;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');
const scenarios: Array<{ type: 'minutes' | 'tokens'; value: number; activeSeconds: number; tokens: number; requests: number }> = [];

for (let i = 0; i < 50; i++) {
  const minutes = (i + 1) * 100;
  scenarios.push({ type: 'minutes', value: minutes, activeSeconds: minutes * 60, tokens: (i + 1) * 1_250, requests: (i + 1) * 8 });
}
for (let i = 0; i < 50; i++) {
  const tokenMilestone = Math.round(1_000 * Math.pow(1_000, i / 49));
  scenarios.push({ type: 'tokens', value: tokenMilestone, activeSeconds: (100 + i * 100) * 60, tokens: tokenMilestone, requests: 40 + i * 18 });
}

const cards = scenarios.map((scenario, index) => {
  const lang = index % 2 === 0 ? 'fa' as const : 'en' as const;
  const sampleNo = String(index + 1).padStart(3, '0');
  const milestoneTypeLabel = scenario.type === 'minutes'
    ? (lang === 'fa' ? `${new Intl.NumberFormat('fa-IR').format(scenario.value)} دقیقهٔ فعال` : `${new Intl.NumberFormat('en-US').format(scenario.value)} active minutes`)
    : (lang === 'fa' ? `${new Intl.NumberFormat('fa-IR').format(scenario.value)} توکن گزارش‌شده` : `${new Intl.NumberFormat('en-US').format(scenario.value)} reported tokens`);
  const mail = buildAccountMailHtml({
    kind: 'milestone',
    lang,
    siteUrl,
    username: lang === 'fa' ? 'دانشجوی نمونه' : 'Sample Student',
    summary: {
      milestoneType: scenario.type,
      milestoneValue: scenario.value,
      milestoneMinutes: scenario.type === 'minutes' ? scenario.value : undefined,
      activeSeconds: scenario.activeSeconds,
      tokens: scenario.tokens,
      requests: scenario.requests,
    },
  });
  const embedded = mail.html.replace(
    `${siteUrl}/fonts/vazirmatn-arabic.woff2`,
    `data:font/woff2;base64,${fontData}`,
  );
  const label = `${sampleNo} · ${lang.toUpperCase()} · ${milestoneTypeLabel} · ${mail.subject}`;
  return `<section class="sample"><header><strong>${esc(label)}</strong><span>نمونهٔ ساختگی؛ ایمیلی ارسال نشده</span></header><iframe title="${esc(label)}" srcdoc="${esc(embedded)}" loading="lazy"></iframe></section>`;
}).join('\n');

const html = `<!doctype html><html lang="fa" dir="rtl"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>۱۰۰ نمونه ایمیل دستاورد PIMXSTUDY</title><style>*{box-sizing:border-box}body{margin:0;background:#080811;color:#eee;font-family:Segoe UI,Tahoma,Arial,sans-serif;padding:24px}.intro{max-width:1000px;margin:0 auto 24px;padding:20px;border:1px solid #37374a;border-radius:16px;background:#12121d}.intro h1{margin:0 0 8px;font-size:24px}.intro p{color:#b8b8c8;line-height:1.8;margin:6px 0}.grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,500px),1fr));gap:18px;max-width:1600px;margin:auto}.sample{overflow:hidden;border:1px solid #343448;border-radius:14px;background:#11111b}.sample header{min-height:56px;padding:10px 14px;display:flex;justify-content:space-between;gap:12px;align-items:center;flex-wrap:wrap;font-size:12px}.sample header span{color:#aaa}.sample iframe{width:100%;height:690px;border:0;background:#07070c}@media(max-width:600px){body{padding:10px}.sample iframe{height:640px}}</style></head><body><main class="intro"><h1>۱۰۰ نمونه ایمیل دستاورد PIMXSTUDY</h1><p>۵۰ نمونهٔ دستاورد زمان مطالعه از ۱۰۰ تا ۵٬۰۰۰ دقیقه و ۵۰ نمونهٔ دستاورد توکن از ۱٬۰۰۰ تا ۱٬۰۰۰٬۰۰۰ توکن. هر نمونه زمان فعال، توکن‌های گزارش‌شده و تعداد درخواست‌ها را هم نمایش می‌دهد.</p><p>این‌ها پیش‌نمایش ساختگی برای مقایسهٔ متن و ظاهر هستند؛ به هیچ کاربری ایمیلی ارسال نشده است. آستانه‌های فعال ارسال در سایت از میان این نمونه‌ها انتخاب شده‌اند تا اعلان‌ها معنادار بمانند.</p></main><main class="grid">${cards}</main></body></html>`;
writeFileSync('achievement-email-samples.html', html, 'utf8');
console.log(`Generated ${scenarios.length} achievement email samples in achievement-email-samples.html.`);
