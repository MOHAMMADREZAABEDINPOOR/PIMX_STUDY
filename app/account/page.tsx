import { redirect } from 'next/navigation';
import { pageMeta } from '@/lib/site';

export const dynamic = 'force-dynamic';

export const metadata = pageMeta('شخصی‌سازی و حساب', 'تنظیمات حساب و شخصی‌سازی در استودیوی چت PIMXSTUDY', '/account', false);

export default function AccountRedirectPage() {
  redirect('/chat?settings=personalize');
}
