'use client';

import React, { useId, useRef, useEffect, useState } from 'react';
import { motion, useInView } from 'motion/react';
import { cn } from '@/lib/utils';

export interface TextHoverEffectProps {
  text: string;
  duration?: number;
  className?: string;
  once?: boolean;
}

/**
 * Interactive SVG gradient stroke & hover reveal display centerpiece (Aceternity / x.ai style).
 * Best used on English brand strings like "PIMXSTUDY" or "ARCHITECTURE".
 */
export function TextHoverEffect({
  text,
  duration = 0.25,
  className,
  once = false,
}: TextHoverEffectProps) {
  const uid = useId().replace(/:/g, '');
  const svgRef = useRef<SVGSVGElement>(null);
  const inView = useInView(svgRef, { once, amount: 0.2 });
  const [cursor, setCursor] = useState({ x: 0, y: 0 });
  const [hovered, setHovered] = useState(false);
  const [maskPosition, setMaskPosition] = useState({ cx: '50%', cy: '50%' });

  useEffect(() => {
    if (svgRef.current && cursor.x !== null && cursor.y !== null) {
      const svgRect = svgRef.current.getBoundingClientRect();
      if (svgRect.width > 0 && svgRect.height > 0) {
        const cxPercentage = ((cursor.x - svgRect.left) / svgRect.width) * 100;
        const cyPercentage = ((cursor.y - svgRect.top) / svgRect.height) * 100;
        setMaskPosition({
          cx: `${cxPercentage}%`,
          cy: `${cyPercentage}%`,
        });
      }
    }
  }, [cursor]);

  const gradId = `textGradient-${uid}`;
  const maskGradId = `revealMask-${uid}`;
  const maskId = `textMask-${uid}`;

  return (
    <svg
      ref={svgRef}
      width="100%"
      height="100%"
      viewBox="0 0 640 120"
      xmlns="http://www.w3.org/2000/svg"
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      onMouseMove={(e) => setCursor({ x: e.clientX, y: e.clientY })}
      className={cn('select-none', className)}
      aria-label={text}
      role="img"
    >
      <defs>
        <linearGradient id={gradId} gradientUnits="userSpaceOnUse" cx="50%" cy="50%" r="25%">
          <stop offset="0%" stopColor="var(--accent, #6366f1)" />
          <stop offset="35%" stopColor="#22d3ee" />
          <stop offset="70%" stopColor="#e100ff" />
          <stop offset="100%" stopColor="#f59e0b" />
        </linearGradient>

        <motion.radialGradient
          id={maskGradId}
          gradientUnits="userSpaceOnUse"
          r="26%"
          initial={{ cx: '50%', cy: '50%' }}
          animate={maskPosition}
          transition={{ duration, ease: 'easeOut' }}
        >
          <stop offset="0%" stopColor="white" />
          <stop offset="100%" stopColor="black" />
        </motion.radialGradient>

        <mask id={maskId}>
          <rect x="0" y="0" width="100%" height="100%" fill={`url(#${maskGradId})`} />
        </mask>
      </defs>

      <text
        x="50%"
        y="50%"
        textAnchor="middle"
        dominantBaseline="middle"
        strokeWidth="0.6"
        className="fill-transparent stroke-[var(--border-strong)] font-sans text-6xl font-black tracking-tight"
        style={{ opacity: hovered ? 0.85 : 0.45 }}
      >
        {text}
      </text>

      <motion.text
        x="50%"
        y="50%"
        textAnchor="middle"
        dominantBaseline="middle"
        strokeWidth="0.85"
        className="fill-transparent stroke-[var(--accent)]/60 font-sans text-6xl font-black tracking-tight"
        initial={{ strokeDashoffset: 1000, strokeDasharray: 1000 }}
        animate={
          inView
            ? { strokeDashoffset: 0, strokeDasharray: 1000 }
            : { strokeDashoffset: 1000, strokeDasharray: 1000 }
        }
        transition={{ duration: 1.8, ease: 'easeInOut' }}
      >
        {text}
      </motion.text>

      <text
        x="50%"
        y="50%"
        textAnchor="middle"
        dominantBaseline="middle"
        stroke={`url(#${gradId})`}
        strokeWidth="1.25"
        mask={`url(#${maskId})`}
        className="fill-transparent font-sans text-6xl font-black tracking-tight"
        style={{ opacity: hovered ? 1 : 0.72 }}
      >
        {text}
      </text>
    </svg>
  );
}

export default TextHoverEffect;
