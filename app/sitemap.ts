import type { MetadataRoute } from 'next';
import { publicPaths, siteOrigin } from '@/lib/site';

export const dynamic = 'force-static';

export default function sitemap(): MetadataRoute.Sitemap { return siteOrigin ? publicPaths.map((path) => ({ url: new URL(path, siteOrigin).href })) : []; }
