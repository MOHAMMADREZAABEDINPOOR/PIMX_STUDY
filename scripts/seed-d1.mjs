import { DatabaseSync } from 'node:sqlite';
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';

function sqlQuote(val) {
  if (val === null || val === undefined) return 'NULL';
  if (typeof val === 'number') return String(val);
  return `'${String(val).replaceAll("'", "''")}'`;
}

// 1. Apply D1 schema remotely
console.log('Applying D1 schema to pimxstudy-db...');
execFileSync(
  process.platform === 'win32' ? 'npx.cmd' : 'npx',
  ['-y', 'wrangler', 'd1', 'execute', 'pimxstudy-db', '--remote', '--file=db/d1-schema.sql'],
  { stdio: 'inherit', shell: process.platform === 'win32' }
);

// 2. Sync existing admin / users / directory rows from local .data/accounts.sqlite if present
const sqlitePath = resolve(process.env.DARSAI_DB_PATH || '.data/accounts.sqlite');
const tmpSql = resolve('db/.tmp-seed.sql');
try {
  if (existsSync(sqlitePath)) {
    const db = new DatabaseSync(sqlitePath);
    const statements = [];
    const users = db.prepare('SELECT id, email, username, password, role, plan, blocked, active_seconds, created, last_login, last_seen, device_type, device_os, device_browser FROM users').all();
    for (const u of users) {
      statements.push(
        `INSERT OR IGNORE INTO users (id, email, username, password, role, plan, blocked, active_seconds, created, last_login, last_seen, device_type, device_os, device_browser) VALUES (${[
          u.id, u.email, u.username, u.password, u.role, u.plan, u.blocked, u.active_seconds, u.created, u.last_login, u.last_seen ?? 0, u.device_type ?? '', u.device_os ?? '', u.device_browser ?? '',
        ].map(sqlQuote).join(', ')});`
      );
    }
    const dirRows = db.prepare('SELECT id, name, url, description, free_models, token_quota FROM directory').all();
    for (const d of dirRows) {
      statements.push(
        `INSERT OR IGNORE INTO directory (id, name, url, description, free_models, token_quota) VALUES (${[
          d.id, d.name, d.url, d.description, d.free_models ?? '', d.token_quota ?? '',
        ].map(sqlQuote).join(', ')});`
      );
    }
    if (statements.length > 0) {
      writeFileSync(tmpSql, statements.join('\n'), 'utf8');
      console.log(`Seeding ${users.length} user(s) and ${dirRows.length} directory row(s) into D1...`);
      execFileSync(
        process.platform === 'win32' ? 'npx.cmd' : 'npx',
        ['-y', 'wrangler', 'd1', 'execute', 'pimxstudy-db', '--remote', '--file=db/.tmp-seed.sql'],
        { stdio: 'inherit', shell: process.platform === 'win32' }
      );
    }
  }
} finally {
  if (existsSync(tmpSql)) rmSync(tmpSql, { force: true });
}

// 3. Upload Pages Secrets from .env.local safely without printing secrets
const envPath = resolve('.env.local');
if (existsSync(envPath)) {
  const raw = readFileSync(envPath, 'utf8');
  const secrets = {};
  for (const line of raw.split(/\r?\n/)) {
    const m = line.match(/^([A-Za-z0-9_]+)=(.*)$/);
    if (!m) continue;
    const [, key, val] = m;
    if (['DARSAI_ACCOUNT_KEY', 'DARSAI_SMTP_USER', 'DARSAI_SMTP_APP_PASSWORD', 'DARSAI_SMTP_HOST', 'DARSAI_SMTP_PORT', 'CONTACT_EMAIL'].includes(key)) {
      secrets[key] = val.trim().replace(/^["']|["']$/g, '');
    }
  }
  if (Object.keys(secrets).length > 0) {
    console.log(`Uploading ${Object.keys(secrets).length} encrypted secrets to Cloudflare Pages project 'pimxstudy'...`);
    execFileSync(
      process.platform === 'win32' ? 'npx.cmd' : 'npx',
      ['-y', 'wrangler', 'pages', 'secret', 'bulk', '--project-name=pimxstudy'],
      { input: JSON.stringify(secrets), stdio: ['pipe', 'inherit', 'inherit'], shell: process.platform === 'win32' }
    );
  }
}
console.log('D1 schema, admin account, and Cloudflare Pages secrets synced successfully!');
