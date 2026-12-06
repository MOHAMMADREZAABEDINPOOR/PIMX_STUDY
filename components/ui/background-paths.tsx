'use client';

import React, { useMemo } from 'react';
import { motion } from 'motion/react';
import { cn } from '@/lib/utils';

export interface BackgroundPathsProps {
  className?: string;
  strokeColor?: string;
  accentColor?: string;
  pathCount?: number;
}

export function BackgroundPaths({
  className,
  strokeColor = 'rgba(129, 140, 248, 0.22)',
  accentColor = 'rgba(56, 189, 248, 0.35)',
  pathCount = 18,
}: BackgroundPathsProps) {
  const paths = useMemo(() => {
    return Array.from({ length: pathCount }, (_, i) => {
      const offset = i * 24;
      const d = `M -220 ${120 + offset} C ${140 + i * 18} ${40 + offset * 0.4}, ${
        420 - i * 14
      } ${340 - offset * 0.25}, 980 ${180 + offset * 0.55}`;
      return {
        id: i,
        d,
        width: 0.9 + (i % 4) * 0.45,
        duration: 10 + (i % 6) * 2.2,
        delay: (i % 5) * 0.35,
        isAccent: i % 4 === 0,
      };
    });
  }, [pathCount]);

  return (
    <div
      aria-hidden="true"
      className={cn('pointer-events-none absolute inset-0 overflow-hidden', className)}
    >
      <svg
        className="h-full w-full"
        viewBox="0 0 920 560"
        preserveAspectRatio="xMidYMid slice"
        fill="none"
      >
        {paths.map((p) => (
          <motion.path
            key={p.id}
            d={p.d}
            stroke={p.isAccent ? accentColor : strokeColor}
            strokeWidth={p.width}
            strokeLinecap="round"
            initial={{ pathLength: 0.25, pathOffset: 0, opacity: 0.35 }}
            animate={{
              pathLength: [0.3, 0.85, 0.3],
              pathOffset: [0, 0.25, 0],
              opacity: [0.25, 0.72, 0.25],
            }}
            transition={{
              duration: p.duration,
              delay: p.delay,
              repeat: Infinity,
              ease: 'easeInOut',
            }}
          />
        ))}
      </svg>
    </div>
  );
}

export default BackgroundPaths;
