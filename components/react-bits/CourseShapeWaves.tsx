'use client';

import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import ShapeWaves, { type ShapeWavesProps } from './ShapeWaves';
import './ShapeWaves.css';

const emptySubscribe = () => () => {};
const getGpuSupport = () => typeof navigator !== 'undefined' && 'gpu' in navigator;
const getServerGpuSupport = () => true;

export interface CourseShapeWavesProps extends Omit<ShapeWavesProps, 'text'> {
  /** Academic formula or symbol cutout; never falls back to generic code slashes. */
  text?: string;
  /** Optional subtitle displayed unobtrusively when reduced motion or fallback is inspected. */
  ariaLabel?: string;
}

function parseHexColor(hex: string, fallback: [number, number, number]): [number, number, number] {
  const clean = hex.trim().replace(/^#/, '');
  const full =
    clean.length === 3
      ? clean
          .split('')
          .map(ch => ch + ch)
          .join('')
      : clean.length === 6
        ? clean
        : '';
  if (!full) return fallback;
  const r = Number.parseInt(full.slice(0, 2), 16);
  const g = Number.parseInt(full.slice(2, 4), 16);
  const b = Number.parseInt(full.slice(4, 6), 16);
  if ([r, g, b].some(Number.isNaN)) return fallback;
  return [r, g, b];
}

function FallbackCanvasWaves({
  text = 'G(V,E)',
  fontFamily = '"JetBrains Mono", "Plus Jakarta Sans", monospace',
  fontWeight = 700,
  textSize = 0.56,
  shapes = 'mixed',
  cellSize = 11,
  dotSize = 0.72,
  color = '#5eead4',
  hoverColor = '#f8fafc',
  backgroundColor = '#07111a',
  speed = 1,
  scale = 1,
  flow = 0.25,
  interactive = true,
  splashRadius = 52,
  paused = false,
  className = ''
}: CourseShapeWavesProps) {
  const rootRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const pointerRef = useRef({ x: -9999, y: -9999, active: false });

  useEffect(() => {
    const root = rootRef.current;
    const canvas = canvasRef.current;
    if (!root || !canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const maskCanvas = document.createElement('canvas');
    const maskCtx = maskCanvas.getContext('2d', { willReadFrequently: true });

    let width = 0;
    let height = 0;
    let dpr = 1;
    let maskData: Uint8ClampedArray | null = null;
    let maskW = 0;
    let maskH = 0;
    let frameId = 0;
    let visible = true;
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
    const baseRgb = parseHexColor(color, [94, 234, 212]);
    const hotRgb = parseHexColor(hoverColor, [248, 250, 252]);

    const rebuildMask = () => {
      if (!maskCtx || width <= 0 || height <= 0) return;
      maskW = Math.max(1, Math.round(width));
      maskH = Math.max(1, Math.round(height));
      maskCanvas.width = maskW;
      maskCanvas.height = maskH;
      maskCtx.clearRect(0, 0, maskW, maskH);
      const label = text.trim();
      if (!label) {
        maskData = null;
        return;
      }
      const targetPx = Math.max(22, Math.min(maskH * textSize, (maskW * 0.86) / Math.max(label.length * 0.58, 1)));
      maskCtx.font = `${fontWeight} ${Math.round(targetPx)}px ${fontFamily}`;
      maskCtx.textAlign = 'center';
      maskCtx.textBaseline = 'middle';
      maskCtx.fillStyle = '#ffffff';
      maskCtx.fillText(label, maskW / 2, maskH / 2);
      maskData = maskCtx.getImageData(0, 0, maskW, maskH).data;
    };

    const resize = () => {
      const rect = root.getBoundingClientRect();
      width = Math.max(1, rect.width);
      height = Math.max(1, rect.height);
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      rebuildMask();
    };

    const draw = (now: number) => {
      frameId = 0;
      if (!visible) return;
      const t = (paused || reduceMotion.matches ? 0 : now * 0.001) * speed;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.fillStyle = backgroundColor;
      ctx.fillRect(0, 0, width, height);

      const step = Math.max(6, cellSize);
      const cols = Math.ceil(width / step);
      const rows = Math.ceil(height / step);
      const radiusSq = Math.max(20, splashRadius) ** 2;

      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const cx = (c + 0.5) * step;
          const cy = (r + 0.5) * step;
          let inMask = 0;
          if (maskData && cx < maskW && cy < maskH) {
            const idx = (Math.floor(cy) * maskW + Math.floor(cx)) * 4 + 3;
            inMask = (maskData[idx] ?? 0) / 255;
          }

          const nx = c * 0.24 * scale;
          const ny = r * 0.24 * scale;
          const wave =
            0.5 +
            0.28 * Math.sin(nx * 1.4 - t * (1.8 + flow) + Math.cos(ny * 0.9)) +
            0.22 * Math.cos(ny * 1.3 + t * 1.15);

          let boost = 0;
          if (interactive && pointerRef.current.active) {
            const dx = cx - pointerRef.current.x;
            const dy = cy - pointerRef.current.y;
            const d2 = dx * dx + dy * dy;
            if (d2 < radiusSq * 2.2) {
              boost = Math.max(0, 1 - d2 / (radiusSq * 2.2));
            }
          }

          const alpha = Math.min(1, Math.max(0.06, wave * (inMask > 0.15 ? 0.95 : 0.34) + boost * 0.55));
          const mix = Math.min(1, inMask * 0.45 + boost * 0.85);
          const rr = Math.round(baseRgb[0] + (hotRgb[0] - baseRgb[0]) * mix);
          const gg = Math.round(baseRgb[1] + (hotRgb[1] - baseRgb[1]) * mix);
          const bb = Math.round(baseRgb[2] + (hotRgb[2] - baseRgb[2]) * mix);
          const radius = step * dotSize * 0.44 * (0.55 + wave * 0.45 + boost * 0.35 + inMask * 0.22);

          ctx.fillStyle = `rgba(${rr}, ${gg}, ${bb}, ${alpha.toFixed(3)})`;
          const variant = shapes === 'mixed' ? (r + c * 3) % 3 : shapes === 'circles' ? 0 : shapes === 'squares' ? 1 : 2;
          if (variant === 0) {
            ctx.beginPath();
            ctx.arc(cx, cy, radius, 0, Math.PI * 2);
            ctx.fill();
          } else if (variant === 1) {
            ctx.fillRect(cx - radius, cy - radius, radius * 2, radius * 2);
          } else {
            ctx.beginPath();
            ctx.moveTo(cx, cy - radius);
            ctx.lineTo(cx + radius, cy + radius);
            ctx.lineTo(cx - radius, cy + radius);
            ctx.closePath();
            ctx.fill();
          }
        }
      }

      if (!paused && !reduceMotion.matches) {
        frameId = requestAnimationFrame(draw);
      }
    };

    const startLoop = () => {
      if (!frameId) frameId = requestAnimationFrame(draw);
    };

    const onPointerMove = (e: PointerEvent) => {
      if (!interactive) return;
      const rect = root.getBoundingClientRect();
      pointerRef.current = { x: e.clientX - rect.left, y: e.clientY - rect.top, active: true };
      if (paused || reduceMotion.matches) startLoop();
    };

    const onPointerLeave = () => {
      pointerRef.current.active = false;
    };

    const ro = new ResizeObserver(() => {
      resize();
      startLoop();
    });
    const io = new IntersectionObserver(
      entries => {
        visible = entries.some(entry => entry.isIntersecting);
        if (visible) startLoop();
      },
      { threshold: 0 }
    );

    resize();
    ro.observe(root);
    io.observe(root);
    root.addEventListener('pointermove', onPointerMove);
    root.addEventListener('pointerleave', onPointerLeave);
    startLoop();

    return () => {
      if (frameId) cancelAnimationFrame(frameId);
      ro.disconnect();
      io.disconnect();
      root.removeEventListener('pointermove', onPointerMove);
      root.removeEventListener('pointerleave', onPointerLeave);
    };
  }, [text, fontFamily, fontWeight, textSize, shapes, cellSize, dotSize, color, hoverColor, backgroundColor, speed, scale, flow, interactive, splashRadius, paused]);

  return (
    <div ref={rootRef} className={`shape-waves ${className}`} data-ready="true" data-fallback="canvas2d" style={{ backgroundColor }} aria-hidden="true">
      <canvas ref={canvasRef} className="shape-waves__canvas" />
    </div>
  );
}

/**
 * CourseShapeWaves
 * Renders the WebGPU ShapeWaves field when supported and falls back smoothly to an interactive
 * Canvas 2D wave-grid cutout when WebGPU is unavailable or raises an initialization error.
 */
export default function CourseShapeWaves({
  text = 'G(V,E) · F=ma',
  ariaLabel,
  ...rest
}: CourseShapeWavesProps) {
  const hasWebGPU = useSyncExternalStore(emptySubscribe, getGpuSupport, getServerGpuSupport);
  const [gpuError, setGpuError] = useState(false);
  const useFallback = gpuError || !hasWebGPU;

  return (
    <div className="relative h-full w-full" dir="ltr" aria-label={ariaLabel} role={ariaLabel ? 'img' : undefined}>
      {useFallback ? (
        <FallbackCanvasWaves text={text} {...rest} />
      ) : (
        <ShapeWaves
          text={text}
          {...rest}
          onError={() => {
            setGpuError(true);
          }}
        />
      )}
    </div>
  );
}
