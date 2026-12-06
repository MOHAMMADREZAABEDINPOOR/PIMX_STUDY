'use client';

import { SiteStatus } from '@/components/SiteStatus';

export default function SectionErrorPage({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <SiteStatus
      code="SECTION-ERR"
      title="این بخش بارگذاری نشد"
      text="در نمایش این صفحه مشکلی پیش آمد. دوباره تلاش کن یا از صفحهٔ اصلی PIMXSTUDY ادامه بده."
      errorDigest={error?.digest}
      retry={reset}
    />
  );
}
