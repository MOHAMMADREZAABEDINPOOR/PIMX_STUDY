import { NextRequest, NextResponse } from 'next/server';
import { isSameSiteJson, withinRateLimit } from '@/lib/request-guard';
import { readLimitedText } from '@/lib/http-limits';
import { analyticsEnabled, publicPaths } from '@/lib/site';

export async function POST(req: NextRequest) {
  if (!analyticsEnabled) return new NextResponse(null,{status:404});
  if (!isSameSiteJson(req)) return new NextResponse(null,{status:403});
  if (!withinRateLimit(req,'analytics',20,240)) return new NextResponse(null,{status:429,headers:{'Retry-After':'60'}});
  try {
    const data: unknown = JSON.parse(await readLimitedText(req, 256));
    if (!data || typeof data !== 'object' || !('path' in data) || typeof data.path !== 'string' || !publicPaths.includes(data.path)) return new NextResponse(null,{status:400});
    // Collect only an allowlisted public path. Deployment logs may aggregate these events.
    console.info(JSON.stringify({ event: 'darsai_page_view', path: data.path }));
    return new NextResponse(null,{status:204,headers:{'Cache-Control':'no-store'}});
  } catch { return new NextResponse(null,{status:400}); }
}
