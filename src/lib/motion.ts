import { useEffect, useState } from 'react';

export function prefersReducedMotion(): boolean {
  return typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

export function useScrollMotion() {
  useEffect(() => {
    const root = document.documentElement;
    const reduced = prefersReducedMotion();
    const coarsePointer = window.matchMedia('(pointer: coarse)').matches;
    let raf = 0;

    const update = () => {
      raf = 0;
      const maxScroll = Math.max(1, root.scrollHeight - window.innerHeight);
      const progress = Math.max(0, Math.min(1, window.scrollY / maxScroll));
      root.style.setProperty('--scroll-progress', progress.toFixed(4));

      if (reduced || coarsePointer) {
        root.style.setProperty('--hero-scroll', '0');
        root.style.setProperty('--about-parallax', '0px');
        return;
      }

      const heroEl = document.getElementById('home');
      if (heroEl) {
        const heroHeight = Math.max(1, heroEl.offsetHeight);
        const heroRatio = Math.max(0, Math.min(1, window.scrollY / heroHeight));
        root.style.setProperty('--hero-scroll', heroRatio.toFixed(4));
      }

      const aboutEl = document.getElementById('about');
      if (aboutEl && window.innerWidth > 760) {
        const rect = aboutEl.getBoundingClientRect();
        const centerOffset = (rect.top + rect.height / 2 - window.innerHeight / 2) / window.innerHeight;
        const clamped = Math.max(-1, Math.min(1, centerOffset));
        root.style.setProperty('--about-parallax', `${(clamped * -20).toFixed(1)}px`);
      } else {
        root.style.setProperty('--about-parallax', '0px');
      }
    };

    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(update);
    };

    let resizeObserver: ResizeObserver | null = null;
    if ('ResizeObserver' in window) {
      resizeObserver = new ResizeObserver(onScroll);
      resizeObserver.observe(document.body);
    }

    update();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll, { passive: true });
    return () => {
      if (raf) cancelAnimationFrame(raf);
      resizeObserver?.disconnect();
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
    };
  }, []);
}

export function useRevealObserver(triggerKey: string | boolean | number = '') {
  useEffect(() => {
    const elements = Array.from(document.querySelectorAll<HTMLElement>('[data-reveal]'));
    if (!elements.length) return;

    const pending = new Set<HTMLElement>(elements.filter((el) => el.dataset.revealed !== 'true'));
    if (!pending.size) return;

    const reveal = (el: HTMLElement) => {
      if (el.dataset.revealed === 'true') return;
      el.dataset.revealed = 'true';
      pending.delete(el);
    };

    if (prefersReducedMotion() || !('IntersectionObserver' in window)) {
      pending.forEach(reveal);
      return;
    }

    let observer: IntersectionObserver | null = null;
    let scrollRaf = 0;

    const cleanupScrollSweep = () => {
      window.removeEventListener('scroll', onScrollSweep);
      window.removeEventListener('resize', onScrollSweep);
    };

    const revealVisibleOrPassed = () => {
      scrollRaf = 0;
      const viewBottom = window.innerHeight * 1.05;
      pending.forEach((el) => {
        const rect = el.getBoundingClientRect();
        if (rect.top <= viewBottom) {
          reveal(el);
          observer?.unobserve(el);
        }
      });
      if (!pending.size) {
        observer?.disconnect();
        cleanupScrollSweep();
      }
    };

    const onScrollSweep = () => {
      if (!scrollRaf) scrollRaf = requestAnimationFrame(revealVisibleOrPassed);
    };

    observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting || entry.boundingClientRect.top <= window.innerHeight * 1.05) {
            const target = entry.target as HTMLElement;
            reveal(target);
            observer?.unobserve(target);
          }
        });
        if (!pending.size) {
          observer?.disconnect();
          cleanupScrollSweep();
        }
      },
      { threshold: 0.04, rootMargin: '0px 0px -2% 0px' },
    );

    pending.forEach((el) => observer!.observe(el));

    // Catch deep links, momentum scrolls, or orientation changes where IO can lag on mobile.
    const initialRaf = requestAnimationFrame(revealVisibleOrPassed);
    const onHash = () => window.setTimeout(revealVisibleOrPassed, 60);
    window.addEventListener('scroll', onScrollSweep, { passive: true });
    window.addEventListener('resize', onScrollSweep, { passive: true });
    window.addEventListener('hashchange', onHash);

    return () => {
      cancelAnimationFrame(initialRaf);
      if (scrollRaf) cancelAnimationFrame(scrollRaf);
      observer?.disconnect();
      cleanupScrollSweep();
      window.removeEventListener('hashchange', onHash);
    };
  }, [triggerKey]);
}

export function useHasMounted() {
  const [mounted, setMounted] = useState(false);
  useEffect(() => {
    setMounted(true);
  }, []);
  return mounted;
}
