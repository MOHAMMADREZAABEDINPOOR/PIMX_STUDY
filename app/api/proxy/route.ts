import { NextRequest, NextResponse } from 'next/server';
import { ByteLimitError, MAX_API_RESPONSE, MAX_API_REQUEST, MAX_PROXY_ENVELOPE, readLimitedText } from '@/lib/http-limits';
import { requestPinned, proxyTarget } from '@/lib/server-proxy';
import { withinRateLimit, isSameSiteJson } from '@/lib/request-guard';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const permittedHeaders = new Set(['authorization','content-type','x-api-key','x-goog-api-key','anthropic-version','anthropic-beta','http-referer','x-title','api-key','accept']);
let inFlight = 0;
function fail(error: string, status: number) {
  return NextResponse.json({ error }, { status, headers:{'Cache-Control':'no-store', ...(status === 429 ? {'Retry-After':'60'} : {})} });
}

export async function POST(req: NextRequest) {
  if (!process.env.PROXY_ALLOWED_HOSTS?.trim()) return fail('Built-in proxy is not enabled on this deployment', 400);
  if (!isSameSiteJson(req)) return fail('Only same-origin JSON requests are allowed', 403);
  if (inFlight >= 8 || !withinRateLimit(req,'proxy',24,120)) return fail('Too many requests. Try again in a minute', 429);
  inFlight++;
  const signal = AbortSignal.any([req.signal, AbortSignal.timeout(120_000)]);
  let streaming = false;
  try {
    const payload: unknown = JSON.parse(await readLimitedText(req, MAX_PROXY_ENVELOPE));
    if (!payload || typeof payload !== 'object' || Array.isArray(payload) || !('targetUrl' in payload) || typeof payload.targetUrl !== 'string' || payload.targetUrl.length > 4096) return fail('Invalid proxy target',400);
    const check = proxyTarget(payload.targetUrl);
    if (!check.ok) return fail(check.reason,400);
    if (!('method' in payload) || (payload.method !== 'GET' && payload.method !== 'POST')) return fail('Supported methods: GET and POST',400);
    const outbound: Record<string,string> = {};
    if ('headers' in payload && payload.headers !== undefined) {
      if (!payload.headers || typeof payload.headers !== 'object' || Array.isArray(payload.headers) || Object.keys(payload.headers).length > 20) return fail('Invalid headers',400);
      for (const [name,value] of Object.entries(payload.headers)) {
        const key = name.toLowerCase();
        if (!permittedHeaders.has(key)) continue;
        if (typeof value !== 'string' || !/^[\x20-\x7e]{1,4096}$/.test(value)) return fail('Invalid header value',400);
        outbound[key] = value;
      }
    }
    let body: string | undefined;
    if (payload.method === 'POST') {
      if (!('body' in payload) || typeof payload.body !== 'string' || !payload.body.length) return fail('A JSON body is required',400);
      if (Buffer.byteLength(payload.body) > MAX_API_REQUEST) return fail('Payload too large',413);
      const document: unknown = JSON.parse(payload.body);
      if (typeof document !== 'object' || document === null || Array.isArray(document)) return fail('A JSON object is required',400);
      body = payload.body;
      outbound['content-type'] = 'application/json';
    }
    const upstream = await requestPinned(check.url,{method:payload.method,headers:outbound,body,signal});
    if (upstream.status < 200 || upstream.status >= 300) {
      void upstream.body.cancel().catch(() => undefined);
      const status = upstream.status >= 400 && upstream.status <= 599 ? upstream.status : 502;
      const descriptions: Record<number,string> = {401:'Provider rejected the API key',403:'Provider denied access',402:'Provider reports insufficient credit',404:'Provider endpoint not found',413:'Provider payload too large',429:'Provider rate limit reached'};
      return fail(descriptions[status] ?? 'Provider request failed',status);
    }
    const type = upstream.type.split(';')[0].trim().toLowerCase();
    if (!['application/json','text/event-stream','application/x-ndjson','application/ndjson'].includes(type)) {
      void upstream.body.cancel().catch(() => undefined);
      return fail('Provider did not return a supported response type',502);
    }
    const reader = upstream.body.getReader();
    let total = 0, released = false;
    function release() { if (!released) { released = true; inFlight--; } }
    function abort() { void reader.cancel(signal.reason).catch(() => undefined); release(); }
    if (signal.aborted) { void reader.cancel().catch(() => undefined); return fail('Provider request timed out',504); }
    signal.addEventListener('abort',abort,{once:true});
    const finish = () => { signal.removeEventListener('abort',abort); release(); };
    const limited = new ReadableStream<Uint8Array>({
      async pull(controller) {
        try {
          const chunk = await reader.read();
          if (signal.aborted) throw new Error('Provider timed out');
          if (chunk.done) { finish(); controller.close(); return; }
          total += chunk.value.byteLength;
          if (total > MAX_API_RESPONSE) throw new ByteLimitError();
          controller.enqueue(chunk.value);
        } catch (e) { finish(); void reader.cancel().catch(() => undefined); controller.error(e); }
      },
      cancel(reason) { finish(); return reader.cancel(reason); },
    });
    streaming = true;
    return new NextResponse(limited,{ status:200, headers:{ 'Content-Type':type, 'Cache-Control':'no-store', 'X-Accel-Buffering':'no' } });
  } catch (e) {
    if (e instanceof ByteLimitError) return fail('Payload too large',413);
    if (e instanceof SyntaxError) return fail('Invalid JSON request body',400);
    return signal.aborted ? fail('Provider request timed out',504) : fail('Unable to connect to the configured provider',502);
  } finally { if (!streaming) inFlight--; }
}
