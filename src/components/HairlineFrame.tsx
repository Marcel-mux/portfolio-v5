import { useEffect, useRef } from 'react';
import { gsap } from '../lib/gsap';

interface HairlineFrameProps {
  tone: 'dark' | 'light';
  viewKey?: string;
}

/**
 * Minimal hairline pulse layer: keeps the #000 void completely uncluttered
 * (no floating edge micro-boxes) while flashing a subtle horizontal scanline on view switch.
 */
export function HairlineFrame({ tone, viewKey = 'work' }: HairlineFrameProps) {
  const rootRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    const line = root.querySelector('.hl-scanline');
    if (line) {
      gsap.fromTo(
        line,
        { scaleX: 0, opacity: 0.48 },
        { scaleX: 1, opacity: 0, duration: 0.72, ease: 'expo.out' }
      );
    }
  }, [viewKey]);

  return (
    <div
      ref={rootRef}
      className={`hairline-layer${tone === 'light' ? ' is-light' : ''}`}
      aria-hidden="true"
    >
      <span className="hl-scanline" />
    </div>
  );
}
