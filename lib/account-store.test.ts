import assert from 'node:assert/strict';
import { randomBytes, randomUUID } from 'node:crypto';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { accountDb, addUsage, consumeCode, findUser, hashPassword, idleMs, issueCode, matchesPassword, readSession, seal, startSession, transaction, unseal } from './account-store';

process.env.DARSAI_DB_PATH = join(mkdtempSync(join(tmpdir(), 'pimx-account-')), 'test.sqlite');
process.env.DARSAI_ACCOUNT_KEY = randomBytes(32).toString('hex');

test('email code can be used once and five failed attempts invalidate it', () => {
  const email = 'student@example.test';
  const issued = issueCode(email, 'register')!;
  assert.equal(issueCode(email, 'register'), null);
  assert.equal(transaction(() => consumeCode(email, 'reset', issued.code)), false);
  assert.equal(transaction(() => consumeCode(email, 'register', issued.code)), true);
  assert.equal(transaction(() => consumeCode(email, 'register', issued.code)), false);
  const reset = issueCode(email, 'reset')!;
  for (let guess = 0; guess < 5; guess++) assert.equal(transaction(() => consumeCode(email, 'reset', 'wrong')), false);
  assert.equal(transaction(() => consumeCode(email, 'reset', reset.code)), false);
});

test('sessions reject changed credentials and expire after one day without activity', async () => {
  const db = accountDb();
  const password = await hashPassword('example-test-password');
  assert.equal(await matchesPassword('example-test-password', password), true);
  assert.equal(await matchesPassword('example-bad-password', password), false);
  const id = randomUUID();
  const email = 'session@example.test';
  db.prepare('INSERT INTO users(id,email,password,created) VALUES(?,?,?,?)').run(id, email, password, Date.now());
  const user = findUser(email)!;
  const initial = startSession(user, 'Firefox', 'IR', 'device-a')!;
  assert.equal(initial.alert, false);
  assert.equal(startSession(user, 'Firefox', 'DE', 'device-a')!.alert, true);
  assert.equal(startSession(user, 'Chrome', 'DE', 'device-b')!.alert, true);
  const session = readSession(initial.token)!;
  db.prepare('UPDATE sessions SET seen=? WHERE token=?').run(Date.now() - idleMs, session.token);
  assert.equal(readSession(initial.token), undefined);
  db.prepare('UPDATE users SET password=? WHERE id=?').run(await hashPassword('example-replaced-password'), id);
  assert.equal(startSession(user, 'Firefox', 'IR', 'device-a'), undefined);
  addUsage(id, 'sample', 37);
  addUsage(id, 'sample', 99);
  addUsage(id, 'unknown', null);
  const usage = db.prepare('SELECT tokens,measured,unmeasured FROM usage_totals WHERE uid=?').get(id);
  assert.deepEqual({ ...usage }, { tokens: 37, measured: 1, unmeasured: 1 });
});

test('managed provider keys are encrypted and cannot be reused with a different account or assignment', () => {
  const stored = seal('example-provider-secret', 'alice:provider-one');
  assert.notEqual(stored, 'example-provider-secret');
  assert.equal(unseal(stored, 'alice:provider-one'), 'example-provider-secret');
  assert.throws(() => unseal(stored, 'bob:provider-one'));
  assert.throws(() => unseal(stored, 'alice:provider-two'));
});
