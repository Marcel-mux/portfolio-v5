import { useEffect, useRef } from 'react';
import { gsap } from '../lib/gsap';

interface ToastProps {
  message: string | null;
  tone?: 'dark' | 'light';
}

/**
 * Minimalist brutalist monochrome clipboard/status toast.
 * Zero rounded corners, 1px hairline border, sharp slide reveal.
 */
export function Toast({ message, tone = 'dark' }: ToastProps) {
  const ref = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      gsap.set(el, { xPercent: -50, autoAlpha: message ? 1 : 0, y: 0 });
      return;
    }

    gsap.killTweensOf(el);
    if (message) {
      gsap.fromTo(
        el,
        { xPercent: -50, autoAlpha: 0, y: 12 },
        { xPercent: -50, autoAlpha: 1, y: 0, duration: 0.34, ease: 'expo.out' }
      );
    } else {
      gsap.to(el, { xPercent: -50, autoAlpha: 0, y: 8, duration: 0.24, ease: 'power2.in' });
    }
  }, [message]);

  return (
    <div
      ref={ref}
      className={`hud-toast${tone === 'light' ? ' is-light' : ''}`}
      role="status"
      aria-live="polite"
      aria-atomic="true"
    >
      <span className="hud-toast__dot" aria-hidden="true" />
      <span>{message ?? ''}</span>
    </div>
  );
}
