import type { PagesFunction } from './_lib/cf';

export const onRequestGet: PagesFunction = async () => {
  return new Response(null, {
    status: 307,
    headers: {
      Location: '/chat?settings=personalize',
      'Cache-Control': 'private, no-store',
    },
  });
};
