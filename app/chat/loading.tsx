import { SiteStatus } from '@/components/SiteStatus';

export default function ChatLoading() {
  return (
    <SiteStatus
      code="LOADING"
      title="در حال آماده‌سازی فضای مطالعه"
      titleEn="Preparing Study Workspace"
      text="دستیارها، تاریخچهٔ گفت‌وگو و تنظیمات مدل‌ها در PIMXSTUDY در حال بارگذاری هستند."
      textEn="Loading study assistants, chat history, and model settings."
      loading
    />
  );
}
