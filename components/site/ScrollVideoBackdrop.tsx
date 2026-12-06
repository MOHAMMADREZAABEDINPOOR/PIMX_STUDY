'use client';

import { useEffect, useRef } from 'react';
import { useReducedMotion, useScroll } from 'motion/react';

interface ScrollVideoBackdropProps {
  /** Verified MP4/WebM path under /public */
  src?: string;
  opacity?: number;
  className?: string;
  accentHex?: string;
}

/**
 * Scroll-Reactive Video Backdrop:
 * Syncs real video playback / scrubbing directly to vertical page scroll so background
 * visuals move smoothly forward & reverse as you scroll up and down.
 * Falls back cleanly to a lightweight scroll-reactive canvas field if no video URL is supplied.
 */
export function ScrollVideoBackdrop({
  src,
  opacity = 0.72,
  className = '',
  accentHex = '#f59e0b',
}: ScrollVideoBackdropProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const reduce = useReducedMotion();

  const { scrollYProgress } = useScroll({
    target: containerRef,
    offset: ['start end', 'end start'],
  });

  useEffect(() => {
    const video = videoRef.current;
    if (!src || !video || reduce) return;

    const syncFrame = (v: number) => {
      if (Number.isFinite(video.duration) && video.duration > 0) {
        const target = Math.max(0, Math.min(video.duration - 0.05, v * video.duration));
        if (Math.abs(video.currentTime - target) > 0.08) {
          video.currentTime = target;
        }
      }
    };

    let pauseTimer: number | null = null;
    const onMeta = () => syncFrame(scrollYProgress.get());
    video.addEventListener('loadedmetadata', onMeta);
    syncFrame(scrollYProgress.get());

    const unsubscribe = scrollYProgress.on('change', (v) => {
      syncFrame(v);
      if (video.paused) {
        void video.play().catch(() => {});
      }
      if (pauseTimer) window.clearTimeout(pauseTimer);
      pauseTimer = window.setTimeout(() => {
        if (!video.paused) video.pause();
      }, 280);
    });

    return () => {
      video.removeEventListener('loadedmetadata', onMeta);
      unsubscribe();
      if (pauseTimer) window.clearTimeout(pauseTimer);
    };
  }, [src, scrollYProgress, reduce]);

  useEffect(() => {
    if (src) return;
    const canvas = canvasRef.current;
    const host = containerRef.current;
    if (!canvas || !host) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let width = 0;
    let height = 0;
    let dpr = 1;
    let currentProgress = scrollYProgress.get();

    const draw = () => {
      if (width <= 0 || height <= 0) return;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, width, height);

      const t = currentProgress * Math.PI * 3;
      const lines = 18;
      for (let i = 0; i < lines; i++) {
        const yBase = (i / lines) * height;
        ctx.beginPath();
        ctx.strokeStyle = i % 3 === 0 ? `${accentHex}55` : `${accentHex}24`;
        ctx.lineWidth = i % 4 === 0 ? 2 : 1;
        for (let x = 0; x <= width; x += 24) {
          const wave =
            Math.sin(x * 0.008 + t + i * 0.45) * 26 +
            Math.cos(x * 0.015 - t * 0.7 + i) * 14;
          const y = yBase + wave;
          if (x === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.stroke();
      }
    };

    const resize = () => {
      const rect = host.getBoundingClientRect();
      width = rect.width;
      height = rect.height;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.max(1, Math.round(width * dpr));
      canvas.height = Math.max(1, Math.round(height * dpr));
      draw();
    };

    const unsub = scrollYProgress.on('change', (v) => {
      currentProgress = v;
      if (!reduce) draw();
    });

    const ro = new ResizeObserver(resize);
    ro.observe(host);
    resize();

    return () => {
      unsub();
      ro.disconnect();
    };
  }, [src, scrollYProgress, reduce, accentHex]);

  return (
    <div
      ref={containerRef}
      aria-hidden="true"
      className={`pointer-events-none absolute inset-0 overflow-hidden ${className}`}
      style={{
        opacity,
        maskImage: 'linear-gradient(to bottom, transparent 0%, black 16%, black 84%, transparent 100%)',
        WebkitMaskImage: 'linear-gradient(to bottom, transparent 0%, black 16%, black 84%, transparent 100%)',
      }}
    >
      {src ? (
        <>
          <video
            ref={videoRef}
            src={src}
            muted
            playsInline
            loop
            preload="metadata"
            className="h-full w-full object-cover"
          />
          <div className="absolute inset-0 bg-[var(--bg-canvas)]/55" />
        </>
      ) : (
        <canvas ref={canvasRef} className="h-full w-full" />
      )}
    </div>
  );
}
