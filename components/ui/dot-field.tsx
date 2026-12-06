'use client';

import React, { useEffect, useRef } from 'react';
import { cn } from '@/lib/utils';

export interface DotFieldProps {
  className?: string;
  dotColor?: string;
  activeColor?: string;
  spacing?: number;
  baseRadius?: number;
  maxRadius?: number;
  repelRadius?: number;
}

export function DotField({
  className,
  dotColor = 'rgba(129, 140, 248, 0.24)',
  activeColor = 'rgba(56, 189, 248, 0.72)',
  spacing = 24,
  baseRadius = 1.4,
  maxRadius = 4.2,
  repelRadius = 120,
}: DotFieldProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let raf = 0;
    let width = 0;
    let height = 0;
    const pointer = { x: -9999, y: -9999, active: false };

    const resize = () => {
      const parent = canvas.parentElement;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = parent ? parent.clientWidth : window.innerWidth;
      height = parent ? parent.clientHeight : window.innerHeight;
      canvas.width = Math.max(1, Math.floor(width * dpr));
      canvas.height = Math.max(1, Math.floor(height * dpr));
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    const onPointerMove = (e: PointerEvent) => {
      const rect = canvas.getBoundingClientRect();
      pointer.x = e.clientX - rect.left;
      pointer.y = e.clientY - rect.top;
      pointer.active = true;
    };

    const onPointerLeave = () => {
      pointer.active = false;
    };

    resize();
    window.addEventListener('resize', resize);
    window.addEventListener('pointermove', onPointerMove, { passive: true });
    canvas.addEventListener('pointerleave', onPointerLeave);

    let time = 0;
    const draw = () => {
      time += 0.025;
      ctx.clearRect(0, 0, width, height);

      const cols = Math.ceil(width / spacing) + 1;
      const rows = Math.ceil(height / spacing) + 1;

      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const baseX = c * spacing;
          const baseY = r * spacing;

          const wave = reducedMotion
            ? 0
            : Math.sin(c * 0.25 + time) * Math.cos(r * 0.25 - time * 0.8);

          let x = baseX;
          let y = baseY;
          let radius = baseRadius + (wave + 1) * 0.45;
          let hot = 0;

          if (pointer.active && !reducedMotion) {
            const dx = baseX - pointer.x;
            const dy = baseY - pointer.y;
            const dist = Math.hypot(dx, dy);
            if (dist < repelRadius && dist > 0.001) {
              const force = 1 - dist / repelRadius;
              x += (dx / dist) * force * 14;
              y += (dy / dist) * force * 14;
              radius = baseRadius + (maxRadius - baseRadius) * force;
              hot = force;
            }
          }

          ctx.beginPath();
          ctx.arc(x, y, Math.max(0.6, radius), 0, Math.PI * 2);
          ctx.fillStyle = hot > 0.25 ? activeColor : dotColor;
          ctx.fill();
        }
      }

      if (!reducedMotion) {
        raf = requestAnimationFrame(draw);
      }
    };

    draw();

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', resize);
      window.removeEventListener('pointermove', onPointerMove);
      canvas.removeEventListener('pointerleave', onPointerLeave);
    };
  }, [dotColor, activeColor, spacing, baseRadius, maxRadius, repelRadius]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className={cn('pointer-events-none absolute inset-0 h-full w-full', className)}
    />
  );
}

export default DotField;
