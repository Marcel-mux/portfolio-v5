import { useEffect, useRef, useState } from 'react';
import { SplitText, gsap } from '../lib/gsap';
import { SITE_META } from '../data/portfolio';

interface AboutViewProps {
  exiting: boolean;
  enterReady: boolean;
}

export function AboutView({ exiting, enterReady }: AboutViewProps) {
  const shellRef = useRef<HTMLDivElement | null>(null);
  const wordmarkRef = useRef<HTMLHeadingElement | null>(null);
  const bioRef = useRef<HTMLParagraphElement | null>(null);
  const splitsRef = useRef<SplitText[]>([]);
  const targetsRef = useRef<{
    words: Element[];
    bio: Element[];
    lists: Element[];
    portrait: Element | null;
  }>({ words: [], bio: [], lists: [], portrait: null });
  const didRevealRef = useRef(false);
  const [fringeActive, setFringeActive] = useState(false);

  // Split text once fonts are ready and hold cleanly inside masks until transition opens
  useEffect(() => {
    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const shell = shellRef.current;
    if (!shell || prefersReduced) return;

    let cancelled = false;
    const init = () => {
      if (cancelled || !shell.isConnected) return;
      const splits: SplitText[] = [];

      const words = wordmarkRef.current
        ? (() => {
            const s = SplitText.create(wordmarkRef.current, { type: 'chars', mask: 'chars', aria: 'auto' });
            splits.push(s);
            return s.chars;
          })()
        : [];

      const bio = bioRef.current
        ? (() => {
            const s = SplitText.create(bioRef.current, { type: 'lines', mask: 'lines', aria: 'auto' });
            splits.push(s);
            return s.lines;
          })()
        : [];

      const listNodes = shell.querySelectorAll('.meta-label, .meta-list li');
      const lists =
        listNodes.length > 0
          ? (() => {
              const s = SplitText.create(listNodes, { type: 'lines', mask: 'lines', aria: 'auto' });
              splits.push(s);
              return s.lines;
            })()
          : [];

      const portrait = shell.querySelector('.about-figure');

      splitsRef.current = splits;
      targetsRef.current = { words, bio, lists, portrait };

      if (!didRevealRef.current) {
        gsap.set([...words, ...bio, ...lists], { yPercent: 112 });
        if (portrait) gsap.set(portrait, { clipPath: 'inset(100% 0% 0% 0%)' });
      }
    };

    if (document.fonts && document.fonts.status !== 'loaded') {
      document.fonts.ready.then(init);
    } else {
      init();
    }

    return () => {
      cancelled = true;
      splitsRef.current.forEach((s) => s.revert());
      splitsRef.current = [];
    };
  }, []);

  // Trigger masked reveals right as the shutter/curtain uncovers this view
  useEffect(() => {
    if (!enterReady || didRevealRef.current) return;
    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) {
      didRevealRef.current = true;
      return;
    }

    let cancelled = false;
    let tl: gsap.core.Timeline | null = null;
    let fringeTimer: gsap.core.Tween | null = null;

    const play = () => {
      if (cancelled || didRevealRef.current) return;
      const { words, bio, lists, portrait } = targetsRef.current;
      if (words.length === 0 && bio.length === 0 && lists.length === 0) return;

      didRevealRef.current = true;
      tl = gsap.timeline();

      if (portrait) {
        tl.to(portrait, { clipPath: 'inset(0% 0% 0% 0%)', duration: 0.72, ease: 'expo.out' }, 0.14);
      }

      if (shellRef.current) {
        tl.fromTo(
          shellRef.current,
          { scale: 1.032, y: 14 },
          { scale: 1, y: 0, duration: 0.68, ease: 'expo.out', clearProps: 'transform' },
          0
        );
      }

      if (words.length > 0) {
        tl.add(() => {
          fringeTimer?.kill();
          setFringeActive(true);
          fringeTimer = gsap.delayedCall(0.66, () => setFringeActive(false));
        }, 0.02);
        tl.to(words, { yPercent: 0, duration: 0.66, stagger: 0.026, ease: 'expo.out' }, 0.02);
      }

      if (bio.length > 0) {
        tl.to(bio, { yPercent: 0, duration: 0.64, stagger: 0.048, ease: 'expo.out' }, 0.10);
      }

      if (lists.length > 0) {
        tl.to(lists, { yPercent: 0, duration: 0.56, stagger: 0.028, ease: 'expo.out' }, 0.16);
      }
    };

    if (document.fonts && document.fonts.status !== 'loaded') {
      document.fonts.ready.then(() => window.requestAnimationFrame(play));
    } else {
      window.requestAnimationFrame(play);
    }

    return () => {
      cancelled = true;
      tl?.kill();
      fringeTimer?.kill();
      setFringeActive(false);
    };
  }, [enterReady]);

  useEffect(() => {
    if (!exiting || !shellRef.current) return;
    const nodes = shellRef.current.querySelectorAll('.display-title, .about-copy, .about-figure, .meta-label, .meta-list li');
    const tween = gsap.to(nodes, { y: -8, opacity: 0, duration: 0.22, stagger: 0.01, ease: 'power2.in' });
    return () => {
      tween.kill();
    };
  }, [exiting]);

  return (
    <section className="modal-panel modal-panel--about" aria-label="About Marcelino M. Turangan">
      <div ref={shellRef} className="wireframe-shell">
        <div className="about-head">
          <h1
            ref={wordmarkRef}
            className={`display-title has-fringe${fringeActive ? ' is-fringed' : ''}`}
          >
            {SITE_META.name}
          </h1>
          <p ref={bioRef} className="about-copy">
            {SITE_META.bio}
          </p>
        </div>

        <div className="about-footer">
          <figure className="about-figure">
            <div className="about-figure__frame">
              <img
                src={SITE_META.portrait}
                alt={`Portrait of ${SITE_META.fullName}`}
              />
            </div>
            <figcaption className="about-figure__cap">
              <span>FIG. 01</span>
              <span>{SITE_META.location}</span>
            </figcaption>
          </figure>

          <div className="meta-grid">
            <div className="meta-row">
              <h2 className="meta-label">SERVICES</h2>
              <ul className="meta-list">
                {SITE_META.services.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            </div>
            <div className="meta-row">
              <h2 className="meta-label">SYSTEMS</h2>
              <ul className="meta-list">
                {SITE_META.systems.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
