import { useEffect, useRef } from 'react';
import { ArrowDown, ArrowDownRight, Download } from 'lucide-react';
import { SITE_META } from '../data/portfolio';
import { prefersReducedMotion } from '../lib/motion';
import { LocalTime, Socials } from './Brand';

function Portrait() {
  return (
    <div className="art">
      <div className="sun-depth">
        <div className="sun-float">
          <img className="sun" src="/assets/ink.webp" width="1200" height="1200" alt="" />
        </div>
      </div>
      <div className="portrait-depth">
        <img
          className="portrait"
          src="/assets/marcel.webp"
          width="976"
          height="1130"
          fetchPriority="high"
          alt={SITE_META.fullName}
        />
      </div>
      <div className="signature-depth">
        <svg
          className="signature"
          viewBox="0 0 350 178"
          fill="none"
          stroke="currentColor"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <g strokeWidth="4">
            <path
              pathLength="1"
              d="M12 142C42 87 67 51 103 19Q115 9 107 28L57 131C84 91 121 51 149 33Q162 25 153 45C100 146 112 172 140 140"
            />
            <path
              pathLength="1"
              d="M173 100C171 90 149 105 144 120Q141 134 172 103Q161 130 187 106L201 91L186 119Q205 87 219 91M240 94C249 79 215 96 215 111C216 127 276 72 256 87C242 98 238 121 281 87C337 43 301 36 273 90Q251 129 326 88"
            />
          </g>
          <path pathLength="1" strokeWidth="3" d="M43 166Q152 128 342 113Q210 131 153 150" />
        </svg>
      </div>
    </div>
  );
}

export function Hero() {
  const heroRef = useRef<HTMLElement>(null);

  useEffect(() => {
    const el = heroRef.current;
    if (!el || prefersReducedMotion()) return;
    if (!window.matchMedia('(pointer: fine)').matches) return;

    let tx = 0;
    let ty = 0;
    let cx = 0;
    let cy = 0;
    let raf = 0;

    const tick = () => {
      cx += (tx - cx) * 0.085;
      cy += (ty - cy) * 0.085;
      el.style.setProperty('--px', cx.toFixed(4));
      el.style.setProperty('--py', cy.toFixed(4));
      if (Math.abs(tx - cx) > 0.002 || Math.abs(ty - cy) > 0.002) {
        raf = requestAnimationFrame(tick);
      } else {
        raf = 0;
      }
    };

    const queue = () => {
      if (!raf) raf = requestAnimationFrame(tick);
    };

    const onMove = (e: PointerEvent) => {
      const rect = el.getBoundingClientRect();
      tx = ((e.clientX - rect.left) / Math.max(1, rect.width) - 0.5) * 2;
      ty = ((e.clientY - rect.top) / Math.max(1, rect.height) - 0.5) * 2;
      queue();
    };

    const onLeave = () => {
      tx = 0;
      ty = 0;
      queue();
    };

    el.addEventListener('pointermove', onMove, { passive: true });
    el.addEventListener('pointerleave', onLeave, { passive: true });
    return () => {
      if (raf) cancelAnimationFrame(raf);
      el.removeEventListener('pointermove', onMove);
      el.removeEventListener('pointerleave', onLeave);
    };
  }, []);

  return (
    <section className="hero" id="home" ref={heroRef} aria-labelledby="name">
      <div className="hero-glow" aria-hidden="true" />
      <div className="page hero-inner">
        <Portrait />
        <div className="intro">
          <p className="eyebrow mono">Independent developer &amp; sysadmin</p>
          <h1 id="name">
            <span className="mask-line">
              <span className="hero-word">Marcelino</span>
            </span>{' '}
            <span className="mask-line">
              <span className="hero-word hero-word--2">
                Turangan<i className="hero-dot">.</i>
              </span>
            </span>
          </h1>
          <p className="summary">
            I build self-hosted AI systems, autonomous agents, and fast web experiences.
          </p>
          <div className="actions">
            <a className="pill primary" href="#work">
              View work <ArrowDownRight size={20} />
            </a>
            <a className="text-link" href={SITE_META.cvUrl} download>
              Download CV <Download size={17} />
            </a>
          </div>
        </div>
        <div className="hero-foot">
          <LocalTime pulse />
          <a className="scroll mono" href="#work">
            <ArrowDown size={15} className="scroll-arrow" /> Scroll to explore
          </a>
          <Socials />
        </div>
      </div>
    </section>
  );
}
