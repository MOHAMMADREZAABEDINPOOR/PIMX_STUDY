import type { PagesFunction } from '../_lib/cf';

export const onRequestPost: PagesFunction = async () => {
  return Response.json({ ok: true }, { status: 200 });
};
