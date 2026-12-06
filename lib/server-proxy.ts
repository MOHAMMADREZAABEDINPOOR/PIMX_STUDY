import { lookup } from 'node:dns/promises';
import { request } from 'node:https';
import { Readable } from 'node:stream';
import { isIP } from 'node:net';
import { validateProxyTargetUrl } from './url-security';

// Disabled until the operator opts in and approves exact upstream hostnames.
export function proxyTarget(value: string) {
  const result = validateProxyTargetUrl(value);
  if (!result.ok) return result;
  const url = result.url;
  const allowed = (process.env.PROXY_ALLOWED_HOSTS ?? '').split(',').map((item) => item.trim().toLowerCase());
  if (url.port || url.hash || isIP(url.hostname.replace(/^\[|\]$/g, '')) || !allowed.includes(url.hostname)) {
    return { ok: false as const, reason: 'The built-in proxy only supports HTTPS hosts approved by the deployment operator' };
  }
  return result;
}

function publicAddress(address: string) {
  if (isIP(address) === 6) {
    // Only accept global unicast, excluding special-purpose address ranges.
    return /^[23][0-9a-f]{3}:/i.test(address) && !/^(2001:|2002:|3fff:)/i.test(address);
  }
  if (isIP(address) !== 4 || !validateProxyTargetUrl(`https://${address}/`).ok) return false;
  const [a,b,c] = address.split('.').map(Number);
  return !(a === 192 && (b === 0 || b === 88 || (b === 168) || (b === 31 && c === 196) || (b === 52 && c === 193) || (b === 175 && c === 48)) || a === 198 && (b === 18 || b === 19 || b === 51) || a === 203 && b === 0 && c === 113);
}

export async function requestPinned(url: URL, options: { method: 'GET' | 'POST'; headers: Record<string,string>; body?: string; signal: AbortSignal }) {
  const answers = await lookup(url.hostname,{ all:true, verbatim:true });
  if (!answers.length || answers.some(({address}) => !publicAddress(address))) throw new Error('Proxy destination is not public');
  const selected = answers.find(({family}) => family === 4) ?? answers[0];
  if (options.signal.aborted) throw options.signal.reason;
  return new Promise<{ status: number; type: string; retryAfter?: string; body: ReadableStream<Uint8Array> }>((resolve,reject) => {
    // Connect to the validated address while retaining the original TLS server name and Host header.
    const req = request({ hostname:selected.address, port:443, servername:url.hostname, path:`${url.pathname}${url.search}`, method:options.method, signal:options.signal, agent:false, headers:{ ...options.headers, host:url.hostname, 'accept-encoding':'identity', ...(options.body !== undefined ? {'content-length':Buffer.byteLength(options.body)} : {}) } }, (upstream) => {
      resolve({ status:upstream.statusCode ?? 502, type:upstream.headers['content-type'] ?? '', retryAfter:typeof upstream.headers['retry-after'] === 'string' ? upstream.headers['retry-after'] : undefined, body:Readable.toWeb(upstream) as ReadableStream<Uint8Array> });
    });
    req.on('error',reject);
    req.end(options.body);
  });
}
