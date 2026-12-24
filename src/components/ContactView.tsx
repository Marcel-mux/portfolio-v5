import { useEffect, useRef, useState } from 'react';
import { SplitText, gsap } from '../lib/gsap';
import { SITE_META } from '../data/portfolio';

interface ContactViewProps {
  exiting: boolean;
  enterReady: boolean;
  onNotify?: (message: string) => void;
}

function formatWitaClock(date: Date): string {
  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone: SITE_META.timezone,
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).formatToParts(date);
  const hh = parts.find((p) => p.type === 'hour')?.value ?? '00';
  const mm = parts.find((p) => p.type === 'minute')?.value ?? '00';
  return `${hh}${mm} ${SITE_META.tzLabel}`;
}

export function ContactView({ exiting, enterReady, onNotify }: ContactViewProps) {
  const shellRef = useRef<HTMLDivElement | null>(null);
  const wordmarkRef = useRef<HTMLHeadingElement | null>(null);
  const splitsRef = useRef<SplitText[]>([]);
  const targetsRef = useRef<{ words: Element[]; masks: NodeListOf<Element> | Element[] }>({
    words: [],
    masks: [],
  });
  const didRevealRef = useRef(false);
  const [clock, setClock] = useState(() => formatWitaClock(new Date()));
  const [copied, setCopied] = useState(false);
  const [fringeActive, setFringeActive] = useState(false);

  useEffect(() => {
    const id = window.setInterval(() => setClock(formatWitaClock(new Date())), 10000);
    return () => window.clearInterval(id);
  }, []);

  // Split text once fonts are ready and hold cleanly inside masks until transition opens
  useEffect(() => {
    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const shell = shellRef.current;
    if (!shell || prefersReduced) return;

    let cancelled = false;
    const init = () => {
      if (cancelled || !shell.isConnected) return;
      const splits: SplitText[] = [];
      const wordmarkLines = wordmarkRef.current?.querySelectorAll('.contact-title__line');
      const words =
        wordmarkLines && wordmarkLines.length > 0
          ? (() => {
              const s = SplitText.create(wordmarkLines, { type: 'chars', mask: 'chars', aria: 'auto' });
              splits.push(s);
              return s.chars;
            })()
          : [];
      const masks = shell.querySelectorAll('.mask-inner');

      splitsRef.current = splits;
      targetsRef.current = { words, masks };

      if (!didRevealRef.current) {
        gsap.set(words, { yPercent: 112 });
        gsap.set(masks, { yPercent: 112 });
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

  // Play reveal cleanly in sync right as the shutter/curtain opens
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
      const { words, masks } = targetsRef.current;
      if (words.length === 0 && masks.length === 0) return;

      didRevealRef.current = true;
      tl = gsap.timeline();

      if (words.length > 0) {
        tl.add(() => {
          fringeTimer?.kill();
          setFringeActive(true);
          fringeTimer = gsap.delayedCall(0.66, () => setFringeActive(false));
        }, 0.02);
        tl.to(words, { yPercent: 0, duration: 0.66, stagger: 0.022, ease: 'expo.out' }, 0.02);
      }

      if (masks.length > 0) {
        tl.to(masks, { yPercent: 0, duration: 0.60, stagger: 0.042, ease: 'expo.out' }, 0.12);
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
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const nodes = shellRef.current.querySelectorAll('.display-title, .mask-inner');
    const tween = gsap.to(nodes, { y: -8, opacity: 0, duration: 0.22, stagger: 0.01, ease: 'power2.in' });
    return () => {
      tween.kill();
    };
  }, [exiting]);

  const handleCopyEmail = async () => {
    const label = `EMAIL COPIED — ${SITE_META.email.toUpperCase()}`;
    const fallbackCopy = () => {
      const ta = document.createElement('textarea');
      ta.value = SITE_META.email;
      ta.setAttribute('readonly', '');
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      let ok = false;
      try {
        ok = document.execCommand('copy');
      } catch {
        ok = false;
      }
      document.body.removeChild(ta);
      if (ok) {
        setCopied(true);
        onNotify?.(label);
        window.setTimeout(() => setCopied(false), 2200);
      } else {
        setCopied(false);
        onNotify?.('COPY UNAVAILABLE — SELECT EMAIL');
      }
    };

    if (navigator.clipboard?.writeText) {
      try {
        await navigator.clipboard.writeText(SITE_META.email);
        setCopied(true);
        onNotify?.(label);
        window.setTimeout(() => setCopied(false), 2200);
        return;
      } catch {
        fallbackCopy();
        return;
      }
    }
    fallbackCopy();
  };

  return (
    <section className="modal-panel modal-panel--contact" aria-label="Contact information">
      <div ref={shellRef} className="wireframe-shell">
        <div className="contact-top-bar">
          <h1
            ref={wordmarkRef}
            className={`display-title has-fringe${fringeActive ? ' is-fringed' : ''}`}
          >
            <span className="contact-title__line">GET IN</span>
            <span className="contact-title__line">TOUCH</span>
          </h1>
          <div className="contact-time-block">
            <span className="mask-clip">
              <span className="mask-inner">{clock}</span>
            </span>
            <span className="mask-clip">
              <span className="mask-inner">{SITE_META.location}</span>
            </span>
          </div>
        </div>

        <div className="contact-links">
          <span className="mask-clip">
            <a
              href={SITE_META.github}
              target="_blank"
              rel="noopener noreferrer"
              className="contact-link-btn mask-inner"
            >
              GITHUB ↗
            </a>
          </span>
          <span className="mask-clip">
            <a
              href={`mailto:${SITE_META.email}`}
              className="contact-link-btn mask-inner"
            >
              EMAIL ↗
            </a>
          </span>
          <span className="mask-clip">
            <a
              href={SITE_META.threads}
              target="_blank"
              rel="noopener noreferrer"
              className="contact-link-btn mask-inner"
            >
              THREADS ↗
            </a>
          </span>
          <span className="mask-clip">
            <a
              href={SITE_META.cvUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="contact-link-btn mask-inner"
            >
              CV PDF ↗
            </a>
          </span>
          <span className="mask-clip">
            <button
              type="button"
              className="contact-link-btn contact-link-btn--muted mask-inner"
              onClick={handleCopyEmail}
            >
              {copied ? 'COPIED ✓' : '[ COPY ]'}
            </button>
          </span>
        </div>

        <div className="contact-footer">
          <span className="mask-clip">
            <span className="mask-inner">{SITE_META.email.toUpperCase()}</span>
          </span>
          <span className="mask-clip">
            <a
              href={SITE_META.github}
              target="_blank"
              rel="noopener noreferrer"
              className="mask-inner contact-footer__link"
            >
              BUILT BY {SITE_META.fullName.toUpperCase()} ↗
            </a>
          </span>
        </div>
      </div>
    </section>
  );
}
