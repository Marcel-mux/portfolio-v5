import { useEffect, useRef } from 'react';
import { gsap } from '../lib/gsap';
import type { ViewKey } from '../data/portfolio';

export type TransitionMode = 'shutter' | 'curtain';

interface CurtainTransitionProps {
  triggerId: number;
  targetView: ViewKey;
  mode: TransitionMode;
  flashTrigger?: number;
  onMidpoint: () => void;
  onPhaseChange: (phase: 'idle' | 'exiting' | 'covered' | 'entering') => void;
  onInvertFlash: (active: boolean) => void;
}

const CURTAIN_COLORS: Record<ViewKey, string> = {
  about: 'var(--curtain-about)',     // #4a2c11 warm umber (exact HTML demo)
  contact: 'var(--curtain-contact)', // #222328 slate charcoal
  work: 'var(--curtain-work)',       // #06080e deep obsidian
};

/**
 * Single-border, fluid GSAP Transition Engine (no competing double-boxes):
 * 1) Shutter ('shutter', WORK/DETAIL <-> ABOUT/CONTACT):
 *    ONE wireframe box smoothly closes vertically into a 1px center line -> swaps behind #000 ->
 *    smoothly blooms open into the destination window overlapping the veil fade.
 * 2) Curtain ('curtain', ABOUT <-> CONTACT):
 *    ONE full-viewport thematic curtain sweeps smoothly upward (scaleY 0->1 -> swap -> 1->0).
 */
export function CurtainTransition({
  triggerId,
  targetView,
  mode,
  flashTrigger = 0,
  onMidpoint,
  onPhaseChange,
  onInvertFlash,
}: CurtainTransitionProps) {
  const wrapRef = useRef<HTMLDivElement | null>(null);
  const curtainRef = useRef<HTMLDivElement | null>(null);
  const shutterRef = useRef<HTMLDivElement | null>(null);
  const shutterLineRef = useRef<HTMLDivElement | null>(null);
  const shutterBoxRef = useRef<HTMLDivElement | null>(null);
  const flashRef = useRef<HTMLDivElement | null>(null);

  const midRef = useRef(onMidpoint);
  const phaseRef = useRef(onPhaseChange);
  const invRef = useRef(onInvertFlash);
  const targetRef = useRef(targetView);
  const modeRef = useRef(mode);

  midRef.current = onMidpoint;
  phaseRef.current = onPhaseChange;
  invRef.current = onInvertFlash;
  targetRef.current = targetView;
  modeRef.current = mode;

  // Crisp subtle difference-flash pulse (used on project switch)
  useEffect(() => {
    if (flashTrigger === 0) return;
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const flash = flashRef.current;
    if (prefersReduced || !flash) return;

    gsap.killTweensOf(flash);
    invRef.current(false);
    const tl = gsap.timeline({
      onComplete: () => {
        gsap.set(flash, { autoAlpha: 0 });
      },
    });
    tl.to(flash, { autoAlpha: 0.68, duration: 0.05, ease: 'power2.out' })
      .to(flash, { autoAlpha: 0, duration: 0.16, ease: 'power2.in' });

    return () => {
      tl.kill();
    };
  }, [flashTrigger]);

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
    const flash = flashRef.current;
    if (!wrap || !curtain || !shutter || !shutterLine || !shutterBox || !flash) {
      midRef.current();
      phaseRef.current('idle');
      return;
    }

    const dest = targetRef.current;
    const activeMode = modeRef.current;

    gsap.killTweensOf([wrap, curtain, shutter, shutterLine, shutterBox, flash]);
    invRef.current(false);

    const tl = gsap.timeline({
      onComplete: () => {
        gsap.set([wrap, shutter, flash], { autoAlpha: 0 });
        phaseRef.current('idle');
      },
    });

    phaseRef.current('exiting');

    if (activeMode === 'shutter') {
      const targetBorder = 'rgba(255, 255, 255, 0.48)';

      tl.set(shutter, { autoAlpha: 0 })
        .set(shutterLine, {
          scaleX: 0,
          opacity: 1,
          transformOrigin: 'center center',
        })
        .set(shutterBox, {
          scaleY: 0.002,
          scaleX: 1,
          opacity: 0,
          borderColor: targetBorder,
          transformOrigin: 'center center',
        })
        // 1) Smooth fade to #000 (no collapsing close-box effect)
        .to(shutter, { autoAlpha: 1, duration: 0.24, ease: 'power2.inOut' })
        // 2) Swap cleanly behind opaque #000
        .add(() => {
          phaseRef.current('covered');
          midRef.current();
        })
        // 3) Distinct open window: 1px white horizontal line draws from center -> expands full wireframe box
        .to(shutterLine, { scaleX: 1, duration: 0.28, ease: 'expo.inOut' })
        .set(shutterLine, { opacity: 0 })
        .set(shutterBox, { opacity: 1 })
        .to(shutterBox, { scaleY: 1, duration: 0.42, ease: 'expo.inOut' })
        // 4) Reveal target window right after box locks open so the effect reads clearly
        .add(() => phaseRef.current('entering'), '-=0.14')
        .to(shutter, { autoAlpha: 0, duration: 0.26, ease: 'power2.out' });
    } else {
      // Pure smooth full-viewport curtain wipe (ABOUT <-> CONTACT)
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
          ease: 'power3.inOut',
        })
        .add(() => {
          phaseRef.current('covered');
          midRef.current();
        })
        .to({}, { duration: 0.04 })
        .set(curtain, { transformOrigin: 'top center' })
        .to(curtain, {
          scaleY: 0,
          duration: 0.44,
          ease: 'power3.inOut',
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
      <div ref={flashRef} className="grain-invert-flash" aria-hidden="true">
        <div className="grain-invert-flash__cloud" />
      </div>
    </>
  );
}
