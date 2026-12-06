import { ByteLimitError, MAX_API_REQUEST, MAX_API_RESPONSE, readLimitedText } from '../../../lib/http-limits';
import type { PagesFunction } from '../../_lib/cf';
import { FORWARDED_RESPONSE_HEADERS, proxyTarget, sameOriginJsonRequest } from '../../_lib/proxy-shared';
import { addUsage, randomUUID, rate, readSession, unseal } from '../../_lib/store';

function getCookie(request: Request, name: string): string | undefined {
  const header = request.headers.get('cookie') || '';
  for (const part of header.split(';')) {
    const eq = part.indexOf('=');
    if (eq === -1) continue;
    if (part.slice(0, eq).trim() === name) {
      return decodeURIComponent(part.slice(eq + 1).trim());
    }
  }
  return undefined;
}

type ManagedRow = {
  id: string;
  uid: string;
  name: string;
  endpoint: string;
  model: string;
  secret: string;
};

export const onRequestPost: PagesFunction = async (context) => {
  const { request, env, params } = context;

  if (!sameOriginJsonRequest(request)) {
    return Response.json({ error: 'Invalid request origin or content type' }, { status: 403 });
  }

  const current = await readSession(env, getCookie(request, 'pimx-session'));
  if (!current) {
    return Response.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const okRate = await rate(env, `managed:${current.user.id}`, 40, 60_000);
  if (!okRate) {
    return Response.json({ error: 'Rate limit exceeded' }, { status: 429 });
  }

  const id = String(params.id || '').trim();
  const row = await env.DB.prepare('SELECT id,uid,name,endpoint,model,secret FROM managed WHERE id=? AND uid=?')
    .bind(id, current.user.id)
    .first<ManagedRow>();
  if (!row) {
    return Response.json({ error: 'Provider assignment not found' }, { status: 404 });
  }

  const checked = proxyTarget(row.endpoint, env);
  if (!checked.ok) {
    return Response.json({ error: checked.reason }, { status: 400 });
  }

  let apiKey: string;
  try {
    apiKey = unseal(env, row.secret, `${current.user.id}:${row.id}`);
  } catch {
    return Response.json({ error: 'Managed credentials could not be decrypted' }, { status: 500 });
  }

  let bodyObj: Record<string, unknown>;
  try {
    const raw = await readLimitedText(request, MAX_API_REQUEST);
    bodyObj = JSON.parse(raw);
  } catch (error) {
    if (error instanceof ByteLimitError) {
      return Response.json({ error: 'Request too large' }, { status: 413 });
    }
    return Response.json({ error: 'Invalid JSON request body' }, { status: 400 });
  }

  if (!bodyObj || !Array.isArray(bodyObj.messages)) {
    return Response.json({ error: 'Invalid chat payload' }, { status: 400 });
  }

  // Honour the model the student explicitly selected in the UI; the stored
  // assignment is only a fallback for older clients that omit `model`.
  const requestedModel =
    typeof bodyObj.model === 'string' && bodyObj.model.trim() ? bodyObj.model.trim() : row.model;
  const upstreamPayload = {
    ...bodyObj,
    model: requestedModel,
  };

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 90_000);
  const onAbort = () => controller.abort();
  request.signal.addEventListener('abort', onAbort, { once: true });

  const eventId = `managed-${randomUUID()}`;
  const providerId = `managed-${row.id}`;
  const providerName = row.name;

  try {
    const upstream = await fetch(checked.url.toString(), {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify(upstreamPayload),
      redirect: 'manual',
      signal: controller.signal,
    });

    if (upstream.status >= 300 && upstream.status < 400) {
      void upstream.body?.cancel().catch(() => undefined);
      return Response.json({ error: 'Upstream redirects are not permitted' }, { status: 502 });
    }

    const resHeaders = new Headers({ 'Cache-Control': 'no-store' });
    for (const h of FORWARDED_RESPONSE_HEADERS) {
      const val = upstream.headers.get(h);
      if (val) resHeaders.set(h, val);
    }

    const ct = (upstream.headers.get('content-type') || '').toLowerCase();
    if (ct.includes('text/event-stream') && upstream.body) {
      let recorded = false;
      let tail = '';
      const decoder = new TextDecoder();

      const inspector = new TransformStream<Uint8Array, Uint8Array>({
        transform(chunk, controllerStream) {
          controllerStream.enqueue(chunk);
          tail = (tail + decoder.decode(chunk, { stream: true })).slice(-8192);
          const matches = tail.match(/"usage"\s*:\s*\{[^}]+\}/g);
          if (matches && matches.length > 0) {
            const last = matches[matches.length - 1];
            try {
              const parsed = JSON.parse(`{${last}}`).usage as {
                total_tokens?: number;
                prompt_tokens?: number;
                completion_tokens?: number;
              };
              const total =
                typeof parsed?.total_tokens === 'number'
                  ? parsed.total_tokens
                  : typeof parsed?.prompt_tokens === 'number' &&
                      typeof parsed?.completion_tokens === 'number'
                    ? parsed.prompt_tokens + parsed.completion_tokens
                    : null;
              if (total !== null && !recorded) {
                recorded = true;
                context.waitUntil(
                  addUsage(env, current.user.id, eventId, total, {
                    inputTokens: parsed.prompt_tokens ?? null,
                    outputTokens: parsed.completion_tokens ?? null,
                    providerId,
                    providerName,
                  }).catch(() => undefined),
                );
              }
            } catch {
              // ignore partial chunk parse
            }
          }
        },
        flush() {
          if (!recorded && upstream.ok) {
            recorded = true;
            context.waitUntil(
              addUsage(env, current.user.id, eventId, null, {
                providerId,
                providerName,
              }).catch(() => undefined),
            );
          }
        },
      });

      return new Response(upstream.body.pipeThrough(inspector), {
        status: upstream.status,
        headers: resHeaders,
      });
    }

    const text = await readLimitedText(upstream, MAX_API_RESPONSE, true);
    if (upstream.ok) {
      let total: number | null = null;
      let promptTok: number | null = null;
      let compTok: number | null = null;
      try {
        const parsed = JSON.parse(text) as {
          usage?: { total_tokens?: number; prompt_tokens?: number; completion_tokens?: number };
        };
        if (parsed?.usage) {
          promptTok = typeof parsed.usage.prompt_tokens === 'number' ? parsed.usage.prompt_tokens : null;
          compTok =
            typeof parsed.usage.completion_tokens === 'number'
              ? parsed.usage.completion_tokens
              : null;
          total =
            typeof parsed.usage.total_tokens === 'number'
              ? parsed.usage.total_tokens
              : promptTok !== null && compTok !== null
                ? promptTok + compTok
                : null;
        }
      } catch {
        // non-JSON response
      }
      context.waitUntil(
        addUsage(env, current.user.id, eventId, total, {
          inputTokens: promptTok,
          outputTokens: compTok,
          providerId,
          providerName,
        }).catch(() => undefined),
      );
    }

    return new Response(text, { status: upstream.status, headers: resHeaders });
  } catch (error) {
    if (error instanceof DOMException && error.name === 'AbortError') {
      return Response.json({ error: 'Upstream request timed out' }, { status: 504 });
    }
    return Response.json({ error: 'Upstream request failed' }, { status: 502 });
  } finally {
    clearTimeout(timeout);
    request.signal.removeEventListener('abort', onAbort);
  }
};
