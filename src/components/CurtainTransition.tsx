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
  about: 'var(--curtain-about)',     // #1a1b1f smoked graphite
  contact: 'var(--curtain-contact)', // #222328 slate charcoal
  work: 'var(--curtain-work)',       // #06080e deep obsidian
};

const VIEW_LABELS: Record<ViewKey, { code: string; name: string }> = {
  work: { code: '01', name: 'WORK' },
  about: { code: '02', name: 'ABOUT' },
  contact: { code: '03', name: 'CONTACT' },
};

/**
 * Tactile Mechanical Aperture & Layered Curtain Transition Engine:
 * 1) Shutter ('shutter', WORK/DETAIL <-> ABOUT/CONTACT):
 *    Two solid matte-black shutter blades with crisp 1px inner rails snap smoothly shut
 *    around a center seam, ignite a razor hairline + masked destination index, then part
 *    open vertically (yPercent 0 -> ±100%) to reveal the LIVE destination window widening
 *    directly inside the aperture with zero empty-black fade delay and zero border warping.
 * 2) Curtain ('curtain', ABOUT <-> CONTACT):
 *    A trailing depth shadow + thematic slate slab with a crisp 1px leading edge rail and
 *    masked destination label sweeps upward, swaps behind cover, then lifts cleanly away
 *    right as the incoming view's SplitText cascade begins.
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
  const trailRef = useRef<HTMLDivElement | null>(null);
  const curtainRef = useRef<HTMLDivElement | null>(null);
  const curtainEdgeRef = useRef<HTMLDivElement | null>(null);
  const curtainLabelRef = useRef<HTMLSpanElement | null>(null);

  const shutterRef = useRef<HTMLDivElement | null>(null);
  const bladeTopRef = useRef<HTMLDivElement | null>(null);
  const bladeBottomRef = useRef<HTMLDivElement | null>(null);
  const railTopRef = useRef<HTMLDivElement | null>(null);
  const railBottomRef = useRef<HTMLDivElement | null>(null);
  const seamRef = useRef<HTMLDivElement | null>(null);
  const ticksRef = useRef<HTMLDivElement | null>(null);
  const shutterLabelRef = useRef<HTMLSpanElement | null>(null);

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
    const trail = trailRef.current;
    const curtain = curtainRef.current;
    const curtainEdge = curtainEdgeRef.current;
    const curtainLabel = curtainLabelRef.current;
    const shutter = shutterRef.current;
    const bladeTop = bladeTopRef.current;
    const bladeBottom = bladeBottomRef.current;
    const railTop = railTopRef.current;
    const railBottom = railBottomRef.current;
    const seam = seamRef.current;
    const ticks = ticksRef.current;
    const shutterLabel = shutterLabelRef.current;
    const flash = flashRef.current;

    if (
      !wrap || !trail || !curtain || !curtainEdge || !curtainLabel ||
      !shutter || !bladeTop || !bladeBottom || !railTop || !railBottom ||
      !seam || !ticks || !shutterLabel || !flash
    ) {
      midRef.current();
      phaseRef.current('idle');
      return;
    }

    const dest = targetRef.current;
    const activeMode = modeRef.current;
    const allNodes = [
      wrap, trail, curtain, curtainEdge, curtainLabel,
      shutter, bladeTop, bladeBottom, railTop, railBottom,
      seam, ticks, shutterLabel, flash,
    ];

    gsap.killTweensOf(allNodes);
    invRef.current(false);

    const tl = gsap.timeline({
      onComplete: () => {
        gsap.set([wrap, shutter, flash], { autoAlpha: 0 });
        gsap.set([bladeTop, bladeBottom, railTop, railBottom, seam, ticks, shutterLabel, trail, curtain, curtainEdge, curtainLabel], {
          clearProps: 'transform,opacity',
        });
        phaseRef.current('idle');
      },
    });

    phaseRef.current('exiting');

    if (activeMode === 'shutter') {
      // Split-Blade Mechanical Aperture Shutter:
      // 1) Blades snap shut cleanly from top & bottom edges -> meet at 50% center seam
      // 2) View swaps safely while covered; bright 1px seam ignites + destination label rises
      // 3) Blades part vertically WITH crisp 1px rails riding their inner edges so the
      //    LIVE destination window opens smoothly inside the widening slit!
      tl.set(shutter, { autoAlpha: 1 })
        .set(bladeTop, { yPercent: -100 })
        .set(bladeBottom, { yPercent: 100 })
        .set([railTop, railBottom], { opacity: 0.72, scaleX: 1 })
        .set(seam, { scaleX: 0, opacity: 0, transformOrigin: 'center center' })
        .set(shutterLabel, { yPercent: 115, opacity: 0 })
        .set(ticks, { opacity: 0, scale: 0.96 })

        // Close blades cleanly inward
        .to(bladeTop, { yPercent: 0, duration: 0.24, ease: 'expo.inOut' }, 0)
        .to(bladeBottom, { yPercent: 0, duration: 0.24, ease: 'expo.inOut' }, 0)

        // Swap route right when viewport is 100% sealed
        .add(() => {
          phaseRef.current('covered');
          midRef.current();
        })

        // Center seam ignites + destination label indexes briefly inside mask
        .set(seam, { opacity: 1 })
        .to(seam, { scaleX: 1, duration: 0.16, ease: 'expo.out' })
        .to(shutterLabel, { yPercent: 0, opacity: 1, duration: 0.18, ease: 'expo.out' }, '<0.02')
        .to({}, { duration: 0.06 })

        // Clear seam/label smoothly and PART the blades to expose the live target window
        .to(shutterLabel, { yPercent: -115, opacity: 0, duration: 0.14, ease: 'power3.in' })
        .set(seam, { opacity: 0 }, '>-0.04')
        .set([railTop, railBottom], { opacity: 0.94 }, '<')
        .to(ticks, { opacity: 0.78, scale: 1, duration: 0.22, ease: 'expo.out' }, '<')

        // Fire 'entering' RIGHT as the aperture slit starts opening so SplitText + optical zoom
        // run visibly through the widening blades (zero hidden animation behind black!)
        .add(() => phaseRef.current('entering'), '<')
        .to(bladeTop, { yPercent: -100, duration: 0.48, ease: 'expo.inOut' }, '<')
        .to(bladeBottom, { yPercent: 100, duration: 0.48, ease: 'expo.inOut' }, '<')
        .to([railTop, railBottom], { opacity: 0.18, duration: 0.40, ease: 'power2.out' }, '<0.12')
        .to(ticks, { opacity: 0, scale: 1.02, duration: 0.24, ease: 'power2.out' }, '-=0.20');
    } else {
      // Layered Editorial Curtain Wipe (ABOUT <-> CONTACT) — 100% GPU transform-driven
      const vh = window.innerHeight;
      tl.set(wrap, { autoAlpha: 1 })
        .set(trail, { scaleY: 0, opacity: 1, transformOrigin: 'bottom center' })
        .set(curtain, {
          backgroundColor: CURTAIN_COLORS[dest],
          scaleY: 0,
          opacity: 1,
          transformOrigin: 'bottom center',
        })
        .set(curtainEdge, { y: vh, opacity: 0.88 })
        .set(curtainLabel, { yPercent: 118, opacity: 0 })

        // Depth trail leads subtly, solid thematic slab catches up cleanly
        .to(trail, { scaleY: 1, duration: 0.30, ease: 'expo.inOut' }, 0)
        .to(curtain, { scaleY: 1, duration: 0.32, ease: 'expo.inOut' }, 0.04)
        .to(curtainEdge, { y: 0, duration: 0.32, ease: 'expo.inOut' }, 0.04)

        .add(() => {
          phaseRef.current('covered');
          midRef.current();
        })

        // Brief crisp masked index flash
        .to(curtainLabel, { yPercent: 0, opacity: 1, duration: 0.18, ease: 'expo.out' })
        .to({}, { duration: 0.06 })
        .to(curtainLabel, { yPercent: -118, opacity: 0, duration: 0.14, ease: 'power3.in' })

        // Lift curtain away upward while bottom hairline edge cleanly slices open the incoming window
        .set([trail, curtain], { transformOrigin: 'top center' })
        .set(curtainEdge, { y: vh })
        .add(() => phaseRef.current('entering'), '<0.04')
        .to(curtain, { scaleY: 0, duration: 0.44, ease: 'expo.inOut' }, '<')
        .to(trail, { scaleY: 0, duration: 0.48, ease: 'expo.inOut' }, '<0.04')
        .to(curtainEdge, { y: 0, duration: 0.44, ease: 'expo.inOut' }, '<');
    }

    return () => {
      tl.kill();
    };
  }, [triggerId]);

  const label = VIEW_LABELS[targetView];

  return (
    <>
      <div ref={wrapRef} className="curtain-shell" aria-hidden="true">
        <div ref={trailRef} className="curtain-trail" />
        <div ref={curtainRef} className="curtain-slab" />
        <div ref={curtainEdgeRef} className="curtain-edge" />
        <div className="curtain-label-clip">
          <span ref={curtainLabelRef} className="curtain-label">
            {label.code} // {label.name}
          </span>
        </div>
      </div>

      <div ref={shutterRef} className="shutter-shell" aria-hidden="true">
        <div ref={bladeTopRef} className="shutter-blade shutter-blade--top">
          <div ref={railTopRef} className="shutter-blade__edge shutter-blade__edge--bottom" />
        </div>
        <div ref={bladeBottomRef} className="shutter-blade shutter-blade--bottom">
          <div ref={railBottomRef} className="shutter-blade__edge shutter-blade__edge--top" />
        </div>
        <div ref={seamRef} className="shutter-seam" />
        <div className="shutter-label-clip">
          <span ref={shutterLabelRef} className="shutter-label">
            [ {label.name} ]
          </span>
        </div>
        <div ref={ticksRef} className="shutter-ticks">
          <span className="shutter-tick shutter-tick--tl" />
          <span className="shutter-tick shutter-tick--tr" />
          <span className="shutter-tick shutter-tick--bl" />
          <span className="shutter-tick shutter-tick--br" />
        </div>
      </div>

      <div ref={flashRef} className="grain-invert-flash" aria-hidden="true">
        <div className="grain-invert-flash__cloud" />
      </div>
    </>
  );
}
