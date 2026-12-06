import { test } from 'node:test';
import assert from 'node:assert/strict';
import { normalizeEndpointPath, normalizeProviderEndpoint } from './provider-endpoints';
import { ByteLimitError, readLimitedText } from './http-limits';
import { createBuiltInProviders } from './providers-registry';
import { buildBackupPayload } from './db';

test('auto detects provider format and normalizes common full endpoints', () => {
  assert.deepEqual(normalizeProviderEndpoint('https://api.openai.com/v1/chat/completions','auto'), {baseUrl:'https://api.openai.com/v1',protocol:'openai-compatible'});
  assert.deepEqual(normalizeProviderEndpoint('https://api.anthropic.com/v1/messages','auto'), {baseUrl:'https://api.anthropic.com/v1',protocol:'anthropic-native'});
  assert.equal(normalizeProviderEndpoint('https://generativelanguage.googleapis.com/v1beta/openai','auto').protocol,'openai-compatible');
  assert.equal(normalizeProviderEndpoint('http://127.0.0.1:11434','auto').protocol,'ollama');
});

test('custom wire format keeps base path and normalizes the relative endpoint', () => {
  assert.deepEqual(normalizeProviderEndpoint('https://models.example/v2/gateway/','api','anthropic-native'),{baseUrl:'https://models.example/v2/gateway',protocol:'anthropic-native'});
  assert.equal(normalizeEndpointPath('custom/solve','/messages'),'/custom/solve');
  assert.equal(normalizeEndpointPath('','/messages'),'/messages');
  assert.throws(() => normalizeEndpointPath('https://models.example/solve','/messages'));
  assert.throws(() => normalizeProviderEndpoint('https://models.example/v1?key=demo','auto'));
  assert.throws(() => normalizeProviderEndpoint('http://models.example/v1','auto'));
});

test('bounded body reader handles Unicode, size limits and truncation', async () => {
  assert.equal(await readLimitedText(new Response('آب'),4),'آب');
  await assert.rejects(readLimitedText(new Response('آب'),3), ByteLimitError);
  await assert.rejects(readLimitedText(new Response('x',{headers:{'Content-Length':'200'}}),3), ByteLimitError);
  assert.equal(await readLimitedText(new Response('abcdef'),3,true),'abc');
});

test('safe export drops all custom header values and legacy URL credentials', () => {
  const [provider] = createBuiltInProviders();
  const testProvider = {...provider, baseUrl:'https://example:replace-me@models.example/v1?credential=replace-me', corsProxyUrl:'https://proxy.example/?credential=replace-me', customHeaders:[{id:'demo',key:'X-Custom',value:'replace-me',enabled:true}]};
  const backup = buildBackupPayload([testProvider],[],false);
  assert.equal(backup.providers[0].baseUrl,'https://models.example/v1');
  assert.doesNotMatch(JSON.stringify(backup),/replace-me/);
});
