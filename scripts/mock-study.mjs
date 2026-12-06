// Loopback-only demo service for manual UI tests. Does not solve problems.
import { createServer } from 'node:http';
const origin = process.env.DARSAI_TEST_ORIGIN || 'http://127.0.0.1:4321';
const headers = { 'Access-Control-Allow-Origin':origin, 'Access-Control-Allow-Headers':'content-type,authorization,x-api-key,anthropic-version,anthropic-dangerous-direct-browser-access', 'Access-Control-Allow-Methods':'GET,POST,OPTIONS', Vary:'Origin' };
createServer(async (req,res) => {
  if (req.headers.origin && req.headers.origin !== origin) { res.writeHead(403).end(); return; }
  if (req.method === 'OPTIONS') { res.writeHead(204,headers).end(); return; }
  if (req.method === 'GET' && req.url?.endsWith('/models')) { res.writeHead(200,{...headers,'Content-Type':'application/json'}).end(JSON.stringify({data:[{id:'darsai-ui-mock'}]})); return; }
  if (req.method !== 'POST' || !['/v1/chat/completions','/v1/solve','/v1/messages'].includes(req.url)) { res.writeHead(404,headers).end(); return; }
  let raw = '';
  for await (const chunk of req) { raw += chunk; if (raw.length > 1_000_000) { res.writeHead(413,headers).end(); return; } }
  let body;
  try { body = JSON.parse(raw); } catch { res.writeHead(400,headers).end(); return; }
  const anthropic = req.url === '/v1/messages';
  const matchingAuth = anthropic
    ? Boolean(req.headers['x-api-key'] && req.headers['anthropic-version'] && !req.headers.authorization)
    : /^Bearer \S+/.test(req.headers.authorization || '') && !req.headers['x-api-key'];
  if (!matchingAuth || !Array.isArray(body?.messages) || typeof body.model !== 'string') {
    res.writeHead(400,{...headers,'Content-Type':'application/json'}).end(JSON.stringify({error:'Mock expected the matching protocol and demo authorization header.'})); return;
  }
  const image = body.messages.some(m=>Array.isArray(m.content) && m.content.some(p=>p.type==='image_url' || p.type==='image'));
  if (process.env.DARSAI_TEST_TRACE === '1') console.info(req.method,req.url,anthropic ? 'anthropic' : 'openai',body.stream ? 'stream' : 'json',String(body.model).replace(/[^\w.\-/]/g,'').slice(0,100),image?'image':'text');
  const last = JSON.stringify(body.messages.slice(-1));
  const answer = last.includes('Reply with OK') ? 'OK' : last.includes('آزمایش پاسخ') ? '## نتیجهٔ آزمایشی\nاین پاسخ ساختگی برای آزمون رابط است، نه حل درسی.' : '```darsai-question\n{"question":"برای تست، فرض ساده را انتخاب می‌کنی؟","options":["بله، آزمایش پاسخ","نه، آزمایش پاسخ"]}\n```';
  const usage = {prompt_tokens:150,completion_tokens:30,total_tokens:180};
  if (!body.stream) { res.writeHead(200,{...headers,'Content-Type':'application/json'}).end(JSON.stringify(anthropic?{model:body.model,content:[{type:'text',text:answer}],usage:{input_tokens:150,output_tokens:30}}:{model:body.model,choices:[{message:{content:answer}}],usage})); return; }
  res.writeHead(200,{...headers,'Content-Type':'text/event-stream'});
  const event = x=>res.write(`data: ${JSON.stringify(x)}\n\n`);
  if (anthropic) event({type:'message_start',message:{model:body.model,usage:{input_tokens:150}}});
  for (const text of answer.match(/[^]{1,18}/g) || []) event(anthropic?{type:'content_block_delta',delta:{type:'text_delta',text}}:{model:body.model,choices:[{delta:{content:text}}]});
  event(anthropic?{type:'message_delta',usage:{output_tokens:30}}:{choices:[],usage});
  res.end(anthropic?'data: {"type":"message_stop"}\n\n':'data: [DONE]\n\n');
}).listen(Number(process.env.DARSAI_TEST_PORT || 4322),'127.0.0.1');
