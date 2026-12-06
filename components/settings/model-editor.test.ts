import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createCustomProvider } from '@/lib/providers-registry';
import { REASONING_EFFORTS } from '@/lib/types';
import { createModelDraft, saveModelDraft } from './model-editor';

function fixture() {
  return createCustomProvider({ name: 'Example', protocol: 'openai-compatible', baseUrl: 'https://example.test/v1' });
}

test('new models do not assume image or PDF support', () => {
  const provider = fixture();
  const draft = createModelDraft();
  assert.deepEqual(draft.efforts, REASONING_EFFORTS.filter((effort) => effort !== 'none'));
  const result = saveModelDraft(provider, { ...draft, id: ' text-model ' });
  assert.equal(result.error, undefined);
  assert.equal(result.model?.name, 'text-model');
  assert.deepEqual(result.model?.capabilities, { vision: false, pdf: false, reasoning: true });
  assert.deepEqual(result.model?.reasoningEfforts, REASONING_EFFORTS.filter((effort) => effort !== 'none'));
});

test('validates duplicate IDs and token limits', () => {
  const draft = { ...createModelDraft(), id: 'example' };
  const result = saveModelDraft(fixture(), draft);
  assert.equal(result.error, undefined);
  const provider = result.provider!;
  assert.equal(saveModelDraft(provider, draft).error, 'duplicate');
  assert.equal(saveModelDraft(provider, { ...draft, contextLength: '0' }, draft.id).error, 'context');
  assert.equal(saveModelDraft(provider, { ...draft, maxOutputTokens: '2.5' }, draft.id).error, 'output');
  assert.equal(saveModelDraft(provider, { ...draft, contextLength: '128', maxOutputTokens: '129' }, draft.id).error, 'limit');
});

test('edits a model in place, preserving test metadata until the ID changes', () => {
  const draft = { ...createModelDraft(), id: 'example' };
  const result = saveModelDraft(fixture(), draft);
  assert.equal(result.error, undefined);
  const previous = result.model!;
  const provider = { ...result.provider!, models: [{ ...previous, enabled: false, testStatus: 'passed' as const, latencyMs: 12 }] };
  const edited = saveModelDraft(provider, { ...draft, name: 'New name', contextLength: '4096', maxOutputTokens: '1024', efforts: [...REASONING_EFFORTS].reverse(), vision: true, pdf: true }, draft.id);
  assert.ok(edited.model);
  assert.equal(edited.provider.models.length, 1);
  assert.equal(edited.model.testStatus, 'passed');
  assert.equal(edited.model.latencyMs, 12);
  assert.equal(edited.model.enabled, false);
  assert.equal(edited.model.maxOutputTokens, 1024);
  assert.deepEqual(edited.model.reasoningEfforts, REASONING_EFFORTS);
  assert.deepEqual(edited.model.capabilities, { vision: true, pdf: true, reasoning: true });
  const renamed = saveModelDraft(edited.provider, { ...createModelDraft(edited.model), id: 'new-id' }, draft.id);
  assert.equal(renamed.model?.testStatus, 'untested');
  assert.equal(renamed.model?.latencyMs, undefined);
  assert.deepEqual(renamed.provider?.models.map((model) => model.id), ['new-id']);
});
