import type { Metadata } from 'next';
import { ProvidersExperience } from '@/components/site/ProvidersExperience';
import { pageMeta } from '@/lib/site';

export const metadata: Metadata = pageMeta(
  'سرویس‌ها و اتصال کلید API',
  'کاتالوگ ۱۵ سرویس‌دهندهٔ داخلی، ۵ پروتکل شبکه، چرخش کلید، زنجیره Fallback و راه‌اندازی محلی Ollama.',
  '/services',
  true
);

export default function ServicesPage() {
  return <ProvidersExperience />;
}
