import { Buffer } from 'node:buffer';
import { connect } from 'cloudflare:sockets';
import {
  buildAccountMailHtml,
  normalizeSiteUrl,
  type AccountMailKind,
  type AccountMailOptions,
  type MailLanguage,
} from '../../lib/account-mail-templates';
import type { Env } from './cf';

export type { AccountMailKind, AccountMailOptions, MailLanguage };
export type MailProvider = 'smtp' | 'resend' | 'none';

function firstNonEmpty(...values: Array<string | undefined>): string {
  for (const value of values) {
    if (typeof value === 'string' && value.trim()) return value.trim();
  }
  return '';
}

function toBase64Utf8(input: string): string {
  return Buffer.from(input, 'utf8').toString('base64');
}

function wrapBase64(b64: string, width = 76): string {
  const lines: string[] = [];
  for (let i = 0; i < b64.length; i += width) {
    lines.push(b64.slice(i, i + width));
  }
  return lines.join('\r\n');
}

function encodeMimeHeader(value: string): string {
  if (/^[\x20-\x7e]*$/.test(value)) return value;
  return `=?UTF-8?B?${toBase64Utf8(value)}?=`;
}

function sanitizeHeaderValue(value: string): string {
  return value.replace(/[\r\n]+/g, ' ').trim();
}

export function dotStuffSmtpPayload(payload: string): string {
  return payload.replace(/(^|\r\n)\./g, '$1..');
}

export function resolveSmtpConfig(env: Env): {
  user: string;
  pass: string;
  host: string;
  port: number;
} {
  const user = firstNonEmpty(
    env.DARSAI_SMTP_USER,
    env.SMTP_USER,
    env.GMAIL_USER,
    env.MAIL_USER,
  );
  const rawPass = firstNonEmpty(
    env.DARSAI_SMTP_APP_PASSWORD,
    env.SMTP_APP_PASSWORD,
    env.SMTP_PASS,
    env.SMTP_PASSWORD,
    env.GMAIL_APP_PASSWORD,
    env.MAIL_PASS,
  );
  const pass = rawPass.replace(/\s+/g, '');
  const host = firstNonEmpty(env.DARSAI_SMTP_HOST, env.SMTP_HOST) || 'smtp.gmail.com';
  const port = Number(firstNonEmpty(env.DARSAI_SMTP_PORT, env.SMTP_PORT) || 465);
  return { user, pass, host, port: Number.isFinite(port) && port > 0 ? port : 465 };
}

export function resolveResendConfig(env: Env): { apiKey: string; fromEmail: string } {
  const apiKey = firstNonEmpty(env.RESEND_API_KEY);
  const fromEmail =
    firstNonEmpty(
      env.RESEND_FROM,
      env.DARSAI_SMTP_FROM_EMAIL,
      env.DARSAI_SMTP_USER,
      env.SMTP_USER,
      env.GMAIL_USER,
    ) || 'onboarding@resend.dev';
  return { apiKey, fromEmail };
}

export function getMailProvider(env: Env): MailProvider {
  const smtp = resolveSmtpConfig(env);
  if (smtp.user && smtp.pass) return 'smtp';
  const resend = resolveResendConfig(env);
  if (resend.apiKey) return 'resend';
  return 'none';
}

export function isSmtpConfigured(env: Env): boolean {
  return getMailProvider(env) !== 'none';
}

class SmtpClient {
  private reader: ReadableStreamDefaultReader<Uint8Array>;
  private writer: WritableStreamDefaultWriter<Uint8Array>;
  private decoder = new TextDecoder();
  private encoder = new TextEncoder();
  private buffer = '';

  constructor(private socket: ReturnType<typeof connect>) {
    this.reader = socket.readable.getReader();
    this.writer = socket.writable.getWriter();
  }

  async readResponse(): Promise<{ code: number; message: string }> {
    const lines: string[] = [];
    while (true) {
      let newlineIdx = this.buffer.indexOf('\n');
      while (newlineIdx === -1) {
        const { value, done } = await this.reader.read();
        if (done) throw new Error('SMTP connection closed unexpectedly');
        this.buffer += this.decoder.decode(value, { stream: true });
        newlineIdx = this.buffer.indexOf('\n');
      }
      const line = this.buffer.slice(0, newlineIdx).replace(/\r$/, '');
      this.buffer = this.buffer.slice(newlineIdx + 1);
      lines.push(line);
      if (line.length >= 4 && line[3] === ' ') {
        return { code: Number(line.slice(0, 3)), message: lines.join('\n') };
      }
      if (line.length === 3) {
        return { code: Number(line), message: lines.join('\n') };
      }
    }
  }

  async command(cmd: string, expectCode: number): Promise<{ code: number; message: string }> {
    await this.writer.write(this.encoder.encode(`${cmd}\r\n`));
    const res = await this.readResponse();
    if (res.code !== expectCode) {
      throw new Error(`SMTP expected ${expectCode}, got ${res.code}: ${res.message}`);
    }
    return res;
  }

  async sendData(payload: string): Promise<void> {
    const stuffed = dotStuffSmtpPayload(payload);
    await this.writer.write(this.encoder.encode(`${stuffed}\r\n.\r\n`));
    const res = await this.readResponse();
    if (res.code !== 250) {
      throw new Error(`SMTP DATA rejected (${res.code}): ${res.message}`);
    }
  }

  detach(): void {
    try {
      this.reader.releaseLock();
    } catch {
      // ignore
    }
    try {
      this.writer.releaseLock();
    } catch {
      // ignore
    }
  }

  async close(): Promise<void> {
    try {
      await this.writer.write(this.encoder.encode('QUIT\r\n'));
    } catch {
      // ignore close errors
    }
    try {
      this.reader.releaseLock();
      this.writer.releaseLock();
      await this.socket.close();
    } catch {
      // ignore
    }
  }
}

async function sendViaResend(
  apiKey: string,
  fromName: string,
  fromEmail: string,
  to: string,
  replyTo: string,
  subject: string,
  text: string,
  html: string,
): Promise<void> {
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
}

export async function sendAccountMailCF(
  env: Env,
  to: string,
  kind: AccountMailKind,
  details?: string,
  options?: AccountMailOptions,
): Promise<void> {
  const provider = getMailProvider(env);
  if (provider === 'none') throw new Error('SMTP is not configured');

  const lang: MailLanguage = options?.language === 'en' ? 'en' : 'fa';
  const siteUrl = normalizeSiteUrl(options?.siteUrl, env.SITE_URL);
  const fromName = sanitizeHeaderValue(env.DARSAI_SMTP_FROM_NAME || 'PIMXSTUDY');
  const replyTo = sanitizeHeaderValue(env.DARSAI_REPLY_TO || env.CONTACT_EMAIL || '');
  const cleanTo = sanitizeHeaderValue(to);

  const { subject, text, html } = buildAccountMailHtml({
    kind,
    lang,
    details,
    siteUrl,
    username: options?.username,
    summary: options?.summary,
  });

  if (provider === 'resend') {
    const { apiKey, fromEmail } = resolveResendConfig(env);
    await sendViaResend(apiKey, fromName, sanitizeHeaderValue(fromEmail), cleanTo, replyTo, subject, text, html);
    return;
  }

  const { user, pass, host, port } = resolveSmtpConfig(env);
  let ehloHost = 'pimxstudy.pages.dev';
  try {
    ehloHost = new URL(siteUrl).hostname || ehloHost;
  } catch {
    // keep default
  }

  const boundary = `pimx-${crypto.randomUUID().replaceAll('-', '')}`;
  const messageHeaders = [
    `Date: ${new Date().toUTCString()}`,
    `Message-ID: <${crypto.randomUUID()}@${ehloHost}>`,
    `From: ${encodeMimeHeader(fromName)} <${user}>`,
    `To: <${cleanTo}>`,
    ...(replyTo ? [`Reply-To: <${replyTo}>`] : []),
    `Subject: ${encodeMimeHeader(subject)}`,
    'MIME-Version: 1.0',
    `Content-Type: multipart/alternative; boundary="${boundary}"`,
  ];

  const mimeBody = [
    ...messageHeaders,
    '',
    `--${boundary}`,
    'Content-Type: text/plain; charset="UTF-8"',
    'Content-Transfer-Encoding: base64',
    '',
    wrapBase64(toBase64Utf8(text)),
    '',
    `--${boundary}`,
    'Content-Type: text/html; charset="UTF-8"',
    'Content-Transfer-Encoding: base64',
    '',
    wrapBase64(toBase64Utf8(html)),
    '',
    `--${boundary}--`,
  ].join('\r\n');

  const run = async () => {
    const useImplicitTls = port === 465;
    let socket = connect(
      { hostname: host, port },
      { secureTransport: useImplicitTls ? 'on' : 'starttls' },
    );
    let smtp = new SmtpClient(socket);
    try {
      const greeting = await smtp.readResponse();
      if (greeting.code !== 220) {
        throw new Error(`SMTP greeting failed (${greeting.code}): ${greeting.message}`);
      }
      await smtp.command(`EHLO ${ehloHost}`, 250);
      if (!useImplicitTls) {
        await smtp.command('STARTTLS', 220);
        smtp.detach();
        socket = socket.startTls();
        smtp = new SmtpClient(socket);
        await smtp.command(`EHLO ${ehloHost}`, 250);
      }
      await smtp.command('AUTH LOGIN', 334);
      await smtp.command(toBase64Utf8(user), 334);
      await smtp.command(toBase64Utf8(pass), 235);
      await smtp.command(`MAIL FROM:<${user}>`, 250);
      await smtp.command(`RCPT TO:<${cleanTo}>`, 250);
      await smtp.command('DATA', 354);
      await smtp.sendData(mimeBody);
    } finally {
      await smtp.close();
    }
  };

  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    await Promise.race([
      run(),
      new Promise<never>((_, reject) => {
        timer = setTimeout(() => reject(new Error('SMTP timeout')), 15_000);
      }),
    ]);
  } finally {
    if (timer) clearTimeout(timer);
  }
}
