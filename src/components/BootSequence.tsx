import { useEffect, useRef } from 'react';
import { SplitText, gsap } from '../lib/gsap';

interface BootSequenceProps {
  /** Fired right as the wordmark exits so About reveals cleanly in sync */
  onRevealStart: () => void;
  /** Fired once the boot overlay finishes fading out and unmounts */
  onComplete: () => void;
}

/**
 * Minimal name-only preloader:
 * Displays "MARCELT" dead-center on #000000, reveals with masked chars,
 * holds briefly, slices upward out of its mask, and fades smoothly straight into About.
 */
export function BootSequence({ onRevealStart, onComplete }: BootSequenceProps) {
  const rootRef = useRef<HTMLDivElement | null>(null);
  const titleRef = useRef<HTMLDivElement | null>(null);
  const revealRef = useRef(onRevealStart);
  const doneRef = useRef(onComplete);
  revealRef.current = onRevealStart;
  doneRef.current = onComplete;

  useEffect(() => {
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (prefersReduced) {
      revealRef.current();
      doneRef.current();
      return;
    }

    const root = rootRef.current;
    const titleEl = titleRef.current;
    if (!root || !titleEl) {
      revealRef.current();
      doneRef.current();
      return;
    }

    let cancelled = false;
    let tl: gsap.core.Timeline | null = null;
    let split: SplitText | null = null;

    gsap.set(root, { autoAlpha: 1 });
    gsap.set(titleEl, { autoAlpha: 0 });

    const run = () => {
      if (cancelled || !titleEl.isConnected) return;

      split = SplitText.create(titleEl, { type: 'chars', mask: 'chars', aria: 'auto' });
      const chars = split.chars;

      gsap.set(titleEl, { autoAlpha: 1 });
      gsap.set(chars, { yPercent: 112 });

      tl = gsap.timeline({
        onComplete: () => {
          doneRef.current();
        },
      });

      tl.to(chars, {
        yPercent: 0,
        duration: 0.44,
        stagger: 0.032,
        ease: 'expo.out',
      })
        .to({}, { duration: 0.42 })
        .to(chars, {
          yPercent: -115,
          duration: 0.28,
          stagger: 0.018,
          ease: 'power4.in',
        })
        .add(() => revealRef.current(), '-=0.10')
        .to(
          root,
          {
            autoAlpha: 0,
            duration: 0.42,
            ease: 'power2.out',
          },
          '-=0.04'
        );
    };

    if (document.fonts && document.fonts.status !== 'loaded') {
      document.fonts.ready.then(run);
    } else {
      run();
    }

    return () => {
      cancelled = true;
      tl?.kill();
      split?.revert();
    };
  }, []);

  return (
    <div ref={rootRef} className="boot-veil" aria-hidden="true">
      <div ref={titleRef} className="boot-wordmark">
        MARCELT
      </div>
    </div>
  );
}
