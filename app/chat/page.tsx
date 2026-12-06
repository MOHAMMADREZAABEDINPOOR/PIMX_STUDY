import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { DarsAIWorkspace } from '@/components/DarsAIWorkspace';
import { readSession } from '@/lib/account-store';
import { pageMeta } from '@/lib/site';

export const dynamic = 'force-dynamic';

export const metadata = pageMeta(
  'چت درسی',
  'فضای گفت‌وگوی PIMXSTUDY با دستیار ریاضی گسسته و فیزیک ۱، همراه با نوار تفکر انیمیشنی و تنظیمات سرویس مدل.',
  '/chat',
  false
);

export default async function ChatPage({
  searchParams,
}: {
  searchParams?: Promise<{ settings?: string }>;
}) {
  let validSession: ReturnType<typeof readSession> | undefined;
  try {
    const cookieStore = await cookies();
    const token = cookieStore.get('pimx-session')?.value;
    validSession = readSession(token);
  } catch {
    validSession = undefined;
  }

  if (!validSession) {
    const query = searchParams ? await searchParams : undefined;
    const target = query?.settings ? `/chat?settings=${encodeURIComponent(query.settings)}` : '/chat';
    redirect(`/login?next=${encodeURIComponent(target)}`);
  }

  return <DarsAIWorkspace key={validSession.user.id} accountId={validSession.user.id} />;
}
