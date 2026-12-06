'use client';

import React, { useState } from 'react';
import { cn } from '@/lib/utils';
import { PIMX_LOGO_SRC } from '@/components/PimxLogo';

export interface LoaderProps extends React.HTMLAttributes<HTMLDivElement> {
  title?: string;
  subtitle?: string;
  size?: 'sm' | 'md' | 'lg';
}

const LOADER_CSS = `
.pimx-boot-emblem {
  position: relative;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  user-select: none;
}

.pimx-boot-arc {
  position: absolute;
  inset: -6px;
  border-radius: 9999px;
  background: conic-gradient(
    from 0deg,
    transparent 0deg 220deg,
    var(--accent, #6366f1) 310deg,
    color-mix(in srgb, var(--accent, #6366f1) 30%, #ffffff) 360deg
  );
  -webkit-mask: radial-gradient(farthest-side, transparent calc(100% - 2.5px), #000 calc(100% - 2px));
  mask: radial-gradient(farthest-side, transparent calc(100% - 2.5px), #000 calc(100% - 2px));
  animation: pimx-boot-spin 1.35s cubic-bezier(0.55, 0.2, 0.45, 0.8) infinite;
}

.pimx-boot-halo {
  position: absolute;
  inset: -18px;
  border-radius: 9999px;
  background: radial-gradient(circle, var(--accent-glow, rgba(99, 102, 241, 0.32)) 0%, transparent 70%);
  animation: pimx-boot-pulse 2.4s ease-in-out infinite;
  pointer-events: none;
}

.pimx-boot-bar {
  position: relative;
  overflow: hidden;
}

.pimx-boot-bar::after {
  content: '';
  position: absolute;
  inset-block: 0;
  inset-inline-start: -45%;
  width: 45%;
  border-radius: 9999px;
  background: linear-gradient(
    90deg,
    transparent,
    var(--accent, #6366f1),
    color-mix(in srgb, var(--accent, #6366f1) 45%, #ffffff),
    transparent
  );
  animation: pimx-boot-sweep 1.35s ease-in-out infinite;
}

@keyframes pimx-boot-spin {
  to {
    transform: rotate(360deg);
  }
}

@keyframes pimx-boot-pulse {
  0%, 100% {
    opacity: 0.55;
    transform: scale(0.96);
  }
  50% {
    opacity: 0.95;
    transform: scale(1.04);
  }
}

@keyframes pimx-boot-sweep {
  0% {
    transform: translateX(-110%);
  }
  100% {
    transform: translateX(330%);
  }
}

@media (prefers-reduced-motion: reduce) {
  .pimx-boot-arc,
  .pimx-boot-halo,
  .pimx-boot-bar::after {
    animation: none;
  }
}
`;

const SIZE_MAP = {
  sm: 52,
  md: 68,
  lg: 84,
} as const;

export function Loader({
  title,
  subtitle,
  size = 'lg',
  className,
  ...props
}: LoaderProps) {
  const [imgError, setImgError] = useState(false);
  const px = SIZE_MAP[size];

  return (
    <div
      className={cn('flex flex-col items-center justify-center gap-5 select-none', className)}
      role="status"
      aria-live="polite"
      {...props}
    >
      <style>{LOADER_CSS}</style>

      <div className="pimx-boot-emblem" style={{ width: px, height: px }}>
        <span className="pimx-boot-halo" aria-hidden="true" />
        <span className="pimx-boot-arc" aria-hidden="true" />
        <span
          className="relative z-10 flex h-full w-full items-center justify-center overflow-hidden rounded-full border border-[var(--border-strong)] bg-[var(--bg-surface)] shadow-[0_12px_32px_rgba(0,0,0,0.28)]"
        >
          {!imgError ? (
            <img
              src={PIMX_LOGO_SRC}
              alt="PIMXSTUDY"
              width={px}
              height={px}
              loading="eager"
              decoding="async"
              onError={() => setImgError(true)}
              className="h-full w-full scale-[1.14] object-cover"
            />
          ) : (
            <span dir="ltr" className="text-xl font-black text-[var(--accent)]">
              P
            </span>
          )}
        </span>
      </div>

      {(title || subtitle) && (
        <div className="flex max-w-[280px] flex-col items-center gap-1.5 text-center sm:max-w-xs">
          {title ? (
            <p className="text-lg font-extrabold tracking-tight text-[var(--text-primary)]">
              {title}
            </p>
          ) : null}
          {subtitle ? (
            <p className="text-xs leading-relaxed text-[var(--text-secondary)]">
              {subtitle}
            </p>
          ) : null}
        </div>
      )}

      <div
        aria-hidden="true"
        dir="ltr"
        className="pimx-boot-bar h-1 w-36 rounded-full bg-[var(--border-subtle)]"
      />
    </div>
  );
}

export default Loader;
