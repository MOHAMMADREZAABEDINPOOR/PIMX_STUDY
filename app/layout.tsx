import type { Metadata, Viewport } from 'next';
import { JetBrains_Mono, Plus_Jakarta_Sans, Vazirmatn } from 'next/font/google';
import './globals.css';
import './account.css';
import { contactEmail, pageMeta, SITE_DESCRIPTION, siteOrigin } from '@/lib/site';
import { SitePrefsProvider } from '@/components/site/SiteContext';
import { AccountProvider } from '@/components/site/AccountContext';
import { AnimateUIProvider } from '@animate-ui/react/provider';
import { Toaster } from '@/components/ui/animate-primitives';
import { ChunkReloadGuard } from '@/components/system/ChunkReloadGuard';

const vazirmatn = Vazirmatn({
  subsets: ['arabic', 'latin'],
  variable: '--font-vazirmatn',
  display: 'swap',
});

const plusJakartaSans = Plus_Jakarta_Sans({
  subsets: ['latin'],
  variable: '--font-plus-jakarta',
  display: 'swap',
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ['latin'],
  variable: '--font-jetbrains-mono',
  display: 'swap',
});

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: '#FAF8F5' },
    { media: '(prefers-color-scheme: dark)', color: '#09090B' },
  ],
};

export const metadata: Metadata = {
  ...pageMeta('PIMXSTUDY — دستیار هوش مصنوعی درسی، حل تمرین و جزوهٔ شب امتحان', SITE_DESCRIPTION, '/'),
  metadataBase: siteOrigin ? new URL(siteOrigin) : undefined,
  manifest: '/manifest.webmanifest',
  applicationName: 'PIMXSTUDY',
  appleWebApp: {
    capable: true,
    statusBarStyle: 'black-translucent',
    title: 'PIMXSTUDY',
  },
  icons: {
    icon: [
      { url: '/icon.svg', type: 'image/svg+xml' },
      { url: '/pwa-192x192.png', sizes: '192x192', type: 'image/png' },
      { url: '/pwa-512x512.png', sizes: '512x512', type: 'image/png' },
    ],
    apple: [
      {
        url: '/apple-touch-icon.png',
        sizes: '180x180',
        type: 'image/png',
      },
    ],
  },
};

const PRE_HYDRATION_SCRIPT = `(function(){try{
  var t=localStorage.getItem('darsai-theme');
  var isLight=(t==='light')||(t==='system'&&window.matchMedia&&window.matchMedia('(prefers-color-scheme: light)').matches);
  var p=isLight?'minimal-light':'modern-dark';
  var resolved=isLight?'light':'dark';
  var l=localStorage.getItem('darsai-lang')||'fa';
  var el=document.documentElement;
  el.setAttribute('data-palette',p);
  el.setAttribute('data-theme',resolved);
  if(isLight){el.classList.remove('dark');}else{el.classList.add('dark');}
  el.lang=l==='en'?'en':'fa';
  el.dir=l==='en'?'ltr':'rtl';
}catch(e){}})();`;

const JSON_LD = JSON.stringify({
  '@context': 'https://schema.org',
  '@graph': [
    {
      '@type': 'WebSite',
      '@id': `${siteOrigin}/#website`,
      url: siteOrigin,
      name: 'PIMXSTUDY',
      description: SITE_DESCRIPTION,
      inLanguage: ['fa-IR', 'en-US'],
    },
    {
      '@type': 'SoftwareApplication',
      '@id': `${siteOrigin}/#app`,
      name: 'PIMXSTUDY',
      applicationCategory: 'EducationalApplication',
      operatingSystem: 'Web, Android, iOS, Windows, macOS',
      url: siteOrigin,
      description: SITE_DESCRIPTION,
      inLanguage: 'fa-IR',
      offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
      featureList: [
        'حل گام‌به‌گام ریاضی عمومی ۱ (جزوهٔ میزانی)',
        'دستیار تخصصی ریاضی گسسته و فیزیک ۱',
        'درسنامه و تحلیل فارسی عمومی (شکارستان ادب)',
        'مبانی کامپیوتر و برنامه‌سازی پایتون (دکتر فرهاد عابدینی)',
        'زبان انگلیسی دانشگاهی (Real Reading 1 + راهنمای دروس ترکیبی)',
        'پکیج فشردهٔ شب امتحان با خروجی PDF A4',
        '۱۱ حالت مطالعه هوشمند و اتصال چندمدله BYOK',
      ],
    },
    {
      '@type': 'Organization',
      '@id': `${siteOrigin}/#org`,
      name: 'PIMXSTUDY',
      url: siteOrigin,
      logo: `${siteOrigin}/pwa-512x512.png`,
      email: contactEmail,
    },
  ],
});

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html
      lang="fa"
      dir="rtl"
      data-palette="modern-dark"
      data-theme="dark"
      className={`dark ${vazirmatn.variable} ${plusJakartaSans.variable} ${jetbrainsMono.variable}`}
      suppressHydrationWarning
    >
      <head>
        <meta name="mobile-web-app-capable" content="yes" />
        <script dangerouslySetInnerHTML={{ __html: PRE_HYDRATION_SCRIPT }} />
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON_LD }} />
      </head>
      <body
        className="antialiased selection:bg-[var(--accent-soft)] selection:text-[var(--text-primary)]"
        suppressHydrationWarning
      >
        <AnimateUIProvider checkAnimation="draw">
          <Toaster progressBar>
            <SitePrefsProvider>
              <ChunkReloadGuard />
              <AccountProvider>{children}</AccountProvider>
            </SitePrefsProvider>
          </Toaster>
        </AnimateUIProvider>
      </body>
    </html>
  );
}
