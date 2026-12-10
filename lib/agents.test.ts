import test from 'node:test';
import assert from 'node:assert/strict';
import { AGENT_IDS, isAgentId, parseClarification, extractClarification, streamingAnswer, CLARIFICATION_RULE } from './agents';

const block = (data: unknown) => `\`\`\`darsai-question\n${JSON.stringify(data)}\n\`\`\``;

test('all six study agents are accepted', () => {
  assert.deepEqual(AGENT_IDS, ['discrete', 'physics', 'general1', 'persian', 'cs1', 'english']);
  for (const id of AGENT_IDS) assert.equal(isAgentId(id), true);
  for (const id of ['channel', '../physics', null, 'Physics']) assert.equal(isAgentId(id), false);
});

test('clarification supports open answers and deduplicates options', () => {
  assert.deepEqual(parseClarification(block({ question: ' سرعت چند است؟ ', options: [] })), { question: 'سرعت چند است؟', options: [] });
  assert.deepEqual(parseClarification(block({ question: 'Which direction?', options: ['Right', ' Right ', 'Left'] })), { question: 'Which direction?', options: ['Right', 'Left'] });
});

test('clarification requires a valid and bounded block', () => {
  for (const value of [block({ question: '', options: [] }), block({ question: 'v?', options: [1] }), block({ question: 'v?', options: ['a', 'b', 'c', 'd', 'e'] })]) assert.equal(parseClarification(value), undefined);
  assert.equal(parseClarification('```darsai-question\n{invalid}\n```'), undefined);
});

test('a card block mid-answer is split from the visible text', () => {
  const text = `این مبحث در جزوه نیست.\n\n${block({ question: 'استفاده کنم؟', options: ['بله', 'نه'] })}`;
  const split = extractClarification(text);
  assert.equal(split.content, 'این مبحث در جزوه نیست.');
  assert.deepEqual(split.clarification, { question: 'استفاده کنم؟', options: ['بله', 'نه'] });
  const broken = extractClarification('پاسخ کوتاه\n```darsai-question\n{"question":"ادامه بدهم؟","options":[]}');
  assert.deepEqual(broken.clarification, { question: 'ادامه بدهم؟', options: [] });
  assert.equal(broken.content, 'پاسخ کوتاه');
});

test('missing problem data requests only that data; standard math is answered directly', () => {
  assert.match(CLARIFICATION_RULE, /متن یا عکس مسئله در گفتگو نیست/);
  assert.match(CLARIFICATION_RULE, /دانش عمومی ریاضی\/فیزیک کارت نساز/);
  assert.match(CLARIFICATION_RULE, /فقط همین یک بلوک باشد/);
});

test('partial clarification JSON is not shown during streaming', () => {
  assert.equal(streamingAnswer('```dars'), '');
  assert.equal(streamingAnswer('```darsai-question\n{"question":'), '');
  assert.equal(streamingAnswer('```python\nprint(2)\n```'), '```python\nprint(2)\n```');
  assert.equal(streamingAnswer('جابجایی: $25m$'), 'جابجایی: $25m$');
});
