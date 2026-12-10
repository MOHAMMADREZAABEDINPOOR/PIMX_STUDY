'use client';

import {
  ArrowUpLeft,
  ChevronDown,
  Layers,
  LogOut,
  MessageSquare,
  ShieldCheck,
  UserCog,
} from 'lucide-react';
import Link from 'next/link';
import { MotionConfig } from 'motion/react';
import { analyticsEnabled, publicPaths } from '@/lib/site';
import { LiquidNavbar, NimbusIcons } from '@/components/ui/liquid-glass-navbar';
import HalftoneWordmarkFooter from '@/components/ui/halftone-wordmark-footer';
import {
  CookieChoice,
  MobileNavDrawer,
  SiteHeaderPrefs,
  SiteWorker,
} from './SiteControls';
import { PimxLogo } from './PimxLogo';
import { NetworkBanner } from './NetworkBanner';
import { SiteScrollChoreographer } from './site/SiteScrollChoreographer';
import { useSitePrefs } from './site/SiteContext';
import { accountPost, useAccount } from './site/AccountContext';
import { UserAvatarBadge, useUserAvatarProfile } from '@/components/ui/avatar-picker';
import { useOnlineStatus } from '@/hooks/use-pwa';
import { StudyPageNotes } from './site/StudyPageNotes';
import { SectionErrorBoundary } from './site/SectionErrorBoundary';
import { Shine } from '@/components/ui/motion-primitives';
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  pushPimxToast,
} from '@/components/ui/animate-primitives';

const NAV_LINKS = [
  { href: '/about', fa: 'درباره', en: 'About' },
  { href: '/guide', fa: 'راهنما', en: 'Guide' },
  { href: '/providers', fa: 'سرویس‌ها', en: 'Providers' },
  { href: '/api-sources', fa: 'منابع API', en: 'API directory' },
  { href: '/install', fa: 'نصب', en: 'Install' },
] as const;

export function ChatLink({
  children,
  secondary = false,
}: {
  children?: React.ReactNode;
  secondary?: boolean;
}) {
  const { fa } = useSitePrefs();
  const { account } = useAccount();
  const label = children ?? (fa ? 'ورود به چت' : 'Open Chat');
  const href = account ? '/chat' : '/login?next=/chat';
  if (secondary) {
    return (
      <Link href={href} className="pimx-cta-secondary">
        <span>{label}</span>
        <ArrowUpLeft className="h-4 w-4 shrink-0 rtl:rotate-0 ltr:rotate-90" aria-hidden="true" />
      </Link>
    );
  }
  return (
    <Shine deg={-15} duration={1200} loopDelay={500} enableOnHover className="inline-flex rounded-full">
      <Link href={href} className="pimx-cta-primary">
        <span>{label}</span>
        <ArrowUpLeft className="h-4 w-4 shrink-0 rtl:rotate-0 ltr:rotate-90" aria-hidden="true" />
      </Link>
    </Shine>
  );
}

export function Brand({ priority = false }: { priority?: boolean }) {
  const { fa } = useSitePrefs();
  return (
    <Link
      href="/"
      className="inline-flex shrink-0 items-center whitespace-nowrap no-underline transition-transform duration-200 hover:scale-[1.02]"
      aria-label={fa ? 'PIMXSTUDY؛ صفحهٔ اصلی' : 'PIMXSTUDY Home'}
    >
      <PimxLogo size={36} priority={priority} wordmarkClassName="text-[1rem] sm:text-[1.12rem]" />
    </Link>
  );
}

const isFaName = (value: string) => /[\u0600-\u06FF]/.test(value);

function AccountDropdownMenu({
  active,
  fa,
  account,
  avatarId,
  displayName,
  onLogout,
  compact = false,
}: {
  active: string;
  fa: boolean;
  account: NonNullable<ReturnType<typeof useAccount>['account']>;
  avatarId: string;
  displayName: string;
  onLogout: () => Promise<void>;
  compact?: boolean;
}) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        aria-current={active === '/account' ? 'page' : undefined}
        aria-label={fa ? `منوی حساب (${displayName})` : `Account menu (${displayName})`}
        title={displayName}
        className={
          compact
            ? `inline-flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-full border transition-all ${
                active === '/account'
                  ? 'border-[var(--accent)] bg-[var(--accent)] shadow-[0_0_16px_var(--accent-glow)]'
                  : 'border-[var(--border-strong)] bg-[var(--bg-surface)] hover:border-[var(--accent)]'
              }`
            : `group inline-flex h-8 cursor-pointer items-center gap-2 rounded-full border ps-1.5 pe-2.5 text-xs font-bold whitespace-nowrap transition-all ${
                active === '/account'
                  ? 'border-[var(--accent)] bg-[var(--accent)] text-[var(--accent-cta-fg)] shadow-[0_0_16px_var(--accent-glow)]'
                  : 'border-white/12 bg-white/6 text-[var(--text-primary)] hover:border-white/25 hover:bg-white/12'
              }`
        }
      >
        <UserAvatarBadge
          avatarId={avatarId}
          size="sm"
          className={
            compact
              ? 'h-8 w-8 text-[11px] ring-1 ring-white/20'
              : 'h-6 w-6 text-[11px] ring-1 ring-white/25'
          }
        />
        {!compact && (
          <>
            <span
              dir={isFaName(displayName) ? 'rtl' : 'ltr'}
              className={`max-w-[115px] truncate ${isFaName(displayName) ? 'text-right font-bold' : 'text-left font-sans tracking-tight'}`}
            >
              {displayName}
            </span>
            <ChevronDown className="h-3.5 w-3.5 shrink-0 opacity-70 transition-transform duration-200 group-data-[popup-open]:rotate-180" />
          </>
        )}
      </DropdownMenuTrigger>

      <DropdownMenuContent
        dir={fa ? 'rtl' : 'ltr'}
        align="end"
        sideOffset={10}
        className="w-[min(16rem,calc(100vw-1.5rem))] rounded-2xl border border-white/15 bg-[var(--bg-surface)]/92 p-1.5 shadow-[0_20px_50px_rgba(0,0,0,0.45)] backdrop-blur-2xl"
      >
        {/* Top Profile Header */}
        <div className="mb-1 flex items-center gap-2.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)]/75 p-2.5">
          <UserAvatarBadge avatarId={avatarId} size="md" />
          <div className="min-w-0 flex-1">
            <div className="flex items-center justify-between gap-1.5">
              <p
                dir={isFaName(displayName) ? 'rtl' : 'ltr'}
                className={`truncate text-xs text-[var(--text-primary)] ${
                  isFaName(displayName) ? 'text-right font-extrabold' : 'text-left font-sans font-bold tracking-tight'
                }`}
              >
                {displayName}
              </p>
              <span className="shrink-0 rounded-full border border-[var(--accent)]/40 bg-[var(--accent-soft)] px-2 py-0.5 text-[9px] font-bold text-[var(--accent)]">
                {account.role === 'admin'
                  ? fa
                    ? 'مدیر سیستم'
                    : 'Admin'
                  : account.plan === 'plus'
                    ? fa
                      ? 'پلاس'
                      : 'Plus'
                    : fa
                      ? 'رایگان'
                      : 'Free'}
              </span>
            </div>
            <p dir="ltr" className="mt-0.5 truncate text-start font-mono text-[10px] text-[var(--text-muted)]">
              {account.email}
            </p>
          </div>
        </div>

        <DropdownMenuSeparator />

        <DropdownMenuItem
          onClick={() => {
            window.location.href = '/chat?settings=personalize';
          }}
          className="flex items-center gap-2.5 rounded-xl px-2.5 py-2 text-xs font-semibold"
        >
          <UserCog className="h-4 w-4 shrink-0 text-[var(--accent)]" />
          <span>{fa ? 'شخصی‌سازی و حساب' : 'Personalize & Account'}</span>
        </DropdownMenuItem>

        {account.role === 'admin' && (
          <DropdownMenuItem
            onClick={() => {
              window.location.href = '/admin';
            }}
            className="flex items-center gap-2.5 rounded-xl px-2.5 py-2 text-xs font-semibold"
          >
            <ShieldCheck className="h-4 w-4 shrink-0 text-emerald-400" />
            <span>{fa ? 'پنل مدیریت' : 'Admin Dashboard'}</span>
          </DropdownMenuItem>
        )}

        <DropdownMenuItem
          onClick={() => {
            window.location.href = '/plans';
          }}
          className="flex items-center gap-2.5 rounded-xl px-2.5 py-2 text-xs font-semibold"
        >
          <Layers className="h-4 w-4 shrink-0 text-amber-400" />
          <span>{fa ? 'پلن‌ها و امکانات' : 'Plans & Features'}</span>
        </DropdownMenuItem>

        <DropdownMenuItem
          onClick={() => {
            window.location.href = '/chat';
          }}
          className="flex items-center gap-2.5 rounded-xl px-2.5 py-2 text-xs font-semibold"
        >
          <MessageSquare className="h-4 w-4 shrink-0 text-cyan-400" />
          <span>{fa ? 'باز کردن استودیو چت' : 'Open Chat Studio'}</span>
        </DropdownMenuItem>

        <DropdownMenuSeparator />

        <DropdownMenuItem
          variant="destructive"
          onClick={() => void onLogout()}
          className="flex items-center gap-2.5 rounded-xl px-2.5 py-2 text-xs font-bold text-rose-400 hover:bg-rose-500/12 hover:text-rose-300"
        >
          <LogOut className="h-4 w-4 shrink-0 text-rose-400" />
          <span>{fa ? 'خروج از حساب' : 'Sign out'}</span>
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

function SiteShellInner({
  children,
  active = '/',
  sticky = true,
}: {
  children: React.ReactNode;
  active?: string;
  sticky?: boolean;
}) {
  const { language, fa, isDark } = useSitePrefs();
  const { account, refresh } = useAccount();
  const avatarProfile = useUserAvatarProfile();
  const { isOnline } = useOnlineStatus();

  const displayName =
    avatarProfile.displayName.trim() ||
    account?.username ||
    account?.email.split('@')[0] ||
    (fa ? 'حساب کاربری' : 'Account');

  const handleLogout = async () => {
    try {
      await accountPost('logout', {});
      await refresh();
      pushPimxToast({
        title: fa ? 'با موفقیت از حساب خارج شدید' : 'Signed out successfully',
        tone: 'success',
      });
      if (active === '/chat' || active === '/admin') {
        window.location.href = '/';
      }
    } catch {
      pushPimxToast({
        title: fa ? 'خروج از حساب انجام نشد' : 'Sign out failed',
        tone: 'error',
      });
    }
  };

  const mobileLinks = [
    ...NAV_LINKS,
    ...(account
      ? []
      : [
          { href: '/login', fa: 'ورود', en: 'Sign in' },
          { href: '/register', fa: 'ثبت‌نام', en: 'Sign up' },
        ]),
  ];
  const chatHref = account ? '/chat' : '/login?next=/chat';

  return (
    <div
      className={`pimx-site-root relative min-h-[100svh] bg-[var(--bg-canvas)] text-[var(--text-primary)] ${
        sticky ? 'pb-[72px] md:pb-0' : ''
      }`}
      dir={fa ? 'rtl' : 'ltr'}
      lang={language}
    >
      <SiteWorker />
      <SiteScrollChoreographer />
      <a
        className="fixed start-2 top-2 z-[80] -translate-y-[160%] rounded-lg bg-[var(--accent)] px-4 py-2 text-xs font-bold text-[var(--accent-cta-fg)] focus:translate-y-0"
        href="#site-main"
      >
        {fa ? 'رفتن به محتوا' : 'Skip to content'}
      </a>

      <NetworkBanner language={language} isOnline={isOnline} showWeakHints={false} />

      <header className="sticky top-0 z-30 border-b border-[var(--border-subtle)] bg-[var(--bg-glass)] backdrop-blur-md">
        <div className="mx-auto flex h-[72px] w-full max-w-[1280px] items-center justify-between gap-2 px-4 sm:gap-4 sm:px-8">
          <Brand priority={active === '/'} />

          <nav className="hidden lg:block" aria-label={fa ? 'صفحه‌ها' : 'Pages'}>
            <LiquidNavbar
              tone={isDark ? 'dark' : 'light'}
              activeIndex={NAV_LINKS.findIndex((item) => item.href === active)}
              items={[
                { label: fa ? 'درباره' : 'About', href: '/about', icon: NimbusIcons.sparkles, fx: 'glow' },
                { label: fa ? 'راهنما' : 'Guide', href: '/guide', icon: NimbusIcons.book, fx: 'drop' },
                { label: fa ? 'سرویس‌ها' : 'Providers', href: '/providers', icon: NimbusIcons.cpu, fx: 'spin' },
                { label: fa ? 'منابع API' : 'API directory', href: '/api-sources', icon: NimbusIcons.key, fx: 'wave' },
                { label: fa ? 'نصب' : 'Install', href: '/install', icon: NimbusIcons.download, fx: 'plane' },
              ]}
            />
          </nav>

          <div className="hidden shrink-0 items-center gap-2 rounded-full border border-white/15 bg-[var(--bg-surface)]/60 p-1.5 backdrop-blur-2xl shadow-[0_10px_28px_rgba(0,0,0,0.22)] lg:flex">
            <SiteHeaderPrefs />
            {account ? (
              <AccountDropdownMenu
                active={active}
                fa={fa}
                account={account}
                avatarId={avatarProfile.avatarId}
                displayName={displayName}
                onLogout={handleLogout}
              />
            ) : (
              <>
                <Link
                  href="/login"
                  aria-current={active === '/login' ? 'page' : undefined}
                  className={`inline-flex h-8 items-center rounded-full px-3.5 text-xs font-bold whitespace-nowrap transition-all ${
                    active === '/login'
                      ? 'bg-[var(--accent)] text-[var(--accent-cta-fg)] shadow-[0_0_16px_var(--accent-glow)]'
                      : 'text-[var(--text-secondary)] hover:bg-white/10 hover:text-[var(--text-primary)]'
                  }`}
                >
                  {fa ? 'ورود' : 'Sign in'}
                </Link>
                <Link
                  href="/register"
                  aria-current={active === '/register' ? 'page' : undefined}
                  className={`inline-flex h-8 items-center rounded-full border px-3.5 text-xs font-bold whitespace-nowrap transition-all ${
                    active === '/register'
                      ? 'border-[var(--accent)] bg-[var(--accent)] text-[var(--accent-cta-fg)] shadow-[0_0_16px_var(--accent-glow)]'
                      : 'border-indigo-400/35 bg-indigo-500/15 text-indigo-300 hover:bg-indigo-500/25'
                  }`}
                >
                  {fa ? 'ثبت‌نام' : 'Sign up'}
                </Link>
              </>
            )}
            <ChatLink />
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2 lg:hidden">
            <SiteHeaderPrefs />
            {account && (
              <AccountDropdownMenu
                compact
                active={active}
                fa={fa}
                account={account}
                avatarId={avatarProfile.avatarId}
                displayName={displayName}
                onLogout={handleLogout}
              />
            )}
            <MobileNavDrawer links={mobileLinks} active={active} chatHref={chatHref} hidePrefs />
          </div>
        </div>
      </header>

      <main id="site-main" tabIndex={-1} className="relative z-10 outline-none">
        <SectionErrorBoundary language={language}>
          {children}
        </SectionErrorBoundary>
        <StudyPageNotes path={active} fa={fa} />
      </main>

      <HalftoneWordmarkFooter
        wordmark="PIMXSTUDY"
        label="PIMXSTUDY"
        dir={fa ? 'rtl' : 'ltr'}
        badgeLabel={fa ? 'استودیو هوشمند دروس دانشگاهی' : 'Academic AI Studio'}
        description={
          fa
            ? 'دستیار تخصصی ریاضی گسسته و فیزیک ۱ با ۲۲ آواتار زنده، تیم ۳‌نقله راستی‌آزمایی و حریم خصوصی محلی IndexedDB.'
            : 'Dedicated Discrete Math & Physics I studio with 22 living tutors, 3-role verification, and browser-local IndexedDB privacy.'
        }
        meta="Discrete Math & Physics I · © 2026"
        preset={isDark ? 'night' : 'paper'}
        palette={{
          background: isDark ? '#0B0F19' : '#FAFAFA',
          ink: isDark ? '#E6ECFF' : '#0F172A',
          warm: isDark ? '#22D3EE' : '#2563EB',
        }}
        height="auto"
        crop={0}
        dotGap={5}
        backToTopLabel={fa ? 'بازگشت به بالا' : 'Back to top'}
        creditPrefix={fa ? 'ساخته‌شده توسط' : 'Crafted by'}
        creditLinkLabel="PIMX"
        creditLinkHref="https://pimx.pages.dev"
        columns={[
          {
            title: fa ? 'صفحات' : 'Pages',
            links: NAV_LINKS.map((item) => ({
              label: fa ? item.fa : item.en,
              href: item.href,
            })),
          },
          {
            title: fa ? 'حساب کاربری' : 'Account',
            links: account
              ? [
                  { label: fa ? 'شخصی‌سازی و حساب' : 'Personalize & Account', href: '/chat?settings=personalize' },
                  { label: fa ? 'مصرف و هزینه' : 'Usage & Analytics', href: '/chat?settings=usage' },
                  { label: fa ? 'پلن‌ها' : 'Plans', href: '/plans' },
                ]
              : [
                  { label: fa ? 'ورود' : 'Sign in', href: '/login' },
                  { label: fa ? 'ثبت‌نام' : 'Sign up', href: '/register' },
                  { label: fa ? 'پلن‌ها' : 'Plans', href: '/plans' },
                ],
          },
          {
            title: fa ? 'قوانین و شفافیت' : 'Legal',
            links: [
              { label: fa ? 'حریم خصوصی' : 'Privacy', href: '/privacy' },
              { label: fa ? 'شرایط استفاده' : 'Terms', href: '/terms' },
            ],
          },
        ]}
      />

      {sticky && (
        <div className="fixed inset-x-0 bottom-0 z-20 border-t border-[var(--border-subtle)] bg-[var(--bg-surface)]/95 px-4 py-2.5 pb-[max(10px,env(safe-area-inset-bottom))] backdrop-blur-md md:hidden">
          <a
            href={chatHref}
            className="pimx-cta-primary flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl text-sm font-bold"
          >
            <span>{fa ? 'شروع مطالعه در PIMXSTUDY' : 'Start Studying in PIMXSTUDY'}</span>
            <ArrowUpLeft className="h-4 w-4 rtl:rotate-0 ltr:rotate-90" />
          </a>
        </div>
      )}
    </div>
  );
}

export function SiteFrame({
  children,
  active = '/',
  sticky = true,
}: {
  children: React.ReactNode;
  active?: string;
  sticky?: boolean;
}) {
  return (
    <MotionConfig reducedMotion="user">
      <SiteShellInner active={active} sticky={sticky}>
        {children}
      </SiteShellInner>
    </MotionConfig>
  );
}

export function SiteArticle({
  active,
  title,
  intro,
  children,
}: {
  active: string;
  title: string;
  intro: string;
  children: React.ReactNode;
}) {
  return (
    <SiteFrame active={active}>
      <div className="relative overflow-hidden">
        <article className="relative mx-auto w-full max-w-[920px] px-5 py-14 sm:px-8 sm:py-20">
          <header className="mb-10 border-b border-[var(--border-subtle)] pb-8">
            <h1 className="text-balance text-3xl font-extrabold tracking-tight text-[var(--text-primary)] sm:text-5xl">
              {title}
            </h1>
            <p className="mt-4 max-w-2xl text-base leading-relaxed text-[var(--text-secondary)] sm:text-lg">
              {intro}
            </p>
          </header>
          <div className="pimx-article-prose space-y-5">{children}</div>
        </article>
      </div>
    </SiteFrame>
  );
}
