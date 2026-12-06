'use client';

import { useRef, type ReactNode } from 'react';
import LaserFlow from '@/components/react-bits/LaserFlow';
import { useSitePrefs } from './SiteContext';

interface LaserShowcaseFrameProps {
  children: ReactNode;
  color?: string;
  beamPosition?: number;
  className?: string;
  heightClassName?: string;
  revealImage?: string;
}

/**
 * Unboxed interactive LaserFlow showcase.
 * Projects a reactive laser beam onto the enlarged elevated card
 * and lets the ambient laser glow spill smoothly into the section below.
 */
export function LaserShowcaseFrame({
  children,
  color,
  beamPosition = 0.52,
  className = '',
  heightClassName = 'min-h-[360px] sm:min-h-[410px]',
  revealImage,
}: LaserShowcaseFrameProps) {
  const cardRef = useRef<HTMLDivElement>(null);
  const { theme, paletteConfig } = useSitePrefs();
  const activeColor = color ?? paletteConfig.primary;

  return (
    <div
      className={`relative w-full overflow-visible ${heightClassName} ${className}`}
    >
      {/* Top & center LaserFlow beam with smooth top fade (no sharp horizontal clip) */}
      <div
        className="pointer-events-none absolute -inset-x-6 -top-24 -bottom-28 overflow-hidden"
        style={{
          maskImage:
            'linear-gradient(to bottom, transparent 0%, black 20%, black 68%, transparent 100%)',
          WebkitMaskImage:
            'linear-gradient(to bottom, transparent 0%, black 20%, black 68%, transparent 100%)',
        }}
      >
        <LaserFlow
          surfaceRef={cardRef}
          beamPosition={beamPosition}
          color={activeColor}
          intensity={theme === 'light' ? 1.25 : 1.75}
          beamWidth={1.45}
          flare={1.4}
          spread={1.55}
          spill={1.15}
          fog={0.22}
          dust={1.25}
          streaks={1.4}
          pulse={1.3}
          speed={1.25}
          revealImage={revealImage}
          revealRadius={220}
          revealOpacity={0.45}
          theme={theme}
        />
      </div>

      {/* Ambient light spill pouring down below the card into the next section */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-36 left-1/2 h-64 w-[88%] max-w-4xl -translate-x-1/2 rounded-full blur-3xl"
        style={{
          background: `radial-gradient(ellipse at top, ${activeColor}2e 0%, ${activeColor}12 45%, transparent 78%)`,
        }}
      />

      <div className="relative z-10 flex h-full w-full items-end justify-center pt-24 sm:pt-32">
        <div
          ref={cardRef}
          className="w-full rounded-3xl border border-[var(--border-strong)] bg-[var(--bg-surface)]/92 p-6 shadow-[var(--shadow-soft)] backdrop-blur-xl sm:p-9 lg:p-10"
        >
          {children}
        </div>
      </div>
    </div>
  );
}
