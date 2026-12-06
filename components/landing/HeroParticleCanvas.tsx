'use client';

import { useEffect, useRef } from 'react';
import type { ThemeMode } from '@/lib/types';

interface HeroParticleCanvasProps {
  theme: ThemeMode;
}

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  baseRadius: number;
  alpha: number;
  phase: number;
  speed: number;
  hueShift: number;
}

export function HeroParticleCanvas({ theme }: HeroParticleCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d', { alpha: true });
    if (!ctx) return;

    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    let width = 0;
    let height = 0;
    let dpr = 1;
    let particles: Particle[] = [];
    let rafId = 0;
    let isVisible = true;
    let isPageHidden = false;

    const pointer = {
      x: -9999,
      y: -9999,
      active: false,
    };

    const seedParticles = (w: number, h: number) => {
      const area = w * h;
      const count = Math.max(85, Math.min(135, Math.round(area / 11000)));
      const next: Particle[] = [];
      for (let i = 0; i < count; i++) {
        const angle = (i * 2.39996) % (Math.PI * 2);
        next.push({
          x: Math.random() * w,
          y: Math.random() * h,
          vx: Math.cos(angle) * (0.14 + Math.random() * 0.24),
          vy: Math.sin(angle) * (0.14 + Math.random() * 0.24) - 0.08,
          baseRadius: 1.0 + Math.random() * 2.1,
          alpha: 0.22 + Math.random() * 0.52,
          phase: Math.random() * Math.PI * 2,
          speed: 0.008 + Math.random() * 0.015,
          hueShift: i % 3,
        });
      }
      particles = next;
    };

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      width = Math.max(1, rect.width);
      height = Math.max(1, rect.height);
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      seedParticles(width, height);
    };

    const isDark = theme === 'dark';
    const palette = isDark
      ? [
          [129, 140, 248], // indigo-400
          [99, 102, 241],  // indigo-500
          [56, 189, 248],  // sky-400
        ]
      : [
          [79, 70, 229],   // indigo-600
          [99, 102, 241],  // indigo-500
          [14, 165, 233],  // sky-500
        ];

    const renderFrame = (timeMs: number, stepPhysics: boolean) => {
      ctx.clearRect(0, 0, width, height);
      const t = timeMs * 0.001;
      const linkDist = width < 640 ? 92 : 122;
      const linkDistSq = linkDist * linkDist;

      for (let i = 0; i < particles.length; i++) {
        const p = particles[i];
        if (stepPhysics) {
          // Gentle harmonic drift
          p.x += p.vx + Math.sin(t * 0.65 + p.phase) * 0.14;
          p.y += p.vy + Math.cos(t * 0.55 + p.phase) * 0.12;

          // Subtle cursor swirl & magnetic attraction
          if (pointer.active) {
            const dx = pointer.x - p.x;
            const dy = pointer.y - p.y;
            const distSq = dx * dx + dy * dy;
            const radius = 190;
            if (distSq > 4 && distSq < radius * radius) {
              const dist = Math.sqrt(distSq);
              const force = (1 - dist / radius) * 0.045;
              // Tangential swirl + gentle pull
              p.vx += (-dy / dist) * force * 0.85 + (dx / dist) * force * 0.25;
              p.vy += (dx / dist) * force * 0.85 + (dy / dist) * force * 0.25;
            }
          }

          // Smooth damping back to calm cruise velocity
          p.vx *= 0.985;
          p.vy *= 0.985;
          const speed = Math.hypot(p.vx, p.vy);
          if (speed < 0.12) {
            p.vx += Math.cos(p.phase + t) * 0.025;
            p.vy += Math.sin(p.phase + t) * 0.025;
          } else if (speed > 1.35) {
            p.vx = (p.vx / speed) * 1.35;
            p.vy = (p.vy / speed) * 1.35;
          }

          // Wrap seamlessly across viewport edges
          if (p.x < -16) p.x = width + 16;
          else if (p.x > width + 16) p.x = -16;
          if (p.y < -16) p.y = height + 16;
          else if (p.y > height + 16) p.y = -16;
        }

        // Draw luminous mote
        const [r, g, b] = palette[p.hueShift];
        const pulse = 0.72 + 0.28 * Math.sin(t * 1.8 + p.phase);
        const alpha = p.alpha * pulse * (isDark ? 0.95 : 0.68);
        const rad = p.baseRadius * (0.9 + 0.15 * pulse);

        ctx.beginPath();
        ctx.arc(p.x, p.y, rad, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(${r}, ${g}, ${b}, ${alpha.toFixed(3)})`;
        ctx.fill();

        // Soft outer halo on larger particles
        if (p.baseRadius > 2.2) {
          ctx.beginPath();
          ctx.arc(p.x, p.y, rad * 2.8, 0, Math.PI * 2);
          ctx.fillStyle = `rgba(${r}, ${g}, ${b}, ${(alpha * 0.16).toFixed(3)})`;
          ctx.fill();
        }
      }

      // Draw delicate connecting energy wisps between nearby particles
      ctx.lineWidth = 0.75;
      for (let i = 0; i < particles.length; i++) {
        const a = particles[i];
        let connections = 0;
        for (let j = i + 1; j < particles.length; j++) {
          if (connections >= 3) break;
          const b = particles[j];
          const dx = a.x - b.x;
          const dy = a.y - b.y;
          const dSq = dx * dx + dy * dy;
          if (dSq < linkDistSq) {
            connections++;
            const ratio = 1 - Math.sqrt(dSq) / linkDist;
            const lineAlpha = ratio * (isDark ? 0.22 : 0.14);
            ctx.strokeStyle = isDark
              ? `rgba(129, 140, 248, ${lineAlpha.toFixed(3)})`
              : `rgba(79, 70, 229, ${lineAlpha.toFixed(3)})`;
            ctx.beginPath();
            ctx.moveTo(a.x, a.y);
            ctx.lineTo(b.x, b.y);
            ctx.stroke();
          }
        }
      }
    };

    resize();

    if (prefersReducedMotion) {
      renderFrame(0, false);
      window.addEventListener('resize', () => {
        resize();
        renderFrame(0, false);
      });
      return () => {
        window.removeEventListener('resize', resize);
      };
    }

    const loop = (now: number) => {
      if (isVisible && !isPageHidden) {
        renderFrame(now, true);
      }
      rafId = window.requestAnimationFrame(loop);
    };
    rafId = window.requestAnimationFrame(loop);

    const handlePointerMove = (e: PointerEvent) => {
      const rect = canvas.getBoundingClientRect();
      if (
        e.clientX >= rect.left &&
        e.clientX <= rect.right &&
        e.clientY >= rect.top &&
        e.clientY <= rect.bottom
      ) {
        pointer.x = e.clientX - rect.left;
        pointer.y = e.clientY - rect.top;
        pointer.active = true;
      } else {
        pointer.active = false;
      }
    };

    const handlePointerLeave = () => {
      pointer.active = false;
    };

    const handleVisibility = () => {
      isPageHidden = document.hidden;
    };

    const observer = new IntersectionObserver(
      (entries) => {
        isVisible = entries[0]?.isIntersecting ?? true;
      },
      { threshold: 0.05 }
    );
    observer.observe(canvas);

    window.addEventListener('resize', resize, { passive: true });
    window.addEventListener('pointermove', handlePointerMove, { passive: true });
    window.addEventListener('pointerleave', handlePointerLeave, { passive: true });
    document.addEventListener('visibilitychange', handleVisibility);

    return () => {
      window.cancelAnimationFrame(rafId);
      observer.disconnect();
      window.removeEventListener('resize', resize);
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('pointerleave', handlePointerLeave);
      document.removeEventListener('visibilitychange', handleVisibility);
    };
  }, [theme]);

  return (
    <canvas
      ref={canvasRef}
      data-testid="hero-particle-canvas"
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 z-0 h-full w-full"
    />
  );
}
