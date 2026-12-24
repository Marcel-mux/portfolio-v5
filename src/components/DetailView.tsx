import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { SplitText, gsap } from '../lib/gsap';
import type { ProjectEntry } from '../data/portfolio';
import type { TileOrigin } from './SpatialGallery';

interface DetailViewProps {
  projects: ProjectEntry[];
  index: number;
  origin: TileOrigin | null;
  exitingView: boolean;
  onChangeIndex: (next: number) => void;
  onClose: () => void;
}

function getUniformOriginVars(
  wrapEl: HTMLElement,
  imgEl: HTMLImageElement | null,
  sourceEl: HTMLElement
): { x: number; y: number; scale: number } | null {
  const sRect = sourceEl.getBoundingClientRect();
  const refEl = imgEl && imgEl.getBoundingClientRect().width > 1 ? imgEl : wrapEl;
  const tRect = refEl.getBoundingClientRect();
  if (sRect.width < 1 || sRect.height < 1 || tRect.width < 1 || tRect.height < 1) return null;

  const dx = sRect.left + sRect.width * 0.5 - (tRect.left + tRect.width * 0.5);
  const dy = sRect.top + sRect.height * 0.5 - (tRect.top + tRect.height * 0.5);
  // Average uniform scale preserves exact poster proportions (no container-aspect squishing)
  const scale = Math.max(0.08, (sRect.width / tRect.width + sRect.height / tRect.height) * 0.5);
  return { x: dx, y: dy, scale };
}

/**
 * Monumental Fullscreen Lightbox Detail View:
 * - Full-viewport wireframe stage framing uncropped artwork (object-fit: contain)
 * - Uniform-scale shared-element zoom from the clicked SpatialGallery card into the artwork
 * - Portaled full-viewport 2-way thematic curtain wipe on PREV/NEXT (sweeps over top NavBar too)
 * - Adaptive Light/Dark editorial theme (07 SWARM -> #FFFFFF + auto-inverted NavBar/Toast)
 * - Fixed top scrim masks scrolled case-study content cleanly behind the persistent top bar
 */
export function DetailView({
  projects,
  index,
  origin,
  exitingView,
  onChangeIndex,
  onClose,
}: DetailViewProps) {
  const project = projects[index];
  const overlayRef = useRef<HTMLElement | null>(null);
  const imageWrapRef = useRef<HTMLDivElement | null>(null);
  const imageRef = useRef<HTMLImageElement | null>(null);
  const wipeCurtainRef = useRef<HTMLDivElement | null>(null);
  const sheetRef = useRef<HTMLDivElement | null>(null);
  const closeBtnRef = useRef<HTMLButtonElement | null>(null);
  const titleRef = useRef<HTMLHeadingElement | null>(null);
  const indexRef = useRef<HTMLDivElement | null>(null);
  const metaRef = useRef<HTMLDivElement | null>(null);
  const barRef = useRef<HTMLDivElement | null>(null);
  const touchStartX = useRef<number | null>(null);
  const prevIndexRef = useRef<number | null>(null);
  const prevFocusRef = useRef<HTMLElement | null>(null);
  const closingRef = useRef(false);
  const switchingRef = useRef(false);
  const [showDetails, setShowDetails] = useState(false);
  const [isScrolled, setIsScrolled] = useState(false);
  const [fringeActive, setFringeActive] = useState(false);

  // Restore focus cleanly when closing modal dialog
  useEffect(() => {
    prevFocusRef.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    closeBtnRef.current?.focus({ preventScroll: true });
    return () => {
      if (prevFocusRef.current && document.body.contains(prevFocusRef.current)) {
        prevFocusRef.current.focus({ preventScroll: true });
      }
    };
  }, []);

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
          duration: 0.4,
          ease: 'expo.inOut',
        })
        .add(() => {
          onChangeIndex(nextIdx);
          if (overlayRef.current) overlayRef.current.scrollTop = 0;
          setIsScrolled(false);
        })
        .to({}, { duration: 0.05 })
        .set(curtain, { transformOrigin: 'top center' })
        .to(curtain, {
          scaleY: 0,
          duration: 0.44,
          ease: 'expo.inOut',
        });
    },
    [onChangeIndex, projects]
  );

  const prev = useCallback(() => {
    wipeToProject((index - 1 + projects.length) % projects.length);
  }, [index, projects.length, wipeToProject]);

  const next = useCallback(() => {
    wipeToProject((index + 1) % projects.length);
  }, [index, projects.length, wipeToProject]);

  // Uniform-scale shared-element zoom + SplitText masked reveal + color fringe pulse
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
    let disposed = false;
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
      if (disposed) return;
      fringeTimer?.kill();
      setFringeActive(true);
      fringeTimer = gsap.delayedCall(0.68, () => {
        if (!disposed) setFringeActive(false);
      });
    };

    const isInitialOpen = prevIndexRef.current === null || prevIndexRef.current === index;
    prevIndexRef.current = index;

    if (isInitialOpen) {
      gsap.set(revealTargets, { yPercent: 112 });
      gsap.set(barRef.current, { y: 12, opacity: 0 });
      gsap.fromTo(overlay, { opacity: 0 }, { opacity: 1, duration: 0.32, ease: 'power2.out' });

      const originVars =
        origin?.el && document.body.contains(origin.el)
          ? getUniformOriginVars(imgWrap, imageRef.current, origin.el)
          : null;

      if (originVars) {
        tl = gsap.timeline();
        tl.fromTo(
          imgWrap,
          { x: originVars.x, y: originVars.y, scale: originVars.scale, opacity: 0.88 },
          {
            x: 0,
            y: 0,
            scale: 1,
            opacity: 1,
            duration: 0.64,
            ease: 'expo.inOut',
            clearProps: 'transform',
          }
        )
          .to(barRef.current, { y: 0, opacity: 1, duration: 0.34, ease: 'expo.out' }, '-=0.22')
          .add(triggerFringePulse, '-=0.28')
          .to(
            revealTargets,
            { yPercent: 0, duration: 0.54, stagger: 0.024, ease: 'expo.out' },
            '-=0.28'
          );
      } else {
        tl = gsap.timeline();
        tl.fromTo(
          imgWrap,
          { scale: 0.86, opacity: 0 },
          { scale: 1, opacity: 1, duration: 0.58, ease: 'expo.out', clearProps: 'transform' }
        )
          .to(barRef.current, { y: 0, opacity: 1, duration: 0.34, ease: 'expo.out' }, '-=0.26')
          .add(triggerFringePulse, '-=0.26')
          .to(
            revealTargets,
            { yPercent: 0, duration: 0.52, stagger: 0.024, ease: 'expo.out' },
            '-=0.26'
          );
      }
    } else {
      tl = gsap.timeline();
      tl.set(revealTargets, { yPercent: 112 }, 0)
        .add(triggerFringePulse, 0.06)
        .to(
          revealTargets,
          { yPercent: 0, duration: 0.52, stagger: 0.022, ease: 'expo.out' },
          0.08
        );
    }

    return () => {
      disposed = true;
      tl?.kill();
      fringeTimer?.kill();
      splits.forEach((s) => s.revert());
    };
  }, [index, origin]);

  // Animate brief lines cleanly when info drawer opens (scroll triggered only on explicit toggle)
  useEffect(() => {
    if (!showDetails || !sheetRef.current) return;
    const sheetEl = sheetRef.current;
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

  const handleToggleDetails = () => {
    setShowDetails((prevOpen) => {
      const nextOpen = !prevOpen;
      if (nextOpen) {
        window.requestAnimationFrame(() => {
          sheetRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
        });
      } else {
        overlayRef.current?.scrollTo({ top: 0, behavior: 'smooth' });
      }
      return nextOpen;
    });
  };

  useEffect(() => {
    if (!exitingView) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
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

    const originVars =
      origin?.el && document.body.contains(origin.el) && overlay.scrollTop < 40
        ? getUniformOriginVars(imgWrap, imageRef.current, origin.el)
        : null;

    if (originVars) {
      tl.to(imgWrap, {
        x: originVars.x,
        y: originVars.y,
        scale: originVars.scale,
        duration: 0.44,
        ease: 'expo.inOut',
      }).to(overlay, { opacity: 0, duration: 0.34, ease: 'power2.in' }, '<0.08');
    } else {
      tl.to(imgWrap, { scale: 0.88, opacity: 0, duration: 0.3, ease: 'power3.in' }, '-=0.04')
        .to(overlay, { opacity: 0, duration: 0.22, ease: 'power2.in' }, '<');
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

  const handleTouchStart = (e: React.TouchEvent<HTMLElement>) => {
    touchStartX.current = e.touches[0].clientX;
  };

  const handleTouchEnd = (e: React.TouchEvent<HTMLElement>) => {
    if (touchStartX.current === null) return;
    const dx = e.changedTouches[0].clientX - touchStartX.current;
    touchStartX.current = null;
    if (Math.abs(dx) > 54) {
      if (dx < 0) next();
      else prev();
    }
  };

  const handleScroll = (e: React.UIEvent<HTMLElement>) => {
    const nextScrolled = e.currentTarget.scrollTop > 8;
    if (nextScrolled !== isScrolled) setIsScrolled(nextScrolled);
  };

  const isLight = project.theme === 'light';
  const totalCount = String(projects.length).padStart(2, '0');

  return (
    <>
      <section
        ref={overlayRef}
        id="panel-detail"
        className={`panel-detail${isLight ? ' is-light' : ''}${isScrolled ? ' is-scrolled' : ''}`}
        role="dialog"
        aria-modal="true"
        aria-label={`${project.fullTitle} case study`}
        onTouchStart={handleTouchStart}
        onTouchEnd={handleTouchEnd}
        onScroll={handleScroll}
      >
        <div className="detail-top-scrim" aria-hidden="true" />

        <div className="detail-stage">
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
            <img ref={imageRef} src={project.poster} alt={project.posterAlt} />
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

        <div ref={barRef} className="detail-bottom-bar">
          <div className="detail-nav-group">
            <button
              ref={closeBtnRef}
              type="button"
              className="detail-action-btn"
              onClick={handleAnimatedClose}
            >
              [ CLOSE ]
            </button>
            <button
              type="button"
              className="detail-action-btn"
              aria-expanded={showDetails}
              onClick={handleToggleDetails}
            >
              {showDetails ? '[ HIDE INFO ]' : '[ INFO ]'}
            </button>
          </div>

          <div className="detail-nav-group">
            <button
              type="button"
              className="detail-action-btn"
              onClick={prev}
              aria-label="Previous project"
            >
              ← PREV
            </button>
            <span className="detail-counter" aria-label={`Project ${project.index} of ${totalCount}`}>
              {project.index} / {totalCount}
            </span>
            <button
              type="button"
              className="detail-action-btn"
              onClick={next}
              aria-label="Next project"
            >
              NEXT →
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

            <div className="detail-sheet__body">
              <div className="detail-brief">
                <p>{project.summary}</p>
                {project.brief.map((para) => (
                  <p key={para}>{para}</p>
                ))}
              </div>

              <div className="detail-sheet__aside">
                <div className="detail-aside-label">STACK</div>
                <div className="detail-stack" aria-label="Tech stack">
                  {project.stack.map((tech) => (
                    <span key={tech} className="detail-tag">
                      {tech}
                    </span>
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
            </div>

            <div className="detail-frames">
              {project.frames.map((frame) => (
                <figure key={frame.src} className="detail-frame-card">
                  <div className="detail-frame-card__media">
                    <img src={frame.src} alt={frame.alt} loading="lazy" decoding="async" />
                  </div>
                  <figcaption className="detail-frame-card__cap">{frame.alt}</figcaption>
                </figure>
              ))}
            </div>
          </div>
        )}
      </section>

      {/* Portal to document.body so curtain sweeps cleanly above the persistent top NavBar */}
      {createPortal(
        <div ref={wipeCurtainRef} className="detail-wipe-curtain" aria-hidden="true" />,
        document.body
      )}
    </>
  );
}
