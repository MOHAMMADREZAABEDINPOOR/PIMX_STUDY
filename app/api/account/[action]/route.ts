import { NextRequest, NextResponse } from 'next/server';
import { randomUUID } from 'node:crypto';
import { accountDb, addUsage, consumeCode, findUser, hashPassword, heartbeat, idleMs, issueCode, matchesPassword, publicUser, randomToken, rate, readAppConfig, readSession, seal, startSession, transaction, validPassword, writeAppConfig } from '@/lib/account-store';
import { getAccountMailProvider, isAccountMailConfigured, sendAccountMail, type AccountMailKind, type AccountMailOptions, type MailLanguage } from '@/lib/account-mail';
import { isSameSiteJson } from '@/lib/request-guard';
import { ByteLimitError, readLimitedText } from '@/lib/http-limits';
import { proxyTarget } from '@/lib/server-proxy';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
const sessionCookie = 'pimx-session';
const deviceCookie = 'pimx-device';
const json = (body: unknown, status = 200) => NextResponse.json(body, { status, headers: { 'Cache-Control': 'private, no-store' } });
const fail = (error: string, status: number) => json({ error }, status);
const credentialsError = () => fail('ایمیل یا رمز عبور درست نیست.', 401);
const authorizationError = () => fail('برای ادامه وارد حساب شو.', 401);
const limited = () => fail('تعداد درخواست‌ها زیاد است. کمی بعد دوباره امتحان کن.', 429);
const ok = () => json({ ok: true });
const emailPattern = /^[a-z0-9.!#$%&'*+\/=?^_`{|}~-]+@[a-z0-9](?:[a-z0-9.-]*[a-z0-9])?\.[a-z]{2,63}$/i;
const session = (req: NextRequest) => readSession(req.cookies.get(sessionCookie)?.value);
const string = (value: unknown) => typeof value === 'string' ? value : '';
const text = (body: Record<string, unknown>, field: string, max: number) => string(body[field]).trim().slice(0, max);
const cookie = (req: NextRequest, maxAge: number) => ({ httpOnly: true, sameSite: 'lax' as const, secure: process.env.NODE_ENV === 'production' || (process.env.SITE_URL || req.nextUrl.origin).startsWith('https:'), path: '/', maxAge });
const headerValue = (req: NextRequest, name: string | undefined) => name ? (req.headers.get(name) ?? '').slice(0, 64) : '';

function parseDeviceDetails(ua: string): {
  deviceType: 'Desktop' | 'Mobile' | 'Tablet';
  os: string;
  browser: string;
  label: string;
} {
  const isTablet = /iPad|Tablet|PlayBook|Silk|(?:Android(?!.*Mobile))/i.test(ua);
  const isMobile = !isTablet && /iPhone|Android.*Mobile|Mobile|Windows Phone|BlackBerry/i.test(ua);
  const deviceType: 'Desktop' | 'Mobile' | 'Tablet' = isTablet ? 'Tablet' : isMobile ? 'Mobile' : 'Desktop';

  const os = /iPhone|iPad|iOS/i.test(ua)
    ? 'iOS'
    : /Android/i.test(ua)
      ? 'Android'
      : /Windows/i.test(ua)
        ? 'Windows'
        : /Macintosh|Mac OS/i.test(ua)
          ? 'macOS'
          : /CrOS/i.test(ua)
            ? 'ChromeOS'
            : /Linux/i.test(ua)
              ? 'Linux'
              : 'Unknown';

  const browser = /Edg\//i.test(ua)
    ? 'Edge'
    : /OPR\/|Opera/i.test(ua)
      ? 'Opera'
      : /Firefox|FxiOS/i.test(ua)
        ? 'Firefox'
        : /Chrome|CriOS/i.test(ua)
          ? 'Chrome'
          : /Safari/i.test(ua)
            ? 'Safari'
            : 'Unknown';

  return { deviceType, os, browser, label: `${os} · ${browser}` };
}

function adminData() {
  const db = accountDb();
  const providerRows = db
    .prepare('SELECT uid,provider_id,provider_name,input_tokens,output_tokens,reasoning_tokens,total_tokens,requests FROM usage_provider_totals ORDER BY total_tokens DESC')
    .all() as Array<{
      uid: string;
      provider_id: string;
      provider_name: string;
      input_tokens: number;
      output_tokens: number;
      reasoning_tokens: number;
      total_tokens: number;
      requests: number;
    }>;

  const byUserProviders = new Map<string, typeof providerRows>();
  for (const row of providerRows) {
    const list = byUserProviders.get(row.uid) ?? [];
    list.push(row);
    byUserProviders.set(row.uid, list);
  }

  const users = db.prepare(`SELECT u.id,u.email,u.username,u.role,u.plan,u.blocked,u.created,u.last_login,u.last_seen,u.active_seconds,
      u.device_type,u.device_os,u.device_browser,
      t.tokens,t.measured,t.unmeasured,t.input_tokens,t.output_tokens,t.reasoning_tokens,
      (SELECT d.device FROM devices d WHERE d.uid=u.id ORDER BY d.seen DESC LIMIT 1) AS device,
      (SELECT d.region FROM devices d WHERE d.uid=u.id ORDER BY d.seen DESC LIMIT 1) AS region
      FROM users u LEFT JOIN usage_totals t ON t.uid=u.id ORDER BY u.created DESC`).all() as Array<Record<string, unknown>>;

  return {
    users: users.map((u) => ({
      ...u,
      topProviders: byUserProviders.get(String(u.id)) ?? [],
    })),
    providers: db.prepare('SELECT id,uid,name,endpoint,model FROM managed ORDER BY name').all(),
    directory: db.prepare('SELECT * FROM directory ORDER BY name').all(),
    mailStatus: { configured: isAccountMailConfigured(), provider: getAccountMailProvider() },
  };
}

async function notify(email: string, kind: Extract<AccountMailKind, 'welcome' | 'login' | 'logout' | 'password'>, details?: string, options?: AccountMailOptions) {
  try { await sendAccountMail(email, kind, details, options); return true; }
  catch { return false; }
}

export async function GET(req: NextRequest, { params }: { params: Promise<{ action: string }> }) {
  try {
    const { action } = await params;
    if (action === 'directory') return json({ entries: accountDb().prepare('SELECT * FROM directory ORDER BY name').all() });
    if (action === 'public-config') {
      const stored = readAppConfig('published');
      let config: unknown = null;
      try { config = stored ? JSON.parse(stored.value) : null; } catch { config = null; }
      return json({ config, updatedAt: stored?.updated ?? 0 });
    }
    const current = session(req);
    if (!current) return authorizationError();
    if (action === 'me') return json({ user: publicUser(current.user) });
  if (action === 'activity-emails') return json({ enabled: true, language: 'fa' });
    if (action === 'managed') return json({ providers: accountDb().prepare('SELECT id,name,endpoint,model FROM managed WHERE uid=? ORDER BY name').all(current.user.id) });
    if (action === 'admin' && current.user.role === 'admin') return json(adminData());
    return fail('دسترسی به این بخش مجاز نیست.', 403);
  } catch { return fail('سرویس حساب در دسترس نیست. دوباره تلاش کن.', 503); }
}

function publicHttps(value: string) {
  try {
    const url = new URL(value);
    return url.protocol === 'https:' && !url.username && !url.password && !url.hash ? url.href : undefined;
  } catch { return undefined; }
}

export async function POST(req: NextRequest, { params }: { params: Promise<{ action: string }> }) {
  if (!isSameSiteJson(req)) return fail('مبدأ درخواست معتبر نیست.', 403);
  try {
    const { action } = await params;
    const parsed: unknown = JSON.parse(await readLimitedText(req, 16_384));
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return fail('درخواست معتبر نیست.', 400);
    const body = parsed as Record<string, unknown>;
    const lang: MailLanguage = body.language === 'en' ? 'en' : 'fa';
    const siteUrl = process.env.SITE_URL || req.nextUrl.origin;
    const email = string(body.email).trim().toLowerCase();
    const password = string(body.password);
    const code = string(body.code).replace(/[۰-۹٠-٩]/g, character => String(character.charCodeAt(0) & 15)).trim();
    const db = accountDb();

    if (['send-code', 'register', 'login', 'reset'].includes(action)) {
      if (email.length > 254 || !emailPattern.test(email)) return fail('ایمیل معتبر وارد کن.', 400);
      const ip = headerValue(req, process.env.TRUSTED_CLIENT_IP_HEADER);
      if (!rate(`auth:${action}:global`, 100, 60_000) || (ip && !rate(`auth:${action}:ip:${ip}`, 15, 60_000)) || !rate(`auth:${action}:email:${email}`, action === 'send-code' ? 4 : 10, 900_000)) return limited();
    }

    if (action === 'send-code') {
      const purpose = body.purpose === 'reset' ? 'reset' : 'register';
      if (!isAccountMailConfigured()) return fail('ارسال ایمیل پیکربندی نشده است.', 503);
      const user = findUser(email);
      // Keep the response identical for existing and unknown accounts.
      if ((purpose === 'register' && !user && email !== process.env.DARSAI_ADMIN_EMAIL?.toLowerCase()) || (purpose === 'reset' && user && !user.blocked)) {
        const issued = issueCode(email, purpose);
        if (issued) {
          try { await sendAccountMail(email, purpose, issued.code, { language: lang, siteUrl }); }
          catch { issued.clear(); return fail('ارسال ایمیل انجام نشد. بعداً دوباره تلاش کن.', 503); }
        }
      }
      return ok();
    }

    if (action === 'register' || action === 'reset') {
      if (!validPassword(password) || !/^\d{6}$/.test(code)) return fail('کد ۶ رقمی و رمز حداقل ۱۲ کاراکتری لازم است.', 400);
      if (typeof body.confirmPassword === 'string' && body.confirmPassword !== password) return fail('رمز عبور و تکرار آن یکسان نیستند.', 400);
      const rawUsername = body.username === undefined ? email.split('@')[0].slice(0, 40) : text(body, 'username', 40);
      if (action === 'register' && rawUsername.length < 2) return fail('نام کاربری حداقل ۲ کاراکتر باید باشد.', 400);
      const hash = await hashPassword(password);
      const changed = transaction(() => {
        if (!consumeCode(email, action, code)) return false;
        if (action === 'register') {
          if (email === process.env.DARSAI_ADMIN_EMAIL?.toLowerCase()) return false;
          return Boolean(db.prepare('INSERT OR IGNORE INTO users(id,email,username,password,created) VALUES(?,?,?,?,?)').run(randomUUID(), email, rawUsername, hash, Date.now()).changes);
        }
        const user = findUser(email);
        if (!user || user.blocked) return false;
        db.prepare('UPDATE users SET password=? WHERE id=?').run(hash, user.id);
        db.prepare('DELETE FROM sessions WHERE uid=?').run(user.id);
        return true;
      });
      if (!changed) return fail('کد درست نیست، منقضی شده یا قبلاً مصرف شده است.', 400);
      const updatedUser = action === 'reset' ? findUser(email) : null;
      return json({
        ok: true,
        noticeSent: action === 'reset'
          ? await notify(email, 'password', undefined, { language: lang, username: updatedUser?.username || rawUsername, siteUrl })
          : await notify(email, 'welcome', undefined, { language: lang, username: rawUsername, siteUrl }),
      });
    }

    if (action === 'login') {
      const user = findUser(email);
      if (!await matchesPassword(password, user?.password) || !user || user.blocked) return credentialsError();
      const details = parseDeviceDetails(req.headers.get('user-agent') ?? '');
      const device = details.label;
      const region = headerValue(req, process.env.DARSAI_TRUSTED_REGION_HEADER).replace(/[^a-z0-9,_ -]/gi, '');
      const existing = req.cookies.get(deviceCookie)?.value;
      const deviceId = existing && /^[a-f\d]{64}$/.test(existing) ? existing : randomToken();
      const signedIn = startSession(user, device, region, deviceId, req.cookies.get(sessionCookie)?.value);
      if (!signedIn) return credentialsError();
      db.prepare('UPDATE users SET last_seen=?,device_type=?,device_os=?,device_browser=? WHERE id=?')
        .run(Date.now(), details.deviceType, details.os, details.browser, user.id);
      const response = json({ user: publicUser(user), newDevice: signedIn.alert, noticeSent: await notify(email, 'login', [device, region || 'unknown', new Date().toISOString()].filter(Boolean).join(' / '), { language: lang, username: user.username, siteUrl }) });
      response.cookies.set(sessionCookie, signedIn.token, cookie(req, 30 * idleMs / 1000));
      response.cookies.set(deviceCookie, deviceId, cookie(req, 365 * idleMs / 1000));
      return response;
    }

    const current = session(req);
    if (action === 'logout') {
      if (current) db.prepare('DELETE FROM sessions WHERE token=?').run(current.token);
      const region = headerValue(req, process.env.DARSAI_TRUSTED_REGION_HEADER) || 'unknown';
      const details = parseDeviceDetails(req.headers.get('user-agent') ?? '');
      const noticeSent = current
        ? await notify(current.user.email, 'logout', `${details.label} / ${region} / ${new Date().toISOString()}`, { language: lang, username: current.user.username, siteUrl })
        : false;
      const response = json({ ok: true, noticeSent });
      response.cookies.set(sessionCookie, '', cookie(req, 0));
      return response;
    }
    if (!current) return authorizationError();
    const { user, token } = current;
    if (action === 'activity-emails') {
      if (typeof body.enabled !== 'boolean') return fail('وضعیت ایمیل‌ها معتبر نیست.', 400);
      return json({ ok: true, enabled: body.enabled, language: lang });
    }
    if (action === 'test-activity-email') {
      if (!rate(`mail:test:${user.id}`, 3, 900_000)) return limited();
      if (!isAccountMailConfigured()) {
        return fail('ارسال ایمیل پیکربندی نشده است. متغیرهای DARSAI_SMTP_USER و DARSAI_SMTP_APP_PASSWORD (یا RESEND_API_KEY) را روی سرور تنظیم کنید.', 503);
      }
      const details = parseDeviceDetails(req.headers.get('user-agent') ?? '');
      const sent = await notify(user.email, 'login', `${details.label} · Test Notification · ${new Date().toISOString()}`, {
        language: lang,
        username: user.username,
        siteUrl,
      });
      if (!sent) return fail('ارسال ایمیل آزمایشی با خطا مواجه شد. تنظیمات App Password جیمیل را بررسی کنید.', 502);
      return json({ ok: true, noticeSent: true });
    }
    if (action === 'heartbeat') {
      const details = parseDeviceDetails(req.headers.get('user-agent') ?? '');
      heartbeat(token, user.id, {
        device: details.label,
        deviceType: details.deviceType,
        os: details.os,
        browser: details.browser,
      });
      return ok();
    }
    if (action === 'revoke') {
      db.prepare('DELETE FROM sessions WHERE uid=? AND token<>?').run(user.id, token);
      return ok();
    }
    if (action === 'usage') {
      if (!rate(`usage:${user.id}`, 80, 60_000)) return limited();
      const id = string(body.id);
      const tokens = body.tokens;
      const validTokenCount = (v: unknown) => v === undefined || v === null || (typeof v === 'number' && Number.isSafeInteger(v) && v >= 0 && v <= 100_000_000);
      if (!/^[a-z0-9-]{8,100}$/i.test(id) || !validTokenCount(tokens) || !validTokenCount(body.inputTokens) || !validTokenCount(body.outputTokens) || !validTokenCount(body.reasoningTokens)) {
        return fail('آمار مصرف معتبر نیست.', 400);
      }
      addUsage(user.id, `client-${id}`, tokens as number | null, {
        inputTokens: body.inputTokens as number | null | undefined,
        outputTokens: body.outputTokens as number | null | undefined,
        reasoningTokens: body.reasoningTokens as number | null | undefined,
        providerId: text(body, 'providerId', 80) || undefined,
        providerName: text(body, 'providerName', 80) || undefined,
      });
      return ok();
    }
    if (action === 'password') {
      const oldPassword = string(body.currentPassword);
      if (!rate(`password:${user.id}`, 5, 900_000)) return limited();
      if (!validPassword(password)) return fail('رمز تازه باید دست‌کم ۱۲ کاراکتر باشد.', 400);
      if (typeof body.confirmPassword === 'string' && body.confirmPassword !== password) return fail('رمز عبور جدید و تکرار آن یکسان نیستند.', 400);
      if (!await matchesPassword(oldPassword, user.password)) return fail('رمز فعلی درست نیست.', 403);
      const replacement = await hashPassword(password);
      const changed = transaction(() => {
        if (!db.prepare('UPDATE users SET password=? WHERE id=? AND password=? AND blocked=0').run(replacement, user.id, user.password).changes) return false;
        db.prepare('DELETE FROM sessions WHERE uid=? AND token<>?').run(user.id, token);
        db.prepare('DELETE FROM codes WHERE email=?').run(user.email);
        return true;
      });
      return changed ? json({ ok: true, noticeSent: await notify(user.email, 'password', undefined, { language: lang, username: user.username, siteUrl }) }) : authorizationError();
    }

    if (action !== 'admin' || user.role !== 'admin') return fail('دسترسی مجاز نیست.', 403);
    const id = text(body, 'id', 80);
    const name = text(body, 'name', 100);
    switch (body.operation) {
      case 'user': {
        if (!['free', 'plus'].includes(string(body.plan)) || typeof body.blocked !== 'boolean') return fail('وضعیت حساب معتبر نیست.', 400);
        const changed = transaction(() => {
          const updated = db.prepare("UPDATE users SET plan=?,blocked=? WHERE id=? AND role<>'admin'").run(string(body.plan), Number(body.blocked), id).changes;
          if (body.blocked && updated) db.prepare('DELETE FROM sessions WHERE uid=?').run(id);
          return updated;
        });
        if (!changed) return fail('حساب قابل ویرایش نیست.', 404);
        break;
      }
      case 'revoke-user': {
        const target = db.prepare("SELECT id FROM users WHERE id=? AND role<>'admin'").get(id);
        if (!target) return fail('حساب پیدا نشد.', 404);
        db.prepare('DELETE FROM sessions WHERE uid=?').run(id);
        break;
      }
      case 'add-provider': {
        const uid = text(body, 'uid', 80);
        const endpoint = publicHttps(text(body, 'endpoint', 2048));
        const model = text(body, 'model', 160);
        const secret = string(body.secret).trim();
        if (!endpoint || !proxyTarget(endpoint).ok || !name || !model || !/^[\x21-\x7e]{1,2048}$/.test(secret)) return fail('نام، مدل، کلید و نشانی HTTPS مجاز لازم است.', 400);
        if (!db.prepare('SELECT id FROM users WHERE id=?').get(uid)) return fail('کاربر پیدا نشد.', 404);
        const providerId = randomUUID();
        db.prepare('INSERT INTO managed VALUES(?,?,?,?,?,?)').run(providerId, uid, name, endpoint, model, seal(secret, `${uid}:${providerId}`));
        break;
      }
      case 'remove-provider': db.prepare('DELETE FROM managed WHERE id=?').run(id); break;
      case 'save-entry': {
        const url = publicHttps(text(body, 'url', 2048));
        const description = text(body, 'description', 700);
        const freeModels = text(body, 'free_models', 300);
        const tokenQuota = text(body, 'token_quota', 160);
        if (!url || !name || !description) return fail('نام، توضیح و لینک رسمی HTTPS لازم است.', 400);
        if (id) db.prepare('UPDATE directory SET name=?,url=?,description=?,free_models=?,token_quota=? WHERE id=?').run(name, url, description, freeModels, tokenQuota, id);
        else db.prepare('INSERT INTO directory(id,name,url,description,free_models,token_quota) VALUES(?,?,?,?,?,?)').run(randomUUID(), name, url, description, freeModels, tokenQuota);
        break;
      }
      case 'remove-entry': db.prepare('DELETE FROM directory WHERE id=?').run(id); break;
      case 'publish-config': {
        const raw = body.config;
        if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return fail('تنظیمات انتشار معتبر نیست.', 400);
        const serialized = JSON.stringify(raw);
        if (serialized.length > 12_000) return fail('حجم تنظیمات بیش از حد مجاز است.', 413);
        writeAppConfig('published', serialized);
        break;
      }
      default: return fail('عملیات شناخته نشد.', 400);
    }
    return json(adminData());
  } catch (error) {
    if (error instanceof ByteLimitError) return fail('حجم درخواست بیش از حد مجاز است.', 413);
    if (error instanceof SyntaxError) return fail('درخواست معتبر نیست.', 400);
    return fail('انجام درخواست ممکن نشد. دوباره تلاش کن.', 503);
  }
}
