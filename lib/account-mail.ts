import nodemailer from 'nodemailer';
import {
  buildAccountMailHtml,
  normalizeSiteUrl,
  type AccountMailKind,
  type AccountMailOptions,
  type MailLanguage,
} from './account-mail-templates';

export { buildAccountMailHtml, type AccountMailKind, type AccountMailOptions, type MailLanguage };
export type MailProvider = 'smtp' | 'resend' | 'none';

function firstEnv(...names: string[]): string {
  for (const name of names) {
    const val = process.env[name];
    if (typeof val === 'string' && val.trim()) return val.trim();
  }
  return '';
}

export function getAccountMailProvider(): MailProvider {
  const user = firstEnv('DARSAI_SMTP_USER', 'SMTP_USER', 'GMAIL_USER', 'MAIL_USER');
  const pass = firstEnv(
    'DARSAI_SMTP_APP_PASSWORD',
    'SMTP_APP_PASSWORD',
    'SMTP_PASS',
    'SMTP_PASSWORD',
    'GMAIL_APP_PASSWORD',
    'MAIL_PASS',
  ).replace(/\s+/g, '');
  if (user && pass) return 'smtp';
  if (firstEnv('RESEND_API_KEY')) return 'resend';
  return 'none';
}

export function isAccountMailConfigured(): boolean {
  return getAccountMailProvider() !== 'none';
}

export function accountMail() {
  const user = firstEnv('DARSAI_SMTP_USER', 'SMTP_USER', 'GMAIL_USER', 'MAIL_USER');
  const pass = firstEnv(
    'DARSAI_SMTP_APP_PASSWORD',
    'SMTP_APP_PASSWORD',
    'SMTP_PASS',
    'SMTP_PASSWORD',
    'GMAIL_APP_PASSWORD',
    'MAIL_PASS',
  ).replace(/\s+/g, '');
  if (!user || !pass) throw new Error('SMTP is not configured');

  const host = firstEnv('DARSAI_SMTP_HOST', 'SMTP_HOST') || 'smtp.gmail.com';
  const port = Number(firstEnv('DARSAI_SMTP_PORT', 'SMTP_PORT') || 465);

  return {
    configured: true,
    user,
    transport: nodemailer.createTransport({
      host,
      port: Number.isFinite(port) && port > 0 ? port : 465,
      secure: port === 465,
      requireTLS: true,
      auth: { user, pass },
      connectionTimeout: 10_000,
      greetingTimeout: 10_000,
      socketTimeout: 15_000,
    }),
  };
}

export async function sendAccountMail(
  to: string,
  kind: AccountMailKind,
  details?: string,
  options?: AccountMailOptions,
) {
  const provider = getAccountMailProvider();
  if (provider === 'none') throw new Error('SMTP is not configured');

  const lang: MailLanguage = options?.language === 'en' ? 'en' : 'fa';
  const siteUrl = normalizeSiteUrl(options?.siteUrl, process.env.SITE_URL);
  const fromName = (process.env.DARSAI_SMTP_FROM_NAME || 'PIMXSTUDY').trim();
  const replyTo = (process.env.DARSAI_REPLY_TO || process.env.CONTACT_EMAIL || '').trim() || undefined;

  const { subject, text, html } = buildAccountMailHtml({
    kind,
    lang,
    details,
    siteUrl,
    username: options?.username,
    summary: options?.summary,
  });

  if (provider === 'resend') {
    const apiKey = firstEnv('RESEND_API_KEY');
    const fromEmail =
      firstEnv('RESEND_FROM', 'DARSAI_SMTP_FROM_EMAIL', 'DARSAI_SMTP_USER', 'SMTP_USER', 'GMAIL_USER') ||
      'onboarding@resend.dev';
    const from = fromEmail.includes('<') ? fromEmail : `${fromName} <${fromEmail}>`;
    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      signal: AbortSignal.timeout(15_000),
      body: JSON.stringify({
        from,
        to: [to],
        ...(replyTo ? { reply_to: replyTo } : {}),
        subject,
        text,
        html,
      }),
    });
    if (!res.ok) {
      const errText = await res.text().catch(() => '');
      throw new Error(`Resend API error (${res.status}): ${errText.slice(0, 240)}`);
    }
    return;
  }

  const { user, transport } = accountMail();
  await transport.sendMail({
    from: { name: fromName, address: user },
    to,
    ...(replyTo ? { replyTo } : {}),
    subject,
    text,
    html,
  });
}
