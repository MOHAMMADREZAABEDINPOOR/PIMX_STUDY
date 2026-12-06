import type { NextRequest } from 'next/server';

export function isSameSiteJson(req: NextRequest) {
  const origin = req.headers.get('origin');
  const host = req.headers.get('host');
  const expected = process.env.SITE_URL ? new URL(process.env.SITE_URL).origin : host ? `${req.nextUrl.protocol}//${host}` : req.nextUrl.origin;
  const context = req.headers.get('sec-fetch-site');
  return !!origin && origin === expected && (!context || context === 'same-origin') && req.headers.get('content-type')?.split(';')[0].trim().toLowerCase() === 'application/json';
}

type Bucket = { count: number; until: number };
const buckets = new Map<string,Bucket>();
export function withinRateLimit(req: NextRequest, scope: string, perClient: number, total: number) {
  const now = Date.now();
  for (const [key, bucket] of buckets) if (bucket.until <= now) buckets.delete(key);
  const count = (key: string, limit: number) => {
    const bucket = buckets.get(key);
    if (bucket) return ++bucket.count <= limit;
    if (buckets.size >= 2048) return false;
    buckets.set(key, { count: 1, until: now + 60_000 });
    return true;
  };
  if (!count(`${scope}:total`, total)) return false;
  // Only trust a client IP header when the operator guarantees their ingress overwrites it.
  const header = process.env.TRUSTED_CLIENT_IP_HEADER;
  const ip = header ? req.headers.get(header)?.trim().slice(0,64) : undefined;
  return !ip || count(`${scope}:client:${ip}`, perClient);
}
