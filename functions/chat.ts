import type { PagesFunction } from './_lib/cf';
import { readSession } from './_lib/store';

function getCookie(request: Request, name: string): string | undefined {
  const header = request.headers.get('cookie') || '';
  for (const part of header.split(';')) {
    const eq = part.indexOf('=');
    if (eq === -1) continue;
    const k = part.slice(0, eq).trim();
    if (k === name) return decodeURIComponent(part.slice(eq + 1).trim());
  }
  return undefined;
}

export const onRequestGet: PagesFunction = async (context) => {
  const token = getCookie(context.request, 'pimx-session');
  let valid = false;
  try {
    valid = Boolean(await readSession(context.env, token));
  } catch {
    valid = false;
  }

  if (!valid) {
    const reqUrl = new URL(context.request.url);
    const settings = reqUrl.searchParams.get('settings');
    const target = settings ? `/chat?settings=${encodeURIComponent(settings)}` : '/chat';
    return new Response(null, {
      status: 307,
      headers: {
        Location: `/login?next=${encodeURIComponent(target)}`,
        'Cache-Control': 'private, no-store',
      },
    });
  }

  return context.next();
};
