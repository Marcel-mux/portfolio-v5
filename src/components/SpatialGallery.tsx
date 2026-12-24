import { useEffect, useRef, useState } from 'react';
import { gsap } from '../lib/gsap';
import { PROJECTS, SPATIAL_SLOTS, type ProjectEntry } from '../data/portfolio';

export interface TileOrigin {
  el: HTMLElement | null;
  rect: {
    left: number;
    top: number;
    width: number;
    height: number;
  };
}

interface SpatialGalleryProps {
  onOpenProject: (index: number, origin: TileOrigin | null) => void;
  onHoverAura?: (aura: string) => void;
  onResetToast?: () => void;
  /** interactive = full drag/wheel/tap; ambient = softly drifting cinema-gel behind About/Contact; paused = behind DetailView */
  mode: 'interactive' | 'ambient' | 'paused';
  /** Skip blur transition while hidden behind opaque shutter/curtain to eliminate frame dips */
  instantAmbient?: boolean;
  ready: boolean;
}

const WORLD = {
  spanX: 1650,
  spanY: 1200,
  spanZ: 1500,
  focalLength: 620,
  focusPlaneZ: 460,
};

const DRAG_THRESHOLD_PX = 6;
const IDLE_Z_SPEED = 18;

function wrapCoord(val: number, span: number): number {
  const half = span * 0.5;
  return ((((val + half) % span) + span) % span) - half;
}

function wrapZ(val: number, span: number): number {
  return ((val % span) + span) % span;
}

export function SpatialGallery({
  onOpenProject,
  onHoverAura,
  onResetToast,
  mode,
  instantAmbient = false,
  ready,
}: SpatialGalleryProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const tileRefs = useRef<Array<HTMLElement | null>>([]);
  const calloutRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const [dragging, setDragging] = useState(false);

  const cam = useRef({
    x: 0,
    y: 0,
    z: 0,
    targetX: 0,
    targetY: 0,
    targetZ: 0,
    introProgress: 0,
    pointerDown: false,
    pointerDownX: 0,
    pointerDownY: 0,
    pointerDist: 0,
    lastX: 0,
    lastY: 0,
    pinchDist: 0,
    hoveringTile: false,
    hoveredIdx: -1,
  });

  const activePointers = useRef<Map<number, { x: number; y: number }>>(new Map());
  const modeRef = useRef(mode);
  modeRef.current = mode;

  // Clear stuck hover/drag state whenever leaving interactive gallery mode
  useEffect(() => {
    if (mode !== 'interactive') {
      const c = cam.current;
      c.hoveredIdx = -1;
      c.hoveringTile = false;
      c.pointerDown = false;
      c.pinchDist = 0;
      activePointers.current.clear();
      setDragging(false);
    }
  }, [mode]);

  // Reveal cloud after boot veil clears
  useEffect(() => {
    if (!ready) return;
    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) {
      cam.current.introProgress = 1;
      return;
    }
    const obj = { p: cam.current.introProgress };
    const tween = gsap.to(obj, {
      p: 1,
      duration: 1.05,
      ease: 'power4.out',
      onUpdate: () => {
        cam.current.introProgress = obj.p;
      },
    });
    return () => {
      tween.kill();
    };
  }, [ready]);

  // 60fps infinite XYZ wrapping + unscaled screen-space external leader-line callouts
  useEffect(() => {
    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const lastBlur = new Float32Array(SPATIAL_SLOTS.length).fill(-1);
    const lastClickable = new Int8Array(SPATIAL_SLOTS.length).fill(-1);
    const lastCalloutVisible = new Int8Array(SPATIAL_SLOTS.length).fill(-1);
    const lastCalloutEl = new Array<HTMLButtonElement | null>(SPATIAL_SLOTS.length).fill(null);
    const lastSide = new Array<string>(SPATIAL_SLOTS.length).fill('');
    const lastHover = new Int8Array(SPATIAL_SLOTS.length).fill(-1);
    const slotCenterX = new Float32Array(SPATIAL_SLOTS.length);
    const slotCenterY = new Float32Array(SPATIAL_SLOTS.length);
    const slotHalfW = new Float32Array(SPATIAL_SLOTS.length);
    const slotHalfH = new Float32Array(SPATIAL_SLOTS.length);
    const slotSx = new Float32Array(SPATIAL_SLOTS.length);
    const slotSy = new Float32Array(SPATIAL_SLOTS.length);
    const candidates: Array<{ i: number; score: number; projectIndex: number }> = [];
    const placedBoxes: Array<{ l: number; t: number; r: number; b: number }> = [];
    const activeSet = new Set<number>();
    const usedProjects = new Set<number>();
    let lastFocusedIdx = -1;
    let lastMode: SpatialGalleryProps['mode'] | '' = '';
    let rafId = 0;
    let lastTime = performance.now();
    const startTime = lastTime;
    let lastMobileScale = -1;
    let pageVisible = !document.hidden;

    const SIDES = ['bottom-right', 'bottom-left', 'top-right', 'top-left'] as const;

    const getCalloutBox = (
      side: (typeof SIDES)[number],
      cx: number,
      cy: number,
      hw: number,
      hh: number,
      labelW: number,
      labelH: number,
      stemW: number,
      stemH: number
    ) => {
      const horizRight = side.endsWith('right');
      const vertBottom = side.startsWith('bottom');
      const ax = horizRight ? cx + hw : cx - hw;
      const ay = vertBottom ? cy + hh * 0.12 : cy - hh * 0.12;
      const l = horizRight ? ax + stemW - 4 : ax - stemW - labelW;
      const r = horizRight ? ax + stemW + labelW : ax - stemW + 4;
      const t = vertBottom ? ay + stemH - labelH : ay - stemH - labelH;
      const b = vertBottom ? ay + stemH + 2 : ay - stemH + 2;
      return { l, t, r, b };
    };

    const tick = (now: number) => {
      if (!pageVisible) {
        rafId = 0;
        return;
      }
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) * 0.001));
      lastTime = now;
      const t = prefersReduced ? 0 : (now - startTime) * 0.00045;

      const c = cam.current;
      const m = modeRef.current;
      const vw = window.innerWidth;
      const vh = window.innerHeight;
      const mobileScale = vw < 560 ? 0.68 : vw < 920 ? 0.85 : 1;
      const scaleChanged = mobileScale !== lastMobileScale;
      const modeChanged = m !== lastMode;
      if (scaleChanged) lastMobileScale = mobileScale;
      if (modeChanged) lastMode = m;

      // Skip DOM churn when covered by DetailView and camera is already settled
      const camSettled =
        Math.abs(c.targetX - c.x) < 0.05 &&
        Math.abs(c.targetY - c.y) < 0.05 &&
        Math.abs(c.targetZ - c.z) < 0.05;
      if (m === 'paused' && !scaleChanged && !modeChanged && camSettled && c.introProgress >= 1) {
        rafId = window.requestAnimationFrame(tick);
        return;
      }

      if (!prefersReduced && !c.pointerDown && m !== 'paused' && c.introProgress >= 1) {
        if (m === 'interactive' && !c.hoveringTile) {
          c.targetZ += IDLE_Z_SPEED * dt;
        } else if (m === 'ambient') {
          c.targetZ += IDLE_Z_SPEED * 0.8 * dt;
        }
      }

      const lerp = prefersReduced ? 1 : 1 - Math.exp(-5.4 * dt);
      c.x += (c.targetX - c.x) * lerp;
      c.y += (c.targetY - c.y) * lerp;
      c.z += (c.targetZ - c.z) * lerp;

      const intro = c.introProgress;
      const spanX = WORLD.spanX * mobileScale;
      const spanY = WORLD.spanY * mobileScale;
      const maxCallouts = vw < 640 ? 2 : 3;
      const isNarrow = vw < 640;
      const stemW = isNarrow ? 18 : 28;
      const stemH = isNarrow ? 26 : 40;
      const labelW = isNarrow ? 132 : 196;
      const labelH = isNarrow ? 44 : 54;
      const safeTop = isNarrow ? 64 : 74;
      const safeBottom = vh - (vw < 500 ? 78 : 96);
      const safeLeft = isNarrow ? 10 : 14;
      const safeRight = vw - (isNarrow ? 10 : 14);
      candidates.length = 0;
      let bestFocusIdx = -1;
      let bestFocusScore = Infinity;

      for (let i = 0; i < SPATIAL_SLOTS.length; i++) {
        const slot = SPATIAL_SLOTS[i];
        const el = tileRefs.current[i];
        const callout = calloutRefs.current[i];
        if (!el) continue;

        if (callout && lastCalloutEl[i] !== callout) {
          lastCalloutEl[i] = callout;
          lastCalloutVisible[i] = -1;
          lastSide[i] = '';
          lastHover[i] = -1;
        }

        const w = Math.round(slot.width * mobileScale);
        const h = Math.round(w / slot.aspect);
        if (scaleChanged) {
          el.style.width = `${w}px`;
          el.style.height = `${h}px`;
        }

        const driftPhase = i * 0.9;
        const wx = wrapCoord(slot.x * mobileScale + c.x + Math.sin(t + driftPhase) * 14, spanX);
        const wy = wrapCoord(slot.y * mobileScale + c.y + Math.cos(t * 0.8 + driftPhase) * 10, spanY);
        const wz = wrapZ(slot.z - c.z, WORLD.spanZ) + 60; // [60 .. 1560]

        const scale = WORLD.focalLength / wz;
        // Stiff rapid scatter from dead center (0, 0) into each card's exact 3D Work position
        const staggerOffset = (i / SPATIAL_SLOTS.length) * 0.24;
        const localP = intro >= 1 ? 1 : Math.max(0, Math.min(1, (intro - staggerOffset) / 0.76));
        const scatter = 1 - Math.pow(1 - localP, 4); // crisp quartic out

        const targetSx = wx * scale;
        const targetSy = wy * scale;
        const sx = targetSx * scatter;
        const sy = targetSy * scatter;
        const renderScale = 0.72 + (scale - 0.72) * scatter;

        // Depth-of-Field blur (matching INFINITI demo formula)
        const distFromFocus = Math.abs(wz - WORLD.focusPlaneZ);
        let blurPx = 0;
        if (wz < 260) {
          blurPx = Math.min(16, (260 - wz) * 0.082);
        } else if (distFromFocus > 260) {
          blurPx = Math.min(9.5, (distFromFocus - 260) * 0.011);
        }
        blurPx *= scatter; // start crisp right as posters launch out from center
        const quantBlur = Math.round(blurPx * 2) / 2;

        // Near/far opacity fade
        let opacity = 1;
        if (wz < 150) {
          opacity = Math.max(0, (wz - 60) / 90);
        } else if (wz > 1220) {
          opacity = Math.max(0, (1560 - wz) / 340);
        }
        opacity = intro <= 0.001 ? 0 : opacity * Math.min(1, localP * 2.4);

        const isClickable = m === 'interactive' && opacity > 0.35 && wz > 170 && localP > 0.85;
        const clickableFlag = isClickable ? 1 : 0;

        el.style.transform = `translate3d(${(sx - w * 0.5).toFixed(1)}px, ${(sy - h * 0.5).toFixed(1)}px, 0) scale(${renderScale.toFixed(4)})`;
        el.style.opacity = opacity.toFixed(3);
        el.style.zIndex = String(Math.round(2000 - wz));
        el.style.pointerEvents = isClickable ? 'auto' : 'none';

        if (lastClickable[i] !== clickableFlag) {
          lastClickable[i] = clickableFlag;
          el.dataset.clickable = isClickable ? 'true' : 'false';
        }

        if (Math.abs(quantBlur - lastBlur[i]) >= 0.45) {
          lastBlur[i] = quantBlur;
          el.style.filter = quantBlur > 0.4 ? `blur(${quantBlur.toFixed(1)}px)` : 'none';
        }

        // Cache screen metrics for smart collision-free callout orientation
        const halfW = w * renderScale * 0.5;
        const halfH = h * renderScale * 0.5;
        const screenCenterX = vw * 0.5 + sx;
        const screenCenterY = vh * 0.5 + sy;
        slotSx[i] = sx;
        slotSy[i] = sy;
        slotHalfW[i] = halfW;
        slotHalfH[i] = halfH;
        slotCenterX[i] = screenCenterX;
        slotCenterY[i] = screenCenterY;

        if (callout) {
          callout.style.zIndex = String(Math.round(2200 - wz * 0.4));

          const isHovered = m === 'interactive' && c.hoveredIdx === i ? 1 : 0;
          if (lastHover[i] !== isHovered) {
            lastHover[i] = isHovered;
            callout.dataset.hovered = isHovered ? 'true' : 'false';
            el.dataset.hovered = isHovered ? 'true' : 'false';
          }

          const cardInViewport =
            screenCenterX + halfW > 20 &&
            screenCenterX - halfW < vw - 20 &&
            screenCenterY + halfH > 58 &&
            screenCenterY - halfH < vh - 64;

          if (
            m === 'interactive' &&
            (isClickable || isHovered) &&
            cardInViewport &&
            intro > 0.82 &&
            (wz < 1060 || isHovered)
          ) {
            const stickiness = lastCalloutVisible[i] === 1 ? -130 : 0;
            const score = isHovered ? -10000 : distFromFocus + Math.hypot(sx, sy) * 0.42 + stickiness;
            candidates.push({ i, score, projectIndex: slot.projectIndex });
          }
        }

        if (isClickable && Math.abs(sx) < vw * 0.44 && Math.abs(sy) < vh * 0.42) {
          const score = distFromFocus + Math.hypot(sx, sy) * 0.38;
          if (score < bestFocusScore) {
            bestFocusScore = score;
            bestFocusIdx = i;
          }
        }
      }

      // Select top 2–3 distinct projects (plus hovered/focused) and place each callout without colliding
      candidates.sort((a, b) => a.score - b.score);
      activeSet.clear();
      usedProjects.clear();
      placedBoxes.length = 0;

      for (let k = 0; k < candidates.length && activeSet.size < maxCallouts; k++) {
        const cand = candidates[k];
        const i = cand.i;
        if (usedProjects.has(cand.projectIndex) && i !== c.hoveredIdx) continue;

        const cx = slotCenterX[i];
        const cy = slotCenterY[i];
        const hw = slotHalfW[i];
        const hh = slotHalfH[i];

        // Choose best quadrant avoiding viewport edges, nav, HUD, and already-placed callouts
        let bestSide: (typeof SIDES)[number] = 'bottom-right';
        let bestPenalty = Infinity;
        let bestBox = getCalloutBox('bottom-right', cx, cy, hw, hh, labelW, labelH, stemW, stemH);

        for (const side of SIDES) {
          const box = getCalloutBox(side, cx, cy, hw, hh, labelW, labelH, stemW, stemH);
          let penalty = 0;
          // Sticky preference reduces rapid flipping when card passes near center
          if (lastSide[i] === side) penalty -= 80;
          // Hard preference against clipping outside viewport / nav / HUD
          if (box.l < safeLeft) penalty += 5000 + (safeLeft - box.l) * 80;
          if (box.r > safeRight) penalty += 5000 + (box.r - safeRight) * 80;
          if (box.t < safeTop) penalty += 5000 + (safeTop - box.t) * 80;
          if (box.b > safeBottom) penalty += 5000 + (box.b - safeBottom) * 80;
          for (const other of placedBoxes) {
            const ox = Math.max(0, Math.min(box.r, other.r) - Math.max(box.l, other.l) + 12);
            const oy = Math.max(0, Math.min(box.b, other.b) - Math.max(box.t, other.t) + 10);
            if (ox > 0 && oy > 0) penalty += 3000 + ox * oy * 1.4;
          }
          // Penalize overlapping the foreground card sitting under a different slot
          for (let j = 0; j < SPATIAL_SLOTS.length; j++) {
            if (j === i) continue;
            const oEl = tileRefs.current[j];
            if (!oEl || oEl.dataset.clickable !== 'true') continue;
            const cl = slotCenterX[j] - slotHalfW[j];
            const cr = slotCenterX[j] + slotHalfW[j];
            const ct = slotCenterY[j] - slotHalfH[j];
            const cb = slotCenterY[j] + slotHalfH[j];
            const ox = Math.max(0, Math.min(box.r, cr) - Math.max(box.l, cl));
            const oy = Math.max(0, Math.min(box.b, cb) - Math.max(box.t, ct));
            if (ox > 0 && oy > 0) penalty += ox * oy * 0.04;
          }
          if (penalty < bestPenalty) {
            bestPenalty = penalty;
            bestSide = side;
            bestBox = box;
          }
        }

        // Skip non-hovered candidates if every quadrant clips off-screen or collides with an active callout
        if (i !== c.hoveredIdx && bestPenalty >= 3000) continue;

        activeSet.add(i);
        usedProjects.add(cand.projectIndex);
        placedBoxes.push(bestBox);

        const callout = calloutRefs.current[i];
        if (callout) {
          const horizRight = bestSide.endsWith('right');
          const vertBottom = bestSide.startsWith('bottom');
          const anchorX = horizRight ? slotSx[i] + hw : slotSx[i] - hw;
          const anchorY = vertBottom ? slotSy[i] + hh * 0.12 : slotSy[i] - hh * 0.12;
          callout.style.transform = `translate3d(${anchorX.toFixed(1)}px, ${anchorY.toFixed(1)}px, 0)`;
          if (lastSide[i] !== bestSide) {
            lastSide[i] = bestSide;
            callout.dataset.side = bestSide;
          }
        }
      }

      for (let i = 0; i < SPATIAL_SLOTS.length; i++) {
        const callout = calloutRefs.current[i];
        if (!callout) continue;
        const show = activeSet.has(i);
        const flag = show ? 1 : 0;
        if (lastCalloutVisible[i] !== flag) {
          lastCalloutVisible[i] = flag;
          callout.dataset.visible = show ? 'true' : 'false';
          callout.style.pointerEvents = show ? 'auto' : 'none';
        }
      }

      if (bestFocusIdx !== lastFocusedIdx) {
        if (lastFocusedIdx >= 0) {
          if (tileRefs.current[lastFocusedIdx]) delete tileRefs.current[lastFocusedIdx]!.dataset.focused;
          if (calloutRefs.current[lastFocusedIdx]) delete calloutRefs.current[lastFocusedIdx]!.dataset.focused;
        }
        if (bestFocusIdx >= 0) {
          if (tileRefs.current[bestFocusIdx]) tileRefs.current[bestFocusIdx]!.dataset.focused = 'true';
          if (calloutRefs.current[bestFocusIdx]) calloutRefs.current[bestFocusIdx]!.dataset.focused = 'true';
        }
        lastFocusedIdx = bestFocusIdx;
      }

      rafId = window.requestAnimationFrame(tick);
    };

    const onVisibilityChange = () => {
      pageVisible = !document.hidden;
      if (pageVisible) {
        lastTime = performance.now();
        if (rafId === 0) rafId = window.requestAnimationFrame(tick);
      } else if (rafId !== 0) {
        window.cancelAnimationFrame(rafId);
        rafId = 0;
      }
    };
    document.addEventListener('visibilitychange', onVisibilityChange);

    rafId = window.requestAnimationFrame(tick);
    return () => {
      document.removeEventListener('visibilitychange', onVisibilityChange);
      if (rafId !== 0) window.cancelAnimationFrame(rafId);
    };
  }, []);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const onWheel = (e: WheelEvent) => {
      if (modeRef.current !== 'interactive') return;
      e.preventDefault();
      cam.current.targetZ += e.deltaY * 0.95;
    };
    el.addEventListener('wheel', onWheel, { passive: false });
    return () => el.removeEventListener('wheel', onWheel);
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (modeRef.current !== 'interactive') return;
      const step = 120;
      if (e.key === 'ArrowLeft') cam.current.targetX += step;
      else if (e.key === 'ArrowRight') cam.current.targetX -= step;
      else if (e.key === 'ArrowUp') cam.current.targetY += step;
      else if (e.key === 'ArrowDown') cam.current.targetY -= step;
      else if (e.key === '+' || e.key === '=') cam.current.targetZ += 240;
      else if (e.key === '-') cam.current.targetZ -= 240;
      else if (e.key === '0' || e.key === 'r' || e.key === 'R') {
        cam.current.targetX = 0;
        cam.current.targetY = 0;
        cam.current.targetZ = 0;
        onResetToast?.();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onResetToast]);

  // Track active drags on window so dragging fast past the viewport edge stays buttery without swallowing card clicks
  useEffect(() => {
    const onWinMove = (e: PointerEvent) => {
      const c = cam.current;
      if (modeRef.current !== 'interactive' || !activePointers.current.has(e.pointerId)) return;
      activePointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });

      if (activePointers.current.size === 2) {
        const pts = Array.from(activePointers.current.values());
        const dist = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y);
        if (c.pinchDist > 0) {
          c.targetZ += (dist - c.pinchDist) * 2.5;
        }
        c.pinchDist = dist;
        c.pointerDist = DRAG_THRESHOLD_PX + 10;
        return;
      }

      const dx = e.clientX - c.lastX;
      const dy = e.clientY - c.lastY;
      c.lastX = e.clientX;
      c.lastY = e.clientY;
      c.pointerDist = Math.max(
        c.pointerDist,
        Math.hypot(e.clientX - c.pointerDownX, e.clientY - c.pointerDownY)
      );
      c.targetX += dx * 1.45;
      c.targetY += dy * 1.45;
    };

    const onWinUp = (e: PointerEvent) => {
      if (!activePointers.current.has(e.pointerId)) return;
      activePointers.current.delete(e.pointerId);
      if (activePointers.current.size === 0) {
        cam.current.pointerDown = false;
        cam.current.pinchDist = 0;
        setDragging(false);
      }
    };

    window.addEventListener('pointermove', onWinMove);
    window.addEventListener('pointerup', onWinUp);
    window.addEventListener('pointercancel', onWinUp);
    return () => {
      window.removeEventListener('pointermove', onWinMove);
      window.removeEventListener('pointerup', onWinUp);
      window.removeEventListener('pointercancel', onWinUp);
    };
  }, []);

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (modeRef.current !== 'interactive') return;
    activePointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    const c = cam.current;
    c.pointerDown = true;
    c.pointerDownX = e.clientX;
    c.pointerDownY = e.clientY;
    c.pointerDist = 0;
    c.lastX = e.clientX;
    c.lastY = e.clientY;
    if (activePointers.current.size === 2) {
      const pts = Array.from(activePointers.current.values());
      c.pinchDist = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y);
    }
    setDragging(true);
  };

  const handleStepZoom = (delta: number, e: React.MouseEvent<HTMLButtonElement>) => {
    e.stopPropagation();
    cam.current.targetZ += delta;
  };

  const handleResetView = (e: React.MouseEvent<HTMLButtonElement>) => {
    e.stopPropagation();
    cam.current.targetX = 0;
    cam.current.targetY = 0;
    cam.current.targetZ = 0;
    onResetToast?.();
  };

  const handleOpenFeatured = (e: React.MouseEvent<HTMLButtonElement>) => {
    e.stopPropagation();
    const firstEl = tileRefs.current[0];
    if (firstEl) {
      const r = firstEl.getBoundingClientRect();
      onOpenProject(0, { el: firstEl, rect: { left: r.left, top: r.top, width: r.width, height: r.height } });
    } else {
      onOpenProject(0, null);
    }
  };

  const openIfTap = (projectIndex: number, sourceEl: HTMLElement | null) => {
    if (modeRef.current !== 'interactive') return;
    if (cam.current.pointerDist >= DRAG_THRESHOLD_PX) {
      cam.current.pointerDist = 0;
      return;
    }
    if (sourceEl) {
      const r = sourceEl.getBoundingClientRect();
      onOpenProject(projectIndex, {
        el: sourceEl,
        rect: { left: r.left, top: r.top, width: r.width, height: r.height },
      });
    } else {
      onOpenProject(projectIndex, null);
    }
  };

  const setHoveredSlot = (slotIdx: number, project: ProjectEntry | null) => {
    cam.current.hoveredIdx = slotIdx;
    cam.current.hoveringTile = slotIdx >= 0;
    if (project) onHoverAura?.(project.aura);
  };

  const showHud = mode === 'interactive';
  const isAmbient = mode === 'ambient';
  const isPaused = mode === 'paused';

  return (
    <section
      ref={containerRef}
      className={`spatial-view${dragging ? ' is-dragging' : ''}${isAmbient ? ' is-ambient-bg' : ''}${isPaused ? ' is-paused' : ''}${instantAmbient ? ' is-instant-blur' : ''}`}
      aria-label="3D Spatial Portfolio Gallery"
      aria-hidden={isAmbient ? true : undefined}
      onPointerDown={handlePointerDown}
    >
      <h1 className="spatial-sr-only">
        MARCEL — Selected Systems, AI Infrastructure, and Web Works
      </h1>

      <div className="spatial-stage">
        {SPATIAL_SLOTS.map((slot, i) => {
          const project: ProjectEntry = PROJECTS[slot.projectIndex];
          return (
            <button
              key={slot.id}
              ref={(el) => {
                tileRefs.current[i] = el;
              }}
              type="button"
              data-flip-id={`project-${project.slug}`}
              className="spatial-card"
              style={{
                width: `${slot.width}px`,
                height: `${Math.round(slot.width / slot.aspect)}px`,
              }}
              tabIndex={showHud && i < 8 ? 0 : -1}
              aria-label={`Open project ${project.index} ${project.fullTitle}`}
              onClick={(e) => openIfTap(slot.projectIndex, e.currentTarget)}
              onMouseEnter={() => setHoveredSlot(i, project)}
              onMouseLeave={() => setHoveredSlot(-1, null)}
              onFocus={() => setHoveredSlot(i, project)}
              onBlur={() => setHoveredSlot(-1, null)}
            >
              <img
                src={project.poster}
                alt={project.posterAlt}
                loading="eager"
                decoding="async"
                draggable={false}
              />
            </button>
          );
        })}

        {/* Keep callouts mounted so cached visibility state never desyncs across view switches */}
        {SPATIAL_SLOTS.map((slot, i) => {
          const project: ProjectEntry = PROJECTS[slot.projectIndex];
          return (
            <button
              key={`c-${slot.id}`}
              ref={(el) => {
                calloutRefs.current[i] = el;
              }}
              type="button"
              className="spatial-callout"
              data-visible="false"
              data-side="bottom-right"
              tabIndex={-1}
              aria-hidden="true"
              onPointerDown={(e) => e.stopPropagation()}
              onClick={() => {
                cam.current.pointerDist = 0;
                openIfTap(slot.projectIndex, tileRefs.current[i]);
              }}
              onMouseEnter={() => setHoveredSlot(i, project)}
              onMouseLeave={() => setHoveredSlot(-1, null)}
            >
              <span className="callout__dot" />
              <svg className="callout__stem-svg" viewBox="0 0 28 40" fill="none" preserveAspectRatio="none">
                <line
                  className="callout__stem"
                  x1="0"
                  y1="0"
                  x2="28"
                  y2="40"
                  pathLength="1"
                />
              </svg>
              <span className="callout__body">
                <span className="callout__text-clip">
                  <span className="callout__title has-fringe-hover">{project.displayTitle}</span>
                </span>
                <span className="callout__text-clip">
                  <span className="callout__sub">
                    {project.index} · {project.category} <span className="callout__arrow">↗</span>
                  </span>
                </span>
                <span className="callout__baseline" />
              </span>
            </button>
          );
        })}
      </div>

      <div className={`work-hud${showHud ? '' : ' is-hidden'}`} aria-hidden={!showHud || undefined}>
        <div className="hud-controls">
          <button
            type="button"
            className="hud-btn"
            aria-label="Zoom out"
            tabIndex={showHud ? 0 : -1}
            onClick={(e) => handleStepZoom(-260, e)}
            onPointerDown={(e) => e.stopPropagation()}
          >
            - Z
          </button>
          <button
            type="button"
            className="hud-btn"
            aria-label="Zoom in"
            tabIndex={showHud ? 0 : -1}
            onClick={(e) => handleStepZoom(260, e)}
            onPointerDown={(e) => e.stopPropagation()}
          >
            + Z
          </button>
          <button
            type="button"
            className="hud-btn"
            tabIndex={showHud ? 0 : -1}
            onClick={handleResetView}
            onPointerDown={(e) => e.stopPropagation()}
          >
            RESET
          </button>
          <button
            type="button"
            className="hud-btn"
            tabIndex={showHud ? 0 : -1}
            onClick={handleOpenFeatured}
            onPointerDown={(e) => e.stopPropagation()}
          >
            OPEN 01
          </button>
        </div>

        <div className="hud-instructions" aria-hidden="true">
          <div className="hud-legend">
            <span className="hud-legend-icon" />
            <span>LABELED = CLICK</span>
          </div>
          <div>DRAG TO MOVE</div>
          <div>SCROLL TO ZOOM</div>
        </div>
      </div>
    </section>
  );
}
