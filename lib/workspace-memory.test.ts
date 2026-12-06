import 'fake-indexeddb/auto';
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createWorkspaceStorage } from './db';
import { answerProfileQuestion, extractCourseMemory, extractIdentityMemory, getAgentMemorySettings, selectAgentMemories } from './memory-engine';

test('account memory persists, isolates courses and accounts, deduplicates, and cannot be resurrected by an older turn', async () => {
  const storage = createWorkspaceStorage('test-student-one');
  const other = createWorkspaceStorage('test-student-two');
  const agentId = 'general1';
  const settings = getAgentMemorySettings(undefined, agentId);
  const old = Date.now() - 100;
  const candidates = [
    ...extractIdentityMemory('اسم من علی هستش و ۲۰ سالمه'),
    ...extractCourseMemory('من در انتگرال ضعف دارم'),
    ...extractCourseMemory('من در مشتق قوی هستم'),
  ];
  const first = await storage.recordSuccessfulAgentMemoryTurn({ agentId, settings, userCreatedAt: old, candidates });
  assert.equal(first.added.length, 4);
  assert.equal((await storage.recordSuccessfulAgentMemoryTurn({ agentId, settings, userCreatedAt: old, candidates })).added.length, 0);
  const reload = createWorkspaceStorage('test-student-one');
  const active = (await reload.loadTurnMemory()).memories;
  assert.equal(selectAgentMemories(active, 'physics', settings.budget).length, 2);
  assert.equal((await other.loadTurnMemory()).memories.length, 0);

  await reload.deleteMemoryItem(first.added[0].id);
  assert.equal((await storage.recordSuccessfulAgentMemoryTurn({ agentId, settings, userCreatedAt: old, candidates })).added.length, 0);
  const after = await reload.loadTurnMemory();
  assert.ok(after.cutoff > old);
  assert.equal(answerProfileQuestion('اسمم چیه؟', after.memories, 'fa'), 'اسمت در حافظهٔ فعال ثبت نشده.');
  assert.equal(answerProfileQuestion('چند سالمه؟', after.memories, 'fa'), 'سن ثبت‌شده‌ات ۲۰ سال است.');

  const correction = extractIdentityMemory('من ۲۱ سال دارم');
  await reload.recordSuccessfulAgentMemoryTurn({ agentId: 'physics', settings, userCreatedAt: after.cutoff + 1, candidates: correction });
  const current = await reload.loadTurnMemory();
  assert.equal(current.memories.length, 3);
  assert.equal(answerProfileQuestion('چند سالمه؟', current.memories, 'fa'), 'سن ثبت‌شده‌ات ۲۱ سال است.');
});
