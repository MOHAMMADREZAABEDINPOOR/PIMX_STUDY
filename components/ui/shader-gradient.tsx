'use client';

import React, { useEffect, useRef } from 'react';
import { cn } from '@/lib/utils';

export interface ShaderGradientProps {
  type?: 'waterPlane';
  className?: string;
  color1?: [number, number, number];
  color2?: [number, number, number];
  color3?: [number, number, number];
  speed?: number;
}

const VERT_SRC = `
attribute vec2 a_pos;
varying vec2 v_uv;
void main() {
  v_uv = a_pos * 0.5 + 0.5;
  gl_Position = vec4(a_pos, 0.0, 1.0);
}
`;

const FRAG_SRC = `
precision highp float;
varying vec2 v_uv;
uniform float u_time;
uniform vec3 u_c1;
uniform vec3 u_c2;
uniform vec3 u_c3;

void main() {
  vec2 uv = v_uv;
  float t = u_time * 0.45;

  // Water-plane ripple distortion
  float w1 = sin(uv.x * 5.0 + t) * cos(uv.y * 4.2 - t * 0.8);
  float w2 = sin((uv.x + uv.y) * 6.5 - t * 1.1) * 0.5;
  float w3 = cos(uv.y * 8.0 + w1 * 1.6 + t * 0.6) * 0.35;

  float height = (w1 + w2 + w3) * 0.33 + 0.5;
  float ridge = smoothstep(0.35, 0.85, height);

  vec3 col = mix(u_c1, u_c2, smoothstep(0.1, 0.75, uv.x + w1 * 0.18));
  col = mix(col, u_c3, ridge * 0.72);

  // Soft water-plane specular sheen
  float spec = pow(clamp(w1 * 0.5 + 0.5, 0.0, 1.0), 6.0) * 0.16;
  col += spec;

  gl_FragColor = vec4(col, 1.0);
}
`;

export function ShaderGradient({
  type = 'waterPlane',
  className,
  color1 = [0.06, 0.08, 0.2],
  color2 = [0.24, 0.22, 0.58],
  color3 = [0.08, 0.55, 0.72],
  speed = 1,
}: ShaderGradientProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const c1 = color1.join(',');
  const c2 = color2.join(',');
  const c3 = color3.join(',');

  useEffect(() => {
    void type;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const gl = canvas.getContext('webgl', { alpha: true, antialias: true });
    if (!gl) return;

    const compile = (t: number, s: string) => {
      const sh = gl.createShader(t);
      if (!sh) return null;
      gl.shaderSource(sh, s);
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

    const posLoc = gl.getAttribLocation(prog, 'a_pos');
    gl.enableVertexAttribArray(posLoc);
    gl.vertexAttribPointer(posLoc, 2, gl.FLOAT, false, 0, 0);

    const uTime = gl.getUniformLocation(prog, 'u_time');
    const uC1 = gl.getUniformLocation(prog, 'u_c1');
    const uC2 = gl.getUniformLocation(prog, 'u_c2');
    const uC3 = gl.getUniformLocation(prog, 'u_c3');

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

    const p1 = c1.split(',').map(Number);
    const p2 = c2.split(',').map(Number);
    const p3 = c3.split(',').map(Number);

    const draw = (now: number) => {
      const elapsed = reducedMotion ? 1.2 : ((now - start) / 1000) * speed;
      gl.uniform1f(uTime, elapsed);
      gl.uniform3f(uC1, p1[0], p1[1], p1[2]);
      gl.uniform3f(uC2, p2[0], p2[1], p2[2]);
      gl.uniform3f(uC3, p3[0], p3[1], p3[2]);
      gl.drawArrays(gl.TRIANGLES, 0, 6);
      if (!reducedMotion) {
        raf = requestAnimationFrame(draw);
      }
    };

    raf = requestAnimationFrame(draw);

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', resize);
      gl.deleteProgram(prog);
      gl.deleteShader(vs);
      gl.deleteShader(fs);
      gl.deleteBuffer(buf);
    };
  }, [type, c1, c2, c3, speed]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className={cn('pointer-events-none absolute inset-0 h-full w-full', className)}
    />
  );
}

export default ShaderGradient;
