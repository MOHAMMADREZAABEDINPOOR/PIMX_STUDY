'use client';

import { RefreshCw, ShieldAlert } from 'lucide-react';

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <html lang="fa" dir="rtl" className="dark">
      <body style={{ margin: 0, background: '#09090b', color: '#fafaf9', fontFamily: 'Tahoma, system-ui, sans-serif' }}>
        <main style={{ minHeight: '100svh', display: 'grid', placeContent: 'center', justifyItems: 'center', padding: '1.5rem', textAlign: 'center', boxSizing: 'border-box' }}>
          <div className="mb-6 flex h-20 w-20 items-center justify-center rounded-2xl border border-sky-400/30 bg-[#0a1433] text-sky-300 shadow-[0_0_40px_rgba(37,99,235,0.4)]">
            <ShieldAlert className="h-9 w-9" strokeWidth={1.65} />
          </div>
          <p dir="ltr" className="mb-2 font-mono text-xs font-bold tracking-[0.22em] text-sky-400">
            CRITICAL · PIMXSTUDY
          </p>
          <h1 className="text-3xl font-extrabold text-white sm:text-4xl">
            خطای سیستمی در بارگذاری برنامه
          </h1>
          <p className="mt-3 max-w-md text-sm leading-relaxed text-slate-300">
            بارگذاری PIMXSTUDY کامل نشد. دوباره تلاش کن یا با باز کردن صفحهٔ اصلی، سایت را از نو بارگذاری کن.
          </p>
          {error?.digest && (
            <p dir="ltr" className="mt-3 font-mono text-xs text-slate-500">
              <bdi dir="rtl">شناسهٔ خطا: <bdi>{error.digest}</bdi></bdi>
            </p>
          )}
          <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={reset}
              className="inline-flex min-h-[46px] items-center gap-2 rounded-full bg-white px-6 text-sm font-bold text-slate-950 transition-transform hover:-translate-y-0.5"
            >
              <RefreshCw className="h-4 w-4" />
              <span>بارگذاری مجدد</span>
            </button>
            <a
              href="/"
              className="inline-flex min-h-[46px] items-center rounded-full border border-sky-300/30 px-6 text-sm font-semibold text-sky-100 hover:bg-sky-400/15"
            >
              صفحهٔ اصلی
            </a>
          </div>
        </main>
      </body>
    </html>
  );
}
