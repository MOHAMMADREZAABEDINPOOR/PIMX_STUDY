'use client';

import { useEffect, useRef } from 'react';

const TAU = Math.PI * 2;
const U = 48, V = 12;
const points = Array.from({ length: U * V }, (_, i) => {
  const a = Math.floor(i / V) / U * TAU, b = i % V / V * TAU;
  const r = 1.08 + .31 * Math.cos(b);
  return [r * Math.cos(a), r * Math.sin(a), .31 * Math.sin(b), a];
});
const faces = points.map((_, i) => {
  const j = i % V, k = Math.floor(i / V) * V;
  return [i, (i + V) % points.length, ((k + V) % points.length) + (j + 1) % V, k + (j + 1) % V];
});
const poses = [[.24, .48, .72, -.34, -.32], [.75, .49, 1.1, .4, .55], [.25, .49, .51, .96, -.68]];

export function StudyOrbit() {
  const canvas = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const node = canvas.current;
    const stage = node?.closest<HTMLElement>('.orbit-story');
    const art = node?.parentElement;
    const ctx = node?.getContext('2d', { alpha: true });
    if (!node || !stage || !art || !ctx) return;
    const chapters = [...stage.querySelectorAll<HTMLElement>('.orbit-chapter')];
    const reduced = matchMedia('(prefers-reduced-motion: reduce)');
    const swatches = [Array.from({length: 24}, (_, i) => `hsl(${14+i*.75} ${47+i*2}% ${23+i*2.65}%)`), Array.from({length: 24}, (_, i) => `hsl(${105-i*.6} ${28+i*2.4}% ${23+i*2.6}%)`)];
    const projected = points.map(() => [0,0,0]);
    const visible = faces.map((f) => ({ f, z: 0, color: '' }));
    let width = 0, height = 0, stageHeight = 0, starts = [0,0,0];
    let frame = 0, last = -100, inView = true;

    function draw(now: number) {
      if (!ctx || !stage || !width || !height) return;
      const mobile = width < 760;
      const y = Math.max(0, 70 - stage.getBoundingClientRect().top);
      const j = y < starts[1] ? 0 : 1;
      const t = Math.min(1, Math.max(0, (y - starts[j]) / Math.max(1, starts[j+1]- starts[j])));
      const q = t*t*(3-2*t);
      const [px, py, tilt, turn, roll] = poses[j].map((v, i) => v + (poses[j+1][i]-v)*q);
      const slow = reduced.matches ? 0 : now * .00024;
      const angle = reduced.matches ? 0 : y * .00053;
      const ax = Math.cos(tilt), bx = Math.sin(tilt), ay = Math.cos(turn + angle), by = Math.sin(turn + angle), az = Math.cos(roll), bz = Math.sin(roll);
      const x0 = width * (mobile ? .5 : px), y0 = height * py;
      const s = Math.min(width * (mobile ? .30 : .137), height * (mobile ? .35 : .245));
      for (let i = 0; i < points.length; i++) {
        const [x, y, z] = points[i];
        const x1 = x*az-y*bz, y1 = x*bz+y*az;
        const y2 = y1*ax-z*bx, z2 = y1*bx+z*ax;
        const x3 = x1*ay+z2*by, z3 = -x1*by+z2*ay;
        const perspective = 4.8 / (4.8 - z3);
        const p = projected[i];
        p[0] = x0 + x3 * s * perspective;
        p[1] = y0 + y2 * s * perspective;
        p[2] = z3;
      }
      ctx.clearRect(0, 0, width, height);
      ctx.strokeStyle = '#5e6863';
      ctx.lineWidth = .7;
      ctx.setLineDash([2, 5]);
      ctx.beginPath();
      ctx.moveTo(x0-1.58*s,y0); ctx.lineTo(x0+1.58*s,y0);
      ctx.moveTo(x0,y0-1.56*s); ctx.lineTo(x0,y0+1.56*s);
      ctx.stroke();
      ctx.setLineDash([]);
      let n = 0;
      for (let i=0; i<faces.length; i++) {
        const f = faces[i], [a,b,c,d] = f.map(k => projected[k]);
        const ux = b[0]-a[0], uy = b[1]-a[1], uz = (b[2]-a[2])*s;
        const vx = d[0]-a[0], vy = d[1]-a[1], vz = (d[2]-a[2])*s;
        const nx = uy*vz-uz*vy, ny = uz*vx-ux*vz, nz = ux*vy-uy*vx;
        if (nz > 0) continue;
        const light = Math.max(0, (-nx*.16+ny*.55-nz*.82)/Math.hypot(nx,ny,nz));
        const phase = (points[i][3]+slow + (!reduced.matches ? y*.0018 : 0)) % TAU;
        const band = (phase > 2.55 && phase < 4.8) ? 1 : 0;
        const entry = visible[n++];
        entry.f=f; entry.z=(a[2]+b[2]+c[2]+d[2])*.25; entry.color=swatches[band][Math.min(23, Math.floor(light*23)+1)];
      }
      const list = visible.slice(0,n).sort((a,b) => a.z-b.z);
      ctx.lineWidth = .8;
      for (const { f, color } of list) {
        ctx.fillStyle = color; ctx.strokeStyle = color;
        ctx.beginPath();
        ctx.moveTo(projected[f[0]][0],projected[f[0]][1]);
        for (let k=1;k<4;k++) ctx.lineTo(projected[f[k]][0],projected[f[k]][1]);
        ctx.closePath(); ctx.fill(); ctx.stroke();
      }
      ctx.fillStyle = '#efeee5';
      for (let i=0;i<U;i+=6) {
        const p = projected[i*V];
        if (p[2]<0) continue;
        ctx.beginPath(); ctx.arc(p[0],p[1],2.2,0,TAU); ctx.fill();
      }
      node?.setAttribute('data-rendered','true');
    }
    function tick(now: number) {
      frame = 0;
      if (!inView || document.hidden) return;
      if (now-last >= 32 || reduced.matches) { draw(now); last = now; }
      if (!reduced.matches && (stage?.getBoundingClientRect().top ?? 0) > -stageHeight + height) frame = requestAnimationFrame(tick);
    }
    function queue() { if (!frame && inView && !document.hidden) frame = requestAnimationFrame(tick); }
    const resize = new ResizeObserver(() => {
      width = art.clientWidth; height = art.clientHeight; stageHeight = stage.offsetHeight;
      const top = stage.getBoundingClientRect().top;
      starts = chapters.map((el) => el.getBoundingClientRect().top-top);
      const dpr = Math.min(devicePixelRatio, 1.5);
      node.width = Math.round(width*dpr); node.height = Math.round(height*dpr);
      ctx.setTransform(dpr,0,0,dpr,0,0);
      queue();
    });
    resize.observe(art); resize.observe(stage);
    const observer = new IntersectionObserver(([entry]) => { inView = entry.isIntersecting; queue(); });
    observer.observe(art);
    window.addEventListener('scroll', queue, { passive: true });
    document.addEventListener('visibilitychange', queue);
    reduced.addEventListener('change', queue);
    return () => {
      cancelAnimationFrame(frame); observer.disconnect(); resize.disconnect();
      window.removeEventListener('scroll',queue); document.removeEventListener('visibilitychange',queue); reduced.removeEventListener('change',queue);
    };
  }, []);

  return <div className="orbit-plane" aria-hidden="true">
    <canvas ref={canvas} />
    <svg className="orbit-fallback" viewBox="0 0 290 230" fill="none"><ellipse cx="145" cy="115" rx="112" ry="75" stroke="#636f5e" strokeDasharray="2 6"/><ellipse cx="145" cy="115" rx="88" ry="54" transform="rotate(-24 145 115)" stroke="#d4ef8e" strokeWidth="26"/><path d="M221 79c9 27-18 61-60 80" stroke="#ff9d7f" strokeWidth="26"/></svg>
  </div>;
}
