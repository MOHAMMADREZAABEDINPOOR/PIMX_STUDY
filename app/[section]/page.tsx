import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { AboutExperience } from '@/components/site/AboutExperience';
import { GuideExperience } from '@/components/site/GuideExperience';
import { ProvidersExperience } from '@/components/site/ProvidersExperience';
import { InstallExperience } from '@/components/site/InstallExperience';
import { LegalExperience } from '@/components/site/LegalExperience';
import { analyticsEnabled, pageMeta } from '@/lib/site';

const info = {
  about: [
    'دربارهٔ PIMXSTUDY',
    'آشنایی کامل با ۶ دستیار تخصصی (ریاضی عمومی ۱، ریاضی گسسته، فیزیک ۱، فارسی عمومی، مبانی کامپیوتر و زبان انگلیسی)، پکیج شب امتحان PDF و حریم خصوصی محلی.',
  ],
  guide: [
    'راهنمای مطالعه و دایرهٔ خطاها',
    'آموزش ۱۱ حالت مطالعه (شامل شب امتحان PDF)، ۷ سطح تفکر، دقت خواندن تصویر و مرجع کامل رفع خطاهای شبکه و API.',
  ],
  providers: [
    'سرویس‌ها و اتصال کلید API',
    'کاتالوگ ۱۵ سرویس‌دهندهٔ داخلی، ۵ پروتکل شبکه، چرخش کلید، زنجیره Fallback و راه‌اندازی محلی Ollama.',
  ],
  install: [
    'نصب وب‌اپ PIMXSTUDY',
    'راهنمای نصب PWA با لوگوی اصلی روی اندروید، آیفون، ویندوز، مک و لینوکس همراه با بررسی کارکرد آفلاین.',
  ],
  privacy: [
    'حریم خصوصی و امنیت داده‌ها',
    'چه اطلاعاتی در مرورگر خودت می‌ماند و دقیقاً چه داده‌ای برای دریافت پاسخ ارسال می‌شود؟',
  ],
  terms: [
    'شرایط استفاده',
    'حدود استفادهٔ آموزشی، مسئولیت کلیدهای سرویس مدل و راستی‌آزمایی علمی پاسخ‌ها.',
  ],
} as const;

type Section = keyof typeof info;
type Props = { params: Promise<{ section: string }> };

function isSection(value: string): value is Section {
  return Object.hasOwn(info, value);
}

export function generateStaticParams() {
  return Object.keys(info).map((section) => ({ section }));
}

export const dynamicParams = false;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { section } = await params;
  if (!isSection(section)) {
    return { title: 'صفحه پیدا نشد | PIMXSTUDY', robots: { index: false, follow: false } };
  }
  const [title, description] = info[section];
  return pageMeta(title, description, `/${section}`, true);
}

function ArticleContent({ section }: { section: 'privacy' | 'terms' }) {
  switch (section) {
    case 'privacy':
      return (
        <>
          <h2>داده‌هایی که روی دستگاه خودت می‌مانند</h2>
          <p>
            تنظیمات، تاریخچهٔ گفت‌وگوها، کلیدهای API، آمار مصرف، شخصی‌سازی آواتارها و حافظهٔ درسی
            در فضای ذخیره‌سازی همین مرورگر (IndexedDB / localStorage) نگهداری می‌شوند و بین دستگاه‌ها همگام نمی‌شوند.
          </p>
          <h2>داده‌های حساب و هشدارهای امنیتی</h2>
          <p>برای حساب واردشده، ایمیل، رمز هش‌شده، پلن، زمان فعالیت تقریبی، نوع مرورگر و دستگاه و در صورت پیکربندی سرور، منطقهٔ تقریبی نگهداری می‌شود. شمار توکن یا تعداد درخواست‌های بدون شمارش نیز ثبت می‌شود. مدیر به متن چت، حافظه یا کلیدهای شخصی مرورگر دسترسی ندارد.</p>
          <p>ایمیل برای تأیید حساب، بازیابی رمز یا هشدار ورود تازه استفاده می‌شود. برای پیگیری حذف اطلاعات حساب با مدیر تماس بگیر؛ حذف داده‌های مرورگر به‌تنهایی حساب سرور را پاک نمی‌کند.</p>
          <h2>داده‌های ارسالی برای تولید پاسخ</h2>
          <p>
            برای دریافت جواب، کلید و داده‌های ضروری گفت‌وگو (متن، تاریخچهٔ انتخابی و پیوست‌های
            سازگار) به سرویس مدل منتخب تو فرستاده می‌شوند. سیاست نگهداری و هزینه تابع قوانین همان
            سرویس‌دهنده است.
          </p>
          <h2>تحلیل بازدید</h2>
          <p>
            {analyticsEnabled
              ? 'فقط در صورت رضایت تو، نام مسیرهای عمومی جهت شمارش بازدید ثبت می‌شود؛ هیچ کلید، فایل یا متن چتی هرگز ارسال نمی‌شود.'
              : 'در این نسخه تحلیل بازدید فعال نیست و انتخابت صرفاً روی همین مرورگر ذخیره می‌شود.'}
          </p>
          <h2>پاک‌سازی کامل داده‌ها</h2>
          <p>
            هر زمان بخواهی می‌توانی تاریخچه و حافظه را از داخل تنظیمات چت با دکمهٔ لغو‌پذیر پاک کنی
            یا کل داده‌های سایت را از تنظیمات مرورگر حذف نمایی.
          </p>
          <p>
            <a href="/guide">راهنمای ابزارها و مدیریت خطاها</a> · <a href="/chat">بازگشت به فضای چت</a>
          </p>
        </>
      );
    case 'terms':
      return (
        <>
          <h2>استفادهٔ آموزشی و بررسی علمی</h2>
          <p>
            پاسخ‌های PIMXSTUDY برای کمک به درک عمیق و تمرین طراحی شده‌اند و جایگزین مطالعهٔ منبع
            اصلی نیستند. برای تکالیف و امتحانات، قوانین درس را رعایت کن و استدلال، محاسبات و واحدها
            را خودت کنترل کن.
          </p>
          <h2>سرویس‌های شخص ثالث و کلید API</h2>
          <p>
            مسئولیت استفاده از کلیدهای API، هزینه‌ها و رعایت شرایط سرویس‌دهندهٔ منتخب بر عهدهٔ
            صاحب کلید است. تنها فایل‌ها و جزوه‌هایی را بارگذاری کن که مجاز به استفاده از آن‌ها
            هستی.
          </p>
          <h2>استفادهٔ مجاز</h2>
          <p>
            از این وب‌اپ برای سوءاستفاده از سرویس‌ها یا دور زدن محدودیت‌های دسترسی استفاده نکن.
          </p>
          <p>
            <a href="/privacy">حریم خصوصی</a> · <a href="/providers">سرویس‌دهنده‌ها</a>
          </p>
        </>
      );
  }
}

export default async function SectionPage({ params }: Props) {
  const { section } = await params;
  if (!isSection(section)) notFound();

  switch (section) {
    case 'about':
      return <AboutExperience />;
    case 'guide':
      return <GuideExperience />;
    case 'providers':
      return <ProvidersExperience />;
    case 'install':
      return <InstallExperience />;
    default: {
      return <LegalExperience section={section} analyticsEnabled={analyticsEnabled} />;
    }
  }
}
