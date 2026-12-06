'use client';

import { useEffect, useState, useSyncExternalStore, type FormEvent } from 'react';
import { Check, User } from 'lucide-react';
import { cn } from '@/lib/utils';

const owl = { id: 'owl', fa: 'جغد دانا', en: 'Study owl', hex: '#a78bfa', video: '/assets/flow/owl.mp4', poster: '/assets/flow/owl.webp' };
const AVATARS = [owl, ...[
  ['cat', 'گربه', 'Kitten', '#c4b5fd'],
  ['dog', 'سگ', 'Puppy', '#fbbf24'],
  ['rabbit', 'خرگوش', 'Rabbit', '#f9a8d4'],
  ['red-panda', 'پاندای قرمز', 'Red panda', '#fb923c'],
  ['fox', 'روباه صحرایی', 'Fennec fox', '#fcd34d'],
  ['otter', 'سمور آبی', 'Otter', '#5eead4'],
  ['penguin', 'پنگوئن', 'Penguin', '#93c5fd'],
].map(([id, fa, en, hex]) => ({ id, fa, en, hex, video: `/assets/flow/animals/${id}.mp4`, poster: `/assets/flow/animals/${id}.webp` }))];
const STORAGE_KEY = 'pimx_user_profile_v1';
const PROFILE_EVENT = 'pimx-profile-updated';

export interface UserAvatarProfile { avatarId: string; displayName: string }
const DEFAULT_PROFILE: UserAvatarProfile = { avatarId: owl.id, displayName: '' };
let previousRaw: string | null | undefined;
let cachedProfile = DEFAULT_PROFILE;

export function loadUserAvatarProfile(): UserAvatarProfile {
  if (typeof window === 'undefined') return DEFAULT_PROFILE;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw === previousRaw) return cachedProfile;
    previousRaw = raw;
    cachedProfile = DEFAULT_PROFILE;
    if (!raw) return cachedProfile;
    const parsed = JSON.parse(raw) as Partial<UserAvatarProfile> | null;
    cachedProfile = {
      avatarId: AVATARS.some(({ id }) => id === parsed?.avatarId) ? parsed!.avatarId! : owl.id,
      displayName: typeof parsed?.displayName === 'string' ? parsed.displayName : '',
    };
    return cachedProfile;
  } catch {
    return DEFAULT_PROFILE;
  }
}

function saveProfile(profile: UserAvatarProfile) {
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify(profile)); }
  catch { return false; }
  window.dispatchEvent(new Event(PROFILE_EVENT));
  return true;
}

function subscribe(callback: () => void) {
  window.addEventListener(PROFILE_EVENT, callback);
  window.addEventListener('storage', callback);
  return () => {
    window.removeEventListener(PROFILE_EVENT, callback);
    window.removeEventListener('storage', callback);
  };
}

export function useUserAvatarProfile() {
  return useSyncExternalStore(subscribe, loadUserAvatarProfile, () => DEFAULT_PROFILE);
}

const motionPreference = '(prefers-reduced-motion: reduce)';
function subscribeMotion(callback: () => void) {
  const media = window.matchMedia(motionPreference);
  media.addEventListener('change', callback);
  return () => media.removeEventListener('change', callback);
}

function AvatarMedia({ avatar, animate }: { avatar: typeof owl; animate: boolean }) {
  const reduceMotion = useSyncExternalStore(subscribeMotion, () => window.matchMedia(motionPreference).matches, () => true);
  const [failed, setFailed] = useState(false);
  return (
    <span className="relative flex h-full w-full items-center justify-center overflow-hidden bg-[#111729]" aria-hidden="true">
      <User className="h-1/2 w-1/2" style={{ color: avatar.hex }} />
      {/* eslint-disable-next-line @next/next/no-img-element -- local video poster, already encoded */}
      <img src={avatar.poster} alt="" onError={(event) => { event.currentTarget.hidden = true; }} className="absolute inset-0 h-full w-full object-cover" />
      {animate && !reduceMotion && !failed && <video src={avatar.video} poster={avatar.poster} autoPlay muted playsInline loop preload="none" onError={() => setFailed(true)} className="absolute inset-0 h-full w-full object-cover" />}
    </span>
  );
}

export function UserAvatarBadge({ avatarId, size = 'md', className }: {
  avatarId?: string; size?: 'sm' | 'md' | 'lg'; className?: string;
}) {
  const avatar = AVATARS.find(({ id }) => id === avatarId) ?? owl;
  return (
    <span className={cn('inline-flex shrink-0 overflow-hidden rounded-full border', size === 'lg' ? 'h-16 w-16' : size === 'sm' ? 'h-7 w-7' : 'h-10 w-10', className)} style={{ borderColor: avatar.hex }}>
      <AvatarMedia key={avatar.id} avatar={avatar} animate />
    </span>
  );
}

export interface AvatarPickerProps {
  language: 'fa' | 'en'; initialName?: string;
  onSaved?: (profile: UserAvatarProfile) => void; className?: string;
}

export function AvatarPicker({ language, initialName = '', onSaved, className }: AvatarPickerProps) {
  const fa = language === 'fa';
  const profile = useUserAvatarProfile();
  const [draft, setDraft] = useState<string | null>(null);
  const [status, setStatus] = useState<'saved' | 'error' | null>(null);
  const displayName = draft ?? (profile.displayName || initialName);
  const selected = AVATARS.find(({ id }) => id === profile.avatarId) ?? owl;
  const save = (next: UserAvatarProfile) => {
    const saved = saveProfile(next);
    setStatus(saved ? 'saved' : 'error');
    if (saved) onSaved?.(next);
  };
  useEffect(() => {
    if (status !== 'saved') return;
    const id = window.setTimeout(() => setStatus(null), 2000);
    return () => window.clearTimeout(id);
  }, [status]);

  return (
    <section className={cn('rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 sm:p-5', className)} dir={fa ? 'rtl' : 'ltr'}>
      <div className="flex items-center gap-4">
        <UserAvatarBadge avatarId={selected.id} size="lg" />
        <div className="min-w-0">
          <h3 className="text-sm font-bold text-[var(--text-primary)]">{fa ? 'آواتار و نام نمایشی' : 'Avatar and display name'}</h3>
          <p className="mt-1 truncate text-sm text-[var(--text-secondary)]" dir="auto">{displayName.trim() || (fa ? 'دانشجوی PIMXSTUDY' : 'PIMXSTUDY student')}</p>
        </div>
      </div>
      <div className="mt-4 grid grid-cols-4 gap-2 sm:grid-cols-8" role="group" aria-label={fa ? 'انتخاب آواتار' : 'Choose avatar'}>
        {AVATARS.map((avatar) => {
          const active = avatar.id === selected.id;
          return (
            <button key={avatar.id} type="button" aria-label={fa ? avatar.fa : avatar.en} aria-pressed={active} onClick={() => save({ ...profile, avatarId: avatar.id })}
              className={cn('relative grid min-w-0 gap-1.5 rounded-xl border p-1.5 text-center focus-visible:outline focus-visible:outline-2 focus-visible:outline-[var(--accent)]', active ? 'border-[var(--accent)] bg-[var(--accent-soft)]' : 'border-[var(--border-subtle)] bg-[var(--bg-canvas)] hover:border-[var(--border-strong)]')}>
              <span className="aspect-square overflow-hidden rounded-lg"><AvatarMedia avatar={avatar} animate /></span>
              {active && <Check className="absolute -end-1 -top-1 h-4 w-4 rounded-full bg-[var(--accent-cta)] p-0.5 text-[var(--accent-cta-fg)]" aria-hidden="true" />}
            </button>
          );
        })}
      </div>
      <form onSubmit={(event: FormEvent) => { event.preventDefault(); save({ avatarId: selected.id, displayName: displayName.trim() }); }} className="mt-4 flex flex-wrap items-center gap-2">
        <input value={displayName} onChange={(event) => setDraft(event.target.value)} maxLength={40} dir="auto"
          aria-label={fa ? 'نام نمایشی' : 'Display name'} placeholder={fa ? 'نام نمایشی دلخواه' : 'Your display name'}
          className="min-w-[140px] flex-1 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-sm text-[var(--text-primary)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[var(--accent)]" />
        <button type="submit" className="rounded-lg bg-[var(--accent-cta)] px-4 py-2 text-sm font-semibold text-[var(--accent-cta-fg)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[var(--accent)]">
          {fa ? 'ذخیرهٔ نام' : 'Save name'}
        </button>
      </form>
      {status && <p role="status" className="mt-2 text-xs text-[var(--text-secondary)]">{status === 'saved' ? (fa ? 'ذخیره شد.' : 'Saved.') : (fa ? 'مرورگر اجازهٔ ذخیره نداد.' : 'The browser could not save your changes.')}</p>}
    </section>
  );
}

export default AvatarPicker;
