import assert from 'node:assert/strict';
import test from 'node:test';
import { buildAccountMailHtml } from './account-mail-templates';

const siteUrl = 'https://pimxstudy.pages.dev';

test('weekly digest renders measured weekly summary in HTML and plain text', () => {
  const mail = buildAccountMailHtml({
    kind: 'weekly_digest', lang: 'fa', siteUrl, username: 'دانشجو',
    summary: { activeSeconds: 7_800, tokens: 12_345, requests: 17, unmeasuredRequests: 2, periodLabel: '2026-11-23 – 2026-11-29 UTC' },
  });
  assert.match(mail.subject, /گزارش|نبض/);
  assert.match(mail.html, /۷٬۸۰۰|۲ ساعت و ۱۰ دقیقه/);
  assert.match(mail.html, /۱۲٬۳۴۵/);
  assert.match(mail.html, /درخواست از سوی سرویس/);
  assert.match(mail.text, /مدیریت ایمیل‌های فعالیتی: https:\/\/pimxstudy\.pages\.dev/);
  assert.match(mail.html, /pimx-stat/);
  assert.match(mail.html, /prefers-reduced-motion/);
});

test('milestone copy reflects the configured threshold in English and Persian', () => {
  const fa = buildAccountMailHtml({ kind: 'milestone', lang: 'fa', siteUrl, summary: { milestoneMinutes: 100 } });
  const en = buildAccountMailHtml({ kind: 'milestone', lang: 'en', siteUrl, summary: { milestoneMinutes: 100 } });
  assert.match(fa.text, /۱۰۰ دقیقه/);
  assert.match(en.text, /100 active minutes/);
  assert.match(fa.html, /۱ ساعت و ۴۰ دقیقه/);
});

test('achievement emails support higher study-minute and reported-token milestones with lifetime stats', () => {
  const minutes = buildAccountMailHtml({ kind: 'milestone', lang: 'fa', siteUrl, summary: { milestoneType: 'minutes', milestoneValue: 500, milestoneMinutes: 500, activeSeconds: 30_000, tokens: 25_000, requests: 40 } });
  const tokens = buildAccountMailHtml({ kind: 'milestone', lang: 'en', siteUrl, summary: { milestoneType: 'tokens', milestoneValue: 100_000, activeSeconds: 7_800, tokens: 100_000, requests: 75 } });
  assert.match(minutes.subject, /۵۰۰ دقیقه/);
  assert.match(minutes.html, /۲۵٬۰۰۰/);
  assert.match(tokens.subject, /100,000 reported AI tokens/);
  assert.match(tokens.text, /Active study time: 2h 10m/);
  assert.match(tokens.text, /Reported tokens: 100,000/);
});

test('login and logout templates render security notices in Persian and English', () => {
  const loginFa = buildAccountMailHtml({ kind: 'login', lang: 'fa', siteUrl, details: 'Firefox · IR' });
  const logoutFa = buildAccountMailHtml({ kind: 'logout', lang: 'fa', siteUrl, details: 'Firefox · IR' });
  const loginEn = buildAccountMailHtml({ kind: 'login', lang: 'en', siteUrl, details: 'Firefox · IR' });
  const logoutEn = buildAccountMailHtml({ kind: 'logout', lang: 'en', siteUrl, details: 'Firefox · IR' });
  assert.match(loginFa.subject, /ورود به حساب/);
  assert.match(loginFa.text, /Firefox · IR/);
  assert.match(logoutFa.subject, /خروج از حساب/);
  assert.match(logoutFa.text, /Firefox · IR/);
  assert.match(loginEn.subject, /Sign-in to your account/);
  assert.match(logoutEn.subject, /signed out/i);
});

test('HTML-escapes user-controlled fields in account mail', () => {
  const mail = buildAccountMailHtml({ kind: 'weekly_digest', lang: 'en', siteUrl, username: '<img src=x onerror=alert(1)>', summary: { periodLabel: '<script>alert(1)</script>' } });
  assert.doesNotMatch(mail.html, /<img src=x onerror/);
  assert.match(mail.html, /&amp;lt;img src=x onerror=alert\(1\)&amp;gt;/);
  assert.doesNotMatch(mail.html, /<script>alert\(1\)<\/script>/);
});

test('Persian email uses the hosted Vazirmatn font and keeps a simple static header with PIMX credit', () => {
  const mail = buildAccountMailHtml({ kind: 'welcome', lang: 'fa', siteUrl });
  assert.match(mail.html, /font-family:'PIMX Vazirmatn'/);
  assert.match(mail.html, /vazirmatn-arabic\.woff2/);
  assert.match(mail.html, /height:4px;line-height:4px/);
  assert.doesNotMatch(mail.html, /activity-motion\.gif/);
  assert.match(mail.html, /نوشته شده توسط <a href="https:\/\/pimxstudy\.pages\.dev"[^>]*>PIMX<\/a>/);
});
