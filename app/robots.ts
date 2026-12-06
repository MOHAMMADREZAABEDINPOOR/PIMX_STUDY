import type { MetadataRoute } from 'next';
import { siteOrigin } from '@/lib/site';

export const dynamic = 'force-static';

export default function robots(): MetadataRoute.Robots {
  return siteOrigin ? { rules: { userAgent: '*', allow: '/', disallow: ['/api/', '/chat', '/thanks'] }, sitemap: `${siteOrigin}/sitemap.xml` } : { rules: { userAgent: '*', disallow: '/' } };
}
