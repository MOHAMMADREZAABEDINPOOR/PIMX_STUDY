import { ByteLimitError, MAX_API_RESPONSE, MAX_PROXY_ENVELOPE, readLimitedText } from '../../lib/http-limits';
import type { PagesFunction } from '../_lib/cf';
import {
  clientIp,
  FORWARDED_RESPONSE_HEADERS,
  HOP_BY_HOP_REQUEST_HEADERS,
  proxyTarget,
  sameOriginJsonRequest,
} from '../_lib/proxy-shared';
import { rate } from '../_lib/store';

export const onRequestPost: PagesFunction = async ({ request, env }) => {
  if (!sameOriginJsonRequest(request)) {
    return Response.json({ error: 'Invalid request origin or content type' }, { status: 403 });
  }

  try {
    const allowed = await rate(env, `proxy:${clientIp(request)}`, 24, 60_000);
    if (!allowed) {
      return Response.json({ error: 'Rate limit exceeded' }, { status: 429 });
    }
  } catch {
    // Allow request if rate table transiently unavailable
  }

  let payload: {
    url?: string;
    method?: string;
    headers?: Record<string, string>;
    body?: string;
  };

  try {
    const raw = await readLimitedText(request, MAX_PROXY_ENVELOPE);
    payload = JSON.parse(raw);
  } catch (error) {
    if (error instanceof ByteLimitError) {
      return Response.json({ error: 'Payload too large' }, { status: 413 });
    }
    return Response.json({ error: 'Invalid JSON request body' }, { status: 400 });
  }

  if (!payload || typeof payload.url !== 'string') {
    return Response.json({ error: 'Target URL is required' }, { status: 400 });
  }

  const check = proxyTarget(payload.url, env);
  if (!check.ok) {
    return Response.json({ error: check.reason }, { status: 400 });
  }

  const method = payload.method?.toUpperCase() === 'GET' ? 'GET' : 'POST';
  const outboundHeaders = new Headers();
  if (payload.headers && typeof payload.headers === 'object') {
    for (const [k, v] of Object.entries(payload.headers)) {
      if (typeof v !== 'string') continue;
      const lower = k.toLowerCase();
      if (HOP_BY_HOP_REQUEST_HEADERS.has(lower) || lower.startsWith('sec-')) continue;
      outboundHeaders.set(k, v);
    }
  }
  if (method === 'POST' && !outboundHeaders.has('content-type')) {
    outboundHeaders.set('content-type', 'application/json');
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 90_000);
  const onAbort = () => controller.abort();
  request.signal.addEventListener('abort', onAbort, { once: true });

  try {
    const upstream = await fetch(check.url.toString(), {
      method,
      headers: outboundHeaders,
      body: method === 'POST' ? payload.body : undefined,
      redirect: 'manual',
      signal: controller.signal,
    });

    if (upstream.status >= 300 && upstream.status < 400) {
      void upstream.body?.cancel().catch(() => undefined);
      return Response.json({ error: 'Upstream redirects are not permitted' }, { status: 502 });
    }

    const resHeaders = new Headers({ 'Cache-Control': 'no-store' });
    for (const name of FORWARDED_RESPONSE_HEADERS) {
      const val = upstream.headers.get(name);
      if (val) resHeaders.set(name, val);
    }

    const contentType = (upstream.headers.get('content-type') || '').toLowerCase();
    if (contentType.includes('text/event-stream') && upstream.body) {
      return new Response(upstream.body, {
        status: upstream.status,
        headers: resHeaders,
      });
    }

    const bodyText = await readLimitedText(upstream, MAX_API_RESPONSE, true);
    return new Response(bodyText, {
      status: upstream.status,
      headers: resHeaders,
    });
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
