import type { Metadata } from 'next';

export const SITE_DESCRIPTION =
  'PIMXSTUDY؛ فضای مطالعهٔ هوشمند و فارسی برای ریاضی گسسته و فیزیک ۱ با نوار تفکر زنده، رفع ابهام و اتصال چندمدله.';

function configuredUrl(value: string | undefined, protocols: string[]) {
  if (!value) return undefined;
  try {
    const url = new URL(value);
    if (protocols.includes(url.protocol) && !url.username && !url.password) return url;
  } catch {
    /* optional configuration */
  }
  return undefined;
}

const site = configuredUrl(process.env.SITE_URL, ['https:']);
export const siteOrigin =
  site && site.pathname === '/' && !site.search && !site.hash ? site.origin : undefined;
const contact = process.env.CONTACT_EMAIL?.trim();
export const contactEmail =
  contact && /^[^\s?&#@]+@[^\s?&#@]+\.[^\s?&#@]+$/.test(contact) ? contact : undefined;
export const analyticsEnabled = process.env.ENABLE_ANALYTICS === '1';
export const publicPaths = [
  '/',
  '/about',
  '/guide',
  '/providers',
  '/install',
  '/api-sources',
  '/plans',
  '/privacy',
  '/terms',
];

export function pageMeta(
  title: string,
  description: string,
  path: string,
  index = true
): Metadata {
  const name = `${title} | PIMXSTUDY`;
  return {
    title: name,
    description,
    alternates: siteOrigin ? { canonical: new URL(path, siteOrigin) } : undefined,
    robots: { index: Boolean(siteOrigin && index), follow: Boolean(siteOrigin && index) },
    openGraph: {
      title: name,
      description,
      type: 'website',
      locale: 'fa_IR',
      siteName: 'PIMXSTUDY',
      ...(siteOrigin
        ? {
            url: new URL(path, siteOrigin),
            images: [
              {
                url: new URL(
                  '/assets/aistudio/Gemini_Generated_Image_8qi5o58qi5o58qi5_d87a31ad.jpg',
                  siteOrigin
                ),
                width: 1024,
                height: 1024,
                alt: 'PIMXSTUDY — ریاضی گسسته و فیزیک ۱',
              },
            ],
          }
        : {}),
    },
    twitter: {
      card: 'summary_large_image',
      title: name,
      description,
      ...(siteOrigin
        ? {
            images: [
              new URL(
                '/assets/aistudio/Gemini_Generated_Image_8qi5o58qi5o58qi5_d87a31ad.jpg',
                siteOrigin
              ),
            ],
          }
        : {}),
    },
  };
}
