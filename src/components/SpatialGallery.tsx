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
  /** True right as the shutter aperture begins parting so optical zoom-settle runs visibly */
  entering?: boolean;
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
  entering = false,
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

  // Optical aperture zoom-settle synced right as shutter blades part open into 3D Work space
  useEffect(() => {
    if (!entering || mode !== 'interactive') return;
    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const stageEl = containerRef.current?.querySelector('.spatial-stage');
    if (prefersReduced || !stageEl) return;

    const tween = gsap.fromTo(
      stageEl,
      { scale: 1.07 },
      { scale: 1, duration: 0.72, ease: 'expo.out', clearProps: 'transform' }
    );
    return () => {
      tween.kill();
    };
  }, [entering, mode]);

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
    const lastSide = new Array<string>(SPATIAL_SLOTS.length).fill('');
    const lastHover = new Int8Array(SPATIAL_SLOTS.length).fill(-1);
    const candidates: Array<{ i: number; score: number; projectIndex: number }> = [];
    const activeSet = new Set<number>();
    const usedProjects = new Set<number>();
    let lastFocusedIdx = -1;
    let rafId = 0;
    let lastTime = performance.now();
    const startTime = lastTime;
    let lastMobileScale = -1;

    const tick = (now: number) => {
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) * 0.001));
      lastTime = now;
      const t = prefersReduced ? 0 : (now - startTime) * 0.00045;

      const c = cam.current;
      const m = modeRef.current;
      const vw = window.innerWidth;
      const vh = window.innerHeight;
      const mobileScale = vw < 560 ? 0.68 : vw < 920 ? 0.85 : 1;
      const scaleChanged = mobileScale !== lastMobileScale;
      if (scaleChanged) lastMobileScale = mobileScale;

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
      candidates.length = 0;
      let bestFocusIdx = -1;
      let bestFocusScore = Infinity;

      for (let i = 0; i < SPATIAL_SLOTS.length; i++) {
        const slot = SPATIAL_SLOTS[i];
        const el = tileRefs.current[i];
        const callout = calloutRefs.current[i];
        if (!el) continue;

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

        // Track anchor position & eligibility for the capped 2-3 editorial callouts
        if (callout) {
          const halfW = w * scale * 0.5;
          const halfH = h * scale * 0.5;
          const screenCenterX = vw * 0.5 + sx;
          const screenCenterY = vh * 0.5 + sy;

          const reserveX = vw < 640 ? 156 : 196;
          const horiz = screenCenterX + halfW + reserveX > vw ? 'left' : 'right';
          const vert = screenCenterY + halfH * 0.3 + 52 > vh - 46 ? 'top' : 'bottom';
          const sideKey = `${vert}-${horiz}`;

          const anchorX = horiz === 'right' ? sx + halfW : sx - halfW;
          const anchorY = vert === 'bottom' ? sy + halfH * 0.12 : sy - halfH * 0.12;

          callout.style.transform = `translate3d(${anchorX.toFixed(1)}px, ${anchorY.toFixed(1)}px, 0)`;
          callout.style.zIndex = String(Math.round(2200 - wz * 0.4));

          if (lastSide[i] !== sideKey) {
            lastSide[i] = sideKey;
            callout.dataset.side = sideKey;
          }

          const isHovered = c.hoveredIdx === i ? 1 : 0;
          if (lastHover[i] !== isHovered) {
            lastHover[i] = isHovered;
            callout.dataset.hovered = isHovered ? 'true' : 'false';
            el.dataset.hovered = isHovered ? 'true' : 'false';
          }

          const cardInViewport =
            screenCenterX + halfW > 24 &&
            screenCenterX - halfW < vw - 24 &&
            screenCenterY + halfH > 62 &&
            screenCenterY - halfH < vh - 68;

          if (isClickable && cardInViewport && intro > 0.82 && (wz < 1060 || isHovered)) {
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

      // Select ONLY the top 2–3 distinct projects (plus any hovered card) so screen stays calm & uncluttered
      candidates.sort((a, b) => a.score - b.score);
      activeSet.clear();
      usedProjects.clear();
      for (let k = 0; k < candidates.length && activeSet.size < maxCallouts; k++) {
        const cand = candidates[k];
        if (!usedProjects.has(cand.projectIndex) || cand.i === c.hoveredIdx) {
          activeSet.add(cand.i);
          usedProjects.add(cand.projectIndex);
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

    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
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

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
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
    c.pointerDist = Math.max(c.pointerDist, Math.hypot(e.clientX - c.pointerDownX, e.clientY - c.pointerDownY));
    c.targetX += dx * 1.45;
    c.targetY += dy * 1.45;
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    activePointers.current.delete(e.pointerId);
    if (activePointers.current.size === 0) {
      cam.current.pointerDown = false;
      cam.current.pinchDist = 0;
      setDragging(false);
    }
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
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerCancel={handlePointerUp}
      onPointerLeave={handlePointerUp}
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
                loading={i < 5 ? 'eager' : 'lazy'}
                decoding="async"
                draggable={false}
              />
            </button>
          );
        })}

        {/* Unscaled external leader-line + title box callouts anchored OUTSIDE each clickable work */}
        {showHud &&
          SPATIAL_SLOTS.map((slot, i) => {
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

      {showHud && (
        <div className="work-hud">
          <div className="hud-controls">
            <button
              type="button"
              className="hud-btn"
              aria-label="Zoom out"
              onClick={(e) => handleStepZoom(-260, e)}
              onPointerDown={(e) => e.stopPropagation()}
            >
              - Z
            </button>
            <button
              type="button"
              className="hud-btn"
              aria-label="Zoom in"
              onClick={(e) => handleStepZoom(260, e)}
              onPointerDown={(e) => e.stopPropagation()}
            >
              + Z
            </button>
            <button
              type="button"
              className="hud-btn"
              onClick={handleResetView}
              onPointerDown={(e) => e.stopPropagation()}
            >
              RESET
            </button>
            <button
              type="button"
              className="hud-btn"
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
      )}
    </section>
  );
}
