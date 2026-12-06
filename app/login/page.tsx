import { LoginExperience } from '@/components/site/LoginExperience';
import { pageMeta } from '@/lib/site';

export const metadata = pageMeta('ورود به حساب', 'ورود امن به حساب کاربری PIMXSTUDY برای استفاده از دستیارهای مطالعه.', '/login');

export default function LoginPage() {
  return <LoginExperience />;
}
