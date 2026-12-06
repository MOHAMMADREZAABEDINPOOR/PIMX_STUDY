import { randomUUID } from 'node:crypto';
import { accountDb, hashPassword } from '../lib/account-store';

async function main() {
  const email = process.env.DARSAI_ADMIN_EMAIL?.trim().toLowerCase();
  const password = process.env.DARSAI_ADMIN_INITIAL_PASSWORD;
  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || !password || password.length < 10 || Buffer.byteLength(password) > 256) {
    throw new Error('Set a valid DARSAI_ADMIN_EMAIL and a strong DARSAI_ADMIN_INITIAL_PASSWORD before bootstrapping.');
  }
  const db = accountDb();
  const hash = await hashPassword(password);
  const stored = db.prepare("INSERT OR IGNORE INTO users(id,email,password,created,role) VALUES(?,?,?,?,'admin')")
    .run(randomUUID(), email, hash, Date.now());
  const existing = db.prepare('SELECT role FROM users WHERE email=?').get(email);
  if (existing?.role !== 'admin') throw new Error('That email already has a non-administrator account.');
  console.log(stored.changes ? 'Administrator created. Change the initial password after signing in.' : 'Administrator already exists; password unchanged.');
}

void main().catch((error: Error) => { console.error(error.message); process.exitCode = 1; });
