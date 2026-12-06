import { RegisterExperience } from '@/components/site/RegisterExperience';
import { pageMeta } from '@/lib/site';

export const metadata = pageMeta('ثبت‌نام', 'ساخت حساب رایگان در PIMXSTUDY با تأیید کد ایمیل.', '/register');

export default function RegisterPage() {
  return <RegisterExperience />;
}
