import assert from 'node:assert/strict';
import test from 'node:test';
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { buildChatRequest, streamStudyCompletion } from './api-router';
import { resolveStudyRoute, supportedEffort } from './study-routing';
import { gatherTeamNotes } from './study-team';
import { splitStudyProgress } from './study-progress';
import { extractAiReaction, stripRepeatedGreeting, stripStreamingAiReaction, STUDY_REACTIONS } from './reactions';
import { createBuiltInProviders } from './providers-registry';
import {
  createThinkTagStreamSplitter,
  parseAnthropicSseLine,
  parseGeminiSseLine,
  parseOpenAISseLine,
  splitThinkTags,
} from './stream-parsers';
import type { ChatMessage, ModelConfig, ProviderConfig, ProviderProtocol } from './types';

const model = (id:string,vision=true):ModelConfig => ({id,name:id,enabled:true,providerId:'mock',isCustom:true,capabilities:{vision,pdf:true,reasoning:true},reasoningEfforts:['high'],maxOutputTokens:5000,testStatus:'untested'});
const deep = model('deepseek-chosen');
const other = model('gpt-luna');
const provider:ProviderConfig = {...createBuiltInProviders()[0],id:'mock',isCustom:true,baseUrl:'http://127.0.0.1:43123/v1',protocol:'openai-compatible',chatEndpoint:'/solve',models:[other,deep],apiKeys:[],apiKey:'',customHeaders:[],useCorsProxy:false};
const url = 'data:image/png;base64,aGVsbG8=';
const photo:ChatMessage = {id:'u',conversationId:'c',role:'user',content:'',createdAt:1,attachments:[{id:'photo',name:'question.png',kind:'image',size:5,mimeType:'image/png',dataUrl:url}]};

test('selection never silently switches to a different imported model or provider',()=>{
  assert.equal(resolveStudyRoute({type:'model',providerId:'mock',modelId:deep.id},[],[provider])[0].model.id,deep.id);
  assert.deepEqual(resolveStudyRoute({type:'model',providerId:'mock',modelId:'unavailable'},[],[provider]),[]);
  assert.deepEqual(resolveStudyRoute(null,[],[provider]),[]);
});

test('image stays binary and explicitly selected reasoning is encoded across wire formats',()=>{
  for (const protocol of ['openai-compatible','anthropic-native','gemini-native'] as const) {
    const req=buildChatRequest({provider:{...provider,protocol},apiKeyValue:'example',model:protocol==='gemini-native'?{...deep,id:'gemini-2.5-flash'}:deep,messages:[photo],studyMode:'default',stream:false,reasoningEffort:'high'});
    const body=JSON.parse(req.body);
    if(protocol==='openai-compatible') {
      assert.equal(body.model,deep.id);assert.equal(body.messages[1].content.find((part:{type:string})=>part.type==='image_url').image_url.url,url);assert.equal(body.messages[1].content.find((part:{type:string})=>part.type==='image_url').image_url.detail,'high');assert.equal(body.reasoning_effort,'high');assert.equal(body.max_completion_tokens,5000);
    } else if(protocol==='anthropic-native') {
      assert.equal(body.messages[0].content[0].source.data,'aGVsbG8=');assert.equal(body.thinking.type,'enabled');
    } else {
      assert.equal(body.contents[0].parts[0].inline_data.data,'aGVsbG8=');assert.equal(body.generationConfig.thinkingConfig.thinkingBudget,8192);
    }
  }
});

test('reasoning tokens are separated from visible study answers across protocols and think tags', async (t) => {
  assert.deepEqual(parseOpenAISseLine('data: {"choices":[{"delta":{"reasoning_content":"New idea: maybe..."}}]}'), { reasoningDelta: 'New idea: maybe...' });
  assert.deepEqual(parseAnthropicSseLine('data: {"type":"content_block_delta","delta":{"type":"thinking_delta","thinking":"hidden"}}'), { reasoningDelta: 'hidden' });
  assert.deepEqual(parseGeminiSseLine('data: {"candidates":[{"content":{"parts":[{"thought":true,"text":"plan"},{"text":"جواب"}]}}]}'), { delta: 'جواب', reasoningDelta: 'plan' });
  assert.deepEqual(splitThinkTags('<think>internal English</think>\nپاسخ نهایی'), { content: 'پاسخ نهایی', reasoning: 'internal English' });

  const splitter = createThinkTagStreamSplitter();
  const a = splitter.push('<thi');
  const b = splitter.push('nk>rough');
  const c = splitter.push('</thi');
  const d = splitter.push('nk>جواب');
  const e = splitter.end();
  assert.equal(a.content + b.content + c.content + d.content + e.content, 'جواب');
  assert.equal(a.reasoning + b.reasoning + c.reasoning + d.reasoning + e.reasoning, 'rough');

  t.mock.method(globalThis, 'fetch', async () =>
    new Response(
      [
        'data: {"choices":[{"delta":{"reasoning_content":"New idea: speculative"}}]}',
        'data: {"choices":[{"delta":{"content":"<think>more thought</think>صورت سؤال"}}]}',
        'data: [DONE]',
      ].join('\n\n'),
      { headers: { 'Content-Type': 'text/event-stream' } }
    )
  );
  let visible = '';
  let thinking = '';
  await streamStudyCompletion({
    candidates: [{ provider, model: deep }],
    messages: [photo],
    studyMode: 'default',
    signal: new AbortController().signal,
    callbacks: {
      onDelta: (c) => { visible += c; },
      onReasoningDelta: (c) => { thinking += c; },
      onComplete: () => {},
      onError: (e) => assert.fail(e.rawMessage),
    },
  });
  assert.equal(visible, 'صورت سؤال');
  assert.equal(thinking, 'New idea: speculativemore thought');

  t.mock.restoreAll();
  t.mock.method(globalThis, 'fetch', async () =>
    new Response(
      'data: {"choices":[{"delta":{"reasoning_content":"only thinking"}}]}\n\ndata: [DONE]\n\n',
      { headers: { 'Content-Type': 'text/event-stream' } }
    )
  );
  let emptyAnswerErr = '';
  let leakedToAnswer = '';
  await streamStudyCompletion({
    candidates: [{ provider, model: deep }],
    messages: [photo],
    studyMode: 'default',
    signal: new AbortController().signal,
    callbacks: {
      onDelta: (c) => { leakedToAnswer += c; },
      onComplete: () => assert.fail('Should not succeed with only reasoning'),
      onError: (e) => { emptyAnswerErr = e.rawMessage; },
    },
  });
  assert.equal(leakedToAnswer, '');
  assert.match(emptyAnswerErr, /only internal reasoning/i);
});

test('all provider protocols preserve a Persian worked answer and its single numbered final section', async (t) => {
  const worked = 'ابتدا مسافت را بر زمان تقسیم می‌کنیم.';
  const final = '۱. تندی متوسط در ۱۰ متر و ۲ ثانیه چقدر است؟ پاسخ: ۵ متر بر ثانیه.\n۲. در ۴ متر و ۲ ثانیه چقدر است؟ پاسخ: ۲ متر بر ثانیه.';
  const status = 'تندی متوسط را از مسافت و زمان حساب می‌کنم.';
  const answer = `${worked}\n\n${final}`;
  const chunks = ['<study_pro', `gress>${status}</study_progress>\n${worked}\n\n`, final];
  const protocols: ProviderProtocol[] = ['openai-compatible', 'gemini-native', 'anthropic-native', 'ollama', 'cloudflare-ai'];
  for (const protocol of protocols) {
    for (const stream of [true, false]) {
      await t.test(`${protocol}, ${stream ? 'stream' : 'JSON'}`, async (fixture) => {
        const packet = (text: string) => {
          switch (protocol) {
            case 'gemini-native': return { candidates: [{ content: { parts: [{ text }] } }] };
            case 'anthropic-native': return stream
              ? { type: 'content_block_delta', delta: { type: 'text_delta', text } }
              : { content: [{ type: 'text', text }] };
            case 'ollama': return { message: { content: text } };
            case 'cloudflare-ai': return stream ? { response: text } : { result: { response: text } };
            default: return { choices: [{ [stream ? 'delta' : 'message']: { content: text } }] };
          }
        };
        fixture.mock.method(globalThis, 'fetch', async (_url: string, request: RequestInit) => {
          const requestBody = JSON.parse(String(request.body));
          const prompt = requestBody.systemInstruction?.parts[0]?.text ?? requestBody.system ?? requestBody.messages[0].content;
          assert.match(JSON.stringify(prompt), /repeat each full question/);
          assert.match(JSON.stringify(prompt), /nothing after it in the visible answer/);
          const ndjson = protocol === 'ollama';
          const payload = stream
            ? chunks.map((chunk) => `${ndjson ? '' : 'data: '}${JSON.stringify(packet(chunk))}`).join(ndjson ? '\n' : '\n\n')
            : JSON.stringify(packet(chunks.join('')));
          return new Response(payload, { headers: { 'Content-Type': !stream ? 'application/json' : ndjson ? 'application/x-ndjson' : 'text/event-stream' } });
        });
        let text = '';
        let completed = false;
        await streamStudyCompletion({
          candidates: [{ provider: { ...provider, protocol }, model: deep }],
          messages: [{ ...photo, attachments: [], content: 'اول آموزش بده و آخر فقط سؤال‌های کامل و جواب‌های نهایی را بنویس.' }],
          studyMode: 'default', stream, signal: new AbortController().signal,
          callbacks: {
            onDelta: (delta) => { text += delta; },
            onComplete: () => { completed = true; },
            onError: (e) => assert.fail(e.rawMessage),
          },
        });
        assert.equal(completed, true);
        assert.deepEqual(splitStudyProgress(text), { answer, progress: status });
      });
    }
  }
});

test('bundled lecture archives exist for both physics and discrete agents (including Session 02)', async () => {
  const physicsSession = await readFile(join(process.cwd(), 'lib', 'agent-profiles', 'physics', 'session-01.md'), 'utf8');
  const discreteSession1 = await readFile(join(process.cwd(), 'lib', 'agent-profiles', 'discrete', 'session-01.md'), 'utf8');
  const discreteSession2 = await readFile(join(process.cwd(), 'lib', 'agent-profiles', 'discrete', 'session-02.md'), 'utf8');
  const agentsData = await readFile(join(process.cwd(), 'functions', '_lib', 'agents-data.ts'), 'utf8');
  assert.match(physicsSession, /70.*25/);
  assert.match(physicsSession, /صفحهٔ ۴ PDF/);
  assert.match(discreteSession1, /5x\^2\+2x-7=0/);
  assert.match(discreteSession2, /z\^6.*-64/);
  assert.match(discreteSession2, /e\^\{i\\theta\}/);
  assert.match(discreteSession2, /p \\Rightarrow q/);
  assert.match(agentsData, /جلسهٔ ۰۲/);
  assert.match(agentsData, /z\^6/);
});

test('50 study reactions and AI reaction tag extraction work cleanly', () => {
  assert.equal(STUDY_REACTIONS.length, 50);
  assert.equal(new Set(STUDY_REACTIONS).size, 50);
  assert.equal(stripStreamingAiReaction('عالی حل شد\n<ai_rea'), 'عالی حل شد');
  assert.deepEqual(extractAiReaction('<ai_react>🎯</ai_react>\nپاسخ دقیق است.'), {
    cleanText: 'پاسخ دقیق است.',
    aiReaction: '🎯',
  });
  assert.equal(
    stripRepeatedGreeting('سلام محمدرضا! چجوری می‌تونم کمکت کنم؟\n\nجواب کوتاه است.', true),
    'جواب کوتاه است.',
  );
  assert.equal(stripRepeatedGreeting('سلام محمدرضا، حل کن: x+1=2', true), 'حل کن: x+1=2');
  assert.equal(stripRepeatedGreeting('سلامت باشید، جواب ۲ است.', true), 'سلامت باشید، جواب ۲ است.');
  assert.equal(stripRepeatedGreeting('سلام! چطوری؟\nجواب', false), 'سلام! چطوری؟\nجواب');
  const genericModel = { ...deep, reasoningEfforts: undefined };
  assert.equal(supportedEffort(genericModel, 'high'), 'high');
  assert.equal(supportedEffort(genericModel, 'none'), undefined);
});

test('unsupported image does not send a text-only request; accepted stream reports serving model and usage',async t=>{
  const fetchMock=t.mock.method(globalThis,'fetch',async (_url:RequestInfo | URL,init?:RequestInit)=>{
    assert.equal(JSON.parse(String(init?.body)).model,deep.id);
    return new Response('data: {"model":"fixture-served","choices":[{"delta":{"content":"answer"}}]}\n\ndata: {"usage":{"prompt_tokens":7,"completion_tokens":4,"total_tokens":11},"choices":[]}\n\ndata: [DONE]\n\n',{headers:{'Content-Type':'text/event-stream'}});
  });
  const common={messages:[photo],studyMode:'default' as const,signal:new AbortController().signal};
  let rejected = '';
  await streamStudyCompletion({...common,candidates:[{provider,model:model(deep.id,false)}],callbacks:{onDelta:()=>{},onComplete:()=>assert.fail(),onError:e=>{rejected=e.kind;}}});
  assert.equal(rejected,'file_error');assert.equal(fetchMock.mock.callCount(),0);
  let actual: string|undefined, tokens:number|undefined;
  await streamStudyCompletion({...common,candidates:[{provider,model:deep}],callbacks:{onDelta:()=>{},onComplete:m=>{actual=m.reportedModelId;},onError:e=>assert.fail(e.rawMessage),onUsage:(_p,_m,u)=>{tokens=u?.totalTokens;}}});
  assert.equal(actual,'fixture-served');assert.equal(tokens,11);
});

test('two study workers start concurrently, use assigned model IDs, and both report usage',async t=>{
  const ids:string[]=[]; let settle!:()=>void;
  const both=new Promise<void>(resolve=>{settle=resolve;});
  t.mock.method(globalThis,'fetch',async (_url:RequestInfo | URL,init?:RequestInit)=>{
    const req=JSON.parse(String(init?.body)); ids.push(req.model);
    if(ids.length===2)settle();
    await both;
    return Response.json({choices:[{message:{content:`work from ${req.model}`}}],usage:{total_tokens:20}});
  });
  let reports=0;
  const result=await gatherTeamNotes({agent:'physics',team:{enabled:true,roles:{reviewer:{providerId:'mock',modelId:other.id}}},candidates:[{provider,model:deep}],providers:[provider],messages:[photo],studyMode:'default',instructions:'Solve for students',signal:new AbortController().signal,onUsage:()=>{reports++;}});
  assert.deepEqual(ids,[deep.id,other.id]);assert.match(result.notes,/solver:[\s\S]+reviewer:/);assert.equal(reports,2);
});
