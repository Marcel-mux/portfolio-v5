import { useEffect, useRef, useState } from 'react';
import { SITE_META } from '../data/portfolio';
import { Mark } from './Brand';

export type BootPhase = 'loading' | 'revealing' | 'ready';

interface PreloaderProps {
  phase: BootPhase;
  onRevealStart: () => void;
  onComplete: () => void;
  fast?: boolean;
}

const CRITICAL_IMAGES = ['/assets/marcel.webp', '/assets/ink.webp'];

function preloadImage(src: string): Promise<void> {
  return new Promise((resolve) => {
    const img = new Image();
    img.src = src;
    const done = () => resolve();
    if (img.complete) {
      img.decode?.().then(done, done);
      return;
    }
    img.addEventListener(
      'load',
      () => {
        img.decode?.().then(done, done);
      },
      { once: true },
    );
    img.addEventListener('error', done, { once: true });
  });
}

export function Preloader({ phase, onRevealStart, onComplete, fast = false }: PreloaderProps) {
  const [progress, setProgress] = useState(0);
  const finishedRef = useRef(false);
  const startRevealRef = useRef(onRevealStart);
  const completeRef = useRef(onComplete);
  startRevealRef.current = onRevealStart;
  completeRef.current = onComplete;

  useEffect(() => {
    if (phase !== 'revealing') return;
    const id = window.setTimeout(() => completeRef.current(), 940);
    return () => window.clearTimeout(id);
  }, [phase]);

  useEffect(() => {
    if (phase !== 'loading') return;

    const minDuration = fast ? 480 : 1040;
    const maxTimeout = fast ? 1300 : 2200;
    const totalTasks = CRITICAL_IMAGES.length + 1;
    let completedTasks = 0;
    let realTarget = 0.08;
    let displayed = 0;
    let readyToFinish = false;
    let holdTimer = 0;
    let raf = 0;
    const startedAt = performance.now();
    let lastFrame = startedAt;

    const bump = () => {
      completedTasks += 1;
      realTarget = Math.max(realTarget, completedTasks / totalTasks);
    };

    const fontsTask = (document.fonts?.ready ?? Promise.resolve()).then(bump, bump);
    const imageTasks = CRITICAL_IMAGES.map((src) => preloadImage(src).then(bump, bump));

    const triggerReveal = () => {
      if (finishedRef.current) return;
      finishedRef.current = true;
      setProgress(100);
      holdTimer = window.setTimeout(
        () => {
          startRevealRef.current();
        },
        fast ? 80 : 160,
      );
    };

    const markAllLoaded = () => {
      realTarget = 1;
      readyToFinish = true;
    };

    Promise.all([fontsTask, ...imageTasks]).then(markAllLoaded);
    const safetyTimer = window.setTimeout(markAllLoaded, maxTimeout);
    // Guarantee exit even if rAF is heavily throttled in a background tab.
    const hardExitTimer = window.setTimeout(triggerReveal, maxTimeout + 450);

    const onKeySkip = (e: KeyboardEvent) => {
      if (performance.now() - startedAt < 250) return;
      if (e.key === 'Escape') {
        e.preventDefault();
        realTarget = 1;
        displayed = 1;
        triggerReveal();
        return;
      }
      if ((e.key === 'Enter' || e.key === ' ') && document.activeElement === document.body) {
        e.preventDefault();
        realTarget = 1;
        displayed = 1;
        triggerReveal();
      }
    };
    window.addEventListener('keydown', onKeySkip);

    const tick = (now: number) => {
      const dt = Math.min(0.064, Math.max(0.001, (now - lastFrame) / 1000));
      lastFrame = now;
      const elapsed = now - startedAt;
      const timeProgress = Math.min(1, elapsed / minDuration);
      const easedTime = 1 - Math.pow(1 - timeProgress, 2.0);
      const ceiling = readyToFinish ? easedTime : Math.min(realTarget, 0.92, easedTime);
      // Frame-rate-independent smoothing so 24fps, 60Hz, and 120Hz feel identical.
      const rate = readyToFinish ? 14 : 8.5;
      displayed += (ceiling - displayed) * (1 - Math.exp(-rate * dt));

      if (readyToFinish && elapsed >= minDuration && displayed > 0.985) {
        triggerReveal();
        return;
      }

      setProgress(Math.min(99, Math.round(displayed * 100)));
      raf = requestAnimationFrame(tick);
    };

    raf = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(raf);
      window.clearTimeout(safetyTimer);
      window.clearTimeout(hardExitTimer);
      window.clearTimeout(holdTimer);
      window.removeEventListener('keydown', onKeySkip);
    };
  }, [phase, fast]);

  const padded = String(progress).padStart(2, '0');
  const scale = progress / 100;

  return (
    <div
      className={`preloader preloader--${phase}`}
      role="status"
      aria-live="polite"
      aria-label={`Loading portfolio, ${progress} percent`}
      onClick={() => {
        if (phase === 'loading' && progress >= 20 && !finishedRef.current) {
          finishedRef.current = true;
          setProgress(100);
          startRevealRef.current();
        }
      }}
    >
      <div className="preloader-blade" aria-hidden="true" />
      <div className="preloader-panel" aria-hidden="true">
        <div className="preloader-top page">
          <span className="mono preloader-name">
            <span className="preloader-name-full">{SITE_META.fullName}</span>
            <span className="preloader-name-short">Marcelino</span>
          </span>
          <span className="mono preloader-coords">
            <i className="live-dot" /> IKN, ID · {SITE_META.tzLabel}
          </span>
        </div>

        <div className="preloader-center">
          <div className="preloader-emblem">
            <div className="preloader-orb" />
            <svg className="preloader-ring" viewBox="0 0 220 220" fill="none">
              <circle cx="110" cy="110" r="102" stroke="#ffffff18" strokeWidth="1" />
              <circle
                className="preloader-ring-arc"
                cx="110"
                cy="110"
                r="102"
                pathLength="1"
                stroke="var(--orange)"
                strokeWidth="2"
                strokeLinecap="round"
                style={{ strokeDashoffset: 1 - scale }}
              />
            </svg>
            <div className="preloader-mark-wrap">
              <Mark />
            </div>
          </div>
          <p className="mono preloader-status">
            {progress >= 100
              ? 'Ready'
              : progress >= 72
                ? 'Composing archive'
                : progress >= 35
                  ? 'Loading visuals'
                  : 'Initializing'}
          </p>
        </div>

        <div className="preloader-bottom page">
          <div className="preloader-track">
            <div className="preloader-bar" style={{ transform: `scaleX(${scale})` }} />
          </div>
          <div className="preloader-meta">
            <span className="mono preloader-hint">Developer &amp; Linux sysadmin</span>
            <span className="preloader-count" aria-hidden="true">
              {padded}
              <i>%</i>
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
