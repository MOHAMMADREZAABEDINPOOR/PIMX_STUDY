import { ForgotExperience } from '@/components/site/ForgotExperience';
import { pageMeta } from '@/lib/site';

export const metadata = pageMeta('بازیابی رمز عبور', 'بازیابی امن رمز عبور حساب PIMXSTUDY با کد ۶ رقمی ایمیل.', '/forgot-password');

export default function ForgotPasswordPage() {
  return <ForgotExperience />;
}
