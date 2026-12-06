import type { Env } from './cf';
import { validateProxyTargetUrl } from '../../lib/url-security';

export { validateProxyTargetUrl };

export function parseCsvHosts(raw?: string): string[] {
  return (raw || '')
    .split(',')
    .map((h) => h.trim().toLowerCase())
    .filter(Boolean);
}

export function proxyTarget(rawUrl: string, env?: Env): { ok: true; url: URL } | { ok: false; reason: string } {
  const checked = validateProxyTargetUrl(rawUrl);
  if (!checked.ok) return checked;
  const allowlist = parseCsvHosts(env?.PROXY_ALLOWED_HOSTS);
  if (allowlist.length > 0) {
    const host = checked.url.hostname.toLowerCase();
    const allowed = allowlist.some((entry) => host === entry || host.endsWith(`.${entry}`));
    if (!allowed) {
      return { ok: false, reason: 'Target host is not in PROXY_ALLOWED_HOSTS' };
    }
  }
  return checked;
}

export function sameOriginJsonRequest(request: Request): boolean {
  const ct = request.headers.get('content-type') || '';
  if (!ct.toLowerCase().includes('application/json')) return false;
  const secSite = request.headers.get('sec-fetch-site');
  if (secSite && !['same-origin', 'same-site', 'none'].includes(secSite)) return false;
  const reqUrl = new URL(request.url);
  const origin = request.headers.get('origin');
  if (origin && origin !== reqUrl.origin) return false;
  return true;
}

export function sameOriginRequest(request: Request): boolean {
  const secSite = request.headers.get('sec-fetch-site');
  if (secSite && !['same-origin', 'same-site', 'none'].includes(secSite)) return false;
  const reqUrl = new URL(request.url);
  const origin = request.headers.get('origin');
  if (origin && origin !== reqUrl.origin) return false;
  return true;
}

export function publicHttps(raw: string): string {
  try {
    const parsed = new URL(raw.trim());
    return parsed.protocol === 'https:' && !parsed.username && !parsed.password ? parsed.toString() : '';
  } catch {
    return '';
  }
}

export function clientIp(request: Request): string {
  const cf = request.headers.get('cf-connecting-ip')?.trim();
  if (cf) return cf;
  const xff = request.headers.get('x-forwarded-for')?.split(',')[0]?.trim();
  return xff || 'unknown';
}

export const HOP_BY_HOP_REQUEST_HEADERS = new Set([
  'connection',
  'keep-alive',
  'proxy-authenticate',
  'proxy-authorization',
  'te',
  'trailer',
  'transfer-encoding',
  'upgrade',
  'host',
  'content-length',
  'cookie',
  'origin',
  'referer',
  'cf-connecting-ip',
  'cf-ipcountry',
  'cf-ray',
  'cf-visitor',
  'x-forwarded-for',
  'x-forwarded-host',
  'x-forwarded-proto',
  'x-real-ip',
]);

export const FORWARDED_RESPONSE_HEADERS = ['content-type', 'x-request-id', 'retry-after'];
