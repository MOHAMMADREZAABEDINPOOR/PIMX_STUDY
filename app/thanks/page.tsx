import type { Metadata } from 'next';
import Link from 'next/link';
import { CheckCircle2, ArrowLeft, BookOpen } from 'lucide-react';
import { SiteFrame } from '@/components/SiteFrame';
import { pageMeta } from '@/lib/site';

export const metadata: Metadata = pageMeta(
  'سپاس از همراهی شما',
  'درخواست یا ثبت‌نام شما در PIMXSTUDY با موفقیت ثبت شد. هم‌اکنون می‌توانید وارد فضای مطالعهٔ هوشمند شوید.',
  '/thanks',
  false
);

export default function ThanksPage() {
  return (
    <SiteFrame active="/thanks" sticky={false}>
      <section className="mx-auto flex min-h-[68vh] max-w-xl flex-col items-center justify-center px-4 py-16 text-center">
        <div className="mb-6 flex h-16 w-16 items-center justify-center rounded-2xl border border-emerald-500/35 bg-emerald-500/15 text-emerald-400 shadow-lg">
          <CheckCircle2 className="h-8 w-8" strokeWidth={1.8} />
        </div>
        <h1 className="text-2xl font-extrabold tracking-tight text-[var(--text-primary)] sm:text-3xl">
          سپاس از همراهی شما!
        </h1>
        <p className="mt-3 max-w-md text-sm leading-relaxed text-[var(--text-secondary)]">
          عملیات شما در PIMXSTUDY با موفقیت انجام شد. می‌توانید همین حالا چت درسی را با ۴ دستیار
          تخصصی (ریاضی عمومی ۱، ریاضی گسسته، فیزیک ۱، فارسی عمومی، مبانی کامپیوتر و زبان انگلیسی) شروع کنید یا جزوهٔ شب امتحان بسازید.
        </p>
        <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
          <Link
            href="/chat"
            className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-[var(--accent-cta)] px-5 py-2.5 text-sm font-bold text-[var(--accent-cta-fg)] shadow-sm transition-opacity hover:opacity-95"
          >
            <span>ورود به فضای چت درسی</span>
            <ArrowLeft className="h-4 w-4" />
          </Link>
          <Link
            href="/guide"
            className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-[var(--border-strong)] bg-[var(--bg-surface)] px-5 py-2.5 text-sm font-semibold text-[var(--text-primary)] transition-colors hover:bg-[var(--bg-elevated)]"
          >
            <BookOpen className="h-4 w-4 text-[var(--accent)]" />
            <span>راهنمای حالت‌های مطالعه</span>
          </Link>
        </div>
      </section>
    </SiteFrame>
  );
}
