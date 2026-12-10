import type { Metadata } from 'next';

export const SITE_NAME = 'PIMXSTUDY';
export const DEFAULT_SITE_URL = 'https://pimxstudy.pages.dev';
export const DEFAULT_CONTACT_EMAIL = 'mohammadrezaabedinpoor6@gmail.com';

export const SITE_DESCRIPTION =
  'PIMXSTUDY؛ دستیار هوش مصنوعی فارسی و تخصصی دانشجویان برای حل تمرین و جزوهٔ شب امتحان ریاضی عمومی ۱ (میزانی)، ریاضی گسسته، فیزیک ۱، فارسی عمومی (شکارستان ادب)، مبانی کامپیوتر و برنامه‌سازی و زبان انگلیسی (Real Reading 1) با خروجی PDF و اتصال چندمدله.';

export const SITE_KEYWORDS = [
  'PIMXSTUDY',
  'پیمیکس استادی',
  'هوش مصنوعی درسی فارسی',
  'هوش مصنوعی حل تمرین دانشگاهی',
  'حل تمرین با عکس',
  'حل تمرین ریاضی عمومی ۱',
  'جزوه ریاضی عمومی ۱ فرشته میزانی',
  'حل تمرین ریاضی گسسته',
  'حل تمرین فیزیک ۱ دانشگاه',
  'درسنامه فارسی عمومی شکارستان ادب',
  'مبانی کامپیوتر و برنامه‌سازی پایتون دکتر فرهاد عابدینی',
  'آموزش و حل تمرین Real Reading 1 زبان انگلیسی',
  'منابع و تاریخ امتحان زبان ترکیبی دانشگاه آزاد',
  'جزوه شب امتحان PDF',
  'پکیج شب امتحان دانشجویی',
  'نمونه سوال امتحانی با پاسخنامه',
  'دستیار مطالعه هوشمند فارسی',
  'چت بات آموزشی دانشجویی رایگان',
];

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

const site = configuredUrl(process.env.SITE_URL || DEFAULT_SITE_URL, ['https:']);
export const siteOrigin =
  site && site.pathname === '/' && !site.search && !site.hash ? site.origin : DEFAULT_SITE_URL;

const contact = (process.env.CONTACT_EMAIL || DEFAULT_CONTACT_EMAIL).trim();
export const contactEmail =
  contact && /^[^\s?&#@]+@[^\s?&#@]+\.[^\s?&#@]+$/.test(contact) ? contact : DEFAULT_CONTACT_EMAIL;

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
  const name = title.includes('PIMXSTUDY') ? title : `${title} | PIMXSTUDY`;
  const ogImageUrl = new URL('/share.webp', siteOrigin);
  return {
    title: name,
    description,
    keywords: SITE_KEYWORDS,
    authors: [{ name: 'PIMXSTUDY' }],
    creator: 'PIMXSTUDY',
    publisher: 'PIMXSTUDY',
    category: 'education',
    formatDetection: { email: false, address: false, telephone: false },
    ...(process.env.NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION ? { verification: { google: process.env.NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION } } : {}),
    alternates: { canonical: new URL(path, siteOrigin) },
    robots: {
      index,
      follow: index,
      googleBot: {
        index,
        follow: index,
        'max-image-preview': 'large',
        'max-snippet': -1,
        'max-video-preview': -1,
      },
    },
    openGraph: {
      title: name,
      description,
      type: 'website',
      locale: 'fa_IR',
      alternateLocale: ['en_US'],
      siteName: 'PIMXSTUDY',
      url: new URL(path, siteOrigin),
      images: [
        {
          url: ogImageUrl,
          width: 1200,
          height: 630,
          alt: 'PIMXSTUDY — دستیار هوشمند ۶ درس دانشگاهی (ریاضی، فیزیک، فارسی، مبانی کامپیوتر و زبان انگلیسی)',
        },
      ],
    },
    twitter: {
      card: 'summary_large_image',
      title: name,
      description,
      images: [ogImageUrl],
    },
  };
}
