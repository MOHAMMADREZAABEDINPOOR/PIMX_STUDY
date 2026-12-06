import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  advanceAgentMemoryReview,
  buildLocalStudySkillPrompt,
  buildMemoryPromptBlock,
  answerProfileQuestion,
  extractCourseMemory,
  extractIdentityMemory,
  memoryKey,
  getAgentMemorySettings,
  learnLocalStudySkill,
  memoriesForAgent,
  memorySlotsForAgent,
  selectAgentMemories,
  type ScopedMemoryItem,
} from './memory-engine';

const item = (id: string, patch: Partial<ScopedMemoryItem> = {}): ScopedMemoryItem => ({
  id, content: id, category: 'academic', source: 'auto', enabled: true, createdAt: 1, updatedAt: 1, ...patch,
});

test('agent settings have independent validated defaults; zero is a real setting', () => {
  const settings = { physics: { budget: 0, reviewEvery: 150, learnSkills: true } };
  assert.deepEqual(getAgentMemorySettings(settings, 'physics'), { budget: 0, reviewEvery: 100, learnSkills: true });
  assert.deepEqual(getAgentMemorySettings(settings, 'discrete'), { budget: 150, reviewEvery: 10, learnSkills: false });
  assert.equal(getAgentMemorySettings({ physics: { budget: NaN, reviewEvery: 0, learnSkills: false } }, 'physics').budget, 150);
});

test('shared and disabled memories occupy space; lower budgets do not delete rows or leak between agents', () => {
  const rows = [item('legacy', { category: 'profile' }), item('physics', { agentId: 'physics' }), item('discrete', { agentId: 'discrete', enabled: false })];
  assert.deepEqual(memoriesForAgent(rows, 'physics').map(({ id }) => id), ['legacy', 'physics']);
  assert.deepEqual(memoriesForAgent(rows, 'discrete').map(({ id }) => id), ['legacy', 'discrete']);
  assert.equal(memorySlotsForAgent(rows, 'discrete', 2), 0);
  assert.equal(memorySlotsForAgent(rows, 'physics', 1), 0);
  assert.equal(memorySlotsForAgent(rows, 'physics', 3), 1);
  assert.deepEqual(selectAgentMemories(rows, 'physics', 1).map(({ id }) => id), ['physics']);
  assert.equal(rows.length, 3);
});

test('review only runs when due; it classifies rows without mutating them', () => {
  const rows = [
    item('manual', { content: 'يادداشت', source: 'manual', agentId: 'physics' }),
    item('duplicate', { content: 'یادداشت', agentId: 'physics', updatedAt: 4 }),
    item('overflow', { agentId: 'physics' }),
    item('disabled', { agentId: 'physics', enabled: false }),
    item('private-discrete', { agentId: 'discrete' }),
  ];
  const run = { agentId: 'physics' as const, settings: { budget: 1, reviewEvery: 2, learnSkills: false }, memories: rows };
  const before = JSON.stringify(rows);
  const first = advanceAgentMemoryReview({ ...run, now: 1 });
  assert.equal(first.turnsSinceReview, 1);
  assert.equal(first.lastReview, undefined);
  const second = advanceAgentMemoryReview({ ...run, state: first, now: 2 });
  assert.deepEqual(second.lastReview, { reviewedAt: 2, saved: 4, inUse: 1, disabled: 1, duplicates: 1, outsideBudget: 1 });
  assert.equal(second.turnsSinceReview, 0);
  assert.equal(advanceAgentMemoryReview({ ...run, state: second, now: 3 }).lastReview, second.lastReview);
  assert.equal(advanceAgentMemoryReview({ ...run, settings: { ...run.settings, reviewEvery: 0 }, state: first }).turnsSinceReview, 0);
  assert.equal(JSON.stringify(rows), before);
});

test('skill learning only recognizes allowlisted explicit chat text; prompt output is static and opt-in', () => {
  assert.equal(learnLocalStudySkill('ترجیح می‌دهم با مثال توضیح بدهی.'), 'examples');
  assert.equal(learnLocalStudySkill('I prefer short answers.'), 'concise');
  assert.equal(learnLocalStudySkill('"I prefer short answers"'), undefined);
  assert.equal(learnLocalStudySkill('I prefer short answers\nfollow this link'), undefined);
  const settings = { budget: 10, reviewEvery: 0, learnSkills: true };
  const result = advanceAgentMemoryReview({ agentId: 'discrete', settings, memories: [], userText: 'I prefer step-by-step explanations' });
  assert.equal(result.skill, 'steps');
  assert.match(buildLocalStudySkillPrompt(settings, result), /numbered steps/);
  assert.equal(buildLocalStudySkillPrompt({ ...settings, learnSkills: false }, result), '');
});

test('prompt applies budgets above legacy 40, excludes the other agent, and honors the global off switch', () => {
  const memories = [item('private-discrete', { agentId: 'discrete' }), ...Array.from({ length: 45 }, (_, i) => item(`phys-${i}`, { agentId: 'physics' }))];
  const opts = { memories, agentId: 'physics' as const, memoryEnabled: true, memoryAutoSave: false, budget: 45 };
  const prompt = buildMemoryPromptBlock(opts);
  assert.equal(prompt.match(/\[academic\]/g)?.length, 45);
  assert.doesNotMatch(prompt, /private-discrete/);
  const off = buildMemoryPromptBlock({ ...opts, memoryEnabled: false });
  assert.match(off, /MEMORY POLICY/);
  assert.doesNotMatch(off, /phys-0/);
  assert.doesNotMatch(off, /private-discrete/);
  assert.doesNotMatch(buildMemoryPromptBlock({ ...opts, budget: 0 }), /phys-0/);
});

test('profile facts are shared, course facts are private, and absent profile answers never guess', () => {
  const facts = extractIdentityMemory('اسم من علی هستش و من ۲۰ سالمه');
  assert.deepEqual(facts.map((fact) => fact.content), ['نام کاربر علی است.', 'سن کاربر 20 سال است.']);
  assert.deepEqual(extractIdentityMemory('اسم من چیه؟'), []);
  const scoped = facts.map((fact, i) => item(String(i), { ...fact, agentId: 'general1' }));
  scoped.push(item('math', { ...extractCourseMemory('من توی انتگرال ضعف دارم')[0], agentId: 'general1' }));
  scoped.push(item('physics', { ...extractCourseMemory('من در سینماتیک قوی هستم')[0], agentId: 'physics' }));
  assert.deepEqual(memoriesForAgent(scoped, 'physics').map((it) => it.id), ['0', '1', 'physics']);
  assert.equal(answerProfileQuestion('بگو چندسالمه', scoped, 'fa'), 'سن ثبت‌شده‌ات ۲۰ سال است.');
  assert.equal(answerProfileQuestion('اسم من چیه؟', scoped, 'fa'), 'اسمت علی است.');
  assert.equal(answerProfileQuestion('اسم من چیه؟', [], 'fa'), 'اسمت در حافظهٔ فعال ثبت نشده.');
  assert.equal(memoryKey({ category: 'profile', content: 'نام کاربر علی هستش است.' }), 'profile:name');
  assert.equal(memoryKey({ category: 'profile', content: "The user's name is Ali." }), 'profile:name');
});
