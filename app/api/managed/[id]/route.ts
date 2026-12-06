import { NextRequest, NextResponse } from 'next/server';
import { randomUUID } from 'node:crypto';
import { accountDb, addUsage, rate, readSession, unseal } from '@/lib/account-store';
import { ByteLimitError, MAX_API_REQUEST, MAX_API_RESPONSE, readLimitedText } from '@/lib/http-limits';
import { isSameSiteJson } from '@/lib/request-guard';
import { proxyTarget, requestPinned } from '@/lib/server-proxy';
import { mergeReportedUsage, parseReportedUsage, parseReportedUsageLine, type ReportedUsage } from '@/lib/usage';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
const fail = (error: string, status: number) => NextResponse.json({ error }, { status, headers: { 'Cache-Control': 'no-store' } });

export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  if (!isSameSiteJson(req)) return fail('Invalid origin', 403);
  const signal = AbortSignal.any([req.signal, AbortSignal.timeout(90_000)]);
  try {
    const current = readSession(req.cookies.get('pimx-session')?.value);
    if (!current) return fail('Sign in again to use the assigned provider', 401);
    const { id } = await params;
    const { user } = current;
    const assigned = accountDb().prepare('SELECT endpoint,model,secret FROM managed WHERE id=? AND uid=?').get(id, user.id);
    if (!assigned) return fail('Provider not assigned', 404);
    if (!rate('managed:global', 100, 60_000) || !rate(`managed:${user.id}`, 12, 60_000)) return fail('Rate limit reached', 429);
    const endpoint = proxyTarget(String(assigned.endpoint));
    if (!endpoint.ok) return fail('Provider unavailable', 503);
    const input = JSON.parse(await readLimitedText(req, MAX_API_REQUEST));
    if (!input || !Array.isArray(input.messages) || input.messages.length > 150) return fail('Invalid chat messages', 400);
    const max = Number(input.max_tokens ?? input.max_completion_tokens ?? 4096);
    const tokens = Number.isFinite(max) ? Math.min(8192, Math.max(1, Math.floor(max))) : 4096;
    // Honour the model the student explicitly selected in the UI. The stored
    // assignment is only a fallback so a stale admin default can never silently
    // replace the chosen model.
    const requestedModel =
      typeof input.model === 'string' && input.model.trim() ? input.model.trim() : String(assigned.model);
    const payload = {
      model: requestedModel, messages: input.messages, stream: input.stream === true,
      ...(input.stream === true && input.stream_options?.include_usage === true ? { stream_options: { include_usage: true } } : {}),
      [input.max_completion_tokens !== undefined ? 'max_completion_tokens' : 'max_tokens']: tokens,
      ...(typeof input.temperature === 'number' && input.temperature >= 0 && input.temperature <= 2 ? { temperature: input.temperature } : {}),
      ...(typeof input.reasoning_effort === 'string' && /^(none|minimal|low|medium|high|xhigh|max)$/.test(input.reasoning_effort) ? { reasoning_effort: input.reasoning_effort } : {}),
    };
    const upstream = await requestPinned(endpoint.url, { method: 'POST', body: JSON.stringify(payload), headers: {
      authorization: `Bearer ${unseal(String(assigned.secret), `${user.id}:${id}`)}`, 'content-type': 'application/json',
    }, signal });
    if (upstream.status < 200 || upstream.status >= 300) {
      await upstream.body.cancel().catch(() => undefined);
      return fail('Assigned provider could not answer', upstream.status >= 400 && upstream.status <= 599 ? upstream.status : 502);
    }
    const type = upstream.type.split(';')[0].trim();
    if (type !== 'application/json' && type !== 'text/event-stream') {
      await upstream.body.cancel().catch(() => undefined);
      return fail('Unsupported provider response', 502);
    }
    const eventId = randomUUID();
    const store = (usage?: ReportedUsage) => {
      const total = usage?.totalTokens ?? (usage?.inputTokens !== undefined && usage.outputTokens !== undefined ? usage.inputTokens + usage.outputTokens : null);
      addUsage(user.id, `server-${eventId}`, total);
    };
    const reader = upstream.body.getReader();
    const decoder = new TextDecoder();
    let count = 0;
    let pending = '';
    let usage: ReportedUsage | undefined;
    const readLine = (line: string) => { usage = mergeReportedUsage(usage, parseReportedUsageLine('openai-compatible', line)); };
    const stream = new ReadableStream<Uint8Array>({
      async pull(controller) {
        try {
          const chunk = await reader.read();
          if (chunk.done) {
            pending += decoder.decode();
            if (type === 'application/json') {
              try { usage = parseReportedUsage('openai-compatible', JSON.parse(pending)); } catch { /* upstream usage unavailable */ }
            } else readLine(pending);
            store(usage);
            controller.close();
            return;
          }
          count += chunk.value.byteLength;
          if (count > MAX_API_RESPONSE) throw new ByteLimitError();
          pending += decoder.decode(chunk.value, { stream: true });
          if (type === 'text/event-stream') {
            const lines = pending.split('\n');
            pending = lines.pop() ?? '';
            lines.forEach(readLine);
          }
          controller.enqueue(chunk.value);
        } catch (error) {
          void reader.cancel().catch(() => undefined);
          try { store(usage); } catch { /* session or account may have been removed */ }
          controller.error(error);
        }
      },
      cancel(reason) {
        try { store(usage); } catch { /* session or account may have been removed */ }
        return reader.cancel(reason);
      },
    });
    return new NextResponse(stream, { headers: { 'Content-Type': type, 'Cache-Control': 'no-store', 'X-Accel-Buffering': 'no' } });
  } catch (error) {
    if (error instanceof ByteLimitError) return fail('Request is too large', 413);
    if (error instanceof SyntaxError) return fail('Invalid JSON', 400);
    return fail('Assigned provider unavailable', signal.aborted ? 504 : 502);
  }
}
