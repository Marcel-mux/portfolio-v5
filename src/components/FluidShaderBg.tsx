import { useEffect, useRef, useState } from 'react';
import { Mesh, Program, Renderer, Triangle } from 'ogl';
import type { ViewKey } from '../data/portfolio';
import { parseCssColorToRgb } from '../lib/gsap';

interface FluidShaderBgProps {
  view: ViewKey;
  auraColor?: string;
  detailOpen?: boolean;
}

interface Palette {
  base: [number, number, number];
  mid: [number, number, number];
  glow: [number, number, number];
  accent: [number, number, number];
  intensity: number;
}

const VIEW_PALETTES: Record<ViewKey, Palette> = {
  work: {
    base: [0.0, 0.0, 0.0],
    mid: [0.018, 0.018, 0.024],
    glow: [0.075, 0.08, 0.10],
    accent: [0.055, 0.062, 0.082],
    intensity: 0.22,
  },
  about: {
    base: [0.028, 0.014, 0.006],
    mid: [0.16, 0.088, 0.036],
    glow: [0.46, 0.27, 0.11],
    accent: [0.62, 0.37, 0.15],
    intensity: 0.56,
  },
  contact: {
    base: [0.008, 0.008, 0.012],
    mid: [0.075, 0.082, 0.098],
    glow: [0.42, 0.45, 0.52],
    accent: [0.60, 0.63, 0.68],
    intensity: 0.42,
  },
};

const VERTEX_SHADER = /* glsl */ `
  attribute vec2 position;
  attribute vec2 uv;
  varying vec2 vUv;

  void main() {
    vUv = uv;
    gl_Position = vec4(position, 0.0, 1.0);
  }
`;

const FRAGMENT_SHADER = /* glsl */ `
  precision highp float;

  varying vec2 vUv;

  uniform float uTime;
  uniform vec2 uResolution;
  uniform vec2 uPointer;
  uniform vec3 uBase;
  uniform vec3 uMid;
  uniform vec3 uGlow;
  uniform vec3 uAccent;
  uniform float uIntensity;
  uniform float uDim;

  // Interleaved Gradient Noise — crisp anti-banding dither with zero float-precision shimmer
  float ign(vec2 p) {
    return fract(52.9829189 * fract(dot(p, vec2(0.06711056, 0.00583715))));
  }

  float noise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    vec2 u = f * f * (3.0 - 2.0 * f);
    float a = ign(i);
    float b = ign(i + vec2(1.0, 0.0));
    float c = ign(i + vec2(0.0, 1.0));
    float d = ign(i + vec2(1.0, 1.0));
    return mix(mix(a, b, u.x), mix(c, d, u.x), u.y);
  }

  float fbm(vec2 p) {
    float v = 0.0;
    float a = 0.5;
    mat2 rot = mat2(0.80, 0.60, -0.60, 0.80);
    for (int i = 0; i < 4; i++) {
      v += a * noise(p);
      p = rot * p * 2.02 + vec2(1.7, 9.2);
      a *= 0.5;
    }
    return v;
  }

  void main() {
    vec2 aspect = vec2(uResolution.x / max(uResolution.y, 1.0), 1.0);
    vec2 uv = (vUv - 0.5) * aspect;

    // Gentle pointer parallax pull
    vec2 ptr = (uPointer - 0.5) * aspect;
    uv -= ptr * 0.14;

    float t = uTime * 0.11;

    // Rotate space slightly for editorial diagonal ribbon flow
    float ang = -0.38;
    mat2 tilt = mat2(cos(ang), -sin(ang), sin(ang), cos(ang));
    vec2 p = tilt * uv * 1.45;

    // Two-stage domain warp creating organic liquid folds
    vec2 q = vec2(
      fbm(p + vec2(0.0, t * 0.8)),
      fbm(p + vec2(5.2, 1.3) - t * 0.6)
    );
    vec2 r = vec2(
      fbm(p + 2.4 * q + vec2(1.7, 9.2) + t * 0.45),
      fbm(p + 2.1 * q + vec2(8.3, 2.8) - t * 0.38)
    );

    float warp = fbm(p + 2.2 * r);

    // Sculpt soft flowing silk/ribbon bands across the diagonal
    float ribbon = exp(-pow(abs(p.y * 0.95 + (warp - 0.48) * 1.35), 2.0) * 3.8);
    float secondary = exp(-pow(abs(p.x * 0.7 - p.y * 0.45 + (q.x - 0.5) * 1.6), 2.0) * 2.4);

    // Radial halo around center/pointer
    float halo = exp(-dot(uv + ptr * 0.4, uv + ptr * 0.4) * 1.55);

    vec3 col = uBase;
    col = mix(col, uMid, smoothstep(0.18, 0.88, warp * 0.75 + halo * 0.42) * uIntensity);
    col += uGlow * ribbon * 0.56 * uIntensity;
    col += uAccent * (secondary * 0.28 + halo * 0.22) * uIntensity;

    // Soft vignette (gently lifted on light bone-paper About ground to avoid dark corners)
    float luma = dot(uBase, vec3(0.299, 0.587, 0.114));
    float vigFloor = mix(0.32, 0.88, smoothstep(0.4, 0.8, luma));
    float vig = smoothstep(1.38, 0.22, length((vUv - 0.5) * vec2(1.15, 1.0)));
    col *= mix(vigFloor, 1.0, vig);

    // Dim slightly when project detail overlay is focused
    col *= uDim;

    // Fine per-pixel Interleaved Gradient Noise dither to kill 8-bit gradient banding cleanly
    float dither = (ign(gl_FragCoord.xy) - 0.5) * 0.016;
    col += dither;

    gl_FragColor = vec4(max(col, 0.0), 1.0);
  }
`;

export function FluidShaderBg({ view, auraColor, detailOpen = false }: FluidShaderBgProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [fallback, setFallback] = useState(false);

  const renderOnceRef = useRef<(() => void) | null>(null);
  const stateRef = useRef({
    view,
    auraColor,
    detailOpen,
    ptrX: 0.5,
    ptrY: 0.5,
    targetPtrX: 0.5,
    targetPtrY: 0.5,
  });
  stateRef.current.view = view;
  stateRef.current.auraColor = auraColor;
  stateRef.current.detailOpen = detailOpen;

  useEffect(() => {
    renderOnceRef.current?.();
  }, [view, auraColor, detailOpen]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    let renderer: Renderer;
    try {
      renderer = new Renderer({
        alpha: false,
        antialias: false,
        depth: false,
        stencil: false,
        powerPreference: 'high-performance',
        dpr: Math.min(window.devicePixelRatio || 1, 1.5),
      });
    } catch {
      setFallback(true);
      return;
    }

    const gl = renderer.gl;
    if (!gl) {
      setFallback(true);
      return;
    }

    gl.canvas.className = 'fluid-shader-canvas';
    gl.canvas.setAttribute('aria-hidden', 'true');
    container.appendChild(gl.canvas);

    const initPalette = VIEW_PALETTES[stateRef.current.view];
    const currentBase = [...initPalette.base] as [number, number, number];
    const currentMid = [...initPalette.mid] as [number, number, number];
    const currentGlow = [...initPalette.glow] as [number, number, number];
    const currentAccent = [...initPalette.accent] as [number, number, number];
    let currentIntensity = initPalette.intensity;
    let currentDim = stateRef.current.detailOpen ? 0.86 : 1.0;

    const geometry = new Triangle(gl);
    const program = new Program(gl, {
      vertex: VERTEX_SHADER,
      fragment: FRAGMENT_SHADER,
      uniforms: {
        uTime: { value: 4.2 },
        uResolution: { value: [window.innerWidth, window.innerHeight] },
        uPointer: { value: [0.5, 0.5] },
        uBase: { value: currentBase },
        uMid: { value: currentMid },
        uGlow: { value: currentGlow },
        uAccent: { value: currentAccent },
        uIntensity: { value: currentIntensity },
        uDim: { value: currentDim },
      },
    });
    const mesh = new Mesh(gl, { geometry, program });

    const resize = () => {
      const w = container.clientWidth || window.innerWidth;
      const h = container.clientHeight || window.innerHeight;
      renderer.setSize(w, h);
      program.uniforms.uResolution.value = [w, h];
    };
    resize();
    window.addEventListener('resize', resize);

    const onPointerMove = (e: PointerEvent) => {
      stateRef.current.targetPtrX = e.clientX / Math.max(window.innerWidth, 1);
      stateRef.current.targetPtrY = 1.0 - e.clientY / Math.max(window.innerHeight, 1);
    };
    window.addEventListener('pointermove', onPointerMove, { passive: true });

    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const lerpVec3 = (cur: [number, number, number], target: [number, number, number], amt: number) => {
      cur[0] += (target[0] - cur[0]) * amt;
      cur[1] += (target[1] - cur[1]) * amt;
      cur[2] += (target[2] - cur[2]) * amt;
    };

    let rafId = 0;
    let lastTime = performance.now();
    let elapsed = 4.2;
    let pageVisible = !document.hidden;

    const renderFrame = (now: number) => {
      if (!pageVisible) {
        rafId = 0;
        return;
      }
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) * 0.001));
      lastTime = now;
      if (!prefersReduced) {
        elapsed += dt;
      }

      const s = stateRef.current;
      const basePal = VIEW_PALETTES[s.view];

      let targetGlow = basePal.glow;
      let targetAccent = basePal.accent;

      if ((s.view === 'work' || s.detailOpen) && s.auraColor) {
        const auraRgb = parseCssColorToRgb(s.auraColor, basePal.accent);
        targetAccent = [
          basePal.accent[0] * 0.62 + auraRgb[0] * 0.30,
          basePal.accent[1] * 0.62 + auraRgb[1] * 0.30,
          basePal.accent[2] * 0.62 + auraRgb[2] * 0.30,
        ];
        targetGlow = [
          basePal.glow[0] * 0.68 + auraRgb[0] * 0.24,
          basePal.glow[1] * 0.68 + auraRgb[1] * 0.24,
          basePal.glow[2] * 0.68 + auraRgb[2] * 0.24,
        ];
      }

      const amt = prefersReduced ? 1 : Math.min(1, dt * 3.8);
      lerpVec3(currentBase, basePal.base, amt);
      lerpVec3(currentMid, basePal.mid, amt);
      lerpVec3(currentGlow, targetGlow, amt);
      lerpVec3(currentAccent, targetAccent, amt);
      currentIntensity += (basePal.intensity - currentIntensity) * amt;
      currentDim += ((s.detailOpen ? 0.86 : 1.0) - currentDim) * amt;

      s.ptrX += (s.targetPtrX - s.ptrX) * Math.min(1, dt * 4.2);
      s.ptrY += (s.targetPtrY - s.ptrY) * Math.min(1, dt * 4.2);

      program.uniforms.uTime.value = elapsed;
      program.uniforms.uPointer.value = [s.ptrX, s.ptrY];
      program.uniforms.uBase.value = currentBase;
      program.uniforms.uMid.value = currentMid;
      program.uniforms.uGlow.value = currentGlow;
      program.uniforms.uAccent.value = currentAccent;
      program.uniforms.uIntensity.value = currentIntensity;
      program.uniforms.uDim.value = currentDim;

      renderer.render({ scene: mesh });

      if (!prefersReduced) {
        rafId = window.requestAnimationFrame(renderFrame);
      } else {
        rafId = 0;
      }
    };

    const onVisibilityChange = () => {
      pageVisible = !document.hidden;
      if (pageVisible) {
        lastTime = performance.now();
        if (!prefersReduced && rafId === 0) {
          rafId = window.requestAnimationFrame(renderFrame);
        } else if (prefersReduced) {
          renderFrame(lastTime);
        }
      } else if (rafId !== 0) {
        window.cancelAnimationFrame(rafId);
        rafId = 0;
      }
    };
    document.addEventListener('visibilitychange', onVisibilityChange);

    renderOnceRef.current = () => {
      if (prefersReduced) renderFrame(performance.now());
    };

    rafId = window.requestAnimationFrame(renderFrame);

    return () => {
      renderOnceRef.current = null;
      document.removeEventListener('visibilitychange', onVisibilityChange);
      if (rafId !== 0) window.cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
      window.removeEventListener('pointermove', onPointerMove);
      if (gl.canvas.parentNode === container) {
        container.removeChild(gl.canvas);
      }
      gl.getExtension('WEBGL_lose_context')?.loseContext();
    };
  }, []);

  // Re-render once on view/aura changes when reduced-motion disables continuous RAF
  return (
    <div
      ref={containerRef}
      className={`fluid-shader-bg fluid-shader-bg--${view}${fallback ? ' is-fallback' : ''}`}
      style={auraColor ? ({ ['--shader-aura' as string]: auraColor } as React.CSSProperties) : undefined}
      aria-hidden="true"
    />
  );
}
