import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { NavBar } from './components/NavBar';
import { Hero } from './components/Hero';
import { Ticker } from './components/Ticker';
import { Work } from './components/Work';
import { AboutView } from './components/AboutView';
import { ContactView } from './components/ContactView';
import { SpatialGallery } from './components/SpatialGallery';
import { DetailView } from './components/DetailView';
import { Preloader, type BootPhase } from './components/Preloader';
import { PROJECTS } from './data/portfolio';
import { prefersReducedMotion, useRevealObserver, useScrollMotion } from './lib/motion';

function projectFromHash() {
  return PROJECTS.findIndex((project) => location.hash.toLowerCase() === '#work/' + project.slug);
}

function isModalDeepLink() {
  const hash = location.hash.toLowerCase();
  return hash === '#gallery' || hash.startsWith('#work/') || !!history.state?.fromGallery;
}

function isSectionDeepLink() {
  const hash = location.hash.toLowerCase();
  return hash.length > 1 && hash !== '#home';
}

export default function App() {
  const [index, setIndex] = useState(projectFromHash);
  const [renderedIndex, setRenderedIndex] = useState(() => projectFromHash());
  const [stepDir, setStepDir] = useState<-1 | 0 | 1>(0);
  const [gallery, setGallery] = useState(location.hash === '#gallery' || !!history.state?.fromGallery);
  const [renderGallery, setRenderGallery] = useState(
    () => location.hash === '#gallery' || !!history.state?.fromGallery,
  );
  // Skip the preloader on modal deep links (#gallery, #work/<slug>) because top-layer <dialog> sits above it.
  const [bootPhase, setBootPhase] = useState<BootPhase>(() =>
    prefersReducedMotion() || isModalDeepLink() ? 'ready' : 'loading',
  );
  const [fastBoot] = useState(isSectionDeepLink);
  const details = useRef<HTMLDialogElement>(null);
  const spatial = useRef<HTMLDialogElement>(null);
  const showProject = index !== -1;

  useScrollMotion();
  useRevealObserver(bootPhase);

  useLayoutEffect(() => {
    document.documentElement.dataset.boot = bootPhase;
  }, [bootPhase]);

  useLayoutEffect(() => {
    const sync = () => {
      setStepDir(0);
      setIndex(projectFromHash());
      setGallery(location.hash === '#gallery' || !!history.state?.fromGallery);
    };
    // The browser can resolve the fragment before React mounts the page.
    const hash = location.hash.slice(1).toLowerCase();
    const section = hash === 'gallery' || hash.startsWith('work/') ? 'work' : hash;
    if (section) document.getElementById(section)?.scrollIntoView({ behavior: 'instant' });
    window.addEventListener('hashchange', sync);
    return () => window.removeEventListener('hashchange', sync);
  }, []);

  // Keep dialog content mounted briefly while the native CSS exit transition finishes.
  useEffect(() => {
    if (showProject) {
      setRenderedIndex(index);
      return;
    }
    const id = window.setTimeout(() => setRenderedIndex(-1), prefersReducedMotion() ? 0 : 280);
    return () => window.clearTimeout(id);
  }, [showProject, index]);

  useEffect(() => {
    if (gallery) {
      setRenderGallery(true);
      return;
    }
    const id = window.setTimeout(() => setRenderGallery(false), prefersReducedMotion() ? 0 : 280);
    return () => window.clearTimeout(id);
  }, [gallery]);

  useLayoutEffect(() => {
    const galleryDialog = spatial.current!;
    const detailDialog = details.current!;
    if (!showProject) detailDialog.close();
    if (gallery && !galleryDialog.open) galleryDialog.showModal();
    if (!gallery) galleryDialog.close();
    if (showProject) {
      if (!detailDialog.open) detailDialog.showModal();
      detailDialog.scrollTop = 0;
      detailDialog.querySelector('button')?.focus({ preventScroll: true });
    }
  }, [gallery, showProject, index]);

  useEffect(() => {
    const title = document.title;
    if (showProject) document.title = PROJECTS[index].fullTitle + ' — Marcelino Turangan';
    return () => {
      document.title = title;
    };
  }, [index, showProject]);

  const handleRevealStart = useCallback(() => {
    setBootPhase('revealing');
  }, []);

  const handleBootComplete = useCallback(() => {
    setBootPhase('ready');
  }, []);

  function openGallery() {
    history.pushState({ overlay: true }, '', '#gallery');
    setGallery(true);
  }

  function openProject(next: number) {
    setStepDir(0);
    history.pushState({ overlay: true, fromGallery: gallery }, '', '#work/' + PROJECTS[next].slug);
    setIndex(next);
  }

  function step(offset: number) {
    setStepDir(offset >= 0 ? 1 : -1);
    const next = (index + offset + PROJECTS.length) % PROJECTS.length;
    history.replaceState(history.state, '', '#work/' + PROJECTS[next].slug);
    setIndex(next);
  }

  function close() {
    if (history.state?.overlay) {
      history.back();
    } else {
      history.replaceState(null, '', '#work');
      setGallery(false);
      setIndex(-1);
      setStepDir(0);
      document.getElementById('work')?.scrollIntoView({ behavior: 'instant' });
    }
  }

  return (
    <>
      {bootPhase !== 'ready' && (
        <Preloader
          phase={bootPhase}
          fast={fastBoot}
          onRevealStart={handleRevealStart}
          onComplete={handleBootComplete}
        />
      )}
      <NavBar />
      <main id="main-content">
        <Hero />
        <Ticker />
        <Work openProject={openProject} openGallery={openGallery} />
        <AboutView />
      </main>
      <ContactView />
      <dialog
        ref={spatial}
        aria-label="3D gallery"
        onCancel={(e) => {
          e.preventDefault();
          close();
        }}
      >
        {renderGallery && (
          <SpatialGallery paused={!gallery || showProject} openProject={openProject} close={close} />
        )}
      </dialog>
      <dialog
        ref={details}
        aria-labelledby="project-title"
        onCancel={(e) => {
          e.preventDefault();
          close();
        }}
        onKeyDown={(event) => {
          if (event.altKey || event.ctrlKey || event.metaKey) return;
          if (event.key === 'ArrowRight') step(1);
          if (event.key === 'ArrowLeft') step(-1);
        }}
      >
        {renderedIndex !== -1 && (
          <DetailView
            key={renderedIndex}
            index={renderedIndex}
            direction={stepDir}
            close={close}
            step={step}
          />
        )}
      </dialog>
    </>
  );
}
