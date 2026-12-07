'use client';

import React from 'react';
import { cn } from '@/lib/utils';

export interface LoaderProps extends React.HTMLAttributes<HTMLDivElement> {
  title?: string;
  subtitle?: string;
  size?: 'sm' | 'md' | 'lg';
}

const LOADER_CSS = `
.pimx-loader-wrapper {
  position: relative;
  display: flex;
  align-items: center;
  justify-content: center;
  width: 180px;
  height: 180px;
  font-family: "Inter", sans-serif;
  font-size: 1.2em;
  font-weight: 300;
  color: var(--text-primary, #ffffff);
  border-radius: 50%;
  background-color: transparent;
  user-select: none;
}

.pimx-loader-wrapper[data-size="sm"] {
  width: 110px;
  height: 110px;
  font-size: 0.9em;
}

.pimx-loader-wrapper[data-size="md"] {
  width: 150px;
  height: 150px;
  font-size: 1.05em;
}

.pimx-loader-ring {
  position: absolute;
  top: 0;
  left: 0;
  width: 100%;
  aspect-ratio: 1 / 1;
  border-radius: 50%;
  background-color: transparent;
  box-shadow:
    0 10px 20px 0 #fff inset,
    0 20px 30px 0 #ad5fff inset,
    0 60px 60px 0 #471eec inset;
  animation: pimx-loader-rotate 2s linear infinite;
  will-change: transform;
  transform: rotate(90deg) translateZ(0);
  z-index: 0;
}

.pimx-loader-ring::after {
  content: '';
  position: absolute;
  inset: 0;
  border-radius: 50%;
  box-shadow:
    0 10px 20px 0 #fff inset,
    0 20px 10px 0 #d60a47 inset,
    0 40px 60px 0 #311e80 inset;
  opacity: 0;
  animation: pimx-loader-pulse-tint 2s linear infinite;
  will-change: opacity;
}

@keyframes pimx-loader-rotate {
  0% {
    transform: rotate(90deg) translateZ(0);
  }
  100% {
    transform: rotate(450deg) translateZ(0);
  }
}

@keyframes pimx-loader-pulse-tint {
  0%, 100% {
    opacity: 0;
  }
  50% {
    opacity: 1;
  }
}

.pimx-loader-letter {
  display: inline-block;
  opacity: 0.4;
  transform: translate3d(0, 0, 0);
  animation: pimx-loader-letter-anim 2s infinite;
  will-change: transform, opacity;
  z-index: 1;
  border-radius: 50ch;
  border: none;
}

.pimx-loader-letter:nth-child(1) { animation-delay: 0s; }
.pimx-loader-letter:nth-child(2) { animation-delay: 0.1s; }
.pimx-loader-letter:nth-child(3) { animation-delay: 0.2s; }
.pimx-loader-letter:nth-child(4) { animation-delay: 0.3s; }
.pimx-loader-letter:nth-child(5) { animation-delay: 0.4s; }
.pimx-loader-letter:nth-child(6) { animation-delay: 0.5s; }
.pimx-loader-letter:nth-child(7) { animation-delay: 0.6s; }
.pimx-loader-letter:nth-child(8) { animation-delay: 0.7s; }
.pimx-loader-letter:nth-child(9) { animation-delay: 0.8s; }
.pimx-loader-letter:nth-child(10) { animation-delay: 0.9s; }

@keyframes pimx-loader-letter-anim {
  0%,
  100% {
    opacity: 0.4;
    transform: translateY(0);
  }
  20% {
    opacity: 1;
    transform: scale(1.15);
  }
  40% {
    opacity: 0.7;
    transform: translateY(0);
  }
}

@media (prefers-reduced-motion: reduce) {
  .pimx-loader-ring,
  .pimx-loader-letter {
    animation: none;
    opacity: 1;
  }
}
`;

const LETTERS = ['L', 'o', 'a', 'd', 'i', 'n', 'g'];

export function Loader({
  title,
  subtitle,
  size = 'lg',
  className,
  ...props
}: LoaderProps) {
  return (
    <div
      className={cn('flex flex-col items-center justify-center gap-4 select-none', className)}
      role="status"
      aria-live="polite"
      {...props}
    >
      <style>{LOADER_CSS}</style>
      <div className="pimx-loader-wrapper" data-size={size} dir="ltr">
        {LETTERS.map((ch, idx) => (
          <span key={`${ch}-${idx}`} className="pimx-loader-letter">
            {ch}
          </span>
        ))}
        <div className="pimx-loader-ring" aria-hidden="true" />
      </div>

      {(title || subtitle) && (
        <div className="flex max-w-xs flex-col items-center gap-1 text-center">
          {title ? <p className="text-base font-semibold tracking-tight text-current">{title}</p> : null}
          {subtitle ? <p className="text-xs opacity-75 leading-relaxed">{subtitle}</p> : null}
        </div>
      )}
    </div>
  );
}

export default Loader;
