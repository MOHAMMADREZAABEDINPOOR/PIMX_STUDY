'use client';

import { useMemo, useState } from 'react';
import { Server } from 'lucide-react';
import { getBuiltInProviderLogoMeta, getProviderLogoUrls } from '@/lib/providers-registry';

export interface ProviderLogoProps {
  /** Optional built-in provider ID to auto-resolve slug/invert metadata */
  providerId?: string;
  slug?: string;
  fallbackSlug?: string;
  invertInDark?: boolean;
  name?: string;
  size?: number;
  /** Wrap icon in the standard w-10 h-10 rounded-xl container (default: true) */
  framed?: boolean;
  frameClassName?: string;
  className?: string;
}

export function ProviderLogo({
  providerId,
  slug,
  fallbackSlug,
  invertInDark,
  name = 'AI Provider',
  size = 24,
  framed = true,
  frameClassName,
  className,
}: ProviderLogoProps) {
  const resolvedMeta = useMemo(() => {
    const builtin = providerId ? getBuiltInProviderLogoMeta(providerId) : {};
    return {
      logoSlug: slug ?? builtin.logoSlug,
      fallbackLogoSlug: fallbackSlug ?? builtin.fallbackLogoSlug,
      shouldInvert: invertInDark ?? builtin.invertLogoInDark ?? false,
    };
  }, [providerId, slug, fallbackSlug, invertInDark]);

  const urls = useMemo(
    () => getProviderLogoUrls(resolvedMeta.logoSlug, resolvedMeta.fallbackLogoSlug),
    [resolvedMeta.logoSlug, resolvedMeta.fallbackLogoSlug]
  );

  const urlsKey = urls.join('|');
  const [attemptState, setAttemptState] = useState<{ key: string; idx: number }>({
    key: urlsKey,
    idx: 0,
  });

  const activeIdx = attemptState.key === urlsKey ? attemptState.idx : 0;
  const currentUrl = urls[activeIdx];

  const handleError = () => {
    setAttemptState((prev) => {
      const baseIdx = prev.key === urlsKey ? prev.idx : 0;
      return { key: urlsKey, idx: baseIdx + 1 };
    });
  };

  const darkFilterClass = resolvedMeta.shouldInvert
    ? 'dark:invert'
    : resolvedMeta.logoSlug === 'kimi-color.svg'
      ? 'dark:invert dark:hue-rotate-180'
      : '';

  const iconEl = currentUrl ? (
    /* eslint-disable-next-line @next/next/no-img-element */
    <img
      src={currentUrl}
      alt={`${name} logo`}
      width={size}
      height={size}
      loading="eager"
      decoding="async"
      referrerPolicy="no-referrer"
      onError={handleError}
      style={{ width: size, height: size }}
      className={`shrink-0 object-contain select-none ${darkFilterClass} ${className ?? ''}`}
    />
  ) : (
    <Server
      style={{ width: Math.max(14, Math.round(size * 0.78)), height: Math.max(14, Math.round(size * 0.78)) }}
      className={`shrink-0 text-[var(--accent)] ${className ?? ''}`}
      strokeWidth={1.75}
      aria-hidden="true"
    />
  );

  if (!framed) {
    return iconEl;
  }

  return (
    <span
      className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] ${
        frameClassName ?? ''
      }`}
    >
      {iconEl}
    </span>
  );
}
