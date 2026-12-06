import { DatabaseSync } from 'node:sqlite';
import { mkdirSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { createHash, randomBytes, scrypt, timingSafeEqual, createHmac, createCipheriv, createDecipheriv, randomInt } from 'node:crypto';
import { promisify } from 'node:util';

let connection: DatabaseSync | undefined;
export function accountDb() {
  if (connection) return connection;
  const file = resolve(process.env.DARSAI_DB_PATH || '.data/accounts.sqlite');
  mkdirSync(dirname(file), { recursive: true, mode: 0o700 });
  const db = new DatabaseSync(file);
  db.exec(`PRAGMA busy_timeout=5000; PRAGMA journal_mode=WAL; PRAGMA foreign_keys=ON;
    CREATE TABLE IF NOT EXISTS users (id TEXT PRIMARY KEY, email TEXT UNIQUE NOT NULL, username TEXT NOT NULL DEFAULT '', password TEXT NOT NULL,
      role TEXT NOT NULL DEFAULT 'user', plan TEXT NOT NULL DEFAULT 'free', blocked INTEGER NOT NULL DEFAULT 0,
      active_seconds INTEGER NOT NULL DEFAULT 0, created INTEGER NOT NULL, last_login INTEGER);
    CREATE TABLE IF NOT EXISTS sessions (token TEXT PRIMARY KEY, uid TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      seen INTEGER NOT NULL, created INTEGER NOT NULL, heartbeat INTEGER NOT NULL, device TEXT NOT NULL, region TEXT NOT NULL);
    CREATE TABLE IF NOT EXISTS devices (uid TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      fingerprint TEXT NOT NULL, device TEXT NOT NULL, region TEXT NOT NULL, seen INTEGER NOT NULL, PRIMARY KEY(uid,fingerprint));
    CREATE TABLE IF NOT EXISTS codes (email TEXT NOT NULL, purpose TEXT NOT NULL, digest TEXT NOT NULL,
      issued INTEGER NOT NULL, attempts INTEGER NOT NULL DEFAULT 0, PRIMARY KEY(email,purpose));
    CREATE TABLE IF NOT EXISTS rate (bucket TEXT PRIMARY KEY, hits INTEGER NOT NULL, expires INTEGER NOT NULL);
    CREATE TABLE IF NOT EXISTS usage_totals (uid TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
      tokens INTEGER NOT NULL DEFAULT 0, measured INTEGER NOT NULL DEFAULT 0, unmeasured INTEGER NOT NULL DEFAULT 0,
      input_tokens INTEGER NOT NULL DEFAULT 0, output_tokens INTEGER NOT NULL DEFAULT 0, reasoning_tokens INTEGER NOT NULL DEFAULT 0);
    CREATE TABLE IF NOT EXISTS usage_provider_totals (uid TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      provider_id TEXT NOT NULL, provider_name TEXT NOT NULL DEFAULT '',
      input_tokens INTEGER NOT NULL DEFAULT 0, output_tokens INTEGER NOT NULL DEFAULT 0,
      reasoning_tokens INTEGER NOT NULL DEFAULT 0, total_tokens INTEGER NOT NULL DEFAULT 0,
      requests INTEGER NOT NULL DEFAULT 0, PRIMARY KEY(uid,provider_id));
    CREATE TABLE IF NOT EXISTS usage_events (uid TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      event TEXT NOT NULL, seen INTEGER NOT NULL, PRIMARY KEY(uid,event));
    CREATE TABLE IF NOT EXISTS managed (id TEXT PRIMARY KEY, uid TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      name TEXT NOT NULL, endpoint TEXT NOT NULL, model TEXT NOT NULL, secret TEXT NOT NULL);
    CREATE TABLE IF NOT EXISTS directory (id TEXT PRIMARY KEY, name TEXT NOT NULL, url TEXT NOT NULL, description TEXT NOT NULL,
      free_models TEXT NOT NULL DEFAULT '', token_quota TEXT NOT NULL DEFAULT '');
    CREATE TABLE IF NOT EXISTS app_config (key TEXT PRIMARY KEY, value TEXT NOT NULL, updated INTEGER NOT NULL);`);
  const safeAlter = (sql: string) => {
    try { db.exec(sql); } catch { /* column already exists */ }
  };
  safeAlter("ALTER TABLE users ADD COLUMN username TEXT NOT NULL DEFAULT ''");
  safeAlter("ALTER TABLE users ADD COLUMN last_seen INTEGER NOT NULL DEFAULT 0");
  safeAlter("ALTER TABLE users ADD COLUMN device_type TEXT NOT NULL DEFAULT ''");
  safeAlter("ALTER TABLE users ADD COLUMN device_os TEXT NOT NULL DEFAULT ''");
  safeAlter("ALTER TABLE users ADD COLUMN device_browser TEXT NOT NULL DEFAULT ''");
  safeAlter("ALTER TABLE usage_totals ADD COLUMN input_tokens INTEGER NOT NULL DEFAULT 0");
  safeAlter("ALTER TABLE usage_totals ADD COLUMN output_tokens INTEGER NOT NULL DEFAULT 0");
  safeAlter("ALTER TABLE usage_totals ADD COLUMN reasoning_tokens INTEGER NOT NULL DEFAULT 0");
  safeAlter("ALTER TABLE directory ADD COLUMN free_models TEXT NOT NULL DEFAULT ''");
  safeAlter("ALTER TABLE directory ADD COLUMN token_quota TEXT NOT NULL DEFAULT ''");
  connection = db;
  return db;
}

export function transaction<T>(callback: () => T): T {
  const db = accountDb();
  db.exec('BEGIN IMMEDIATE');
  try {
    const value = callback();
    db.exec('COMMIT');
    return value;
  } catch (error) {
    db.exec('ROLLBACK');
    throw error;
  }
}

const derive = promisify(scrypt);
const digest = (value: string) => createHash('sha256').update(value).digest('hex');
export const randomToken = () => randomBytes(32).toString('hex');
export const validPassword = (value: string) => value.length >= 12 && Buffer.byteLength(value) <= 256;

export async function hashPassword(password: string, salt = randomBytes(16).toString('hex')) {
  const key = await derive(password, salt, 64) as Buffer;
  return `${salt}:${key.toString('hex')}`;
}

export async function matchesPassword(password: string, encoded?: string) {
  if (Buffer.byteLength(password) > 256) return false;
  const sample = encoded ?? `${'0'.repeat(32)}:${'0'.repeat(128)}`;
  const computed = await hashPassword(password, sample.split(':')[0]);
  return timingSafeEqual(Buffer.from(sample), Buffer.from(computed)) && Boolean(encoded);
}

function appKey() {
  const key = process.env.DARSAI_ACCOUNT_KEY;
  if (!key || !/^[a-f\d]{64}$/i.test(key)) throw new Error('Account key is missing');
  return Buffer.from(key, 'hex');
}

export function seal(value: string, context: string) {
  const iv = randomBytes(12);
  const cipher = createCipheriv('aes-256-gcm', appKey(), iv);
  cipher.setAAD(Buffer.from(context));
  return Buffer.concat([iv, cipher.update(value), cipher.final(), cipher.getAuthTag()]).toString('base64');
}

export function unseal(value: string, context: string) {
  const data = Buffer.from(value, 'base64');
  const decipher = createDecipheriv('aes-256-gcm', appKey(), data.subarray(0, 12));
  decipher.setAAD(Buffer.from(context));
  decipher.setAuthTag(data.subarray(-16));
  return Buffer.concat([decipher.update(data.subarray(12, -16)), decipher.final()]).toString('utf8');
}

export type User = { id: string; email: string; username?: string; role: 'admin' | 'user'; plan: 'free' | 'plus'; blocked: number; password: string };
export const findUser = (email: string) => accountDb().prepare('SELECT * FROM users WHERE email=?').get(email) as User | undefined;
export const publicUser = ({ id, email, username, role, plan }: User) => ({ id, email, username: username || '', role, plan });

export function readAppConfig(key: string): { value: string; updated: number } | null {
  const row = accountDb().prepare('SELECT value, updated FROM app_config WHERE key=?').get(key) as
    | { value?: string; updated?: number }
    | undefined;
  if (!row?.value) return null;
  return { value: row.value, updated: row.updated ?? 0 };
}

export function writeAppConfig(key: string, value: string) {
  accountDb()
    .prepare('INSERT INTO app_config (key,value,updated) VALUES (?,?,?) ON CONFLICT(key) DO UPDATE SET value=excluded.value, updated=excluded.updated')
    .run(key, value, Date.now());
}
export function rate(bucket: string, limit: number, window: number) {
  const now = Date.now();
  const db = accountDb();
  db.prepare('DELETE FROM rate WHERE expires<=?').run(now);
  const row = db.prepare(`INSERT INTO rate VALUES(?,1,?) ON CONFLICT(bucket) DO UPDATE SET hits=hits+1 RETURNING hits`).get(bucket, now + window);
  return Number(row?.hits) <= limit;
}

const codeDigest = (email: string, purpose: string, code: string) => createHmac('sha256', appKey()).update(`${email}:${purpose}:${code}`).digest('hex');
export function issueCode(email: string, purpose: string) {
  const code = String(randomInt(0, 1_000_000)).padStart(6, '0');
  const now = Date.now();
  accountDb().prepare('DELETE FROM codes WHERE issued<=?').run(now - 600_000);
  const value = codeDigest(email, purpose, code);
  const result = accountDb().prepare(`INSERT INTO codes VALUES(?,?,?,?,0) ON CONFLICT(email,purpose)
    DO UPDATE SET digest=excluded.digest,issued=excluded.issued,attempts=0 WHERE codes.issued<=?`)
    .run(email, purpose, value, now, now - 60_000);
  return result.changes ? { code, clear: () => accountDb().prepare('DELETE FROM codes WHERE email=? AND purpose=? AND digest=?').run(email, purpose, value) } : null;
}

// Run inside the same transaction as the account mutation; failed guesses are committed too.
export function consumeCode(email: string, purpose: string, code: string) {
  const db = accountDb();
  const row = db.prepare(`UPDATE codes SET attempts=attempts+1 WHERE email=? AND purpose=? AND attempts<5 AND issued>? RETURNING digest`)
    .get(email, purpose, Date.now() - 600_000);
  if (!row || !timingSafeEqual(Buffer.from(String(row.digest)), Buffer.from(codeDigest(email, purpose, code)))) return false;
  db.prepare('DELETE FROM codes WHERE email=? AND purpose=?').run(email, purpose);
  return true;
}

export const idleMs = 86_400_000;
const lifeMs = 30 * idleMs;
export function readSession(raw: string | undefined) {
  if (!raw || !/^[a-f\d]{64}$/.test(raw)) return;
  const token = digest(raw);
  const db = accountDb();
  const now = Date.now();
  const row = db.prepare(`SELECT u.* FROM sessions s JOIN users u ON u.id=s.uid WHERE s.token=? AND s.seen>? AND s.created>? AND u.blocked=0`)
    .get(token, now - idleMs, now - lifeMs) as User | undefined;
  return row && { user: row, token };
}

export function startSession(user: User, device: string, region: string, deviceId: string, previous?: string) {
  return transaction(() => {
    const db = accountDb();
    const current = findUser(user.email);
    if (!current || current.id !== user.id || current.password !== user.password || current.blocked) return;
    const now = Date.now();
    const token = randomToken();
    const fingerprint = digest(deviceId);
    const before = db.prepare('SELECT region FROM devices WHERE uid=? AND fingerprint=?').get(user.id, fingerprint);
    const known = db.prepare('SELECT 1 FROM devices WHERE uid=? LIMIT 1').get(user.id);
    if (previous) db.prepare('DELETE FROM sessions WHERE token=?').run(digest(previous));
    db.prepare('DELETE FROM sessions WHERE seen<=? OR created<=?').run(now - idleMs, now - lifeMs);
    db.prepare('INSERT INTO sessions VALUES(?,?,?,?,?,?,?)').run(digest(token), user.id, now, now, now, device, region);
    db.prepare('INSERT INTO devices VALUES(?,?,?,?,?) ON CONFLICT(uid,fingerprint) DO UPDATE SET device=excluded.device, region=excluded.region, seen=excluded.seen')
      .run(user.id, fingerprint, device, region, now);
    db.prepare('UPDATE users SET last_login=? WHERE id=?').run(now, user.id);
    return { token, alert: !!known && (!before || (!!region && !!before.region && before.region !== region)) };
  });
}

export function heartbeat(
  token: string,
  uid: string,
  meta?: { device?: string; deviceType?: string; os?: string; browser?: string }
) {
  transaction(() => {
    const db = accountDb();
    const now = Date.now();
    const row = db.prepare('SELECT heartbeat FROM sessions WHERE token=? AND seen>?').get(token, now - idleMs);
    if (!row) return;
    db.prepare('UPDATE users SET last_seen=? WHERE id=?').run(now, uid);
    if (meta?.deviceType || meta?.os || meta?.browser) {
      db.prepare('UPDATE users SET device_type=?,device_os=?,device_browser=? WHERE id=?')
        .run(meta.deviceType ?? '', meta.os ?? '', meta.browser ?? '', uid);
    }
    if (meta?.device) {
      db.prepare('UPDATE sessions SET device=? WHERE token=?').run(meta.device, token);
    }
    const elapsed = now - Number(row.heartbeat);
    if (elapsed < 15_000) return;
    db.prepare('UPDATE sessions SET heartbeat=?,seen=? WHERE token=?').run(now, now, token);
    if (elapsed <= 95_000) {
      db.prepare('UPDATE users SET active_seconds=active_seconds+? WHERE id=?').run(Math.floor(elapsed / 1000), uid);
    }
  });
}

export function addUsage(
  uid: string,
  id: string,
  tokens: number | null,
  meta?: {
    inputTokens?: number | null;
    outputTokens?: number | null;
    reasoningTokens?: number | null;
    providerId?: string;
    providerName?: string;
  }
) {
  transaction(() => {
    const db = accountDb();
    const now = Date.now();
    db.prepare('DELETE FROM usage_events WHERE seen<?').run(now - 30 * idleMs);
    if (!db.prepare('INSERT OR IGNORE INTO usage_events VALUES(?,?,?)').run(uid, id, now).changes) return;
    const inTok = typeof meta?.inputTokens === 'number' && meta.inputTokens >= 0 ? meta.inputTokens : 0;
    const outTok = typeof meta?.outputTokens === 'number' && meta.outputTokens >= 0 ? meta.outputTokens : 0;
    const reasTok = typeof meta?.reasoningTokens === 'number' && meta.reasoningTokens >= 0 ? meta.reasoningTokens : 0;
    db.prepare(`INSERT INTO usage_totals(uid,tokens,measured,unmeasured,input_tokens,output_tokens,reasoning_tokens) VALUES(?,?,?,?,?,?,?) ON CONFLICT(uid) DO UPDATE SET
      tokens=tokens+excluded.tokens,measured=measured+excluded.measured,unmeasured=unmeasured+excluded.unmeasured,
      input_tokens=input_tokens+excluded.input_tokens,output_tokens=output_tokens+excluded.output_tokens,reasoning_tokens=reasoning_tokens+excluded.reasoning_tokens`)
      .run(uid, tokens ?? 0, Number(tokens !== null), Number(tokens === null), inTok, outTok, reasTok);
    if (meta?.providerId) {
      db.prepare(`INSERT INTO usage_provider_totals(uid,provider_id,provider_name,input_tokens,output_tokens,reasoning_tokens,total_tokens,requests) VALUES(?,?,?,?,?,?,?,1)
        ON CONFLICT(uid,provider_id) DO UPDATE SET
        provider_name=CASE WHEN excluded.provider_name<>'' THEN excluded.provider_name ELSE provider_name END,
        input_tokens=input_tokens+excluded.input_tokens,output_tokens=output_tokens+excluded.output_tokens,
        reasoning_tokens=reasoning_tokens+excluded.reasoning_tokens,total_tokens=total_tokens+excluded.total_tokens,requests=requests+1`)
        .run(uid, meta.providerId.slice(0, 80), (meta.providerName || meta.providerId).slice(0, 80), inTok, outTok, reasTok, tokens ?? (inTok + outTok));
    }
  });
}
