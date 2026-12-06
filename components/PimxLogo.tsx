'use client';

import { useState } from 'react';

export const PIMX_LOGO_SRC =
  '/assets/aistudio/Gemini_Generated_Image_8qi5o58qi5o58qi5_d87a31ad.jpg';

interface PimxLogoProps {
  size?: number;
  withWordmark?: boolean;
  className?: string;
  wordmarkClassName?: string;
  priority?: boolean;
}

export function PimxLogo({
  size = 38,
  withWordmark = true,
  className = '',
  wordmarkClassName = '',
  priority = false,
}: PimxLogoProps) {
  const [imgError, setImgError] = useState(false);

  return (
    <span className={`inline-flex items-center gap-2.5 select-none ${className}`}>
      <span
        style={{ width: size, height: size }}
        className="relative inline-flex shrink-0 items-center justify-center overflow-hidden rounded-full border border-[var(--accent)]/45 bg-[var(--bg-surface)] shadow-[0_0_18px_var(--accent-glow)]"
      >
        {!imgError ? (
          <img
            src={PIMX_LOGO_SRC}
            alt="PIMXSTUDY"
            width={size}
            height={size}
            loading={priority ? 'eager' : 'lazy'}
            decoding="async"
            onError={() => setImgError(true)}
            className="h-full w-full scale-[1.14] object-cover"
          />
        ) : (
          <span
            dir="ltr"
            className="font-bold tracking-tight text-[var(--accent)]"
            style={{ fontSize: Math.max(12, Math.round(size * 0.44)) }}
          >
            P
          </span>
        )}
      </span>
      {withWordmark && (
        <span
          dir="ltr"
          lang="en"
          className={`font-extrabold tracking-[-0.03em] whitespace-nowrap text-[var(--text-primary)] ${wordmarkClassName}`}
        >
          PIMX<span className="text-[var(--accent)]">STUDY</span>
        </span>
      )}
    </span>
  );
}
