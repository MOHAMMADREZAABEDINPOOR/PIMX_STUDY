import { Buffer } from 'node:buffer';
import {
  createCipheriv,
  createDecipheriv,
  createHash,
  createHmac,
  randomBytes,
  randomInt,
  randomUUID,
  scrypt,
  timingSafeEqual,
} from 'node:crypto';
import type { Env } from './cf';

export const idleMs = 86_400_000;
export const lifeMs = 30 * idleMs;
export const codeMs = 600_000;

export type User = {
  id: string;
  email: string;
  username: string;
  password: string;
  role: 'admin' | 'user';
  plan: 'free' | 'plus';
  blocked: number;
  active_seconds: number;
  created: number;
  last_login: number | null;
  last_seen: number;
  device_type: string;
  device_os: string;
  device_browser: string;
};

export const normalizeEmail = (value: string) => value.trim().toLowerCase();

export const validEmail = (value: string) =>
  /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value) && value.length <= 254;

export const validPassword = (value: string) =>
  value.length >= 12 && Buffer.byteLength(value, 'utf8') <= 256;

const derive = (password: string, salt: string) =>
  new Promise<Buffer>((ok, fail) =>
    scrypt(password, salt, 64, (err, key) => (err ? fail(err) : ok(key as Buffer))),
  );

export const hashPassword = async (password: string) => {
  const salt = randomBytes(16).toString('hex');
  return `${salt}:${(await derive(password, salt)).toString('hex')}`;
};

export async function matchesPassword(password: string, stored?: string) {
  const [salt, expected] = (stored || '').split(':');
  if (!salt || !expected) return false;
  const actual = await derive(password, salt);
  const target = Buffer.from(expected, 'hex');
  return actual.length === target.length && timingSafeEqual(actual, target);
}

export const digest = (value: string) =>
  createHash('sha256').update(value).digest('hex');

function appKey(env: Env): Buffer {
  const key = (env.DARSAI_ACCOUNT_KEY || '').trim();
  if (!/^[0-9a-f]{64}$/i.test(key)) {
    throw new Error('Missing or invalid DARSAI_ACCOUNT_KEY');
  }
  return Buffer.from(key, 'hex');
}

export function seal(env: Env, value: string, context: string): string {
  const iv = randomBytes(12);
  const cipher = createCipheriv('aes-256-gcm', appKey(env), iv);
  cipher.setAAD(Buffer.from(context));
  return Buffer.concat([
    iv,
    cipher.update(value, 'utf8'),
    cipher.final(),
    cipher.getAuthTag(),
  ]).toString('base64');
}

export function unseal(env: Env, value: string, context: string): string {
  const raw = Buffer.from(value, 'base64');
  if (raw.length < 29) throw new Error('Invalid encrypted payload');
  const decipher = createDecipheriv('aes-256-gcm', appKey(env), raw.subarray(0, 12));
  decipher.setAAD(Buffer.from(context));
  decipher.setAuthTag(raw.subarray(raw.length - 16));
  return Buffer.concat([
    decipher.update(raw.subarray(12, raw.length - 16)),
    decipher.final(),
  ]).toString('utf8');
}

export function parseDeviceDetails(ua: string): {
  deviceType: 'Desktop' | 'Mobile' | 'Tablet';
  os: string;
  browser: string;
  label: string;
} {
  const isTablet = /iPad|Tablet|PlayBook|Silk|(?:Android(?!.*Mobile))/i.test(ua);
  const isMobile =
    !isTablet && /iPhone|Android.*Mobile|Mobile|Windows Phone|BlackBerry/i.test(ua);
  const deviceType: 'Desktop' | 'Mobile' | 'Tablet' = isTablet
    ? 'Tablet'
    : isMobile
      ? 'Mobile'
      : 'Desktop';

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
              : 'Unknown OS';

  const browser = /Edg\//i.test(ua)
    ? 'Edge'
    : /OPR\//i.test(ua)
      ? 'Opera'
      : /SamsungBrowser/i.test(ua)
        ? 'Samsung Internet'
        : /Chrome\//i.test(ua) && !/Chromium/i.test(ua)
          ? 'Chrome'
          : /Firefox\//i.test(ua)
            ? 'Firefox'
            : /Safari\//i.test(ua) && !/Chrome/i.test(ua)
              ? 'Safari'
              : 'Browser';

  return { deviceType, os, browser, label: `${browser} on ${os}` };
}

export async function findUser(env: Env, email: string): Promise<User | undefined> {
  const row = await env.DB.prepare('SELECT * FROM users WHERE email=?')
    .bind(normalizeEmail(email))
    .first<User>();
  return row ?? undefined;
}

export function publicUser(user: User) {
  return {
    id: user.id,
    email: user.email,
    username: user.username || user.email.split('@')[0],
    role: user.role,
    plan: user.plan,
  };
}

export async function readSession(
  env: Env,
  raw: string | undefined,
): Promise<{ token: string; user: User } | undefined> {
  if (!raw || raw.length > 256) return undefined;
  const token = digest(raw);
  const now = Date.now();
  const row = await env.DB.prepare(
    'SELECT u.* FROM sessions s JOIN users u ON u.id=s.uid WHERE s.token=? AND s.seen>? AND s.created>? AND u.blocked=0',
  )
    .bind(token, now - idleMs, now - lifeMs)
    .first<User>();
  return row ? { token, user: row } : undefined;
}

export async function startSession(
  env: Env,
  user: User,
  device: string,
  region: string,
  deviceId: string,
  previous?: string,
): Promise<{ token: string; alert: boolean }> {
  const now = Date.now();
  const token = randomBytes(32).toString('base64url');
  const fingerprint = digest(deviceId);

  const before = await env.DB.prepare('SELECT region FROM devices WHERE uid=? AND fingerprint=?')
    .bind(user.id, fingerprint)
    .first<{ region: string }>();
  const known = await env.DB.prepare('SELECT 1 AS k FROM devices WHERE uid=? LIMIT 1')
    .bind(user.id)
    .first<{ k: number }>();

  const stmts = [];
  if (previous) {
    stmts.push(env.DB.prepare('DELETE FROM sessions WHERE token=?').bind(digest(previous)));
  }
  stmts.push(
    env.DB.prepare('DELETE FROM sessions WHERE seen<=? OR created<=?').bind(
      now - idleMs,
      now - lifeMs,
    ),
  );
  stmts.push(
    env.DB.prepare('INSERT INTO sessions VALUES(?,?,?,?,?,?,?)').bind(
      digest(token),
      user.id,
      now,
      now,
      now,
      device,
      region,
    ),
  );
  stmts.push(
    env.DB.prepare(
      'INSERT INTO devices VALUES(?,?,?,?,?) ON CONFLICT(uid,fingerprint) DO UPDATE SET device=excluded.device, region=excluded.region, seen=excluded.seen',
    ).bind(user.id, fingerprint, device, region, now),
  );
  stmts.push(
    env.DB.prepare('UPDATE users SET last_login=?,last_seen=? WHERE id=?').bind(now, now, user.id),
  );

  await env.DB.batch(stmts);
  return {
    token,
    alert: Boolean(known && (!before || (region !== 'unknown' && before.region !== region))),
  };
}

export async function heartbeat(
  env: Env,
  token: string,
  uid: string,
  meta?: { device?: string; deviceType?: string; os?: string; browser?: string },
): Promise<void> {
  const now = Date.now();
  const row = await env.DB.prepare('SELECT heartbeat FROM sessions WHERE token=? AND seen>?')
    .bind(token, now - idleMs)
    .first<{ heartbeat: number }>();
  if (!row) return;

  const stmts = [env.DB.prepare('UPDATE users SET last_seen=? WHERE id=?').bind(now, uid)];
  if (meta?.deviceType || meta?.os || meta?.browser) {
    stmts.push(
      env.DB.prepare('UPDATE users SET device_type=?,device_os=?,device_browser=? WHERE id=?').bind(
        meta.deviceType ?? '',
        meta.os ?? '',
        meta.browser ?? '',
        uid,
      ),
    );
  }
  if (meta?.device) {
    stmts.push(
      env.DB.prepare('UPDATE sessions SET device=? WHERE token=?').bind(meta.device, token),
    );
  }

  const elapsed = now - Number(row.heartbeat);
  if (elapsed >= 15_000) {
    stmts.push(
      env.DB.prepare('UPDATE sessions SET heartbeat=?,seen=? WHERE token=?').bind(now, now, token),
    );
    if (elapsed <= 95_000) {
      const seconds = Math.floor(elapsed / 1000);
      stmts.push(
        env.DB.prepare('UPDATE users SET active_seconds=active_seconds+? WHERE id=?').bind(seconds, uid),
        env.DB.prepare(`INSERT INTO activity_daily(uid,day,active_seconds) VALUES(?,?,?)
          ON CONFLICT(uid,day) DO UPDATE SET active_seconds=active_seconds+excluded.active_seconds`).bind(
          uid, new Date(now).toISOString().slice(0, 10), seconds,
        ),
      );
      for (const minutes of [100, 250, 500, 1_000, 2_000, 5_000, 10_000]) {
        const milestone = minutes === 100 ? '100-minutes' : `minutes-${minutes}`;
        stmts.push(env.DB.prepare(`INSERT OR IGNORE INTO activity_milestone_sends(uid,milestone,state,created_at)
          SELECT id,?,'pending',? FROM users WHERE id=? AND active_seconds>=? AND NOT EXISTS (
            SELECT 1 FROM activity_milestone_sends WHERE uid=? AND milestone=?
          )`).bind(milestone, now, uid, minutes * 60, uid, milestone));
      }
    }
  }
  await env.DB.batch(stmts);
}

export async function addUsage(
  env: Env,
  uid: string,
  id: string,
  tokens: number | null,
  meta?: {
    inputTokens?: number | null;
    outputTokens?: number | null;
    reasoningTokens?: number | null;
    providerId?: string;
    providerName?: string;
  },
): Promise<void> {
  const now = Date.now();
  await env.DB.prepare('DELETE FROM usage_events WHERE seen<?')
    .bind(now - 30 * idleMs)
    .run();

  const ev = await env.DB.prepare('INSERT OR IGNORE INTO usage_events VALUES(?,?,?)')
    .bind(uid, id, now)
    .run();
  if (!ev.meta?.changes) return;

  const inTok =
    typeof meta?.inputTokens === 'number' && meta.inputTokens >= 0 ? meta.inputTokens : 0;
  const outTok =
    typeof meta?.outputTokens === 'number' && meta.outputTokens >= 0 ? meta.outputTokens : 0;
  const reasTok =
    typeof meta?.reasoningTokens === 'number' && meta.reasoningTokens >= 0
      ? meta.reasoningTokens
      : 0;

  const stmts = [
    env.DB.prepare(
      `INSERT INTO usage_totals(uid,tokens,measured,unmeasured,input_tokens,output_tokens,reasoning_tokens) VALUES(?,?,?,?,?,?,?) ON CONFLICT(uid) DO UPDATE SET
        tokens=tokens+excluded.tokens,measured=measured+excluded.measured,unmeasured=unmeasured+excluded.unmeasured,
        input_tokens=input_tokens+excluded.input_tokens,output_tokens=output_tokens+excluded.output_tokens,reasoning_tokens=reasoning_tokens+excluded.reasoning_tokens`,
    ).bind(
      uid,
      tokens ?? 0,
      Number(tokens !== null),
      Number(tokens === null),
      inTok,
      outTok,
      reasTok,
    ),
  ];

  if (meta?.providerId) {
    stmts.push(
      env.DB.prepare(
        `INSERT INTO usage_provider_totals(uid,provider_id,provider_name,input_tokens,output_tokens,reasoning_tokens,total_tokens,requests) VALUES(?,?,?,?,?,?,?,1)
         ON CONFLICT(uid,provider_id) DO UPDATE SET
         provider_name=CASE WHEN excluded.provider_name<>'' THEN excluded.provider_name ELSE provider_name END,
         input_tokens=input_tokens+excluded.input_tokens,output_tokens=output_tokens+excluded.output_tokens,
         reasoning_tokens=reasoning_tokens+excluded.reasoning_tokens,total_tokens=total_tokens+excluded.total_tokens,requests=requests+1`,
      ).bind(
        uid,
        meta.providerId.slice(0, 80),
        (meta.providerName || meta.providerId).slice(0, 80),
        inTok,
        outTok,
        reasTok,
        tokens ?? inTok + outTok,
      ),
    );
  }
  stmts.push(env.DB.prepare(`INSERT INTO activity_daily(uid,day,tokens,unmeasured_requests,requests) VALUES(?,?,?,?,1)
    ON CONFLICT(uid,day) DO UPDATE SET tokens=tokens+excluded.tokens,
    unmeasured_requests=unmeasured_requests+excluded.unmeasured_requests,requests=requests+1`).bind(
      uid, new Date(now).toISOString().slice(0, 10), tokens ?? 0, Number(tokens === null),
    ));
  for (const threshold of [1_000, 5_000, 10_000, 25_000, 50_000, 100_000, 250_000, 500_000, 1_000_000]) {
    const milestone = `tokens-${threshold}`;
    stmts.push(env.DB.prepare(`INSERT OR IGNORE INTO activity_milestone_sends(uid,milestone,state,created_at)
      SELECT ?,?,'pending',? WHERE COALESCE((SELECT tokens FROM usage_totals WHERE uid=?),0)>=?
      AND NOT EXISTS (SELECT 1 FROM activity_milestone_sends WHERE uid=? AND milestone=?)`)
      .bind(uid, milestone, now, uid, threshold, uid, milestone));
  }
  await env.DB.batch(stmts);
}

const codeDigest = (env: Env, email: string, purpose: string, code: string) =>
  createHmac('sha256', appKey(env)).update(`${email}:${purpose}:${code}`).digest('hex');

export async function issueCode(
  env: Env,
  rawEmail: string,
  purpose: 'register' | 'reset',
): Promise<{ code: string; clear: () => Promise<void> } | undefined> {
  const email = normalizeEmail(rawEmail);
  const now = Date.now();
  const row = await env.DB.prepare('SELECT issued FROM codes WHERE email=? AND purpose=?')
    .bind(email, purpose)
    .first<{ issued: number }>();
  if (row && now - Number(row.issued) < 60_000) return undefined;

  const code = String(randomInt(0, 1_000_000)).padStart(6, '0');
  await env.DB.prepare(
    'INSERT INTO codes VALUES(?,?,?,?,0) ON CONFLICT(email,purpose) DO UPDATE SET digest=excluded.digest, issued=excluded.issued, attempts=0',
  )
    .bind(email, purpose, codeDigest(env, email, purpose, code), now)
    .run();

  return {
    code,
    clear: async () => {
      await env.DB.prepare('DELETE FROM codes WHERE email=? AND purpose=?')
        .bind(email, purpose)
        .run();
    },
  };
}

export async function consumeCode(
  env: Env,
  rawEmail: string,
  purpose: 'register' | 'reset',
  code: string,
): Promise<boolean> {
  const email = normalizeEmail(rawEmail);
  const now = Date.now();
  const row = await env.DB.prepare(
    'SELECT digest, issued, attempts FROM codes WHERE email=? AND purpose=?',
  )
    .bind(email, purpose)
    .first<{ digest: string; issued: number; attempts: number }>();

  if (!row || now - Number(row.issued) > codeMs || Number(row.attempts) >= 5) {
    await env.DB.prepare('DELETE FROM codes WHERE email=? AND purpose=?')
      .bind(email, purpose)
      .run();
    return false;
  }

  const given = Buffer.from(codeDigest(env, email, purpose, code), 'hex');
  const saved = Buffer.from(row.digest, 'hex');
  if (given.length === saved.length && timingSafeEqual(given, saved)) {
    await env.DB.prepare('DELETE FROM codes WHERE email=? AND purpose=?')
      .bind(email, purpose)
      .run();
    return true;
  }

  await env.DB.prepare('UPDATE codes SET attempts=attempts+1 WHERE email=? AND purpose=?')
    .bind(email, purpose)
    .run();
  return false;
}

export async function rate(
  env: Env,
  bucket: string,
  limit: number,
  windowMs: number,
): Promise<boolean> {
  const now = Date.now();
  await env.DB.prepare('DELETE FROM rate WHERE expires<=?').bind(now).run();
  const existing = await env.DB.prepare('SELECT hits, expires FROM rate WHERE bucket=?')
    .bind(bucket)
    .first<{ hits: number; expires: number }>();

  if (!existing || Number(existing.expires) <= now) {
    await env.DB.prepare(
      'INSERT INTO rate VALUES(?,1,?) ON CONFLICT(bucket) DO UPDATE SET hits=1, expires=excluded.expires',
    )
      .bind(bucket, now + windowMs)
      .run();
    return true;
  }
  if (Number(existing.hits) >= limit) return false;

  await env.DB.prepare('UPDATE rate SET hits=hits+1 WHERE bucket=?').bind(bucket).run();
  return true;
}

export async function adminData(env: Env) {
  const providerRowsRes = await env.DB.prepare(
    'SELECT uid,provider_id,provider_name,input_tokens,output_tokens,reasoning_tokens,total_tokens,requests FROM usage_provider_totals ORDER BY total_tokens DESC',
  ).all<{
    uid: string;
    provider_id: string;
    provider_name: string;
    input_tokens: number;
    output_tokens: number;
    reasoning_tokens: number;
    total_tokens: number;
    requests: number;
  }>();

  const byUserProviders = new Map<string, typeof providerRowsRes.results>();
  for (const row of providerRowsRes.results) {
    const list = byUserProviders.get(row.uid) ?? [];
    list.push(row);
    byUserProviders.set(row.uid, list);
  }

  const rawUsersRes = await env.DB.prepare(
    `SELECT u.id,u.email,u.username,u.role,u.plan,u.blocked,u.created,u.last_login,u.last_seen,u.active_seconds,
      u.device_type,u.device_os,u.device_browser,
      (SELECT device FROM sessions WHERE uid=u.id ORDER BY seen DESC LIMIT 1) AS device,
      (SELECT region FROM sessions WHERE uid=u.id ORDER BY seen DESC LIMIT 1) AS region,
      t.tokens,t.input_tokens,t.output_tokens,t.reasoning_tokens,t.measured,t.unmeasured
    FROM users u LEFT JOIN usage_totals t ON t.uid=u.id ORDER BY u.created DESC`,
  ).all<Record<string, unknown>>();

  const users = rawUsersRes.results.map((u) => ({
    ...u,
    topProviders: (byUserProviders.get(String(u.id)) ?? []).slice(0, 5),
  }));

  const directoryRes = await env.DB.prepare('SELECT * FROM directory ORDER BY name').all();
  const providersRes = await env.DB.prepare(
    'SELECT id,uid,name,endpoint,model FROM managed ORDER BY name',
  ).all();

  return {
    users,
    directory: directoryRes.results,
    providers: providersRes.results,
  };
}

export { randomUUID };
