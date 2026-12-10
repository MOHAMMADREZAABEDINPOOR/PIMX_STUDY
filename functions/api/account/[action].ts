import type { Env, PagesFunction } from '../../_lib/cf';
import {
  getMailProvider,
  isSmtpConfigured,
  sendAccountMailCF,
  type AccountMailKind,
  type AccountMailOptions,
} from '../../_lib/mail';
import { ByteLimitError, readLimitedText } from '../../../lib/http-limits';
import {
  clientIp,
  proxyTarget,
  publicHttps,
  sameOriginJsonRequest,
} from '../../_lib/proxy-shared';
import {
  addUsage,
  adminData,
  consumeCode,
  findUser,
  hashPassword,
  heartbeat,
  idleMs,
  issueCode,
  matchesPassword,
  normalizeEmail,
  parseDeviceDetails,
  publicUser,
  randomUUID,
  rate,
  readSession,
  seal,
  startSession,
  validEmail,
  validPassword,
} from '../../_lib/store';

const SESSION_COOKIE = 'pimx-session';
const DEVICE_COOKIE = 'pimx-device';

const stringVal = (v: unknown) => (typeof v === 'string' ? v : '');
const textVal = (body: Record<string, unknown>, key: string, max: number) =>
  stringVal(body[key]).trim().slice(0, max);

function getCookie(request: Request, name: string): string | undefined {
  const header = request.headers.get('cookie') || '';
  for (const part of header.split(';')) {
    const eq = part.indexOf('=');
    if (eq === -1) continue;
    if (part.slice(0, eq).trim() === name) {
      return decodeURIComponent(part.slice(eq + 1).trim());
    }
  }
  return undefined;
}

function serializeCookie(
  request: Request,
  env: Env,
  name: string,
  value: string,
  maxAge: number,
): string {
  const reqOrigin = new URL(request.url).origin;
  const isSecure =
    (env.SITE_URL || reqOrigin).startsWith('https://') || reqOrigin.startsWith('https://');
  const parts = [
    `${name}=${encodeURIComponent(value)}`,
    'Path=/',
    `Max-Age=${Math.max(0, Math.floor(maxAge))}`,
    'HttpOnly',
    'SameSite=Lax',
  ];
  if (isSecure) parts.push('Secure');
  return parts.join('; ');
}

function jsonResponse(
  body: unknown,
  status = 200,
  cookies: string[] = [],
): Response {
  const headers = new Headers({
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'private, no-store',
  });
  for (const c of cookies) headers.append('Set-Cookie', c);
  return new Response(JSON.stringify(body), { status, headers });
}

const ok = (cookies: string[] = []) => jsonResponse({ ok: true }, 200, cookies);
const fail = (error: string, status: number) => jsonResponse({ error }, status);
const limited = () => fail('تعداد درخواست زیاد است. چند دقیقه صبر کن.', 429);
const authError = () => fail('نیاز به ورود دوباره است.', 401);
const credsError = () => fail('ایمیل یا رمز عبور درست نیست.', 401);
const turnstileError = () =>
  fail('لطفاً تأییدیه امنیتی کلادفلر (Turnstile) را کامل کنید.', 403);

async function verifyTurnstile(
  env: Env,
  ip: string,
  token: unknown,
  expectedAction: 'login' | 'send-code',
): Promise<boolean> {
  const secret = (env.TURNSTILE_SECRET || '').trim();
  if (!secret) return true;

  const expectedHostnames = new Set(
    (env.TURNSTILE_HOSTNAMES || '')
      .split(',')
      .map((h) => h.trim().toLowerCase())
      .filter(Boolean),
  );
  if (expectedHostnames.size === 0 && env.SITE_URL) {
    try {
      expectedHostnames.add(new URL(env.SITE_URL).hostname.toLowerCase());
    } catch {
      // ignore invalid SITE_URL
    }
  }

  if (typeof token !== 'string' || token.length === 0 || token.length > 2048 || expectedHostnames.size === 0) {
    return false;
  }

  try {
    const form = new URLSearchParams({
      secret,
      response: token,
    });
    if (ip && ip !== 'unknown') form.set('remoteip', ip);

    const res = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      signal: AbortSignal.timeout(10_000),
      body: form,
    });
    if (!res.ok) return false;
    const data = (await res.json()) as {
      success?: boolean;
      action?: string;
      hostname?: string;
    };
    const host = (data.hostname || '').toLowerCase();
    return Boolean(data.success && data.action === expectedAction && expectedHostnames.has(host));
  } catch {
    return false;
  }
}

async function notify(
  env: Env,
  email: string,
  kind: Extract<AccountMailKind, 'welcome' | 'login' | 'logout' | 'password'>,
  details?: string,
  options?: AccountMailOptions,
): Promise<boolean> {
  if (!isSmtpConfigured(env)) {
    console.warn(`[PIMXSTUDY mail] SMTP not configured; skipped ${kind} mail`);
    return false;
  }
  try {
    await sendAccountMailCF(env, email, kind, details, options);
    return true;
  } catch (err) {
    console.error(`[PIMXSTUDY mail] Failed to send ${kind} mail:`, err instanceof Error ? err.message : err);
    return false;
  }
}

export const onRequestGet: PagesFunction = async ({ request, env, params }) => {
  try {
    const action = String(params.action || '');
    if (action === 'directory') {
      const res = await env.DB.prepare('SELECT * FROM directory ORDER BY name').all();
      return jsonResponse({ entries: res.results });
    }

    const current = await readSession(env, getCookie(request, SESSION_COOKIE));
    if (!current) return authError();

    if (action === 'me') return jsonResponse({ user: publicUser(current.user) });
    if (action === 'activity-emails') {
      const row = await env.DB.prepare('SELECT enabled,language FROM activity_email_preferences WHERE uid=?')
        .bind(current.user.id).first<{ enabled: number; language: 'fa' | 'en' }>();
      return jsonResponse({ enabled: row ? Boolean(row.enabled) : true, language: row?.language || 'fa' });
    }
    if (action === 'managed') {
      const res = await env.DB.prepare(
        'SELECT id,name,endpoint,model FROM managed WHERE uid=? ORDER BY name',
      )
        .bind(current.user.id)
        .all();
      return jsonResponse({ providers: res.results });
    }
    if (action === 'admin' && current.user.role === 'admin') {
      return jsonResponse({
        ...(await adminData(env)),
        mailStatus: { configured: isSmtpConfigured(env), provider: getMailProvider(env) },
      });
    }
    return fail('دسترسی به این بخش مجاز نیست.', 403);
  } catch {
    return fail('سرویس حساب در دسترس نیست. دوباره تلاش کن.', 503);
  }
};

export const onRequestPost: PagesFunction = async ({ request, env, params }) => {
  try {
    if (!sameOriginJsonRequest(request)) {
      return fail('درخواست مجاز نیست.', 403);
    }

    const action = String(params.action || '');
    const rawText = await readLimitedText(request, 65_536);
    const body = (rawText ? JSON.parse(rawText) : {}) as Record<string, unknown>;

    const email = normalizeEmail(stringVal(body.email));
    const password = stringVal(body.password);
    const code = stringVal(body.code).replace(/[۰-۹٠-٩]/g, (c) => String(c.charCodeAt(0) & 15)).trim();
    const ip = clientIp(request);
    const lang: 'fa' | 'en' = body.language === 'en' ? 'en' : 'fa';
    const siteUrl = env.SITE_URL || new URL(request.url).origin;
    const adminEmail = (env.DARSAI_ADMIN_EMAIL || '').trim().toLowerCase();

    if (['send-code', 'register', 'reset', 'login'].includes(action)) {
      if (action === 'send-code' || action === 'login') {
        if (!validEmail(email)) return fail('نشانی ایمیل معتبر نیست.', 400);
      } else if (!validEmail(email)) {
        return fail('درخواست معتبر نیست.', 400);
      }

      const globalOk = await rate(env, `auth:${action}:global`, 100, 60_000);
      const ipOk = ip !== 'unknown' ? await rate(env, `auth:${action}:ip:${ip}`, 15, 60_000) : true;
      const emailOk = await rate(
        env,
        `auth:${action}:email:${email}`,
        action === 'send-code' ? 4 : 10,
        900_000,
      );
      if (!globalOk || !ipOk || !emailOk) return limited();
    }

    if (action === 'send-code') {
      if (!(await verifyTurnstile(env, ip, body.turnstileToken ?? body['cf-turnstile-response'], 'send-code'))) {
        return turnstileError();
      }
      const purpose = body.purpose === 'reset' ? 'reset' : 'register';
      if (!isSmtpConfigured(env)) {
        return fail('ارسال ایمیل پیکربندی نشده است.', 503);
      }
      const user = await findUser(env, email);
      if (
        (purpose === 'register' && !user && email !== adminEmail) ||
        (purpose === 'reset' && user && !user.blocked)
      ) {
        const issued = await issueCode(env, email, purpose);
        if (issued) {
          try {
            await sendAccountMailCF(env, email, purpose, issued.code, { language: lang, siteUrl });
          } catch (err) {
            const reason = err instanceof Error ? err.message : String(err);
            console.error('[PIMXSTUDY mail] send-code failed:', reason);
            await issued.clear();
            const shortReason = reason.slice(0, 120);
            return fail(`ارسال ایمیل انجام نشد (${shortReason}).`, 503);
          }
        }
      }
      return ok();
    }

    if (action === 'register' || action === 'reset') {
      if (!validPassword(password) || !/^\d{6}$/.test(code)) {
        return fail('کد ۶ رقمی و رمز حداقل ۱۲ کاراکتری لازم است.', 400);
      }
      if (typeof body.confirmPassword === 'string' && body.confirmPassword !== password) {
        return fail('رمز عبور و تکرار آن یکسان نیستند.', 400);
      }
      const rawUsername =
        body.username === undefined
          ? email.split('@')[0].slice(0, 40)
          : textVal(body, 'username', 40);
      if (action === 'register' && rawUsername.length < 2) {
        return fail('نام کاربری حداقل ۲ کاراکتر باید باشد.', 400);
      }

      const hash = await hashPassword(password);
      const consumed = await consumeCode(env, email, action, code);
      let changed = false;
      let resetUsername = '';

      if (consumed) {
        if (action === 'register') {
          if (email !== adminEmail) {
            const res = await env.DB.prepare(
              'INSERT OR IGNORE INTO users(id,email,username,password,created) VALUES(?,?,?,?,?)',
            )
              .bind(randomUUID(), email, rawUsername, hash, Date.now())
              .run();
            changed = Boolean(res.meta?.changes);
          }
        } else {
          const target = await env.DB.prepare('SELECT id,username FROM users WHERE email=? AND blocked=0')
            .bind(email)
            .first<{ id: string; username: string }>();
          if (target) {
            const res = await env.DB.prepare('UPDATE users SET password=? WHERE id=?')
              .bind(hash, target.id)
              .run();
            await env.DB.prepare('DELETE FROM sessions WHERE uid=?').bind(target.id).run();
            changed = Boolean(res.meta?.changes);
            if (target.username) resetUsername = target.username;
          }
        }
      }

      if (!changed) return fail('کد تأیید نادرست یا منقضی است.', 400);
      const kind = action === 'register' ? 'welcome' : 'password';
      const noticeSent = await notify(env, email, kind, undefined, {
        language: lang,
        siteUrl,
        username: action === 'reset' ? (resetUsername || rawUsername) : rawUsername,
      });

      if (action === 'register') {
        const createdUser = await findUser(env, email);
        if (createdUser && !createdUser.blocked) {
          const details = parseDeviceDetails(request.headers.get('user-agent') ?? '');
          const cfCountry = (request.headers.get('cf-ipcountry') || '').trim().toLowerCase();
          const region =
            cfCountry && /^[a-z]{2}$/.test(cfCountry) ? cfCountry.toUpperCase() : 'unknown';
          const existingDevice = getCookie(request, DEVICE_COOKIE);
          const deviceId =
            existingDevice && /^[0-9a-f-]{16,80}$/i.test(existingDevice)
              ? existingDevice
              : randomUUID();
          const signedIn = await startSession(
            env,
            createdUser,
            details.label,
            region,
            deviceId,
            getCookie(request, SESSION_COOKIE),
          );
          await env.DB.prepare(
            'UPDATE users SET device_type=?,device_os=?,device_browser=? WHERE id=?',
          )
            .bind(details.deviceType, details.os, details.browser, createdUser.id)
            .run();
          return jsonResponse({ ok: true, user: publicUser(createdUser), noticeSent }, 200, [
            serializeCookie(request, env, SESSION_COOKIE, signedIn.token, (30 * idleMs) / 1000),
            serializeCookie(request, env, DEVICE_COOKIE, deviceId, (365 * idleMs) / 1000),
          ]);
        }
      }

      return jsonResponse({
        ok: true,
        noticeSent,
      });
    }

    if (action === 'login') {
      if (!(await verifyTurnstile(env, ip, body.turnstileToken ?? body['cf-turnstile-response'], 'login'))) {
        return turnstileError();
      }
      const user = await findUser(env, email);
      if (!(await matchesPassword(password, user?.password)) || !user || user.blocked) {
        return credsError();
      }
      const details = parseDeviceDetails(request.headers.get('user-agent') ?? '');
      const device = details.label;
      const cfCountry = (request.headers.get('cf-ipcountry') || '').trim().toLowerCase();
      const region =
        cfCountry && /^[a-z]{2}$/.test(cfCountry) ? cfCountry.toUpperCase() : 'unknown';

      const existingDevice = getCookie(request, DEVICE_COOKIE);
      const deviceId =
        existingDevice && /^[0-9a-f-]{16,80}$/i.test(existingDevice)
          ? existingDevice
          : randomUUID();

      const signedIn = await startSession(
        env,
        user,
        device,
        region,
        deviceId,
        getCookie(request, SESSION_COOKIE),
      );
      await env.DB.prepare(
        'UPDATE users SET device_type=?,device_os=?,device_browser=? WHERE id=?',
      )
        .bind(details.deviceType, details.os, details.browser, user.id)
        .run();

      const pref = await env.DB.prepare('SELECT enabled,language FROM activity_email_preferences WHERE uid=?')
        .bind(user.id).first<{ enabled: number; language: 'fa' | 'en' }>().catch(() => null);
      const alertDetail = `${device} · ${region.toUpperCase()} · ${new Date().toISOString()}`;
      const noticeSent = !pref || pref.enabled
        ? await notify(env, user.email, 'login', alertDetail, {
            language: pref?.language || lang,
            siteUrl,
            username: user.username,
          })
        : false;

      return jsonResponse({ ok: true, user: publicUser(user), noticeSent }, 200, [
        serializeCookie(request, env, SESSION_COOKIE, signedIn.token, (30 * idleMs) / 1000),
        serializeCookie(request, env, DEVICE_COOKIE, deviceId, (365 * idleMs) / 1000),
      ]);
    }

    const current = await readSession(env, getCookie(request, SESSION_COOKIE));
    if (action === 'logout') {
      let noticeSent = false;
      if (current) {
        await env.DB.prepare('DELETE FROM sessions WHERE token=?').bind(current.token).run();
        const details = parseDeviceDetails(request.headers.get('user-agent') ?? '');
        const cfCountry = (request.headers.get('cf-ipcountry') || '').trim().toLowerCase();
        const region = cfCountry && /^[a-z]{2}$/.test(cfCountry) ? cfCountry.toUpperCase() : 'unknown';
        noticeSent = await notify(env, current.user.email, 'logout', `${details.label} · ${region} · ${new Date().toISOString()}`, {
          language: lang,
          siteUrl,
          username: current.user.username,
        });
      }
      return jsonResponse({ ok: true, noticeSent }, 200, [serializeCookie(request, env, SESSION_COOKIE, '', 0)]);
    }

    if (!current) return authError();
    const { token, user } = current;

    if (action === 'activity-emails') {
      if (typeof body.enabled !== 'boolean') return fail('وضعیت ایمیل‌ها معتبر نیست.', 400);
      const preferenceLanguage = body.language === 'en' ? 'en' : 'fa';
      await env.DB.prepare(`INSERT INTO activity_email_preferences(uid,enabled,language,updated_at) VALUES(?,?,?,?)
        ON CONFLICT(uid) DO UPDATE SET enabled=excluded.enabled,language=excluded.language,updated_at=excluded.updated_at`)
        .bind(user.id, Number(body.enabled), preferenceLanguage, Date.now()).run();
      return jsonResponse({ ok: true, enabled: body.enabled, language: preferenceLanguage });
    }

    if (action === 'test-activity-email') {
      if (!(await rate(env, `mail:test:${user.id}`, 3, 900_000))) return limited();
      if (!isSmtpConfigured(env)) {
        return fail('ارسال ایمیل پیکربندی نشده است. متغیرهای DARSAI_SMTP_USER و DARSAI_SMTP_APP_PASSWORD (یا RESEND_API_KEY) را روی سرور تنظیم کنید.', 503);
      }
      const details = parseDeviceDetails(request.headers.get('user-agent') ?? '');
      const sent = await notify(env, user.email, 'login', `${details.label} · Test Notification · ${new Date().toISOString()}`, {
        language: lang,
        siteUrl,
        username: user.username,
      });
      if (!sent) return fail('ارسال ایمیل آزمایشی با خطا مواجه شد. تنظیمات App Password جیمیل را بررسی کنید.', 502);
      return jsonResponse({ ok: true, noticeSent: true });
    }

    if (action === 'heartbeat') {
      const details = parseDeviceDetails(request.headers.get('user-agent') ?? '');
      await heartbeat(env, token, user.id, {
        device: details.label,
        deviceType: details.deviceType,
        os: details.os,
        browser: details.browser,
      });
      const pendingMilestone = await env.DB.prepare(`SELECT milestone FROM activity_milestone_sends WHERE uid=? AND state='pending' ORDER BY created_at,milestone LIMIT 1`)
        .bind(user.id).first<{ milestone: string }>();
      if (pendingMilestone && isSmtpConfigured(env)) {
        const preference = await env.DB.prepare('SELECT enabled,language FROM activity_email_preferences WHERE uid=?')
          .bind(user.id).first<{ enabled: number; language: 'fa' | 'en' }>();
        if (!preference || preference.enabled) {
          try {
            const tokenMatch = /^tokens-(\d+)$/.exec(pendingMilestone.milestone);
            const minuteMatch = /^(?:minutes-(\d+)|(\d+)-minutes)$/.exec(pendingMilestone.milestone);
            const milestoneType = tokenMatch ? 'tokens' : 'minutes';
            const milestoneValue = Number(tokenMatch?.[1] || minuteMatch?.[1] || minuteMatch?.[2] || 100);
            const totals = await env.DB.prepare(`SELECT u.active_seconds,
              COALESCE((SELECT tokens FROM usage_totals WHERE uid=u.id),0) AS tokens,
              COALESCE((SELECT SUM(requests) FROM activity_daily WHERE uid=u.id),0) AS requests
              FROM users u WHERE u.id=?`).bind(user.id)
              .first<{ active_seconds: number; tokens: number; requests: number }>();
            await sendAccountMailCF(env, user.email, 'milestone', undefined, {
              language: preference?.language || 'fa', siteUrl: env.SITE_URL, username: user.username,
              summary: {
                milestoneType,
                milestoneValue,
                milestoneMinutes: milestoneType === 'minutes' ? milestoneValue : undefined,
                activeSeconds: Number(totals?.active_seconds || 0),
                tokens: Number(totals?.tokens || 0),
                requests: Number(totals?.requests || 0),
              },
            });
            await env.DB.prepare(`UPDATE activity_milestone_sends SET state='sent',sent_at=? WHERE uid=? AND milestone=? AND state='pending'`)
              .bind(Date.now(), user.id, pendingMilestone.milestone).run();
          } catch { /* keep pending for a later heartbeat retry */ }
        }
      }
      return ok();
    }

    if (action === 'revoke') {
      await env.DB.prepare('DELETE FROM sessions WHERE uid=? AND token<>?')
        .bind(user.id, token)
        .run();
      return ok();
    }

    if (action === 'usage') {
      if (!(await rate(env, `usage:${user.id}`, 80, 60_000))) return limited();
      const id = stringVal(body.id);
      const tokens = body.tokens;
      const validCount = (v: unknown) =>
        v === undefined ||
        v === null ||
        (typeof v === 'number' && Number.isSafeInteger(v) && v >= 0 && v <= 100_000_000);
      if (
        !/^[a-z0-9-]{8,100}$/i.test(id) ||
        !validCount(tokens) ||
        !validCount(body.inputTokens) ||
        !validCount(body.outputTokens) ||
        !validCount(body.reasoningTokens)
      ) {
        return fail('آمار مصرف معتبر نیست.', 400);
      }
      await addUsage(env, user.id, `client-${id}`, tokens as number | null, {
        inputTokens: body.inputTokens as number | null | undefined,
        outputTokens: body.outputTokens as number | null | undefined,
        reasoningTokens: body.reasoningTokens as number | null | undefined,
        providerId: textVal(body, 'providerId', 80) || undefined,
        providerName: textVal(body, 'providerName', 80) || undefined,
      });
      return ok();
    }

    if (action === 'password') {
      const oldPassword = stringVal(body.currentPassword);
      if (!(await rate(env, `password:${user.id}`, 5, 900_000))) return limited();
      if (!validPassword(password)) return fail('رمز تازه باید دست‌کم ۱۲ کاراکتر باشد.', 400);
      if (typeof body.confirmPassword === 'string' && body.confirmPassword !== password) {
        return fail('رمز عبور جدید و تکرار آن یکسان نیستند.', 400);
      }
      if (!(await matchesPassword(oldPassword, user.password))) {
        return fail('رمز فعلی درست نیست.', 403);
      }
      const replacement = await hashPassword(password);
      const res = await env.DB.prepare('UPDATE users SET password=? WHERE id=? AND password=? AND blocked=0')
        .bind(replacement, user.id, user.password)
        .run();
      if (!res.meta?.changes) return authError();
      await env.DB.batch([
        env.DB.prepare('DELETE FROM sessions WHERE uid=? AND token<>?').bind(user.id, token),
        env.DB.prepare('DELETE FROM codes WHERE email=?').bind(user.email),
      ]);
      return jsonResponse({
        ok: true,
        noticeSent: await notify(env, user.email, 'password', undefined, { language: lang, username: user.username, siteUrl }),
      });
    }

    if (action !== 'admin' || user.role !== 'admin') {
      return fail('دسترسی مجاز نیست.', 403);
    }

    const id = textVal(body, 'id', 80);
    const name = textVal(body, 'name', 100);
    switch (body.operation) {
      case 'user': {
        const plan = stringVal(body.plan);
        if (!['free', 'plus'].includes(plan) || typeof body.blocked !== 'boolean') {
          return fail('وضعیت حساب معتبر نیست.', 400);
        }
        const res = await env.DB.prepare(
          "UPDATE users SET plan=?,blocked=? WHERE id=? AND role<>'admin'",
        )
          .bind(plan, Number(body.blocked), id)
          .run();
        if (!res.meta?.changes) return fail('حساب قابل ویرایش نیست.', 404);
        if (body.blocked) {
          await env.DB.prepare('DELETE FROM sessions WHERE uid=?').bind(id).run();
        }
        break;
      }
      case 'revoke-user': {
        const target = await env.DB.prepare("SELECT id FROM users WHERE id=? AND role<>'admin'")
          .bind(id)
          .first<{ id: string }>();
        if (!target) return fail('حساب پیدا نشد.', 404);
        await env.DB.prepare('DELETE FROM sessions WHERE uid=?').bind(id).run();
        break;
      }
      case 'add-provider': {
        const uid = textVal(body, 'uid', 80);
        const endpoint = publicHttps(textVal(body, 'endpoint', 2048));
        const model = textVal(body, 'model', 160);
        const secret = stringVal(body.secret).trim();
        if (
          !endpoint ||
          !proxyTarget(endpoint, env).ok ||
          !name ||
          !model ||
          !/^[\x21-\x7e]{1,2048}$/.test(secret)
        ) {
          return fail('نام، مدل، کلید و نشانی HTTPS مجاز لازم است.', 400);
        }
        const exists = await env.DB.prepare('SELECT id FROM users WHERE id=?')
          .bind(uid)
          .first<{ id: string }>();
        if (!exists) return fail('کاربر پیدا نشد.', 404);
        const providerId = randomUUID();
        await env.DB.prepare('INSERT INTO managed VALUES(?,?,?,?,?,?)')
          .bind(providerId, uid, name, endpoint, model, seal(env, secret, `${uid}:${providerId}`))
          .run();
        break;
      }
      case 'remove-provider': {
        await env.DB.prepare('DELETE FROM managed WHERE id=?').bind(id).run();
        break;
      }
      case 'save-entry': {
        const url = publicHttps(textVal(body, 'url', 2048));
        const description = textVal(body, 'description', 700);
        const freeModels = textVal(body, 'free_models', 300);
        const tokenQuota = textVal(body, 'token_quota', 160);
        if (!url || !name || !description) {
          return fail('نام، توضیح و لینک رسمی HTTPS لازم است.', 400);
        }
        if (id) {
          await env.DB.prepare(
            'UPDATE directory SET name=?,url=?,description=?,free_models=?,token_quota=? WHERE id=?',
          )
            .bind(name, url, description, freeModels, tokenQuota, id)
            .run();
        } else {
          await env.DB.prepare(
            'INSERT INTO directory(id,name,url,description,free_models,token_quota) VALUES(?,?,?,?,?,?)',
          )
            .bind(randomUUID(), name, url, description, freeModels, tokenQuota)
            .run();
        }
        break;
      }
      case 'remove-entry': {
        await env.DB.prepare('DELETE FROM directory WHERE id=?').bind(id).run();
        break;
      }
      default:
        return fail('عملیات شناخته نشد.', 400);
    }

    return jsonResponse(await adminData(env));
  } catch (error) {
    if (error instanceof ByteLimitError) {
      return fail('حجم درخواست بیش از حد مجاز است.', 413);
    }
    if (error instanceof SyntaxError) {
      return fail('درخواست معتبر نیست.', 400);
    }
    return fail('انجام درخواست ممکن نشد. دوباره تلاش کن.', 503);
  }
};
