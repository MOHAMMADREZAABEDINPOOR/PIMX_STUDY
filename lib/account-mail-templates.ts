export type AccountMailKind = 'register' | 'welcome' | 'reset' | 'login' | 'logout' | 'password' | 'weekly_digest' | 'milestone';
export type MailLanguage = 'fa' | 'en';

export interface AccountMailSummary {
  activeSeconds?: number;
  tokens?: number;
  unmeasuredRequests?: number;
  requests?: number;
  periodLabel?: string;
  milestoneMinutes?: number;
  milestoneType?: 'minutes' | 'tokens';
  milestoneValue?: number;
}

export interface AccountMailOptions {
  language?: MailLanguage;
  username?: string;
  siteUrl?: string;
  summary?: AccountMailSummary;
}

function escapeHtml(value: string): string {
  return value.replace(/[&<>"']/g, (character) =>
    ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[character]!,
  );
}

export function normalizeSiteUrl(raw?: string, fallbackEnvUrl?: string): string {
  const candidate = (raw || fallbackEnvUrl || 'https://pimxstudy.pages.dev').trim();
  try {
    const parsed = new URL(candidate);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.origin;
    }
  } catch {
    // Fallback below
  }
  return 'https://pimxstudy.pages.dev';
}

interface MailContentCopy {
  subject: string;
  preheader: string;
  badge: string;
  title: string;
  lead: string;
  detailLabel?: string;
  footnote: string;
  ctaLabel?: string;
  ctaHref?: string;
  accentHex: string;
  badgeBg: string;
  badgeBorder: string;
  badgeText: string;
}

function buildCopy(
  kind: AccountMailKind,
  lang: MailLanguage,
  siteUrl: string,
  username?: string,
  summary?: AccountMailSummary,
): MailContentCopy {
  const name = username ? escapeHtml(username) : '';
  const milestoneMinutes = Math.max(1, Math.floor(summary?.milestoneMinutes || 100));
  const milestoneType = summary?.milestoneType === 'tokens' ? 'tokens' : 'minutes';
  const milestoneValue = Math.max(1, Math.floor(summary?.milestoneValue || (milestoneType === 'tokens' ? summary?.tokens : milestoneMinutes) || 100));

  if (lang === 'en') {
    switch (kind) {
      case 'register':
        return {
          subject: 'Verify your email address | PIMXSTUDY',
          preheader: 'Your 6-digit PIMXSTUDY verification code (expires in 10 minutes).',
          badge: 'EMAIL VERIFICATION',
          title: 'Confirm your email to enter the studio',
          lead: 'Use the one-time 6-digit security code below to finish creating your PIMXSTUDY account.',
          detailLabel: 'ONE-TIME VERIFICATION CODE',
          footnote:
            'This code stays valid for 10 minutes and locks after 5 wrong tries. Never share it with anyone — PIMXSTUDY staff will never ask for it.',
          ctaLabel: 'Return to Sign Up',
          ctaHref: `${siteUrl}/register`,
          accentHex: '#818cf8',
          badgeBg: 'rgba(99,102,241,0.14)',
          badgeBorder: 'rgba(129,140,248,0.38)',
          badgeText: '#a5b4fc',
        };
      case 'welcome':
        return {
          subject: 'Welcome to PIMXSTUDY — Your Study Studio is Ready',
          preheader: 'Your account is verified. Jump into Discrete Math & Physics 1 with 9 study modes.',
          badge: 'ACCOUNT ACTIVATED',
          title: name ? `Welcome aboard, ${name}` : 'Welcome to PIMXSTUDY',
          lead: 'Your email is verified and your study workspace is live. Connect a personal API key (BYOK) or local Ollama anytime — your chats and 500-word course memory remain private in your browser.',
          ctaLabel: 'Launch Study Studio',
          ctaHref: `${siteUrl}/chat`,
          footnote:
            'Need setup tips or error troubleshooting? Visit the Study Playbook or configure 15+ API providers directly in settings.',
          accentHex: '#10b981',
          badgeBg: 'rgba(16,185,129,0.14)',
          badgeBorder: 'rgba(52,211,153,0.38)',
          badgeText: '#6ee7b7',
        };
      case 'reset':
        return {
          subject: 'Password recovery code | PIMXSTUDY',
          preheader: 'Your 6-digit PIMXSTUDY password reset code (expires in 10 minutes).',
          badge: 'PASSWORD RECOVERY',
          title: 'Reset your account password',
          lead: 'We received a request to reset the password on your PIMXSTUDY account. Enter this 6-digit code to choose a new password.',
          detailLabel: '6-DIGIT RECOVERY CODE',
          footnote:
            'Valid for 10 minutes. Once your password changes, all active browser sessions will be signed out automatically. Didn’t ask for this? You can safely ignore this email.',
          ctaLabel: 'Open Password Reset',
          ctaHref: `${siteUrl}/forgot-password`,
          accentHex: '#f59e0b',
          badgeBg: 'rgba(245,158,11,0.14)',
          badgeBorder: 'rgba(251,191,36,0.38)',
          badgeText: '#fcd34d',
        };
      case 'password':
        return {
          subject: 'Security alert: Your password was changed | PIMXSTUDY',
          preheader: 'Your PIMXSTUDY password was just updated.',
          badge: 'SECURITY NOTICE',
          title: 'Your account password has been updated',
          lead: 'This confirms that your PIMXSTUDY password was successfully changed and earlier sessions have been revoked for your protection.',
          footnote:
            'If you did not make this change, reset your password right away and review active devices from Account Settings.',
          ctaLabel: 'Review Account Security',
          ctaHref: `${siteUrl}/account`,
          accentHex: '#f43f5e',
          badgeBg: 'rgba(244,63,94,0.14)',
          badgeBorder: 'rgba(251,113,133,0.38)',
          badgeText: '#fda4af',
        };
      case 'login':
        return {
          subject: 'Sign-in to your account | PIMXSTUDY',
          preheader: 'A successful sign-in to your PIMXSTUDY account was recorded.',
          badge: 'SIGN-IN NOTICE',
          title: 'A sign-in to your account was recorded',
          lead: 'Your PIMXSTUDY account was just accessed. Review the session details below.',
          detailLabel: 'SESSION DETAILS',
          footnote:
            'If this was you, no action is needed. Otherwise, change your password immediately and close other active sessions in your account settings.',
          ctaLabel: 'Check Account Sessions',
          ctaHref: `${siteUrl}/account`,
          accentHex: '#38bdf8',
          badgeBg: 'rgba(56,189,248,0.14)',
          badgeBorder: 'rgba(56,189,248,0.38)',
          badgeText: '#7dd3fc',
        };
      case 'logout':
        return {
          subject: 'You signed out of PIMXSTUDY',
          preheader: 'A sign-out from your PIMXSTUDY account was recorded.',
          badge: 'SIGN-OUT NOTICE',
          title: 'You have signed out',
          lead: 'A sign-out from your PIMXSTUDY account was just completed. Session details are below.',
          detailLabel: 'SIGN-OUT DETAILS',
          footnote: 'If you did not sign out, change your password and review active sessions in your account settings.',
          ctaLabel: 'Review Account Security',
          ctaHref: `${siteUrl}/account`,
          accentHex: '#f59e0b',
          badgeBg: 'rgba(245,158,11,0.14)',
          badgeBorder: 'rgba(251,191,36,0.38)',
          badgeText: '#fcd34d',
        };
      case 'weekly_digest':
        return {
          subject: `Your PIMXSTUDY week in review${summary?.periodLabel ? ` · ${summary.periodLabel}` : ''}`,
          preheader: 'A clear look at your study time, AI usage, and progress this week.',
          badge: 'YOUR WEEKLY STUDY PULSE',
          title: name ? `${name}, your week had momentum.` : 'Your week at PIMXSTUDY',
          lead: 'Here is your activity snapshot for the week just completed. Token totals are shown only when your AI provider reports usage; unreported usage is not estimated.',
          footnote: 'Your chats and study memory stay in your browser. Manage activity emails any time in Account Settings.',
          ctaLabel: 'Open Study Studio',
          ctaHref: `${siteUrl}/chat?settings=personalize`,
          accentHex: '#38bdf8',
          badgeBg: 'rgba(56,189,248,0.14)',
          badgeBorder: 'rgba(56,189,248,0.38)',
          badgeText: '#7dd3fc',
        };
      case 'milestone':
        return {
          subject: milestoneType === 'tokens'
            ? `Milestone unlocked: ${formatCount(milestoneValue, lang)} reported AI tokens at PIMXSTUDY`
            : `Milestone unlocked: ${formatCount(milestoneValue, lang)} active minutes at PIMXSTUDY`,
          preheader: milestoneType === 'tokens'
            ? `You have reached ${formatCount(milestoneValue, lang)} reported AI tokens.`
            : `You have reached ${formatCount(milestoneValue, lang)} active study minutes.`,
          badge: 'MILESTONE UNLOCKED',
          title: name ? `A new study milestone, ${name}!` : 'A new study milestone',
          lead: milestoneType === 'tokens'
            ? `Your providers have reported ${formatCount(milestoneValue, lang)} AI tokens across your PIMXSTUDY study sessions. Keep exploring and learning.`
            : `You have now spent ${formatCount(milestoneValue, lang)} active minutes learning in PIMXSTUDY. That is focused time invested in your progress—well done.`,
          detailLabel: milestoneType === 'tokens' ? 'REPORTED AI TOKENS' : 'ACTIVE STUDY TIME',
          footnote: 'We count active time only while the signed-in studio is visible and you have recently interacted with it. You can manage activity emails in Account Settings.',
          ctaLabel: 'Keep your momentum',
          ctaHref: `${siteUrl}/chat?settings=personalize`,
          accentHex: '#a78bfa',
          badgeBg: 'rgba(139,92,246,0.16)',
          badgeBorder: 'rgba(167,139,250,0.42)',
          badgeText: '#c4b5fd',
        };
    }
  }

  // Persian (fa, dir="rtl")
  switch (kind) {
    case 'register':
      return {
        subject: 'کد تأیید ایمیل | PIMXSTUDY',
        preheader: 'کد تأیید ۶ رقمی شما برای ساخت حساب در PIMXSTUDY (اعتبار ۱۰ دقیقه).',
        badge: 'تأیید ایمیل',
        title: 'تأیید ایمیل برای ورود به استودیو مطالعه',
        lead: 'برای تکمیل ثبت‌نام در PIMXSTUDY، کد یک‌بارمصرف ۶ رقمی زیر را در صفحهٔ ثبت‌نام وارد کن.',
        detailLabel: 'کد یک‌بارمصرف تأیید',
        footnote:
          'این کد تا ۱۰ دقیقه معتبر است و پس از ۵ بار خطا باطل می‌شود. آن را با هیچ‌کس حتی پشتیبانی به اشتراک نگذار.',
        ctaLabel: 'ادامهٔ ثبت‌نام',
        ctaHref: `${siteUrl}/register`,
        accentHex: '#818cf8',
        badgeBg: 'rgba(99,102,241,0.14)',
        badgeBorder: 'rgba(129,140,248,0.38)',
        badgeText: '#a5b4fc',
      };
    case 'welcome':
      return {
        subject: 'به PIMXSTUDY خوش آمدی | حساب کاربری فعال شد',
        preheader: 'ایمیل شما تأیید شد. استودیو هوشمند ریاضی گسسته و فیزیک ۱ آماده است.',
        badge: 'حساب فعال شد',
        title: name ? `${name} عزیز، خوش آمدی!` : 'به استودیو PIMXSTUDY خوش آمدی',
        lead: 'ایمیل شما با موفقیت تأیید شد و فضای مطالعه آماده است. می‌توانی با کلید شخصی (BYOK) از ۱۵+ سرویس‌دهنده یا مدل محلی Ollama استفاده کنی؛ تاریخچه و حافظهٔ ۵۰۰ کلمه‌ای هر درس در مرورگر خودت محرمانه می‌ماند.',
        ctaLabel: 'ورود به فضای چت',
        ctaHref: `${siteUrl}/chat`,
        footnote:
          'برای آشنایی با ۹ حالت مطالعه، ۷ سطح تفکر و اتصال رایگان API می‌توانی به بخش راهنما سر بزنی.',
        accentHex: '#10b981',
        badgeBg: 'rgba(16,185,129,0.14)',
        badgeBorder: 'rgba(52,211,153,0.38)',
        badgeText: '#6ee7b7',
      };
    case 'reset':
      return {
        subject: 'کد بازیابی رمز عبور | PIMXSTUDY',
        preheader: 'کد ۶ رقمی بازیابی رمز عبور PIMXSTUDY (اعتبار ۱۰ دقیقه).',
        badge: 'بازیابی رمز عبور',
        title: 'تنظیم رمز عبور تازه برای حساب شما',
        lead: 'درخواست تغییر یا بازیابی رمز عبور برای حساب PIMXSTUDY ثبت شد. کد ۶ رقمی زیر را برای تعیین رمز تازه وارد کن.',
        detailLabel: 'کد ۶ رقمی بازیابی',
        footnote:
          'این کد فقط ۱۰ دقیقه اعتبار دارد و با ثبت رمز تازه تمام نشست‌های قبلی به‌طور خودکار بسته می‌شوند. اگر این درخواست از سوی تو نبوده، ایمیل را نادیده بگیر.',
        ctaLabel: 'باز کردن صفحهٔ بازیابی',
        ctaHref: `${siteUrl}/forgot-password`,
        accentHex: '#f59e0b',
        badgeBg: 'rgba(245,158,11,0.14)',
        badgeBorder: 'rgba(251,191,36,0.38)',
        badgeText: '#fcd34d',
      };
    case 'password':
      return {
        subject: 'رمز حساب تغییر کرد | PIMXSTUDY',
        preheader: 'اطلاعیهٔ امنیتی: رمز عبور حساب PIMXSTUDY شما به‌روزرسانی شد.',
        badge: 'هشدار امنیتی',
        title: 'رمز عبور حساب شما تغییر کرد',
        lead: 'این ایمیل تأیید می‌کند که رمز عبور حساب PIMXSTUDY با موفقیت تغییر داده شد و برای امنیت بیشتر سایر نشست‌های فعال لغو شدند.',
        footnote:
          'اگر این تغییر توسط تو انجام نشده است، فوراً رمز عبور را بازیابی کن و وضعیت حساب را در پنل کاربری بررسی کن.',
        ctaLabel: 'بررسی امنیت حساب',
        ctaHref: `${siteUrl}/account`,
        accentHex: '#f43f5e',
        badgeBg: 'rgba(244,63,94,0.14)',
        badgeBorder: 'rgba(251,113,133,0.38)',
        badgeText: '#fda4af',
      };
    case 'login':
      return {
        subject: 'ورود به حساب کاربری شما | PIMXSTUDY',
        preheader: 'ورود موفق به حساب PIMXSTUDY شما ثبت شد.',
        badge: 'اطلاعیهٔ ورود',
        title: 'ورود به حساب شما ثبت شد',
        lead: 'ورود موفقی به حساب PIMXSTUDY شما انجام شد. جزئیات نشست را در ادامه ببین.',
        detailLabel: 'مشخصات نشست تازه',
        footnote:
          'اگر این ورود کار خودت بوده، نیازی به هیچ اقدامی نیست. در غیر این صورت، فوراً رمز عبورت را تغییر بده و نشست‌های فعال را ببند.',
        ctaLabel: 'بررسی نشست‌ها و حساب',
        ctaHref: `${siteUrl}/account`,
        accentHex: '#38bdf8',
        badgeBg: 'rgba(56,189,248,0.14)',
        badgeBorder: 'rgba(56,189,248,0.38)',
        badgeText: '#7dd3fc',
      };
    case 'logout':
      return {
        subject: 'خروج از حساب PIMXSTUDY شما',
        preheader: 'خروج از حساب PIMXSTUDY شما ثبت شد.',
        badge: 'اطلاعیهٔ خروج',
        title: 'از حساب خود خارج شدی',
        lead: 'خروج از حساب PIMXSTUDY شما با موفقیت انجام شد. جزئیات نشست در ادامه آمده است.',
        detailLabel: 'جزئیات خروج',
        footnote: 'اگر خودت خارج نشده‌ای، رمز عبورت را تغییر بده و نشست‌های فعال را در تنظیمات حساب بررسی کن.',
        ctaLabel: 'بررسی امنیت حساب',
        ctaHref: `${siteUrl}/account`,
        accentHex: '#f59e0b',
        badgeBg: 'rgba(245,158,11,0.14)',
        badgeBorder: 'rgba(251,191,36,0.38)',
        badgeText: '#fcd34d',
      };
    case 'weekly_digest':
      return {
        subject: `نبض هفتگی مطالعه‌ات در PIMXSTUDY${summary?.periodLabel ? ` | ${summary.periodLabel}` : ''}`,
        preheader: 'زمان مطالعه، مصرف ثبت‌شدهٔ توکن و روند این هفته‌ات را ببین.',
        badge: 'گزارش هفتگی مطالعه',
        title: name ? `${name}، این هفته باانگیزه پیش رفتی!` : 'این هفته در PIMXSTUDY چه گذشت؟',
        lead: 'یک نگاه کوتاه به فعالیتت در هفتهٔ کامل‌شده. توکن‌ها فقط وقتی نمایش داده می‌شوند که سرویس هوش مصنوعی آمارشان را گزارش کرده باشد؛ مقدار نامعلوم تخمین زده نمی‌شود.',
        footnote: 'گفت‌وگوها و حافظهٔ درسی‌ات در مرورگر خودت می‌مانند. هر زمان بخواهی می‌توانی ایمیل‌های فعالیتی را از تنظیمات حساب خاموش کنی.',
        ctaLabel: 'ادامهٔ مطالعه',
        ctaHref: `${siteUrl}/chat?settings=personalize`,
        accentHex: '#38bdf8',
        badgeBg: 'rgba(56,189,248,0.14)',
        badgeBorder: 'rgba(56,189,248,0.38)',
        badgeText: '#7dd3fc',
      };
    case 'milestone':
      return {
        subject: milestoneType === 'tokens'
          ? `دستاورد تازه: ${formatCount(milestoneValue, lang)} توکن ثبت‌شده در PIMXSTUDY`
          : `دستاورد تازه: ${formatCount(milestoneValue, lang)} دقیقه در PIMXSTUDY`,
        preheader: milestoneType === 'tokens'
          ? `${formatCount(milestoneValue, lang)} توکن از سوی سرویس‌های هوش مصنوعی گزارش شد؛ آفرین!`
          : `${formatCount(milestoneValue, lang)} دقیقهٔ مطالعهٔ فعال را گذراندی؛ آفرین!`,
        badge: 'دستاورد تازه',
        title: name ? `${name} عزیز، یک قدم مهم برداشتی!` : 'یک دستاورد تازه در مطالعه',
        lead: milestoneType === 'tokens'
          ? `سرویس‌های هوش مصنوعی در مجموع ${formatCount(milestoneValue, lang)} توکن برای نشست‌های مطالعهٔ تو گزارش کرده‌اند؛ نشانه‌ای از تمرین‌ها و پرسش‌هایی که دنبال کرده‌ای. آفرین!`
          : `تو حالا ${formatCount(milestoneValue, lang)} دقیقهٔ فعال در PIMXSTUDY مطالعه کرده‌ای؛ زمانی ارزشمند که برای یادگیری و پیشرفت خودت گذاشتی. دمت گرم!`,
        detailLabel: milestoneType === 'tokens' ? 'توکن‌های گزارش‌شده' : 'زمان مطالعهٔ فعال',
        footnote: 'زمان فعال وقتی شمرده می‌شود که استودیو در صفحهٔ قابل‌مشاهده باشد و اخیراً با آن کار کرده باشی. مدیریت ایمیل‌های فعالیتی در تنظیمات حساب در دسترس است.',
        ctaLabel: 'ادامه بده؛ ریتمت عالی است',
        ctaHref: `${siteUrl}/chat?settings=personalize`,
        accentHex: '#a78bfa',
        badgeBg: 'rgba(139,92,246,0.16)',
        badgeBorder: 'rgba(167,139,250,0.42)',
        badgeText: '#c4b5fd',
      };
  }
}

function formatCount(value: number | undefined, lang: MailLanguage): string {
  const safe = Number.isFinite(value) ? Math.max(0, Math.floor(value ?? 0)) : 0;
  return new Intl.NumberFormat(lang === 'fa' ? 'fa-IR' : 'en-US').format(safe);
}

function formatDuration(seconds: number | undefined, lang: MailLanguage): string {
  const minutes = Math.floor(Math.max(0, Number.isFinite(seconds) ? seconds ?? 0 : 0) / 60);
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  if (lang === 'fa') return hours ? `${formatCount(hours, lang)} ساعت و ${formatCount(rest, lang)} دقیقه` : `${formatCount(rest, lang)} دقیقه`;
  return hours ? `${formatCount(hours, lang)}h ${formatCount(rest, lang)}m` : `${formatCount(rest, lang)} min`;
}

export function buildAccountMailHtml({
  kind,
  lang,
  details,
  siteUrl,
  username,
  summary,
}: {
  kind: AccountMailKind;
  lang: MailLanguage;
  details?: string;
  siteUrl: string;
  username?: string;
  summary?: AccountMailSummary;
}): { subject: string; text: string; html: string } {
  const copy = buildCopy(kind, lang, siteUrl, username, summary);
  const coded = kind === 'register' || kind === 'reset';
  const dir = lang === 'fa' ? 'rtl' : 'ltr';
  const align = lang === 'fa' ? 'right' : 'left';
  const fontStack =
    lang === 'fa'
      ? "Vazirmatn, 'PIMX Vazirmatn', Tahoma, 'Segoe UI', Arial, sans-serif"
      : "'Plus Jakarta Sans', 'Segoe UI', -apple-system, BlinkMacSystemFont, Roboto, Arial, sans-serif";
  const safeDetails = details ? escapeHtml(details) : '';
  const summaryMode = kind === 'weekly_digest' || kind === 'milestone';
  const activityLabel = lang === 'fa' ? 'زمان مطالعهٔ فعال' : 'Active study time';
  const tokenLabel = lang === 'fa' ? 'توکن ثبت‌شده' : 'Reported tokens';
  const requestLabel = lang === 'fa' ? 'درخواست‌های مطالعه' : 'Study requests';
  const milestoneType = summary?.milestoneType === 'tokens' ? 'tokens' : 'minutes';
  const milestoneValue = Math.max(1, Math.floor(summary?.milestoneValue || (milestoneType === 'tokens' ? summary?.tokens : summary?.milestoneMinutes) || 100));
  const cards = [
        { label: activityLabel, value: formatDuration(summary?.activeSeconds ?? (kind === 'milestone' && milestoneType === 'minutes' ? milestoneValue * 60 : undefined), lang), accent: '#38bdf8' },
        { label: tokenLabel, value: formatCount(summary?.tokens ?? (kind === 'milestone' && milestoneType === 'tokens' ? milestoneValue : undefined), lang), accent: '#a78bfa' },
        { label: requestLabel, value: formatCount(summary?.requests, lang), accent: '#34d399' },
      ];
  const summaryHtml = summaryMode ? `<table role="presentation" cellpadding="0" cellspacing="0" border="0" width="100%" style="margin:0 0 24px 0;border-collapse:separate;border-spacing:6px 0;"><tr>${cards.map((card) => `<td width="${Math.floor(100 / cards.length)}%" valign="top" style="padding:15px 12px;border:1px solid #303047;border-radius:16px;background-color:#171723;background-image:linear-gradient(145deg,#1d1b31,#12121b);"><div style="font-size:10px;line-height:1.5;color:#a6a6bc;">${escapeHtml(card.label)}</div><div class="pimx-stat" style="margin-top:8px;font-size:${cards.length === 1 ? '28px' : '20px'};line-height:1.3;font-weight:800;color:${card.accent};letter-spacing:-0.03em;">${escapeHtml(card.value)}</div></td>`).join('')}</tr></table>${summary?.periodLabel && kind === 'weekly_digest' ? `<div style="margin:-10px 0 22px;font-size:11px;color:#88889e;">${lang === 'fa' ? 'بازهٔ گزارش:' : 'Report period:'} ${escapeHtml(summary.periodLabel)}</div>` : ''}${summary?.unmeasuredRequests && kind === 'weekly_digest' ? `<div style="margin:-10px 0 22px;font-size:11px;line-height:1.7;color:#a4a4b7;">${lang === 'fa' ? `${formatCount(summary.unmeasuredRequests, lang)} درخواست از سوی سرویس، آمار توکن نداشت؛ در جمع بالا تخمین زده نشده.` : `${formatCount(summary.unmeasuredRequests, lang)} requests had no token report from the provider and were not estimated.`}</div>` : ''}` : '';
  const preferencesHref = `${siteUrl}/chat?settings=personalize`;

  const textLines = [
    copy.title,
    '',
    copy.lead,
    ...(summaryMode ? [
      '',
      ...(kind === 'weekly_digest' && summary?.periodLabel ? [`${lang === 'fa' ? 'بازهٔ گزارش' : 'Report period'}: ${summary.periodLabel}`] : []),
      ...(kind === 'milestone' ? [`${milestoneType === 'tokens' ? tokenLabel : activityLabel}: ${formatCount(milestoneValue, lang)}`] : []),
      `${activityLabel}: ${formatDuration(summary?.activeSeconds ?? (kind === 'milestone' && milestoneType === 'minutes' ? milestoneValue * 60 : undefined), lang)}`,
      ...(kind === 'weekly_digest' || kind === 'milestone' ? [`${tokenLabel}: ${formatCount(summary?.tokens ?? (kind === 'milestone' && milestoneType === 'tokens' ? milestoneValue : undefined), lang)}`, `${requestLabel}: ${formatCount(summary?.requests, lang)}`] : []),
      ...(summary?.unmeasuredRequests && kind === 'weekly_digest' ? [`${formatCount(summary.unmeasuredRequests, lang)} ${lang === 'fa' ? 'درخواست بدون گزارش توکن' : 'requests without reported token counts'}`] : []),
    ] : []),
    ...(details ? ['', details] : []),
    '',
    copy.footnote,
    ...(copy.ctaHref ? ['', `${copy.ctaLabel}: ${copy.ctaHref}`] : []),
    ...(summaryMode ? ['', `${lang === 'fa' ? 'مدیریت ایمیل‌های فعالیتی' : 'Manage activity emails'}: ${preferencesHref}`] : []),
    '',
    lang === 'fa'
      ? 'PIMXSTUDY — استودیو هوشمند ریاضی گسسته و فیزیک ۱'
      : 'PIMXSTUDY — Living Academic AI Studio',
  ];

  const logoSrc = `${siteUrl.replace(/\/+$/, '')}/pwa-192x192.png`;
  const otpDigits = coded && /^\d{6}$/.test(safeDetails) ? safeDetails.split('') : null;

  const html = `<!doctype html>
<html lang="${lang}" dir="${dir}">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <meta name="color-scheme" content="dark light" />
  <meta name="supported-color-schemes" content="dark light" />
  <title>${escapeHtml(copy.subject)}</title>
  ${lang === 'fa' ? '<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Vazirmatn:wght@400;500;600;700;800&display=swap" />' : ''}
  <style>
    @keyframes pimxShimmer {
      0% { background-position: 0% 50%; }
      100% { background-position: 300% 50%; }
    }
    @keyframes pimxFadeUp {
      0% { opacity: 0; transform: translateY(10px); }
      100% { opacity: 1; transform: translateY(0); }
    }
    @keyframes pimxPulseDot {
      0%, 100% { opacity: 1; transform: scale(1); box-shadow: 0 0 0 0 rgba(56,189,248,0.42); }
      50% { opacity: 0.55; transform: scale(1.55); box-shadow: 0 0 0 6px rgba(56,189,248,0); }
    }
    @keyframes pimxCodeGlow {
      0%, 100% { box-shadow: 0 0 0 1px rgba(129,140,248,0.34), 0 10px 30px rgba(99,102,241,0.18); }
      50% { box-shadow: 0 0 0 1px rgba(168,85,247,0.56), 0 14px 36px rgba(168,85,247,0.30); }
    }
    @keyframes pimxStatGlow {
      0%, 100% { text-shadow: 0 0 0 rgba(99,102,241,0); transform: translateY(0); }
      50% { text-shadow: 0 0 22px rgba(99,102,241,0.58); transform: translateY(-3px); }
    }
    @keyframes pimxCtaGlow {
      0%, 100% { box-shadow: 0 8px 22px rgba(99,102,241,0.24); }
      50% { box-shadow: 0 10px 34px rgba(139,92,246,0.62); }
    }
    ${lang === 'fa' ? `@font-face { font-family:'PIMX Vazirmatn'; src:url('${escapeHtml(`${siteUrl.replace(/\/+$/, '')}/fonts/vazirmatn-arabic.woff2`)}') format('woff2'); font-style:normal; font-weight:100 900; font-display:swap; }
    @font-face { font-family:'PIMX Vazirmatn'; src:url('${escapeHtml(`${siteUrl.replace(/\/+$/, '')}/fonts/vazirmatn-latin.woff2`)}') format('woff2'); font-style:normal; font-weight:100 900; font-display:swap; unicode-range:U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+2000-206F,U+20AC,U+2122,U+2191,U+2193,U+2212,U+2215,U+FEFF,U+FFFD; }` : ''}
    .pimx-shimmer-bar {
      background: linear-gradient(90deg, #6366f1, #8b5cf6, #38bdf8, #6366f1);
      background-size: 300% 100%;
      animation: pimxShimmer 2.8s linear infinite;
    }
    .pimx-card-enter {
      animation: pimxFadeUp 0.55s cubic-bezier(0.22, 1, 0.36, 1) both;
    }
    .pimx-pulse-dot {
      animation: pimxPulseDot 2.2s ease-in-out infinite;
    }
    .pimx-otp-box {
      animation: pimxCodeGlow 4s ease-in-out infinite;
    }
    .pimx-stat { animation: pimxStatGlow 2.6s ease-in-out infinite; }
    .pimx-cta { animation: pimxCtaGlow 2.4s ease-in-out infinite; }
    @media only screen and (max-width: 600px) {
      .pimx-outer { padding: 16px 10px !important; }
      .pimx-inner { padding: 24px 18px !important; }
      .pimx-digit { width: 38px !important; height: 46px !important; font-size: 22px !important; }
      .pimx-code { font-size: 26px !important; letter-spacing: 5px !important; }
    }
    @media (prefers-reduced-motion: reduce) {
      .pimx-shimmer-bar, .pimx-card-enter, .pimx-pulse-dot, .pimx-otp-box, .pimx-stat, .pimx-cta {
        animation: none !important;
      }
    }
  </style>
</head>
<body style="margin:0;padding:0;background-color:#07070c;color:#f4f4f5;font-family:${fontStack};-webkit-font-smoothing:antialiased;">
  <div style="display:none;max-height:0;overflow:hidden;opacity:0;mso-hide:all;">
    ${escapeHtml(copy.preheader)}
  </div>
  <table role="presentation" cellpadding="0" cellspacing="0" border="0" width="100%" style="background-color:#07070c;background-image:radial-gradient(circle at 50% 0%, rgba(99,102,241,0.20), rgba(7,7,12,0) 60%);">
    <tr>
      <td align="center" class="pimx-outer" style="padding:38px 16px;">
        <table role="presentation" cellpadding="0" cellspacing="0" border="0" width="100%" class="pimx-card-enter" style="max-width:560px;background-color:#111118;border:1px solid #2b2b3d;border-radius:24px;overflow:hidden;box-shadow:0 28px 72px rgba(0,0,0,0.7);">
          <!-- Animated Top Gradient Accent Bar -->
          <tr>
            <td style="height:4px;line-height:4px;font-size:1px;background-color:#6366f1;background-image:linear-gradient(90deg,#6366f1,#8b5cf6,#38bdf8);">&nbsp;</td>
          </tr>

          <!-- Header Brand Strip with Real PIMXSTUDY Logo & Spaced Pill Badge -->
          <tr>
            <td style="padding:20px 28px;border-bottom:1px solid #1f1f2d;background-color:#14141e;">
              <table role="presentation" cellpadding="0" cellspacing="0" border="0" width="100%">
                <tr>
                  <td dir="ltr" align="left" style="vertical-align:middle;">
                    <img src="${escapeHtml(logoSrc)}" alt="PIMXSTUDY" width="34" height="34" style="display:inline-block;vertical-align:middle;width:34px;height:34px;border-radius:999px;border:1px solid rgba(129,140,248,0.48);background-color:#1c1c28;object-fit:cover;" />
                    <span style="display:inline-block;vertical-align:middle;margin-left:10px;font-size:15px;font-weight:800;letter-spacing:0.12em;color:#fafafa;font-family:'Segoe UI',Arial,sans-serif;">PIMX<span style="color:#818cf8;">STUDY</span></span>
                  </td>
                  <td align="${lang === 'fa' ? 'left' : 'right'}" style="vertical-align:middle;">
                    <span style="display:inline-block;padding:5px 12px;border-radius:999px;background-color:${copy.badgeBg};border:1px solid ${copy.badgeBorder};color:${copy.badgeText};font-family:${fontStack};font-size:11px;font-weight:700;letter-spacing:0.04em;white-space:nowrap;">
                      <span class="pimx-pulse-dot" style="display:inline-block;width:7px;height:7px;border-radius:999px;background-color:${copy.accentHex};vertical-align:middle;"></span><span style="display:inline-block;width:7px;font-size:1px;line-height:1px;">&nbsp;</span><span style="vertical-align:middle;">${escapeHtml(copy.badge)}</span>
                    </span>
                  </td>
                </tr>
              </table>
            </td>
          </tr>

          <!-- Main Body -->
          <tr>
            <td class="pimx-inner" dir="${dir}" align="${align}" style="padding:32px 28px;text-align:${align};font-family:${fontStack};">
              <h1 style="margin:0 0 12px 0;font-family:${fontStack};font-size:21px;line-height:1.45;font-weight:800;color:#fafafa;">
                ${escapeHtml(copy.title)}
              </h1>
              <p style="margin:0 0 24px 0;font-family:${fontStack};font-size:14px;line-height:1.9;color:#c8c8d6;">
                ${escapeHtml(copy.lead)}
              </p>

              ${summaryHtml}

              ${
                safeDetails
                  ? `<table role="presentation" cellpadding="0" cellspacing="0" border="0" width="100%" style="margin:0 0 24px 0;">
                <tr>
                  <td class="pimx-otp-box" align="center" style="background-color:#171723;background-image:linear-gradient(180deg,#1c1c2c,#13131d);border:1px solid #35354f;border-radius:18px;padding:22px 16px;">
                    ${
                      copy.detailLabel
                        ? `<div style="margin:0 0 14px 0;font-family:${fontStack};font-size:10px;font-weight:700;letter-spacing:0.14em;color:${copy.badgeText};text-transform:uppercase;">${escapeHtml(copy.detailLabel)}</div>`
                        : ''
                    }
                    ${
                      otpDigits
                        ? `<table role="presentation" cellpadding="0" cellspacing="0" border="0" align="center" dir="ltr" style="margin:0 auto;">
                      <tr>
                        ${otpDigits
                          .map(
                            (d, idx) =>
                              `<td style="padding:0 ${idx < otpDigits.length - 1 ? '4px' : '0'};">
                                <div class="pimx-digit" style="width:44px;height:54px;line-height:54px;text-align:center;border-radius:12px;background-color:#0e0e16;border:1px solid rgba(129,140,248,0.38);font-family:ui-monospace,'SFMono-Regular',Menlo,Consolas,monospace;font-size:26px;font-weight:800;color:#ffffff;">${d}</div>
                              </td>`,
                          )
                          .join('')}
                      </tr>
                    </table>
                    <div dir="ltr" style="margin-top:10px;font-family:ui-monospace,'SFMono-Regular',Menlo,Consolas,monospace;font-size:11px;letter-spacing:3px;color:#9393a8;user-select:all;-webkit-user-select:all;">
                      ${safeDetails}
                    </div>`
                        : `<div dir="ltr" class="pimx-code" style="font-family:ui-monospace,'SFMono-Regular',Menlo,Consolas,monospace;font-size:15px;font-weight:800;line-height:1.35;letter-spacing:0.4px;color:#ffffff;user-select:all;-webkit-user-select:all;">
                      ${safeDetails}
                    </div>`
                    }
                  </td>
                </tr>
              </table>`
                  : ''
              }

              ${
                copy.ctaHref && copy.ctaLabel
                  ? `<table role="presentation" cellpadding="0" cellspacing="0" border="0" width="100%" style="margin:4px 0 24px 0;">
                <tr>
                  <td align="center">
                    <a class="pimx-cta" href="${escapeHtml(copy.ctaHref)}" target="_blank" rel="noopener noreferrer" style="display:inline-block;padding:13px 28px;border-radius:999px;background-color:#6366f1;background-image:linear-gradient(135deg,#6366f1,#8b5cf6);color:#ffffff;font-family:${fontStack};font-size:13px;font-weight:700;text-decoration:none;box-shadow:0 8px 24px rgba(99,102,241,0.35);">
                      ${escapeHtml(copy.ctaLabel)}
                    </a>
                  </td>
                </tr>
              </table>`
                  : ''
              }

              <table role="presentation" cellpadding="0" cellspacing="0" border="0" width="100%" style="border-top:1px solid #22222f;">
                <tr>
                  <td style="padding-top:18px;font-family:${fontStack};font-size:12px;line-height:1.8;color:#9393a3;">
                    ${escapeHtml(copy.footnote)}
                  </td>
                </tr>
              </table>
            </td>
          </tr>

          <!-- Footer -->
          <tr>
            <td dir="${dir}" align="${align}" style="padding:18px 28px;background-color:#0d0d12;border-top:1px solid #1c1c26;text-align:${align};font-family:${fontStack};">
              <table role="presentation" cellpadding="0" cellspacing="0" border="0" width="100%">
                <tr>
                  <td style="font-family:${fontStack};font-size:11px;line-height:1.7;color:#78788a;">
                    ${
                      lang === 'fa'
                        ? 'PIMXSTUDY · دستیار هوشمند ریاضی گسسته و فیزیک ۱ دانشگاهی'
                        : 'PIMXSTUDY · Living Academic AI Studio for Discrete Math & Physics 1'
                    }
                  </td>
                  <td dir="ltr" align="${lang === 'fa' ? 'left' : 'right'}" style="font-size:11px;color:#78788a;font-family:ui-monospace,Consolas,monospace;">
                    BYOK · Local Privacy
                  </td>
                </tr>
                <tr>
                  <td colspan="2" align="center" style="padding-top:10px;font-size:10px;color:#77778a;">
                    ${lang === 'fa' ? 'نوشته شده توسط ' : 'Written by '}<a href="${escapeHtml(siteUrl)}" target="_blank" rel="noopener noreferrer" style="color:#a5b4fc;text-decoration:underline;font-weight:700;">PIMX</a>
                  </td>
                </tr>
              </table>
            </td>
          </tr>
          ${summaryMode ? `<tr><td align="center" style="padding:0 24px 20px;font-size:11px;line-height:1.8;color:#828296;"><a href="${escapeHtml(preferencesHref)}" style="color:#a5b4fc;text-decoration:underline;">${lang === 'fa' ? 'مدیریت یا خاموش‌کردن ایمیل‌های فعالیتی' : 'Manage or turn off activity emails'}</a></td></tr>` : ''}
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;

  return {
    subject: copy.subject,
    text: textLines.join('\n'),
    html,
  };
}
