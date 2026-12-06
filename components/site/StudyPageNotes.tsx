'use client';

import { ArrowUpLeft, Compass } from 'lucide-react';
import { ScrollReveal } from './ScrollMotion';
import { TextAnimate } from '@/components/ui/text-animate';
import { TextGenerateEffect } from '@/components/ui/text-generate-effect';

const notes: Record<string, { title: string; enTitle: string; paragraphs: [string, string][]; link: [string, string, string] }> = {
  '/': {
    title: 'از یک مسئله شروع کن',
    enTitle: 'Start with one problem',
    paragraphs: [
      ['در ریاضی گسسته، گزاره یا تصویر تمرین را بده و بخواه تعریف‌های لازم و ایدهٔ اثبات جدا توضیح داده شوند.', 'In Discrete Math, share a statement or exercise image and ask for the relevant definitions and proof strategy separately.'],
      ['در فیزیک ۱، قبل از محاسبه از دستیار بخواه دستگاه مختصات، علامت نیروها و واحدها را مشخص کند.', 'In Physics I, ask the assistant to identify the coordinate system, force directions and units before calculating.'],
    ],
    link: ['/guide', 'راهنمای حالت‌های مطالعه', 'Study mode guide'],
  },
  '/about': {
    title: 'دو دستیار، دو روش بررسی',
    enTitle: 'Two courses, two ways to check',
    paragraphs: [
      ['در گسسته می‌توانی برای یک ادعا مثال نقض بخواهی یا مفروضات استقرا را بررسی کنی.', 'In Discrete Math, ask for a counterexample or check the assumptions behind an induction proof.'],
      ['در فیزیک ۱، نمودار جسم آزاد، تحلیل ابعادی و بررسی علامت‌ها راه‌های مفید کنترل جواب‌اند.', 'In Physics I, a free-body diagram, dimensional analysis and sign checks are useful ways to validate an answer.'],
    ],
    link: ['/chat', 'انتخاب دستیار در چت', 'Choose a study assistant'],
  },
  '/guide': {
    title: 'یک جلسهٔ تمرین قبل از امتحان',
    enTitle: 'A practice session before an exam',
    paragraphs: [
      ['با حالت آمادگی آزمون سؤال بگیر. اول خودت حل کن؛ سپس با حالت بررسی خطا، فقط اولین مرحلهٔ اشتباه را پیدا کن.', 'Use exam prep to get a question and solve it first. Then use error checking to identify the first wrong step.'],
      ['برای مسئله‌های تصویری، اگر مدل تصویر نمی‌پذیرد، داده‌ها و برچسب‌های شکل را در پیام بنویس یا مدل سازگار با تصویر را انتخاب کن.', 'For image-based exercises, transcribe the data and labels or switch to a model that accepts images.'],
    ],
    link: ['/chat', 'شروع یک تمرین', 'Start practicing'],
  },
  '/providers': {
    title: 'کلید شخصی یا سرویس اختصاص‌یافته؟',
    enTitle: 'Personal key or assigned provider?',
    paragraphs: [
      ['کلید شخصی را در تنظیمات چت وارد می‌کنی و همان مرورگر آن را نگه می‌دارد. در اتصال مستقیم، درخواست از مرورگر به ارائه‌دهنده می‌رود.', 'Add your personal key in chat settings. The browser stores it and sends direct requests to your chosen provider.'],
      ['اگر مدیر سرویسی برای حسابت فعال کند، در انتخاب‌گر مدل پس از ورود ظاهر می‌شود و کلید آن نزد سرور باقی می‌ماند.', 'An administrator-assigned provider appears in the model picker after sign-in. Its key stays on the server.'],
    ],
    link: ['/api-sources', 'منابع دریافت کلید رایگان', 'Free API directory'],
  },
  '/install': {
    title: 'نصب یعنی دسترسی سریع‌تر',
    enTitle: 'Install for quicker access',
    paragraphs: [
      ['نصب، میان‌بری مستقل برای باز کردن فضای چت می‌سازد. با قطع شبکه، وب‌اپ صفحهٔ راهنمای آفلاین را نشان می‌دهد.', 'Installation adds a shortcut that opens the chat workspace. When the network drops, the web app shows an offline help screen.'],
      ['برای مدل‌های ابری، حتی با نسخهٔ نصب‌شده به اینترنت نیاز داری. حساب، تاریخچهٔ محلی را بین گوشی و کامپیوتر جابه‌جا نمی‌کند.', 'Cloud models still need Internet access in the installed app. Your account does not sync local history between devices.'],
    ],
    link: ['/chat?settings=personalize', 'حساب و امنیت', 'Account and security'],
  },
  '/privacy': {
    title: 'دستگاه مشترک و داده‌های شخصی',
    enTitle: 'Shared devices and personal data',
    paragraphs: [
      ['خروج، دسترسی به حساب و سرویس‌های اختصاص‌یافته را می‌بندد. برای حذف تاریخچه یا کلید محلی روی دستگاه مشترک، آن‌ها را از تنظیمات چت یا داده‌های مرورگر پاک کن.', 'Signing out closes account and assigned-provider access. On a shared device, remove local history or keys in chat settings or clear browser site data.'],
    ],
    link: ['/chat?settings=personalize', 'مدیریت رمز و نشست‌ها', 'Manage password and sessions'],
  },
  '/terms': {
    title: 'قبل از ارسال مسئله',
    enTitle: 'Before sending an exercise',
    paragraphs: [
      ['اگر تمرین از جزوهٔ استاد است، آن را در حد مجاز استفاده کن و بخش خوانا یا سؤال مشخص را بفرست. پاسخ مدل را با جزوه، تعریف‌ها و واحدها بررسی کن.', 'When using lecture notes, share only material you may use and send the relevant readable excerpt. Check model answers against the notes, definitions and units.'],
      ['برای تکلیف نمره‌دار، مقررات درس را رعایت کن. اگر استفاده از دستیار مجاز است، از آن برای گرفتن سرنخ یا بررسی مرحله‌ای که خودت نوشته‌ای استفاده کن.', 'Follow your course rules for graded work. Where AI assistance is permitted, use it for hints or to inspect a step you wrote yourself.'],
    ],
    link: ['/guide', 'روش‌های بررسی پاسخ', 'How to check answers'],
  },
  '/account': {
    title: 'ادامهٔ مطالعه روی دستگاه دیگر',
    enTitle: 'Study on another device',
    paragraphs: [
      ['با همان حساب وارد شو تا مدل‌های اختصاص‌یافته را در انتخاب‌گر مدل ببینی. تاریخچهٔ گفتگو، حافظهٔ درسی و سرویس‌های شخصی از طریق حساب منتقل نمی‌شوند.', 'Sign in with the same account to see assigned models in the picker. Chat history, study memory and personal providers do not sync with your account.'],
      ['برای انتقال گفتگوها، از تنظیمات چت فایل پشتیبان بگیر. اگر فایل را روی دستگاه مشترک می‌بری، گزینهٔ حذف کلیدهای شخصی از خروجی را انتخاب کن.', 'To transfer chats, export a backup from chat settings. Select the option to exclude personal keys when moving the backup to a shared device.'],
    ],
    link: ['/privacy', 'جزئیات ذخیرهٔ داده', 'How data is stored'],
  },
  '/api-sources': {
    title: 'اول یک پیام بدون پیوست امتحان کن',
    enTitle: 'Test with a message before attaching a file',
    paragraphs: [
      ['بعد از افزودن کلید، در ریاضی گسسته یک مثال نقض کوتاه بخواه. اگر پاسخ گرفتی و می‌خواهی تصویر تمرین فیزیک بفرستی، مدل سازگار با تصویر را انتخاب کن.', 'After adding a key, ask the Discrete Math assistant for a short counterexample. For a Physics I exercise photo, choose a model that supports images.'],
      ['اگر سرویس خطای ۴۲۹ داد، سقف درخواست یا سهمیهٔ همان سرویس را بررسی کن. دریافت کلید رایگان به معنی دسترسی رایگان به همهٔ مدل‌ها نیست.', 'If the provider returns 429, check its request limit or quota. A free key may only cover specific models.'],
    ],
    link: ['/guide', 'راهنمای خطاهای چت', 'Chat troubleshooting'],
  },
  '/plans': {
    title: 'برای اولین جلسه چه لازم است؟',
    enTitle: 'What do I need for a first session?',
    paragraphs: [
      ['می‌توانی با کلید شخصی و بدون حساب PIMXSTUDY چت را امتحان کنی. اگر مدیر مدلی برایت اختصاص داده، اول وارد حساب شو و آن را از انتخاب‌گر مدل بردار.', 'You can try chat with a personal key without creating a PIMXSTUDY account. To use a model your administrator assigned, sign in and select it in chat.'],
      ['برای اثبات در گسسته یک مدل متنی کافی است. برای شکل یا عکس دست‌نویس فیزیک، پشتیبانی از تصویر را در مشخصات همان مدل بررسی کن.', 'A text model is enough for a discrete math proof. For a physics diagram or handwritten photo, check that the selected model supports images.'],
    ],
    link: ['/providers', 'مقایسهٔ روش‌های اتصال', 'Compare connection options'],
  },
  '/admin': {
    title: 'راهنمای سرویس‌های درسی',
    enTitle: 'Study provider workflow',
    paragraphs: [
      ['برای دسترسی یک دانشجو، حساب او را پیدا کن و نشانی کامل Chat Completions، شناسهٔ مدل و کلید سرویس را وارد کن. مدل در انتخاب‌گر چت همان حساب ظاهر می‌شود.', 'To grant a student access, find their account and enter the full Chat Completions endpoint, model ID and provider key. The model appears in that account’s chat picker.'],
      ['برای معرفی یک سرویس به همه، در فهرست عمومی فقط نشانی صفحهٔ دریافت کلید و توضیح سهمیه را بگذار. شمارش مصرف به گزارش مدل بستگی دارد؛ درخواست بدون گزارش جدا شمرده می‌شود.', 'To recommend a provider publicly, publish its key signup page and quota details. Token counts depend on model reports; requests without reports are counted separately.'],
    ],
    link: ['/api-sources', 'مشاهدهٔ فهرست عمومی', 'View the public directory'],
  },
};

export function StudyPageNotes({ path, fa }: { path: string; fa: boolean }) {
  const note = notes[path];
  if (!note) return null;

  return (
    <section className="border-t border-[var(--border-subtle)] bg-[var(--bg-canvas)]">
      <ScrollReveal variant="clipMask" className="mx-auto w-full max-w-[1280px] px-5 py-9 sm:px-8 sm:py-12">
        <div className="grid items-center gap-8 lg:grid-cols-12">
          <div className="space-y-4 lg:col-span-5">
            <div className="inline-flex items-center gap-2 text-xs font-extrabold text-[var(--accent)]">
              <Compass className="h-4 w-4" />
              <span>{fa ? 'نکتهٔ کاربردی این بخش' : 'Quick Study Tip'}</span>
            </div>
            <TextAnimate
              as="h2"
              animation="blurIn"
              by="word"
              text={fa ? note.title : note.enTitle}
              className="text-balance text-2xl font-black leading-tight text-[var(--text-primary)] sm:text-3xl"
            />
            <div className="pt-1">
              <a href={note.link[0]} className="pimx-cta-secondary">
                <span>{note.link[fa ? 1 : 2]}</span>
                <ArrowUpLeft className="h-4 w-4 rtl:rotate-0 ltr:rotate-90" />
              </a>
            </div>
          </div>

          <div className="space-y-4 border-t border-[var(--border-subtle)] pt-6 lg:col-span-7 lg:border-s lg:border-t-0 lg:ps-10 lg:pt-0">
            {note.paragraphs.map((pair, idx) => (
              <TextGenerateEffect
                key={pair[1]}
                as="p"
                delay={idx * 0.08}
                stagger={0.018}
                words={pair[fa ? 0 : 1]}
                className="text-sm leading-[1.95] text-[var(--text-secondary)] sm:text-base"
              />
            ))}
          </div>
        </div>
      </ScrollReveal>
    </section>
  );
}
