'use client';

import React, { useEffect, useRef } from 'react';
import { cn } from '@/lib/utils';

export interface FlowFieldProps {
  className?: string;
  particleCount?: number;
  color?: string;
  speed?: number;
}

export function FlowField({
  className,
  particleCount = 110,
  color = 'rgba(99, 102, 241, 0.42)',
  speed = 0.85,
}: FlowFieldProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let width = 0;
    let height = 0;
    let raf = 0;

    interface Particle {
      x: number;
      y: number;
      px: number;
      py: number;
      life: number;
      maxLife: number;
    }

    const particles: Particle[] = [];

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

    const spawn = (): Particle => {
      const x = Math.random() * (width || 800);
      const y = Math.random() * (height || 500);
      return {
        x,
        y,
        px: x,
        py: y,
        life: 0,
        maxLife: 80 + Math.random() * 140,
      };
    };

    resize();
    for (let i = 0; i < particleCount; i++) {
      particles.push(spawn());
    }
    window.addEventListener('resize', resize);

    let tick = 0;
    const step = () => {
      tick += 0.008;
      ctx.clearRect(0, 0, width, height);
      ctx.strokeStyle = color;
      ctx.lineWidth = 1.35;
      ctx.lineCap = 'round';

      for (let i = 0; i < particles.length; i++) {
        const p = particles[i];
        p.px = p.x;
        p.py = p.y;

        const angle =
          Math.sin(p.x * 0.0045 + tick) * 1.4 +
          Math.cos(p.y * 0.0045 - tick * 0.8) * 1.2;

        p.x += Math.cos(angle) * speed * 1.6;
        p.y += Math.sin(angle) * speed * 1.6;
        p.life += 1;

        const alpha = Math.sin((p.life / p.maxLife) * Math.PI);
        ctx.globalAlpha = Math.max(0.08, alpha * 0.85);
        ctx.beginPath();
        ctx.moveTo(p.px, p.py);
        ctx.lineTo(p.x, p.y);
        ctx.stroke();

        if (
          p.life >= p.maxLife ||
          p.x < -10 ||
          p.x > width + 10 ||
          p.y < -10 ||
          p.y > height + 10
        ) {
          particles[i] = spawn();
        }
      }
      ctx.globalAlpha = 1;

      if (!reducedMotion) {
        raf = requestAnimationFrame(step);
      }
    };

    step();

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', resize);
    };
  }, [particleCount, color, speed]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className={cn('pointer-events-none absolute inset-0 h-full w-full', className)}
    />
  );
}

export default FlowField;
