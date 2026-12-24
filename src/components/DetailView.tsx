import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Flip, SplitText, gsap } from '../lib/gsap';
import type { ProjectEntry } from '../data/portfolio';
import type { TileOrigin } from './SpatialGallery';

interface DetailViewProps {
  projects: ProjectEntry[];
  index: number;
  origin: TileOrigin | null;
  exitingView: boolean;
  onChangeIndex: (next: number) => void;
  onClose: () => void;
  onTriggerFlash?: () => void;
}

/**
 * Monumental Fullscreen Lightbox Detail View:
 * - Full-viewport wireframe stage (flex: 1) framing huge uncropped artwork (object-fit: contain)
 * - True GSAP Flip shared-element zoom from the clicked SpatialGallery card into the stage image
 * - Full-viewport 2-way thematic curtain wipe on PREV/NEXT using each project's curtainColor
 * - Adaptive Light/Dark editorial theme (07 SWARM -> #FFFFFF + auto-inverted NavBar/Toast)
 * - GSAP SplitText masked char/line reveals + chromatic fringe pulse on display title
 */
export function DetailView({
  projects,
  index,
  origin,
  exitingView,
  onChangeIndex,
  onClose,
  onTriggerFlash,
}: DetailViewProps) {
  const project = projects[index];
  const overlayRef = useRef<HTMLDivElement | null>(null);
  const stageRef = useRef<HTMLDivElement | null>(null);
  const imageWrapRef = useRef<HTMLDivElement | null>(null);
  const wipeCurtainRef = useRef<HTMLDivElement | null>(null);
  const sheetRef = useRef<HTMLDivElement | null>(null);
  const titleRef = useRef<HTMLHeadingElement | null>(null);
  const indexRef = useRef<HTMLDivElement | null>(null);
  const metaRef = useRef<HTMLDivElement | null>(null);
  const barRef = useRef<HTMLDivElement | null>(null);
  const touchStartX = useRef<number | null>(null);
  const prevIndexRef = useRef<number | null>(null);
  const closingRef = useRef(false);
  const switchingRef = useRef(false);
  const [showDetails, setShowDetails] = useState(false);
  const [fringeActive, setFringeActive] = useState(false);

  // Clean up any mid-flight wipe tween on unmount
  useEffect(() => {
    const curtainEl = wipeCurtainRef.current;
    return () => {
      if (curtainEl) gsap.killTweensOf(curtainEl);
    };
  }, []);

  const wipeToProject = useCallback(
    (nextIdx: number) => {
      if (closingRef.current || switchingRef.current) return;
      const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      const curtain = wipeCurtainRef.current;

      if (prefersReduced || !curtain) {
        onChangeIndex(nextIdx);
        return;
      }

      switchingRef.current = true;
      const nextColor = projects[nextIdx].curtainColor;
      gsap.killTweensOf(curtain);

      const tl = gsap.timeline({
        onComplete: () => {
          switchingRef.current = false;
        },
      });

      tl.set(curtain, {
        backgroundColor: nextColor,
        scaleY: 0,
        opacity: 1,
        transformOrigin: 'bottom center',
      })
        .to(curtain, {
          scaleY: 1,
          duration: 0.36,
          ease: 'expo.inOut',
        })
        .add(() => {
          onTriggerFlash?.();
          onChangeIndex(nextIdx);
        })
        .to({}, { duration: 0.06 })
        .set(curtain, { transformOrigin: 'top center' })
        .to(curtain, {
          scaleY: 0,
          duration: 0.44,
          ease: 'expo.inOut',
        });
    },
    [onChangeIndex, onTriggerFlash, projects]
  );

  const prev = useCallback(() => {
    wipeToProject((index - 1 + projects.length) % projects.length);
  }, [index, projects.length, wipeToProject]);

  const next = useCallback(() => {
    wipeToProject((index + 1) % projects.length);
  }, [index, projects.length, wipeToProject]);

  // GSAP Flip morph + SplitText masked reveal + color fringe pulse
  useLayoutEffect(() => {
    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const overlay = overlayRef.current;
    const imgWrap = imageWrapRef.current;
    const titleEl = titleRef.current;
    const metaEl = metaRef.current;
    const idxEl = indexRef.current;

    if (prefersReduced || !overlay || !imgWrap) return;

    const splits: SplitText[] = [];
    let tl: gsap.core.Timeline | null = null;
    let fringeTimer: gsap.core.Tween | null = null;
    const revealTargets: Element[] = [];

    if (titleEl) {
      const s = SplitText.create(titleEl, { type: 'chars', mask: 'chars', aria: 'auto' });
      splits.push(s);
      revealTargets.push(...s.chars);
    }
    if (metaEl) {
      const s = SplitText.create(metaEl, { type: 'lines', mask: 'lines', aria: 'auto' });
      splits.push(s);
      revealTargets.push(...s.lines);
    }
    if (idxEl) {
      const s = SplitText.create(idxEl, { type: 'chars', mask: 'chars', aria: 'auto' });
      splits.push(s);
      revealTargets.push(...s.chars);
    }

    const triggerFringePulse = () => {
      fringeTimer?.kill();
      setFringeActive(true);
      fringeTimer = gsap.delayedCall(0.68, () => setFringeActive(false));
    };

    const isInitialOpen = prevIndexRef.current === null || prevIndexRef.current === index;
    prevIndexRef.current = index;

    if (isInitialOpen) {
      gsap.set(revealTargets, { yPercent: 112 });
      gsap.set(barRef.current, { y: 12, opacity: 0 });
      gsap.fromTo(overlay, { opacity: 0 }, { opacity: 1, duration: 0.34, ease: 'power2.out' });

      if (origin?.el && document.body.contains(origin.el)) {
        gsap.set(imgWrap, { clearProps: 'transform' });
        Flip.fit(imgWrap, origin.el, { scale: true, absolute: false });
        tl = gsap.timeline();
        tl.to(imgWrap, {
          x: 0,
          y: 0,
          scaleX: 1,
          scaleY: 1,
          duration: 0.68,
          ease: 'expo.inOut',
          clearProps: 'transform',
        })
          .to(barRef.current, { y: 0, opacity: 1, duration: 0.36, ease: 'expo.out' }, '-=0.22')
          .add(triggerFringePulse, '-=0.30')
          .to(
            revealTargets,
            { yPercent: 0, duration: 0.56, stagger: 0.024, ease: 'expo.out' },
            '-=0.30'
          );
      } else {
        tl = gsap.timeline();
        tl.fromTo(
          imgWrap,
          { scale: 0.86, opacity: 0 },
          { scale: 1, opacity: 1, duration: 0.62, ease: 'expo.out' }
        )
          .to(barRef.current, { y: 0, opacity: 1, duration: 0.36, ease: 'expo.out' }, '-=0.28')
          .add(triggerFringePulse, '-=0.28')
          .to(
            revealTargets,
            { yPercent: 0, duration: 0.54, stagger: 0.024, ease: 'expo.out' },
            '-=0.28'
          );
      }
    } else {
      tl = gsap.timeline();
      tl.set(revealTargets, { yPercent: 112 }, 0)
        .fromTo(
          imgWrap,
          { scale: 1.055 },
          { scale: 1, duration: 0.72, ease: 'expo.out', clearProps: 'transform' },
          0.02
        )
        .add(triggerFringePulse, 0.08)
        .to(
          revealTargets,
          { yPercent: 0, duration: 0.56, stagger: 0.022, ease: 'expo.out' },
          0.10
        );
    }

    return () => {
      tl?.kill();
      fringeTimer?.kill();
      setFringeActive(false);
      splits.forEach((s) => s.revert());
    };
  }, [index, origin]);

  useEffect(() => {
    if (!showDetails || !sheetRef.current) return;
    const sheetEl = sheetRef.current;
    sheetEl.scrollIntoView({ behavior: 'smooth', block: 'start' });
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    let cancelled = false;
    let split: SplitText | null = null;
    let tween: gsap.core.Tween | null = null;

    const run = () => {
      if (cancelled || !sheetEl.isConnected) return;
      const paras = sheetEl.querySelectorAll('.detail-brief p');
      if (paras.length === 0) return;
      split = SplitText.create(paras, { type: 'lines', mask: 'lines', aria: 'auto' });
      tween = gsap.fromTo(
        split.lines,
        { yPercent: 110 },
        { yPercent: 0, duration: 0.55, stagger: 0.04, ease: 'expo.out' }
      );
    };

    if (document.fonts && document.fonts.status !== 'loaded') {
      document.fonts.ready.then(run);
    } else {
      run();
    }

    return () => {
      cancelled = true;
      tween?.kill();
      split?.revert();
    };
  }, [showDetails, index]);

  useEffect(() => {
    if (!exitingView) return;
    const targets = [titleRef.current, indexRef.current, metaRef.current].filter(Boolean);
    const tl = gsap.timeline();
    tl.to(targets, { y: -10, opacity: 0, duration: 0.2, ease: 'power2.in' })
      .to(barRef.current, { y: 8, opacity: 0, duration: 0.18, ease: 'power2.in' }, '<');
    return () => {
      tl.kill();
    };
  }, [exitingView]);

  const handleAnimatedClose = useCallback(() => {
    if (closingRef.current) return;
    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced || !overlayRef.current || !imageWrapRef.current) {
      onClose();
      return;
    }
    closingRef.current = true;
    const overlay = overlayRef.current;
    const imgWrap = imageWrapRef.current;
    const targets = [titleRef.current, indexRef.current, metaRef.current].filter(Boolean);

    const tl = gsap.timeline({
      onComplete: () => {
        closingRef.current = false;
        onClose();
      },
    });

    tl.to(targets, { opacity: 0, y: -8, duration: 0.15, ease: 'power2.in' })
      .to(barRef.current, { opacity: 0, duration: 0.14 }, '<');

    if (origin?.el && document.body.contains(origin.el)) {
      const fitVars = Flip.fit(imgWrap, origin.el, {
        scale: true,
        getVars: true,
      }) as gsap.TweenVars;
      tl.to(imgWrap, { ...fitVars, duration: 0.44, ease: 'expo.inOut' })
        .to(overlay, { opacity: 0, duration: 0.34, ease: 'power2.in' }, '<0.08');
    } else {
      tl.to(imgWrap, { scale: 0.86, opacity: 0, duration: 0.32, ease: 'power3.in' }, '-=0.04')
        .to(overlay, { opacity: 0, duration: 0.24, ease: 'power2.in' }, '<');
    }
  }, [onClose, origin]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') handleAnimatedClose();
      else if (e.key === 'ArrowRight') next();
      else if (e.key === 'ArrowLeft') prev();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [handleAnimatedClose, next, prev]);

  const handleTouchStart = (e: React.TouchEvent<HTMLDivElement>) => {
    touchStartX.current = e.touches[0].clientX;
  };

  const handleTouchEnd = (e: React.TouchEvent<HTMLDivElement>) => {
    if (touchStartX.current === null) return;
    const dx = e.changedTouches[0].clientX - touchStartX.current;
    touchStartX.current = null;
    if (Math.abs(dx) > 54) {
      if (dx < 0) next();
      else prev();
    }
  };

  const isLight = project.theme === 'light';

  return (
    <section
      ref={overlayRef}
      id="panel-detail"
      className={`panel-detail${isLight ? ' is-light' : ''}`}
      role="dialog"
      aria-modal="true"
      aria-label={`${project.fullTitle} case study`}
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
    >
      <div ref={stageRef} className="detail-stage">
        <div className="detail-title-overlay">
          <h2
            ref={titleRef}
            key={`title-${project.slug}`}
            className={`display-title detail-display-title has-fringe${fringeActive ? ' is-fringed' : ''}`}
          >
            {project.displayTitle}
          </h2>
        </div>

        <div
          ref={imageWrapRef}
          data-flip-id={`project-${project.slug}`}
          className="detail-image-wrap"
        >
          <img src={project.poster} alt={project.posterAlt} />
        </div>

        <div
          ref={metaRef}
          key={`meta-${project.slug}`}
          className="detail-meta-overlay"
        >
          {project.dateCode}&nbsp;&nbsp;{project.category}
        </div>

        <div
          ref={indexRef}
          key={`idx-${project.slug}`}
          className="detail-number-overlay"
          aria-hidden="true"
        >
          {project.index}
        </div>
      </div>

      <div ref={barRef} className="detail-dock" role="toolbar" aria-label="Case study controls">
        {/* Top razor progress indicator (always visible, shines especially on mobile) */}
        <div className="detail-dock__rail" aria-hidden="true">
          <div
            className="detail-dock__rail-fill"
            style={{ transform: `scaleX(${(index + 1) / projects.length})` }}
          />
        </div>

        <div className="detail-dock__left">
          <button
            type="button"
            className="dock-btn dock-btn--close"
            onClick={handleAnimatedClose}
            aria-label="Close case study"
          >
            <svg className="dock-icon dock-icon--close" viewBox="0 0 14 14" fill="none" aria-hidden="true">
              <path d="M2.5 2.5L11.5 11.5M11.5 2.5L2.5 11.5" stroke="currentColor" strokeWidth="1.4" strokeLinecap="square" />
            </svg>
            <span className="dock-btn__label">CLOSE</span>
            <kbd className="dock-kbd" aria-hidden="true">ESC</kbd>
          </button>

          <button
            type="button"
            className={`dock-btn dock-btn--info${showDetails ? ' is-open' : ''}`}
            aria-expanded={showDetails}
            onClick={() => setShowDetails((v) => !v)}
          >
            <svg className="dock-icon dock-icon--plus" viewBox="0 0 14 14" fill="none" aria-hidden="true">
              <path d="M2 7H12" stroke="currentColor" strokeWidth="1.4" strokeLinecap="square" />
              <path className="dock-icon__vert" d="M7 2V12" stroke="currentColor" strokeWidth="1.4" strokeLinecap="square" />
            </svg>
            <span className="dock-btn__label">{showDetails ? 'HIDE' : 'INFO'}</span>
          </button>
        </div>

        <div className="detail-dock__index" aria-hidden="true">
          <span className="detail-dock__count">
            {project.index}
            <span className="detail-dock__slash">/</span>
            {String(projects.length).padStart(2, '0')}
          </span>
        </div>

        <div className="detail-dock__right">
          <button
            type="button"
            className="dock-btn dock-btn--prev"
            onClick={prev}
            aria-label="Previous project"
          >
            <svg className="dock-icon dock-icon--arrow-prev" viewBox="0 0 16 12" fill="none" aria-hidden="true">
              <path d="M14.5 6H2M6 1.5L1.5 6L6 10.5" stroke="currentColor" strokeWidth="1.35" strokeLinecap="square" />
            </svg>
            <span className="dock-btn__label dock-btn__label--nav">PREV</span>
          </button>

          <button
            type="button"
            className="dock-btn dock-btn--next"
            onClick={next}
            aria-label="Next project"
          >
            <span className="dock-btn__label dock-btn__label--nav">NEXT</span>
            <svg className="dock-icon dock-icon--arrow-next" viewBox="0 0 16 12" fill="none" aria-hidden="true">
              <path d="M1.5 6H14M10 1.5L14.5 6L10 10.5" stroke="currentColor" strokeWidth="1.35" strokeLinecap="square" />
            </svg>
          </button>
        </div>
      </div>

      {showDetails && (
        <div ref={sheetRef} className="detail-sheet">
          <div className="detail-sheet__head">
            <div>
              <h3 className="detail-sheet__title">{project.fullTitle}</h3>
              <div className="detail-sheet__sub">
                {project.client} · {project.year} · {project.role}
              </div>
            </div>
            <div className="detail-stats">
              {project.stats.map((s) => (
                <div key={s.label}>
                  <div className="detail-stat__val">{s.value}</div>
                  <div className="detail-stat__lbl">{s.label}</div>
                </div>
              ))}
            </div>
          </div>

          <div className="detail-brief">
            <p>{project.summary}</p>
            {project.brief.map((para) => (
              <p key={para}>{para}</p>
            ))}
          </div>

          <div className="detail-stack" aria-label="Tech stack">
            {project.stack.map((tech) => (
              <span key={tech} className="detail-tag">
                {tech}
              </span>
            ))}
          </div>

          <div className="detail-frames">
            {project.frames.map((frame) => (
              <div key={frame.src} className="detail-frame-card">
                <img src={frame.src} alt={frame.alt} loading="lazy" decoding="async" />
              </div>
            ))}
          </div>

          <div className="detail-links">
            <a
              href={project.github}
              target="_blank"
              rel="noopener noreferrer"
              className="detail-action-btn"
            >
              GITHUB ↗
            </a>
            {project.live && (
              <a
                href={project.live}
                target="_blank"
                rel="noopener noreferrer"
                className="detail-action-btn"
              >
                LIVE SITE ↗
              </a>
            )}
          </div>

          {project.liveNote && <p className="detail-note">{project.liveNote}</p>}
          <p className="detail-note">{project.statusBy}</p>
        </div>
      )}

      {/* Full-viewport 2-way thematic curtain wipe on PREV/NEXT */}
      <div ref={wipeCurtainRef} className="detail-wipe-curtain" aria-hidden="true" />
    </section>
  );
}
