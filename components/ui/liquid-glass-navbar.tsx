'use client';

import React, { useEffect, useId, useRef, useState } from 'react';
import { motion } from 'motion/react';
import Link from 'next/link';
import {
  BookOpen,
  Cpu,
  Download,
  Droplets,
  Globe,
  Home,
  KeyRound,
  Plane,
  Sparkles,
  User,
} from 'lucide-react';
import { cn } from '@/lib/utils';

export type LiquidIconFx = 'glow' | 'spin' | 'plane' | 'drop' | 'wave';

export const NimbusIcons = {
  home: Home,
  globe: Globe,
  plane: Plane,
  drop: Droplets,
  user: User,
  book: BookOpen,
  cpu: Cpu,
  key: KeyRound,
  download: Download,
  sparkles: Sparkles,
} as const;

export interface LiquidNavbarItem {
  label: string;
  href?: string;
  icon: React.ComponentType<{ className?: string; strokeWidth?: number }>;
  fx?: LiquidIconFx;
}

export interface LiquidNavbarProps {
  items: LiquidNavbarItem[];
  tone?: 'light' | 'dark';
  defaultActive?: number;
  activeIndex?: number;
  sound?: boolean;
  onSelect?: (index: number, item: LiquidNavbarItem) => void;
  className?: string;
}

const NAV_DROP_STORAGE_KEY = 'pimx-nav-drop-rect';
let persistedDropRect: { left: number; width: number } | null = null;

function readPrevDropRect(): { left: number; width: number } | null {
  if (persistedDropRect) return persistedDropRect;
  if (typeof window === 'undefined') return null;
  try {
    const raw = sessionStorage.getItem(NAV_DROP_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as { left?: unknown; width?: unknown };
    if (typeof parsed.left === 'number' && typeof parsed.width === 'number') {
      persistedDropRect = { left: parsed.left, width: parsed.width };
      return persistedDropRect;
    }
  } catch { /* ignore */ }
  return null;
}

function writePrevDropRect(rect: { left: number; width: number }) {
  persistedDropRect = rect;
  if (typeof window === 'undefined') return;
  try {
    sessionStorage.setItem(NAV_DROP_STORAGE_KEY, JSON.stringify(rect));
  } catch { /* ignore */ }
}

export function LiquidNavbar({
  items,
  tone = 'dark',
  defaultActive = 0,
  activeIndex,
  sound = false,
  onSelect,
  className,
}: LiquidNavbarProps) {
  void sound;
  const filterId = useId().replace(/:/g, '');
  const [internalActive, setInternalActive] = useState(defaultActive);
  const currentActive = activeIndex !== undefined ? activeIndex : internalActive;

  const containerRef = useRef<HTMLDivElement | null>(null);
  const itemRefs = useRef<Array<HTMLAnchorElement | HTMLButtonElement | null>>([]);
  const [initialDropRect] = useState<{ left: number; width: number } | null>(() => readPrevDropRect());
  const [dropRect, setDropRect] = useState<{ left: number; width: number } | null>(null);
  const [hoverRect, setHoverRect] = useState<{ left: number; width: number } | null>(null);
  const [rippleKey, setRippleKey] = useState(0);

  useEffect(() => {
    const updateRect = () => {
      const container = containerRef.current;
      const activeEl = itemRefs.current[currentActive];
      if (!container || !activeEl) return;
      const cBox = container.getBoundingClientRect();
      const aBox = activeEl.getBoundingClientRect();
      const next = {
        left: aBox.left - cBox.left,
        width: aBox.width,
      };
      setDropRect(next);
      writePrevDropRect(next);
    };
    updateRect();
    window.addEventListener('resize', updateRect);
    return () => window.removeEventListener('resize', updateRect);
  }, [currentActive, items]);

  const handleHover = (idx: number) => {
    const container = containerRef.current;
    const el = itemRefs.current[idx];
    if (!container || !el) return;
    const cBox = container.getBoundingClientRect();
    const aBox = el.getBoundingClientRect();
    setHoverRect({
      left: aBox.left - cBox.left,
      width: aBox.width,
    });
  };

  const handleSelect = (idx: number, item: LiquidNavbarItem) => {
    if (dropRect) writePrevDropRect(dropRect);
    if (activeIndex === undefined) setInternalActive(idx);
    setRippleKey((k) => k + 1);
    onSelect?.(idx, item);
  };

  const isLight = tone === 'light';

  return (
    <div
      ref={containerRef}
      onMouseLeave={() => setHoverRect(null)}
      className={cn(
        'relative inline-flex items-center gap-1 rounded-full p-1.5 backdrop-blur-2xl transition-colors duration-300 select-none',
        isLight
          ? 'border border-white/70 bg-white/55 text-slate-900 shadow-[0_12px_36px_rgba(15,23,42,0.12),inset_0_1px_0_rgba(255,255,255,0.9)]'
          : 'border border-white/15 bg-slate-950/65 text-slate-100 shadow-[0_16px_42px_rgba(0,0,0,0.45),inset_0_1px_0_rgba(255,255,255,0.18)]',
        className,
      )}
    >
      {/* SVG Gooey Filter for water drop stretch & merge */}
      <svg className="pointer-events-none absolute h-0 w-0" aria-hidden="true">
        <defs>
          <filter id={`goo-${filterId}`}>
            <feGaussianBlur in="SourceGraphic" stdDeviation="6" result="blur" />
            <feColorMatrix
              in="blur"
              mode="matrix"
              values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 22 -9"
              result="goo"
            />
            <feComposite in="SourceGraphic" in2="goo" operator="atop" />
          </filter>
        </defs>
      </svg>

      {/* Hover Meniscus */}
      {hoverRect && (
        <motion.div
          aria-hidden="true"
          className={cn(
            'pointer-events-none absolute top-1.5 bottom-1.5 rounded-full transition-opacity',
            isLight ? 'bg-slate-900/[0.06]' : 'bg-white/[0.07]',
          )}
          animate={{ left: hoverRect.left, width: hoverRect.width }}
          transition={{ type: 'spring', stiffness: 440, damping: 32 }}
        />
      )}

      {/* Gooey Water Drop Layer */}
      {dropRect && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0"
          style={{ filter: `url(#goo-${filterId})` }}
        >
          {/* Main Water Drop */}
          <motion.div
            className={cn(
              'absolute top-1.5 bottom-1.5 rounded-full',
              isLight
                ? 'bg-gradient-to-b from-white/95 to-sky-100/90 shadow-[0_4px_14px_rgba(14,165,233,0.28)]'
                : 'bg-gradient-to-b from-indigo-400/90 to-violet-500/85 shadow-[0_4px_18px_rgba(99,102,241,0.5)]',
            )}
            initial={initialDropRect ? { left: initialDropRect.left, width: initialDropRect.width } : { left: dropRect.left, width: dropRect.width }}
            animate={{ left: dropRect.left, width: dropRect.width }}
            transition={{ type: 'spring', stiffness: 320, damping: 24, mass: 0.9 }}
          />
          {/* Trailing Gooey Droplet */}
          <motion.div
            className={cn(
              'absolute top-2.5 bottom-2.5 rounded-full opacity-75',
              isLight ? 'bg-sky-200/90' : 'bg-indigo-400/75',
            )}
            initial={initialDropRect ? { left: initialDropRect.left + 4, width: Math.max(20, initialDropRect.width - 8) } : { left: dropRect.left + 4, width: Math.max(20, dropRect.width - 8) }}
            animate={{ left: dropRect.left + 4, width: Math.max(20, dropRect.width - 8) }}
            transition={{ type: 'spring', stiffness: 210, damping: 20, mass: 1.25 }}
          />
        </div>
      )}

      {/* Ripple on Merge */}
      {dropRect && rippleKey > 0 && (
        <motion.span
          key={`ripple-${rippleKey}`}
          aria-hidden="true"
          className={cn(
            'pointer-events-none absolute top-1.5 bottom-1.5 rounded-full border',
            isLight ? 'border-sky-400/60' : 'border-indigo-300/60',
          )}
          initial={{ left: dropRect.left, width: dropRect.width, scale: 0.92, opacity: 0.85 }}
          animate={{ scale: 1.12, opacity: 0 }}
          transition={{ duration: 0.55, ease: 'easeOut' }}
        />
      )}

      {/* Nav Items */}
      {items.map((item, idx) => {
        const Icon = item.icon;
        const isActive = idx === currentActive;
        const iconAnim =
          item.fx === 'spin' && isActive
            ? { rotate: 360 }
            : item.fx === 'drop' && isActive
              ? { y: [0, -2.5, 0] }
              : item.fx === 'wave' && isActive
                ? { rotate: [0, -10, 10, 0] }
                : item.fx === 'plane' && isActive
                  ? { x: [0, 2, 0], y: [0, -2, 0] }
                  : {};

        const content = (
          <>
            <motion.span
              className="inline-flex items-center justify-center"
              animate={iconAnim}
              transition={{ duration: 0.65, ease: 'easeInOut' }}
            >
              <Icon className="h-3.5 w-3.5 shrink-0" strokeWidth={2} />
            </motion.span>
            <span className="whitespace-nowrap text-xs font-semibold">{item.label}</span>
          </>
        );

        const itemClass = cn(
          'relative z-10 inline-flex items-center gap-1.5 rounded-full px-3.5 py-2 transition-colors duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-400',
          isActive
            ? isLight
              ? 'text-slate-950'
              : 'text-white'
            : isLight
              ? 'text-slate-600 hover:text-slate-900'
              : 'text-slate-300 hover:text-white',
        );

        if (item.href) {
          return (
            <Link
              key={`${item.label}-${idx}`}
              ref={(el) => {
                itemRefs.current[idx] = el;
              }}
              href={item.href}
              aria-current={isActive ? 'page' : undefined}
              onMouseEnter={() => handleHover(idx)}
              onClick={() => handleSelect(idx, item)}
              className={itemClass}
            >
              {content}
            </Link>
          );
        }

        return (
          <button
            key={`${item.label}-${idx}`}
            ref={(el) => {
              itemRefs.current[idx] = el;
            }}
            type="button"
            onMouseEnter={() => handleHover(idx)}
            onClick={() => handleSelect(idx, item)}
            className={itemClass}
          >
            {content}
          </button>
        );
      })}
    </div>
  );
}

export default LiquidNavbar;
