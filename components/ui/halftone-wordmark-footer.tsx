'use client';

// Halftone Wordmark Footer — redesigned upper PIMXSTUDY editorial grid +
// interactive halftone dot wordmark cropped along the bottom edge.

import * as React from 'react';
import { ArrowUp } from 'lucide-react';

export interface HalftonePalette {
  background: string;
  ink: string;
  warm: string;
}

export type HalftonePreset = 'night' | 'paper' | 'ember' | 'cobalt';

export interface FooterLink {
  label: string;
  href?: string;
}

export interface FooterColumn {
  title: string;
  links: FooterLink[];
}

export interface HalftoneWordmarkFooterProps {
  wordmark?: string;
  label?: string;
  meta?: string;
  description?: string;
  badgeLabel?: string;
  columns?: FooterColumn[];
  backToTop?: boolean;
  backToTopLabel?: string;
  preset?: HalftonePreset;
  palette?: { background?: string; ink?: string; warm?: string };
  dotGap?: number;
  radius?: number;
  crop?: number;
  grain?: number;
  interactive?: boolean;
  fontFamily?: string;
  fontWeight?: number;
  monoFamily?: string;
  height?: string;
  dir?: 'rtl' | 'ltr';
  creditPrefix?: string;
  creditLinkLabel?: string;
  creditLinkHref?: string;
  className?: string;
}

const PRESETS: { [K in HalftonePreset]: HalftonePalette } = {
  night: { background: '#0B0F19', ink: '#E6ECFF', warm: '#22D3EE' },
  paper: { background: '#FAFAFA', ink: '#0F172A', warm: '#2563EB' },
  ember: { background: '#160a06', ink: '#f2c48c', warm: '#ff5a1f' },
  cobalt: { background: '#0d1b4d', ink: '#dfe7ff', warm: '#ffcd3c' },
};

const DEFAULT_COLUMNS: FooterColumn[] = [
  { title: 'Work', links: [{ label: 'Index' }, { label: 'Archive' }, { label: 'Journal' }] },
  { title: 'Studio', links: [{ label: 'About' }, { label: 'Process' }, { label: 'Careers' }] },
  { title: 'Contact', links: [{ label: 'hello@halden.co' }, { label: '+47 22 00 41 00' }] },
];

const SANS_STACK =
  '"Plus Jakarta Sans", "Inter", system-ui, -apple-system, BlinkMacSystemFont, sans-serif';
const MONO_STACK = '"JetBrains Mono", ui-monospace, monospace';

export function hwfHex(hex: string) {
  const m = /^#?([0-9a-f]{3}|[0-9a-f]{6})$/i.exec((hex || '').trim());
  if (!m) return null;
  const h = m[1].length === 3 ? m[1].split('').map((c) => c + c).join('') : m[1];
  return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)];
}

export function hwfRadius(coverage: number, gap: number) {
  const c = coverage < 0 ? 0 : coverage > 1 ? 1 : coverage;
  return Math.sqrt(c) * gap * 0.56;
}

export function hwfStep(
  x: number,
  y: number,
  vx: number,
  vy: number,
  hx: number,
  hy: number,
  px: number,
  py: number,
  r: number,
) {
  const dx = x - px;
  const dy = y - py;
  const d2 = dx * dx + dy * dy;
  if (r > 0 && d2 < r * r) {
    const d = Math.sqrt(d2) + 0.001;
    const f = (1 - d / r) * 2.6;
    vx += (dx / d) * f;
    vy += (dy / d) * f;
  }
  vx = (vx + (hx - x) * 0.05) * 0.84;
  vy = (vy + (hy - y) * 0.05) * 0.84;
  return [x + vx, y + vy, vx, vy];
}

export function hwfWarmth(x: number, y: number, hx: number, hy: number, span: number) {
  const d = Math.hypot(x - hx, y - hy);
  return span > 0 ? Math.min(1, d / span) : 0;
}

export function hwfFitSize(measured: number, width: number) {
  return measured > 0 ? (width / measured) * 100 : 0;
}

const HWF_CSS = `
.hwf-root {
  position: relative;
  width: 100%;
  overflow: hidden;
  isolation: isolate;
  background: var(--hwf-bg);
  color: var(--hwf-ink);
  border-top: 1px solid color-mix(in srgb, var(--hwf-ink) 10%, transparent);
  -webkit-font-smoothing: antialiased;
}
.hwf-canvas {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  display: block;
  max-width: none;
  pointer-events: none;
}
.hwf-fade-veil {
  position: absolute;
  inset: 0;
  pointer-events: none;
  background: linear-gradient(
    to bottom,
    var(--hwf-bg) 0%,
    color-mix(in srgb, var(--hwf-bg) 88%, transparent) 46%,
    color-mix(in srgb, var(--hwf-bg) 18%, transparent) 66%,
    transparent 76%
  );
  z-index: 0;
}
.hwf-inner {
  position: relative;
  z-index: 1;
  width: 100%;
  max-width: 1280px;
  margin-inline: auto;
  padding: clamp(24px, 3vw, 36px) clamp(20px, 3vw, 32px) clamp(92px, 13.5vw, 178px);
}
.hwf-grid {
  display: grid;
  grid-template-columns: minmax(0, 1.6fr) repeat(3, minmax(0, 1fr));
  gap: clamp(22px, 3vw, 40px);
  align-items: start;
}
.hwf-brand {
  display: flex;
  flex-direction: column;
  gap: 10px;
  max-width: 340px;
}
.hwf-brand-head {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 10px;
}
.hwf-brand-title {
  font-size: 1.05rem;
  font-weight: 900;
  letter-spacing: -0.02em;
  color: var(--hwf-ink);
}
.hwf-brand-pill {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 2px 10px;
  border-radius: 9999px;
  font-size: 11px;
  font-weight: 700;
  color: var(--accent, #6366f1);
  background: color-mix(in srgb, var(--accent, #6366f1) 14%, transparent);
  border: 1px solid color-mix(in srgb, var(--accent, #6366f1) 28%, transparent);
  white-space: nowrap;
}
.hwf-brand-dot {
  width: 6px;
  height: 6px;
  border-radius: 9999px;
  background: var(--secondary-accent, #22d3ee);
  box-shadow: 0 0 8px var(--secondary-accent, #22d3ee);
}
.hwf-brand-desc {
  margin: 0;
  font-size: 13px;
  line-height: 1.75;
  color: color-mix(in srgb, var(--hwf-ink) 70%, transparent);
}
.hwf-brand-meta {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  font-family: var(--hwf-mono);
  font-size: 11px;
  letter-spacing: 0.04em;
  color: color-mix(in srgb, var(--hwf-ink) 55%, transparent);
  white-space: nowrap;
}
.hwf-col h3 {
  margin: 0 0 12px;
  font-size: 12px;
  font-weight: 800;
  letter-spacing: 0.02em;
  color: var(--accent, #6366f1);
}
.hwf-col ul {
  list-style: none;
  margin: 0;
  padding: 0;
  display: flex;
  flex-direction: column;
  gap: 7px;
}
.hwf-link {
  position: relative;
  display: inline-flex;
  align-items: center;
  gap: 7px;
  color: color-mix(in srgb, var(--hwf-ink) 78%, transparent);
  text-decoration: none;
  font-size: 13px;
  font-weight: 600;
  line-height: 1.6;
  transition: color .2s ease, transform .22s cubic-bezier(.22,1,.36,1);
}
.hwf-link::before {
  content: "";
  width: 5px;
  height: 5px;
  border-radius: 9999px;
  background: var(--secondary-accent, #22d3ee);
  opacity: 0;
  transform: scale(0.4);
  transition: opacity .2s ease, transform .22s ease;
}
.hwf-link:hover {
  color: var(--hwf-ink);
  transform: translateX(3px);
}
[dir="rtl"] .hwf-link:hover {
  transform: translateX(-3px);
}
.hwf-link:hover::before {
  opacity: 1;
  transform: scale(1);
}
.hwf-rule {
  margin-top: clamp(22px, 3vw, 32px);
  padding-top: 16px;
  border-top: 1px solid color-mix(in srgb, var(--hwf-ink) 12%, transparent);
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 14px;
  font-size: 12.5px;
  color: color-mix(in srgb, var(--hwf-ink) 70%, transparent);
}
.hwf-credit-link {
  color: var(--hwf-ink);
  font-weight: 800;
  text-decoration: none;
  border-bottom: 1px solid color-mix(in srgb, var(--accent, #6366f1) 50%, transparent);
  transition: color .2s ease, border-color .2s ease;
}
.hwf-credit-link:hover {
  color: var(--accent, #6366f1);
  border-color: var(--accent, #6366f1);
}
.hwf-up {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 6px 13px;
  border-radius: 9999px;
  border: 1px solid color-mix(in srgb, var(--hwf-ink) 14%, transparent);
  background: color-mix(in srgb, var(--hwf-ink) 5%, transparent);
  color: var(--hwf-ink);
  font-size: 12px;
  font-weight: 700;
  cursor: pointer;
  transition: border-color .2s ease, background-color .2s ease, transform .2s ease;
}
.hwf-up:hover {
  border-color: var(--accent, #6366f1);
  background: color-mix(in srgb, var(--accent, #6366f1) 14%, transparent);
  transform: translateY(-2px);
}
.hwf-sr {
  position: absolute;
  width: 1px;
  height: 1px;
  overflow: hidden;
  clip-path: inset(50%);
  white-space: nowrap;
}
@media (max-width: 820px) {
  .hwf-grid {
    grid-template-columns: repeat(3, minmax(0, 1fr));
  }
  .hwf-brand {
    grid-column: 1 / -1;
    max-width: 100%;
  }
}
@media (max-width: 480px) {
  .hwf-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}
@media (prefers-reduced-motion: reduce) {
  .hwf-link, .hwf-link::before, .hwf-up {
    transition: none;
  }
}
`;

export default function HalftoneWordmarkFooter({
  wordmark = 'pimxstudy',
  label = 'PIMXSTUDY',
  meta = 'Discrete Math & Physics I · ©2026',
  description,
  badgeLabel,
  columns = DEFAULT_COLUMNS,
  backToTop = true,
  backToTopLabel = 'Back to top',
  preset = 'night',
  palette,
  dotGap = 6,
  radius = 80,
  crop = 0.2,
  grain = 0.45,
  interactive = true,
  fontFamily = SANS_STACK,
  fontWeight = 800,
  monoFamily = MONO_STACK,
  height = 'auto',
  dir,
  creditPrefix = 'نوشته شده توسط',
  creditLinkLabel = 'PIMX',
  creditLinkHref = 'https://pimx.pages.dev',
  className = '',
}: HalftoneWordmarkFooterProps) {
  const colors = { ...(PRESETS[preset] || PRESETS.night), ...(palette || {}) };
  const rootRef = React.useRef(null as HTMLElement | null);
  const canvasRef = React.useRef(null as HTMLCanvasElement | null);
  const opts = React.useRef({
    colors,
    dotGap,
    radius,
    crop,
    grain,
    interactive,
    fontFamily,
    fontWeight,
    wordmark,
  });
  opts.current = {
    colors,
    dotGap,
    radius,
    crop,
    grain,
    interactive,
    fontFamily,
    fontWeight,
    wordmark,
  };
  const key = [
    wordmark,
    dotGap,
    crop,
    grain,
    fontFamily,
    fontWeight,
    colors.background,
    colors.ink,
    colors.warm,
  ].join('|');

  React.useEffect(() => {
    const root = rootRef.current;
    const canvas = canvasRef.current;
    if (!root || !canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let w = 0;
    let h = 0;
    let dpr = 1;
    let px = -1e5;
    let py = -1e5;
    let raf = 0;
    let visible = true;
    let awake = true;
    let ring = { x: 0, y: 0, t: -1 };
    let dots = new Float32Array(0);
    let count = 0;
    let grainTile = null as HTMLCanvasElement | null;
    const ink = hwfHex(opts.current.colors.ink) || [230, 236, 255];
    const warm = hwfHex(opts.current.colors.warm) || [34, 211, 238];

    const layout = () => {
      const o = opts.current;
      const rect = root.getBoundingClientRect();
      w = Math.max(1, Math.round(rect.width));
      h = Math.max(1, Math.round(rect.height));
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);

      const mask = document.createElement('canvas');
      mask.width = w;
      mask.height = h;
      const m = mask.getContext('2d', { willReadFrequently: true });
      if (!m) return;
      const face = o.fontWeight + ' 100px ' + o.fontFamily;
      m.font = face;
      const word = o.wordmark || ' ';
      const fit = hwfFitSize(m.measureText(word).width, w * 0.94);
      m.font = o.fontWeight + ' ' + fit + 'px ' + o.fontFamily;
      const box = m.measureText(word);
      const cap = box.actualBoundingBoxAscent || fit * 0.72;
      const desc = box.actualBoundingBoxDescent || 0;
      const c = Math.max(-0.2, Math.min(0.6, o.crop));
      m.fillStyle = '#000';
      m.textBaseline = 'alphabetic';
      const bottomPad = c <= 0.04 ? Math.max(8, desc + 8) : 0;
      m.fillText(word, (w - box.width) / 2, h - bottomPad + cap * c);
      const img = m.getImageData(0, 0, w, h).data;

      const gap = Math.max(3, o.dotGap);
      const cols = Math.ceil(w / gap);
      const rows = Math.ceil(h / gap);
      const tmp = [];
      for (let gy = 0; gy < rows; gy++) {
        for (let gx = 0; gx < cols; gx++) {
          let sum = 0;
          for (let sy = 0; sy < 3; sy++) {
            for (let sx = 0; sx < 3; sx++) {
              const x = Math.min(w - 1, Math.floor(gx * gap + ((sx + 0.5) * gap) / 3));
              const y = Math.min(h - 1, Math.floor(gy * gap + ((sy + 0.5) * gap) / 3));
              sum += img[(y * w + x) * 4 + 3];
            }
          }
          const cov = sum / (9 * 255);
          if (cov < 0.06) continue;
          const hx = gx * gap + gap / 2;
          const hy = gy * gap + gap / 2;
          tmp.push(hx, hy, 0, 0, hx, hy, hwfRadius(cov, gap));
        }
      }
      dots = new Float32Array(tmp);
      count = tmp.length / 7;

      grainTile = document.createElement('canvas');
      grainTile.width = 256;
      grainTile.height = 256;
      const g = grainTile.getContext('2d');
      if (g) {
        const id = g.createImageData(256, 256);
        for (let i = 0; i < id.data.length; i += 4) {
          const v = Math.random() * 255;
          id.data[i] = id.data[i + 1] = id.data[i + 2] = v;
          id.data[i + 3] = Math.random() < 0.5 ? 0 : 255;
        }
        g.putImageData(id, 0, 0);
      }
      awake = true;
    };

    const draw = (now: number) => {
      const o = opts.current;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.fillStyle = o.colors.background;
      ctx.fillRect(0, 0, w, h);

      const r = o.interactive && !reduced ? Math.max(0, o.radius) : 0;
      const ringAge = ring.t < 0 ? 1e9 : now - ring.t;
      const ringR = ringAge * 0.9;
      let moving = false;
      for (let i = 0; i < count; i++) {
        const j = i * 7;
        let x = dots[j];
        let y = dots[j + 1];
        let vx = dots[j + 2];
        let vy = dots[j + 3];
        const hx = dots[j + 4];
        const hy = dots[j + 5];
        if (!reduced) {
          if (ringAge < 900) {
            const dx = hx - ring.x;
            const dy = hy - ring.y;
            const d = Math.sqrt(dx * dx + dy * dy) + 0.001;
            const band = 1 - Math.min(1, Math.abs(d - ringR) / 26);
            if (band > 0) {
              const f = band * 3.2 * (1 - ringAge / 900);
              vx += (dx / d) * f;
              vy += (dy / d) * f;
            }
          }
          const s = hwfStep(x, y, vx, vy, hx, hy, px, py, r);
          x = s[0];
          y = s[1];
          vx = s[2];
          vy = s[3];
          if (Math.abs(vx) + Math.abs(vy) > 0.02 || Math.abs(x - hx) + Math.abs(y - hy) > 0.05) {
            moving = true;
          } else {
            x = hx;
            y = hy;
            vx = 0;
            vy = 0;
          }
          dots[j] = x;
          dots[j + 1] = y;
          dots[j + 2] = vx;
          dots[j + 3] = vy;
        }
        const k = hwfWarmth(x, y, hx, hy, 28);
        ctx.fillStyle =
          k > 0.02
            ? 'rgb(' +
              Math.round(ink[0] + (warm[0] - ink[0]) * k) +
              ',' +
              Math.round(ink[1] + (warm[1] - ink[1]) * k) +
              ',' +
              Math.round(ink[2] + (warm[2] - ink[2]) * k) +
              ')'
            : o.colors.ink;
        ctx.beginPath();
        ctx.arc(x, y, dots[j + 6], 0, 6.2832);
        ctx.fill();
      }

      if (grainTile && o.grain > 0) {
        ctx.globalAlpha = Math.min(1, o.grain) * 0.07;
        ctx.globalCompositeOperation = 'overlay';
        const pattern = ctx.createPattern(grainTile, 'repeat');
        if (pattern) {
          ctx.fillStyle = pattern;
          ctx.fillRect(0, 0, w, h);
        }
        ctx.globalAlpha = 1;
        ctx.globalCompositeOperation = 'source-over';
      }
      awake = moving || ringAge < 900 || px > -1e4;
    };

    const loop = (now: number) => {
      raf = 0;
      if (!visible) return;
      draw(now);
      if (awake) raf = requestAnimationFrame(loop);
    };
    const wake = () => {
      awake = true;
      if (!raf && visible) raf = requestAnimationFrame(loop);
    };

    const toLocal = (e: PointerEvent) => {
      const b = canvas.getBoundingClientRect();
      return [e.clientX - b.left, e.clientY - b.top];
    };
    const onMove = (e: PointerEvent) => {
      if (!opts.current.interactive) return;
      const p = toLocal(e);
      px = p[0];
      py = p[1];
      wake();
    };
    const onLeave = () => {
      px = -1e5;
      py = -1e5;
      wake();
    };
    const onDown = (e: PointerEvent) => {
      if (!opts.current.interactive || reduced) return;
      if ((e.target as HTMLElement).closest('a,button')) return;
      const p = toLocal(e);
      ring = { x: p[0], y: p[1], t: performance.now() };
      wake();
    };

    layout();
    draw(performance.now());
    wake();

    root.addEventListener('pointermove', onMove);
    root.addEventListener('pointerleave', onLeave);
    root.addEventListener('pointerdown', onDown);
    const ro = new ResizeObserver(() => {
      layout();
      wake();
    });
    ro.observe(root);
    const io = new IntersectionObserver((entries) => {
      visible = entries[0] ? entries[0].isIntersecting : true;
      if (visible) wake();
    });
    io.observe(root);

    let alive = true;
    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(() => {
        if (!alive) return;
        layout();
        wake();
      });
    }

    return () => {
      alive = false;
      cancelAnimationFrame(raf);
      ro.disconnect();
      io.disconnect();
      root.removeEventListener('pointermove', onMove);
      root.removeEventListener('pointerleave', onLeave);
      root.removeEventListener('pointerdown', onDown);
    };
  }, [key]);

  const toTop = () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <footer
      ref={rootRef}
      dir={dir}
      className={'hwf-root ' + className}
      style={
        {
          minHeight: height === 'auto' ? 'auto' : height,
          '--hwf-bg': colors.background,
          '--hwf-ink': colors.ink,
          '--hwf-mono': monoFamily,
        } as React.CSSProperties
      }
    >
      <style>{HWF_CSS}</style>
      <canvas ref={canvasRef} className="hwf-canvas" aria-hidden="true" />
      <div className="hwf-fade-veil" aria-hidden="true" />
      <span className="hwf-sr">{wordmark}</span>

      <div className="hwf-inner">
        <div className="hwf-grid">
          <div className="hwf-brand">
            <div className="hwf-brand-head">
              <strong dir="ltr" className="hwf-brand-title">
                {label}
              </strong>
              {badgeLabel ? (
                <span className="hwf-brand-pill">
                  <span className="hwf-brand-dot" aria-hidden="true" />
                  <span>{badgeLabel}</span>
                </span>
              ) : null}
            </div>
            {description ? <p className="hwf-brand-desc">{description}</p> : null}
            <span dir="ltr" className="hwf-brand-meta">
              {meta}
            </span>
          </div>

          {columns.map((col) => (
            <nav className="hwf-col" key={col.title} aria-label={col.title}>
              <h3>{col.title}</h3>
              <ul>
                {col.links.map((l) => (
                  <li key={l.label}>
                    <a className="hwf-link" href={l.href || '#'}>
                      {l.label}
                    </a>
                  </li>
                ))}
              </ul>
            </nav>
          ))}
        </div>

        <div className="hwf-rule">
          <span>
            {creditPrefix}{' '}
            <a
              href={creditLinkHref}
              target="_blank"
              rel="noopener noreferrer"
              className="hwf-credit-link"
            >
              {creditLinkLabel}
            </a>
          </span>

          {backToTop ? (
            <button type="button" className="hwf-up" onClick={toTop}>
              <span>{backToTopLabel}</span>
              <ArrowUp className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          ) : null}
        </div>
      </div>
    </footer>
  );
}
