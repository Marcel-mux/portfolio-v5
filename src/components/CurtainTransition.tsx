import { useEffect, useRef } from 'react';
import { gsap } from '../lib/gsap';
import type { ViewKey } from '../data/portfolio';

export type TransitionMode = 'shutter' | 'curtain';

interface CurtainTransitionProps {
  triggerId: number;
  targetView: ViewKey;
  mode: TransitionMode;
  onMidpoint: () => void;
  onPhaseChange: (phase: 'idle' | 'exiting' | 'covered' | 'entering') => void;
}

const CURTAIN_COLORS: Record<ViewKey, string> = {
  about: 'var(--curtain-about)',     // #4a2c11 warm umber
  contact: 'var(--curtain-contact)', // #222328 slate charcoal
  work: 'var(--curtain-work)',       // #06080e deep obsidian
};

/**
 * Single-border GSAP transition engine:
 * 1) Shutter ('shutter', WORK/DETAIL <-> ABOUT/CONTACT):
 *    Fades cleanly to #000 -> draws a razor-sharp 1px center line -> blooms open via clipPath
 *    (keeping exact 1px horizontal borders crisp on every frame) -> reveals destination.
 * 2) Curtain ('curtain', ABOUT <-> CONTACT):
 *    Full-viewport thematic curtain sweeps upward (scaleY 0->1 -> swap -> 1->0).
 */
export function CurtainTransition({
  triggerId,
  targetView,
  mode,
  onMidpoint,
  onPhaseChange,
}: CurtainTransitionProps) {
  const wrapRef = useRef<HTMLDivElement | null>(null);
  const curtainRef = useRef<HTMLDivElement | null>(null);
  const shutterRef = useRef<HTMLDivElement | null>(null);
  const shutterLineRef = useRef<HTMLDivElement | null>(null);
  const shutterBoxRef = useRef<HTMLDivElement | null>(null);

  const midRef = useRef(onMidpoint);
  const phaseRef = useRef(onPhaseChange);
  const targetRef = useRef(targetView);
  const modeRef = useRef(mode);

  midRef.current = onMidpoint;
  phaseRef.current = onPhaseChange;
  targetRef.current = targetView;
  modeRef.current = mode;

  useEffect(() => {
    if (triggerId === 0) return;

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (prefersReduced) {
      midRef.current();
      phaseRef.current('idle');
      return;
    }

    const wrap = wrapRef.current;
    const curtain = curtainRef.current;
    const shutter = shutterRef.current;
    const shutterLine = shutterLineRef.current;
    const shutterBox = shutterBoxRef.current;
    if (!wrap || !curtain || !shutter || !shutterLine || !shutterBox) {
      midRef.current();
      phaseRef.current('idle');
      return;
    }

    const dest = targetRef.current;
    const activeMode = modeRef.current;

    gsap.killTweensOf([wrap, curtain, shutter, shutterLine, shutterBox]);

    const tl = gsap.timeline({
      onComplete: () => {
        gsap.set([wrap, shutter], { autoAlpha: 0 });
        phaseRef.current('idle');
      },
    });

    phaseRef.current('exiting');

    if (activeMode === 'shutter') {
      tl.set(shutter, { autoAlpha: 0 })
        .set(shutterLine, {
          scaleX: 0,
          opacity: 1,
          transformOrigin: 'center center',
        })
        .set(shutterBox, {
          clipPath: 'inset(50% 0% 50% 0%)',
          opacity: 0,
          borderColor: 'rgba(255, 255, 255, 0.48)',
        })
        .to(shutter, { autoAlpha: 1, duration: 0.22, ease: 'power2.inOut' })
        .add(() => {
          phaseRef.current('covered');
          midRef.current();
        })
        .to(shutterLine, { scaleX: 1, duration: 0.24, ease: 'expo.inOut' })
        .set(shutterLine, { opacity: 0 })
        .set(shutterBox, { opacity: 1 })
        .to(shutterBox, {
          clipPath: 'inset(0% 0% 0% 0%)',
          duration: 0.36,
          ease: 'expo.inOut',
        })
        .add(() => phaseRef.current('entering'), '-=0.12')
        .to(shutter, { autoAlpha: 0, duration: 0.22, ease: 'power2.out' });
    } else {
      tl.set(wrap, { autoAlpha: 1 })
        .set(curtain, {
          backgroundColor: CURTAIN_COLORS[dest],
          scaleY: 0,
          opacity: 1,
          transformOrigin: 'bottom center',
        })
        .to(curtain, {
          scaleY: 1,
          duration: 0.38,
          ease: 'expo.inOut',
        })
        .add(() => {
          phaseRef.current('covered');
          midRef.current();
        })
        .to({}, { duration: 0.04 })
        .set(curtain, { transformOrigin: 'top center' })
        .to(curtain, {
          scaleY: 0,
          duration: 0.42,
          ease: 'expo.inOut',
        })
        .add(() => phaseRef.current('entering'), '<0.12');
    }

    return () => {
      tl.kill();
    };
  }, [triggerId]);

  return (
    <>
      <div ref={wrapRef} className="curtain-shell" aria-hidden="true">
        <div ref={curtainRef} className="curtain-slab" />
      </div>
      <div ref={shutterRef} className="shutter-shell" aria-hidden="true">
        <div ref={shutterLineRef} className="shutter-line" />
        <div ref={shutterBoxRef} className="shutter-box" />
      </div>
    </>
  );
}
