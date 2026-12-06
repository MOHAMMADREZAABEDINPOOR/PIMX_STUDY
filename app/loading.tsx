import { SiteStatus } from '@/components/SiteStatus';

export default function RootLoading() {
  return (
    <SiteStatus
      code="SYNC"
      title="در حال آماده شدن PIMXSTUDY"
      titleEn="Preparing PIMXSTUDY"
      text="فضای مطالعهٔ هوشمند در حال بارگذاری است."
      textEn="Your intelligent study workspace is loading."
      loading
    />
  );
}
