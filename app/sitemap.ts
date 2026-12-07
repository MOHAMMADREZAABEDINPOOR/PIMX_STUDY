import type { MetadataRoute } from 'next';
import { publicPaths, siteOrigin } from '@/lib/site';

export const dynamic = 'force-static';

const PRIORITY: Record<string, number> = {
  '/': 1.0,
  '/guide': 0.9,
  '/plans': 0.9,
  '/api-sources': 0.85,
  '/about': 0.85,
  '/providers': 0.8,
  '/install': 0.8,
  '/privacy': 0.5,
  '/terms': 0.5,
};

export default function sitemap(): MetadataRoute.Sitemap {
  const now = new Date();
  return publicPaths.map((path) => ({
    url: new URL(path, siteOrigin).href,
    lastModified: now,
    changeFrequency: path === '/' || path === '/guide' ? 'weekly' : 'monthly',
    priority: PRIORITY[path] ?? 0.7,
  }));
}
