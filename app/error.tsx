'use client';

import { SiteStatus } from '@/components/SiteStatus';

export default function ErrorPage({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <SiteStatus
      code="500"
      title="صفحه با خطای غیرمنتظره روبه‌رو شد"
      text="دوباره همین صفحه را امتحان کن. اگر باز نشد، از صفحهٔ اصلی مسیر حساب، راهنما یا چت درسی را باز کن."
      errorDigest={error?.digest}
      retry={reset}
    />
  );
}
