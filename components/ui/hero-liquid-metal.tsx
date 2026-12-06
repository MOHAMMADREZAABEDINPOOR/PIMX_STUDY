'use client';

import React, { useEffect, useRef } from 'react';
import { cn } from '@/lib/utils';

export interface HeroLiquidMetalProps {
  className?: string;
  theme?: 'dark' | 'light';
  speed?: number;
}

const VERT_SRC = `
attribute vec2 a_position;
varying vec2 v_uv;
void main() {
  v_uv = a_position * 0.5 + 0.5;
  gl_Position = vec4(a_position, 0.0, 1.0);
}
`;

const FRAG_SRC = `
precision highp float;
varying vec2 v_uv;
uniform float u_time;
uniform vec2 u_res;
uniform float u_dark;

float hash(vec2 p) {
  return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
}

float noise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(
    mix(hash(i + vec2(0.0, 0.0)), hash(i + vec2(1.0, 0.0)), u.x),
    mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x),
    u.y
  );
}

float fbm(vec2 p) {
  float v = 0.0;
  float a = 0.5;
  for (int i = 0; i < 4; i++) {
    v += a * noise(p);
    p *= 2.05;
    a *= 0.5;
  }
  return v;
}

void main() {
  vec2 uv = (v_uv - 0.5) * vec2(u_res.x / max(u_res.y, 1.0), 1.0);
  float t = u_time * 0.35;

  vec2 q = vec2(fbm(uv * 2.2 + t * 0.4), fbm(uv * 2.2 - t * 0.3));
  vec2 r = vec2(fbm(uv * 3.1 + q * 1.8 + t * 0.25), fbm(uv * 3.1 - q * 1.5 - t * 0.2));
  float f = fbm(uv * 2.5 + r * 2.0);

  // Specular metallic bands
  float band = pow(clamp(sin(f * 9.0 + t * 1.5) * 0.5 + 0.5, 0.0, 1.0), 3.0);
  float sheen = smoothstep(0.45, 0.95, f);

  vec3 darkBase = vec3(0.04, 0.05, 0.11);
  vec3 darkMetal = vec3(0.32, 0.38, 0.85);
  vec3 darkHighlight = vec3(0.66, 0.78, 1.0);

  vec3 lightBase = vec3(0.91, 0.94, 0.99);
  vec3 lightMetal = vec3(0.62, 0.69, 0.96);
  vec3 lightHighlight = vec3(1.0, 1.0, 1.0);

  vec3 base = mix(lightBase, darkBase, u_dark);
  vec3 metal = mix(lightMetal, darkMetal, u_dark);
  vec3 hi = mix(lightHighlight, darkHighlight, u_dark);

  vec3 col = mix(base, metal, sheen * 0.75);
  col = mix(col, hi, band * 0.55);

  gl_FragColor = vec4(col, 1.0);
}
`;

export function HeroLiquidMetal({
  className,
  theme = 'dark',
  speed = 1,
}: HeroLiquidMetalProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const gl = canvas.getContext('webgl', { alpha: true, antialias: true });
    if (!gl) return;

    const compile = (type: number, src: string) => {
      const sh = gl.createShader(type);
      if (!sh) return null;
      gl.shaderSource(sh, src);
      gl.compileShader(sh);
      return sh;
    };

    const vs = compile(gl.VERTEX_SHADER, VERT_SRC);
    const fs = compile(gl.FRAGMENT_SHADER, FRAG_SRC);
    if (!vs || !fs) return;

    const prog = gl.createProgram();
    if (!prog) return;
    gl.attachShader(prog, vs);
    gl.attachShader(prog, fs);
    gl.linkProgram(prog);
    gl.useProgram(prog);

    const buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(
      gl.ARRAY_BUFFER,
      new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]),
      gl.STATIC_DRAW,
    );

    const posLoc = gl.getAttribLocation(prog, 'a_position');
    gl.enableVertexAttribArray(posLoc);
    gl.vertexAttribPointer(posLoc, 2, gl.FLOAT, false, 0, 0);

    const uTime = gl.getUniformLocation(prog, 'u_time');
    const uRes = gl.getUniformLocation(prog, 'u_res');
    const uDark = gl.getUniformLocation(prog, 'u_dark');

    const resize = () => {
      const parent = canvas.parentElement;
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      const w = parent ? parent.clientWidth : window.innerWidth;
      const h = parent ? parent.clientHeight : window.innerHeight;
      canvas.width = Math.max(1, Math.floor(w * dpr));
      canvas.height = Math.max(1, Math.floor(h * dpr));
      gl.viewport(0, 0, canvas.width, canvas.height);
    };

    resize();
    window.addEventListener('resize', resize);

    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let raf = 0;
    const start = performance.now();

    const render = (now: number) => {
      const elapsed = reducedMotion ? 1.5 : ((now - start) / 1000) * speed;
      gl.uniform1f(uTime, elapsed);
      gl.uniform2f(uRes, canvas.width, canvas.height);
      gl.uniform1f(uDark, theme === 'dark' ? 1.0 : 0.0);
      gl.drawArrays(gl.TRIANGLES, 0, 6);
      if (!reducedMotion) {
        raf = requestAnimationFrame(render);
      }
    };

    raf = requestAnimationFrame(render);

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', resize);
      gl.deleteProgram(prog);
      gl.deleteShader(vs);
      gl.deleteShader(fs);
      gl.deleteBuffer(buf);
    };
  }, [theme, speed]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className={cn('pointer-events-none absolute inset-0 h-full w-full', className)}
    />
  );
}

export default HeroLiquidMetal;
