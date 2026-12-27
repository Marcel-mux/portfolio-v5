import { useEffect, useRef, useState } from 'react';
import { Minus, Pause, Play, Plus, RotateCcw, X } from 'lucide-react';
import { PROJECTS, SPATIAL_SLOTS } from '../data/portfolio';
import '../styles/spatial.css';

interface GalleryProps {
  openProject: (index: number) => void;
  close: () => void;
  paused: boolean;
}

const wrap = (n: number, size: number) => ((n % size) + size) % size;
const origin = { x: 0, y: 0, z: 0 };

export function SpatialGallery({ openProject, close, paused }: GalleryProps) {
  const stage = useRef<HTMLDivElement>(null);
  const tiles = useRef<(HTMLButtonElement | null)[]>([]);
  const camera = useRef({ ...origin });
  const target = useRef({ ...origin });
  const pointers = useRef(new Map<number, { x: number; y: number }>());
  const distance = useRef(0);
  const hovering = useRef(false);
  const [drift, setDrift] = useState(() => !matchMedia('(prefers-reduced-motion: reduce)').matches);

  function reset() {
    target.current = { ...origin };
  }

  useEffect(() => {
    if (paused) return;
    const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const container = stage.current!;
    let dirty = true;
    const resize = new ResizeObserver(() => {
      dirty = true;
    });
    resize.observe(container);
    const cam = camera.current;
    let last = performance.now();
    let raf = 0;

    function tick(now: number) {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      const goal = target.current;
      if (drift && !pointers.current.size && !hovering.current) goal.z += 18 * dt;
      raf = requestAnimationFrame(tick);
      const settled = Math.hypot(goal.x - cam.x, goal.y - cam.y, goal.z - cam.z) < 0.02;
      if (!dirty && settled) return;
      dirty = false;
      const lerp = reduced ? 1 : 1 - Math.exp(-6 * dt);
      cam.x += (goal.x - cam.x) * lerp;
      cam.y += (goal.y - cam.y) * lerp;
      cam.z += (goal.z - cam.z) * lerp;

      const width = container.clientWidth;
      const height = container.clientHeight;
      const portrait = height > width;
      const zoom = portrait
        ? Math.max(0.52, Math.min(height / 1060, width / 650, 1.2))
        : Math.max(0.53, Math.min(width / 1220, height / 790, 1.4));
      SPATIAL_SLOTS.forEach((slot, i) => {
        const tile = tiles.current[i];
        if (!tile) return;
        // Wrap the camera in a repeating volume and project onto the viewport.
        const depth = wrap(slot.z - cam.z, 1500) + 60;
        const scale = (620 / depth) * zoom;
        const x =
          (portrait ? wrap(slot.y + cam.x + 600, 1200) - 600 : wrap(slot.x + cam.x + 825, 1650) - 825) *
          scale;
        const y =
          (portrait ? wrap(slot.x + cam.y + 825, 1650) - 825 : wrap(slot.y + cam.y + 600, 1200) - 600) *
          scale;
        const fade = Math.max(0, Math.min(1, (depth - 100) / 180, (1560 - depth) / 460));
        const visible = Math.abs(x) < width / 2 && Math.abs(y) < height / 2;
        const blur = Math.min(6, Math.max(0, Math.round((depth - 850) / 100)));
        tile.style.transform = `translate(-50%, -50%) translate3d(${x}px,${y}px,0) scale(${scale})`;
        tile.style.zIndex = String(1600 - Math.round(depth));
        tile.style.filter = blur ? `blur(${blur}px)` : '';
        tile.style.opacity = String(fade);
        tile.style.setProperty('--label-scale', String(1 / Math.max(0.55, scale)));
        tile.style.setProperty('--label-opacity', String(Math.max(0, Math.min(1, (scale - 0.4) * 8))));
        tile.style.pointerEvents = fade > 0.3 ? 'auto' : 'none';
        tile.tabIndex = visible && fade > 0.65 ? 0 : -1;
      });
    }
    function keydown(e: KeyboardEvent) {
      const goal = target.current;
      if (e.key === 'ArrowLeft') goal.x += 120;
      else if (e.key === 'ArrowRight') goal.x -= 120;
      else if (e.key === 'ArrowUp') goal.y += 120;
      else if (e.key === 'ArrowDown') goal.y -= 120;
      else if (e.key === '+' || e.key === '=') goal.z += 220;
      else if (e.key === '-') goal.z -= 220;
      else if (['0', 'r', 'R'].includes(e.key)) reset();
      else return;
      e.preventDefault();
    }
    raf = requestAnimationFrame(tick);
    window.addEventListener('keydown', keydown);
    return () => {
      resize.disconnect();
      cancelAnimationFrame(raf);
      window.removeEventListener('keydown', keydown);
    };
  }, [paused, drift]);

  function move(e: React.PointerEvent) {
    const pressed = pointers.current;
    const prev = pressed.get(e.pointerId);
    if (!prev) return;
    const dx = e.clientX - prev.x;
    const dy = e.clientY - prev.y;
    distance.current += Math.hypot(dx, dy);
    const other = [...pressed.values()].find((point) => point !== prev);
    if (other) {
      const gap = Math.hypot(prev.x - other.x, prev.y - other.y);
      target.current.z += (Math.hypot(e.clientX - other.x, e.clientY - other.y) - gap) * 2.5;
    } else {
      target.current.x += dx * 1.4;
      target.current.y += dy * 1.4;
    }
    pressed.set(e.pointerId, { x: e.clientX, y: e.clientY });
  }

  return (
    <div className="gallery">
      <div className="case-top">
        <button className="text-link" onClick={close}>
          <X size={19} /> Close
        </button>
        <span className="mono gallery-badge">
          <i className="live-dot" aria-hidden="true" /> 3D gallery
        </span>
      </div>
      <div
        ref={stage}
        className="spatial-stage"
        onWheel={(e) => {
          target.current.z += e.deltaY;
        }}
        onPointerDown={(e) => {
          distance.current = pointers.current.size ? 10 : 0;
          pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
          (e.target as Element).setPointerCapture(e.pointerId);
        }}
        onLostPointerCapture={(e) => pointers.current.delete(e.pointerId)}
        onPointerMove={move}
      >
        {SPATIAL_SLOTS.map((slot, i) => {
          const project = PROJECTS[slot.projectIndex];
          return (
            <button
              className="spatial-card"
              key={slot.id}
              ref={(el) => {
                tiles.current[i] = el;
              }}
              style={{ width: slot.width, aspectRatio: String(slot.aspect) }}
              onPointerEnter={() => {
                hovering.current = true;
              }}
              onPointerLeave={() => {
                hovering.current = false;
              }}
              onFocus={() => {
                hovering.current = true;
              }}
              onBlur={() => {
                hovering.current = false;
              }}
              onClick={(e) => {
                if (!e.detail || distance.current < 6) openProject(slot.projectIndex);
              }}
            >
              <img draggable="false" src={project.poster} alt="" />
              <span>{project.fullTitle} ↗</span>
            </button>
          );
        })}
      </div>
      <div className="gallery-controls">
        <span className="mono">Drag to move · Scroll or pinch to zoom</span>
        <button
          className="circle"
          aria-label={drift ? 'Pause motion' : 'Start motion'}
          onClick={() => setDrift(!drift)}
        >
          {drift ? <Pause /> : <Play />}
        </button>
        <button
          className="circle"
          aria-label="Zoom out"
          onClick={() => {
            target.current.z -= 220;
          }}
        >
          <Minus />
        </button>
        <button
          className="circle"
          aria-label="Zoom in"
          onClick={() => {
            target.current.z += 220;
          }}
        >
          <Plus />
        </button>
        <button className="circle" aria-label="Reset camera" onClick={reset}>
          <RotateCcw />
        </button>
      </div>
    </div>
  );
}
