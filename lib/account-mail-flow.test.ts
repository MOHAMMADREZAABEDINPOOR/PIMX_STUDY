import assert from 'node:assert/strict';
import { randomBytes } from 'node:crypto';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import nodemailer from 'nodemailer';
import { NextRequest } from 'next/server';
import { GET, POST } from '../app/api/account/[action]/route';

test('registration, reset and device and region alerts deliver through the local mail transport', async (t) => {
  process.env.DARSAI_DB_PATH = join(mkdtempSync(join(tmpdir(), 'pimx-mail-flow-')), 'test.sqlite');
  process.env.DARSAI_ACCOUNT_KEY = randomBytes(32).toString('hex');
  process.env.DARSAI_SMTP_USER = 'study@example.test';
  process.env.DARSAI_SMTP_APP_PASSWORD = 'test-only';
  process.env.DARSAI_TRUSTED_REGION_HEADER = 'x-test-region';
  const transport = nodemailer.createTransport({ jsonTransport: true });
  const inbox: Array<{ to: Array<{ address: string }>; subject: string; text: string; html: string }> = [];
  let rejectDelivery = false;
  t.mock.method(nodemailer, 'createTransport', () => ({
    async sendMail(message: Parameters<typeof transport.sendMail>[0]) {
      if (rejectDelivery) throw new Error('Local test delivery failed');
      const result = await transport.sendMail(message);
      inbox.push(JSON.parse(result.message));
      return result;
    },
  }));

  const origin = 'http://localhost:3000';
  const email = 'student@example.test';
  const password = 'example-initial-password';
  const replacement = 'example-replaced-password';
  const request = (action: string, data?: object, cookies = '', region = 'IR') => {
    const req = new NextRequest(`${origin}/api/account/${action}`, {
      method: data ? 'POST' : 'GET',
      headers: { origin, 'content-type': 'application/json', cookie: cookies, 'user-agent': 'Firefox/142', 'x-test-region': region },
      body: data && JSON.stringify(data),
    });
    return (data ? POST : GET)(req, { params: Promise.resolve({ action }) });
  };
  const sentCode = (subject: string) => {
    const mail = inbox.at(-1)!;
    assert.match(mail.subject, new RegExp(subject));
    assert.equal(mail.to[0].address, email);
    const code = mail.text.match(/^\d{6}$/m)?.[0];
    assert.ok(code);
    assert.ok(mail.html.includes(code));
    return code;
  };
  const cookies = (response: Response) => response.headers.getSetCookie().map(value => value.split(';')[0]).join('; ');

  rejectDelivery = true;
  const failed = await request('send-code', { email, purpose: 'register' });
  assert.equal(failed.status, 503);
  assert.match((await failed.json()).error, /ارسال ایمیل انجام نشد/);
  rejectDelivery = false;
  assert.equal((await request('send-code', { email, purpose: 'register' })).status, 200);
  const registration = sentCode('کد تأیید ایمیل');
  const wrongCode = registration === '000000' ? '111111' : '000000';
  assert.equal((await request('register', { email, password, code: wrongCode })).status, 400);
  const regResponse = await request('register', { email, password, code: registration });
  assert.equal(regResponse.status, 200);
  assert.equal((await regResponse.json()).noticeSent, true);
  assert.match(inbox.at(-1)!.subject, /خوش آمدی/);
  assert.equal((await request('register', { email, password, code: registration })).status, 400);
  const login = await request('login', { email, password });
  assert.equal(login.status, 200);
  const loginBody = await login.json();
  assert.equal(loginBody.user.plan, 'free');
  assert.equal(loginBody.noticeSent, true);
  assert.match(inbox.at(-1)!.subject, /ورود به حساب کاربری شما/);
  assert.equal(inbox.length, 3);

  const newDevice = await request('login', { email, password });
  assert.equal((await newDevice.json()).noticeSent, true);
  assert.match(inbox.at(-1)!.subject, /ورود به حساب کاربری شما/);
  assert.match(inbox.at(-1)!.text, /Firefox \/ IR/);
  const changedRegion = await request('login', { email, password }, cookies(login), 'DE');
  assert.equal((await changedRegion.json()).noticeSent, true);
  assert.match(inbox.at(-1)!.text, /Firefox \/ DE/);
  const knownDevice = await request('login', { email, password }, cookies(changedRegion), 'DE');
  assert.equal((await knownDevice.json()).newDevice, false);
  assert.equal(inbox.length, 6);

  assert.equal((await request('send-code', { email, purpose: 'reset', language: 'en' })).status, 200);
  const resetCode = sentCode('Password recovery code');
  const reset = await request('reset', { email, password: replacement, code: resetCode, language: 'en' });
  assert.equal(reset.status, 200);
  assert.equal((await reset.json()).noticeSent, true);
  assert.match(inbox.at(-1)!.subject, /Your password was changed/);
  assert.equal((await request('reset', { email, password, code: resetCode })).status, 400);
  assert.equal((await request('me', undefined, cookies(knownDevice))).status, 401);
  assert.equal((await request('me', undefined, cookies(newDevice))).status, 401);
  assert.equal((await request('login', { email, password })).status, 401);
  const finalLogin = await request('login', { email, password: replacement }, cookies(knownDevice), 'DE');
  assert.equal(finalLogin.status, 200);
  assert.equal((await finalLogin.json()).noticeSent, true);
  assert.equal(inbox.length, 9);
  const logout = await request('logout', {}, cookies(finalLogin), 'DE');
  assert.equal(logout.status, 200);
  assert.equal((await logout.json()).noticeSent, true);
  assert.match(inbox.at(-1)!.subject, /خروج از حساب/);
  assert.match(inbox.at(-1)!.text, /Firefox/);
  assert.equal(inbox.length, 10);
});
