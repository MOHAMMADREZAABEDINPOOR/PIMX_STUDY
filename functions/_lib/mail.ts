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

export function isSmtpConfigured(env: Env): boolean {
  const user = (env.DARSAI_SMTP_USER || '').trim();
  const pass = (env.DARSAI_SMTP_APP_PASSWORD || '').replace(/\s+/g, '');
  return Boolean(user && pass);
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
    await this.writer.write(this.encoder.encode(`${payload}\r\n.\r\n`));
    const res = await this.readResponse();
    if (res.code !== 250) {
      throw new Error(`SMTP DATA rejected (${res.code}): ${res.message}`);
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

export async function sendAccountMailCF(
  env: Env,
  to: string,
  kind: AccountMailKind,
  details?: string,
  options?: AccountMailOptions,
): Promise<void> {
  const user = (env.DARSAI_SMTP_USER || '').trim();
  const pass = (env.DARSAI_SMTP_APP_PASSWORD || '').replace(/\s+/g, '');
  if (!user || !pass) throw new Error('SMTP is not configured');

  const host = (env.DARSAI_SMTP_HOST || 'smtp.gmail.com').trim();
  const port = Number(env.DARSAI_SMTP_PORT || 465);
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

  const boundary = `pimx-${crypto.randomUUID().replaceAll('-', '')}`;
  const messageHeaders = [
    `Date: ${new Date().toUTCString()}`,
    `Message-ID: <${crypto.randomUUID()}@${siteUrl.replace(/^https?:\/\//, '')}>`,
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
    const socket = connect({ hostname: host, port }, { secureTransport: 'on' });
    const smtp = new SmtpClient(socket);
    try {
      const greeting = await smtp.readResponse();
      if (greeting.code !== 220) {
        throw new Error(`SMTP greeting failed (${greeting.code}): ${greeting.message}`);
      }
      await smtp.command('EHLO pimxstudy.pages.dev', 250);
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
