import type { PagesFunction } from '../_lib/cf';

export const onRequestGet: PagesFunction = async ({ request }) =>
  Response.redirect(new URL('/api-sources', request.url), 308);
