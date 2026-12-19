import type { MetadataRoute } from 'next';

export const dynamic = 'force-static';

export default function manifest(): MetadataRoute.Manifest {
  return {
    id: '/chat',
    name: 'PIMXSTUDY',
    short_name: 'PIMXSTUDY',
    lang: 'fa',
    dir: 'rtl',
    description:
      'دستیار هوش مصنوعی درسی دانشگاه برای ریاضی عمومی ۱، ریاضی گسسته، فیزیک ۱، فارسی، مبانی کامپیوتر و زبان انگلیسی همراه با پکیج شب امتحان',
    start_url: '/chat',
    scope: '/',
    display: 'standalone',
    display_override: ['standalone', 'minimal-ui'],
    orientation: 'any',
    background_color: '#080a16',
    theme_color: '#080a16',
    prefer_related_applications: false,
    categories: ['education', 'productivity', 'utilities'],
    icons: [
      {
        src: '/pwa-192x192.png',
        sizes: '192x192',
        type: 'image/png',
        purpose: 'any',
      },
      {
        src: '/pwa-512x512.png',
        sizes: '512x512',
        type: 'image/png',
        purpose: 'any',
      },
      {
        src: '/pwa-maskable-192x192.png',
        sizes: '192x192',
        type: 'image/png',
        purpose: 'maskable',
      },
      {
        src: '/pwa-maskable-512x512.png',
        sizes: '512x512',
        type: 'image/png',
        purpose: 'maskable',
      },
    ],
    screenshots: [
      {
        src: '/pwa-screenshot-mobile.png',
        sizes: '540x960',
        type: 'image/png',
        form_factor: 'narrow',
        label: 'فضای مطالعه و دستیار هوشمند PIMXSTUDY در موبایل',
      },
      {
        src: '/pwa-screenshot-desktop.png',
        sizes: '1280x720',
        type: 'image/png',
        form_factor: 'wide',
        label: 'میز مطالعهٔ هوشمند PIMXSTUDY در دسکتاپ',
      },
    ],
    shortcuts: [
      {
        name: 'چت درسی',
        short_name: 'چت درسی',
        description: 'ورود مستقیم به فضای گفت‌وگوی درسی PIMXSTUDY',
        url: '/chat',
        icons: [{ src: '/pwa-192x192.png', sizes: '192x192', type: 'image/png' }],
      },
      {
        name: 'پکیج شب امتحان',
        short_name: 'شب امتحان',
        description: 'باز کردن مستقیم حالت خلاصه و پکیج شب امتحان',
        url: '/chat?mode=exam',
        icons: [{ src: '/pwa-192x192.png', sizes: '192x192', type: 'image/png' }],
      },
    ],
  };
}
