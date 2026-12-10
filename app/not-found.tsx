import type { Metadata } from 'next';
import { SiteStatus } from '@/components/SiteStatus';

export const metadata: Metadata = {
  title: 'صفحه پیدا نشد | PIMXSTUDY',
  description: 'این نشانی در PIMXSTUDY پیدا نشد. به صفحهٔ اصلی یا چت درسی برگرد.',
  robots: { index: false, follow: false },
  alternates: { canonical: null },
  openGraph: null,
  twitter: null,
};

export default function NotFound() {
  return (
    <SiteStatus
      notFound
      code="404"
      title="این صفحه پیدا نشد"
      text="اگر برای حل تمرین ریاضی عمومی ۱، ریاضی گسسته، فیزیک ۱، فارسی عمومی، مبانی کامپیوتر یا زبان انگلیسی آمده‌ای، چت درسی را باز کن. برای اتصال مدل یا رفع خطا، از پیوندهای راهنما استفاده کن."
    />
  );
}
