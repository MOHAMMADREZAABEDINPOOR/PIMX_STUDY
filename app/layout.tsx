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
  window.addEventListener('beforeinstallprompt',function(e){e.preventDefault();window.__pimxInstallPrompt=e;});
  window.addEventListener('appinstalled',function(){window.__pimxAppInstalled=true;window.__pimxInstallPrompt=null;});
  if('serviceWorker' in navigator&&window.isSecureContext&&location.hostname!=='localhost'&&location.hostname!=='127.0.0.1'){
    navigator.serviceWorker.register('/sw.js',{scope:'/',updateViaCache:'none'}).catch(function(){});
  }
}catch(e){}})();`;

const JSON_LD = JSON.stringify({
  '@context': 'https://schema.org',
  '@graph': [
    {
      '@type': 'WebSite',
      '@id': `${siteOrigin}/#website`,
      url: siteOrigin,
      name: 'PIMXSTUDY',
      alternateName: ['پیمیکس استادی', 'PIMX STUDY'],
      description: SITE_DESCRIPTION,
      inLanguage: ['fa-IR', 'en-US'],
      potentialAction: {
        '@type': 'SearchAction',
        target: `${siteOrigin}/guide?q={search_term_string}`,
        'query-input': 'required name=search_term_string',
      },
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
        'حل گام‌به‌گام ریاضی عمومی ۱ (جزوهٔ فرشته میزانی)',
        'دستیار تخصصی ریاضی گسسته و فیزیک ۱ دانشگاه',
        'درسنامه و تحلیل فارسی عمومی (کتاب شکارستان ادب)',
        'مبانی کامپیوتر و برنامه‌سازی پایتون (کتاب دکتر فرهاد عابدینی)',
        'زبان انگلیسی دانشگاهی (Real Reading 1 + راهنمای رسمی دروس ترکیبی)',
        'پکیج فشردهٔ شب امتحان با سؤال‌های احتمالی، پاسخ‌نامه و خروجی PDF A4',
        '۱۱ حالت مطالعه هوشمند، تحلیل عکس تمرین و اتصال چندمدله BYOK',
      ],
    },
    {
      '@type': 'EducationalOrganization',
      '@id': `${siteOrigin}/#org`,
      name: 'PIMXSTUDY',
      alternateName: 'پیمیکس استادی',
      url: siteOrigin,
      logo: `${siteOrigin}/pwa-512x512.png`,
      email: contactEmail,
      contactPoint: {
        '@type': 'ContactPoint',
        contactType: 'customer support',
        email: contactEmail,
        availableLanguage: ['Persian', 'English'],
      },
    },
    {
      '@type': 'ItemList',
      '@id': `${siteOrigin}/#courses`,
      name: 'دستیارهای تخصصی ۶ درس دانشگاهی در PIMXSTUDY',
      itemListElement: [
        { '@type': 'ListItem', position: 1, item: { '@type': 'Course', name: 'ریاضی عمومی ۱ (جزوهٔ فرشته میزانی)', description: 'حل گام‌به‌گام اعداد مختلط، توابع خاص، مشتق، کاربرد مشتق و انتگرال با فرمول‌های LaTeX.', provider: { '@id': `${siteOrigin}/#org` } } },
        { '@type': 'ListItem', position: 2, item: { '@type': 'Course', name: 'ریاضی گسسته دانشگاه', description: 'اعداد مختلط، منطق گزاره‌ها، مجموعه‌ها، رابطه، گراف و اثبات مطابق جزوهٔ کلاس.', provider: { '@id': `${siteOrigin}/#org` } } },
        { '@type': 'ListItem', position: 3, item: { '@type': 'Course', name: 'فیزیک ۱ دانشگاه', description: 'حل تمرین‌های حرکت، بردار مکان، سرعت، شتاب، نیرو و انرژی با کنترل واحدها.', provider: { '@id': `${siteOrigin}/#org` } } },
        { '@type': 'ListItem', position: 4, item: { '@type': 'Course', name: 'فارسی عمومی (شکارستان ادب)', description: 'بلاغت، عروض و قافیه، سبک‌شناسی، دستور، نگارش و معنی متون نظم و نثر کتاب شکارستان ادب.', provider: { '@id': `${siteOrigin}/#org` } } },
        { '@type': 'ListItem', position: 5, item: { '@type': 'Course', name: 'مبانی کامپیوتر و برنامه‌سازی پایتون', description: 'سخت‌افزار، CPU/ALU، حافظه، گذرگاه‌ها، الگوریتم و پایتون مطابق کتاب دکتر فرهاد عابدینی.', provider: { '@id': `${siteOrigin}/#org` } } },
        { '@type': 'ListItem', position: 6, item: { '@type': 'Course', name: 'زبان انگلیسی دانشگاهی (Real Reading 1)', description: 'درک مطلب، واژگان و گرامر Real Reading 1 به همراه منابع و بودجه‌بندی دروس ترکیبی.', provider: { '@id': `${siteOrigin}/#org` } } },
      ],
    },
    {
      '@type': 'FAQPage',
      '@id': `${siteOrigin}/#faq`,
      mainEntity: [
        {
          '@type': 'Question',
          name: 'PIMXSTUDY چه درس‌های دانشگاهی را پشتیبانی می‌کند؟',
          acceptedAnswer: {
            '@type': 'Answer',
            text: 'PIMXSTUDY دارای ۶ دستیار تخصصی آموزش‌دیده بر پایهٔ جزوه‌ها و کتاب‌های دانشگاهی است: ریاضی عمومی ۱ (میزانی)، ریاضی گسسته، فیزیک ۱، فارسی عمومی (شکارستان ادب)، مبانی کامپیوتر و برنامه‌سازی (دکتر فرهاد عابدینی) و زبان انگلیسی (Real Reading 1 + راهنمای دروس ترکیبی).',
          },
        },
        {
          '@type': 'Question',
          name: 'پکیج شب امتحان PIMXSTUDY چگونه کار می‌کند؟',
          acceptedAnswer: {
            '@type': 'Answer',
            text: 'حالت شب امتحان خلاصهٔ طلایی و دقیق درس، تله‌های امتحانی، چک‌لیست مرور سریع و مجموعه‌ای از سؤال‌های احتمالی امتحان متناسب با حجم درس به همراه پاسخ‌نامهٔ شماره‌گذاری‌شده در انتها تولید می‌کند که قابل ذخیره به‌صورت PDF A4 است.',
          },
        },
        {
          '@type': 'Question',
          name: 'آیا می‌توانم از عکس جزوه یا تمرین برای حل سؤال استفاده کنم؟',
          acceptedAnswer: {
            '@type': 'Answer',
            text: 'بله؛ با اتصال مدل‌های دارای بینایی (Vision) مانند Gemini، GPT یا Claude، می‌توانید عکس تمرین‌ها و فرمول‌ها را ارسال کنید تا با دقت بالا خوانده و گام‌به‌گام حل شوند.',
          },
        },
        {
          '@type': 'Question',
          name: 'آیا استفاده از PIMXSTUDY رایگان است و کلید API من امن می‌ماند؟',
          acceptedAnswer: {
            '@type': 'Answer',
            text: 'بله؛ PIMXSTUDY رایگان است و کلیدهای API شما به‌صورت محلی در مرورگر خودتان نگهداری می‌شوند و در سرور عمومی افشا نمی‌شوند.',
          },
        },
      ],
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
