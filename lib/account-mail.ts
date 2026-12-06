import nodemailer from 'nodemailer';
import {
  buildAccountMailHtml,
  normalizeSiteUrl,
  type AccountMailKind,
  type AccountMailOptions,
  type MailLanguage,
} from './account-mail-templates';

export { buildAccountMailHtml, type AccountMailKind, type AccountMailOptions, type MailLanguage };

export function accountMail() {
  const user = process.env.DARSAI_SMTP_USER?.trim();
  const rawPass = process.env.DARSAI_SMTP_APP_PASSWORD?.trim();
  const pass = rawPass?.replace(/\s+/g, '');
  if (!user || !pass) throw new Error('SMTP is not configured');

  const host = (process.env.DARSAI_SMTP_HOST || 'smtp.gmail.com').trim();
  const port = Number(process.env.DARSAI_SMTP_PORT || 465);

  return {
    user,
    transport: nodemailer.createTransport({
      host,
      port,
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
  const { user, transport } = accountMail();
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
  });

  await transport.sendMail({
    from: { name: fromName, address: user },
    to,
    ...(replyTo ? { replyTo } : {}),
    subject,
    text,
    html,
  });
}
