import { useCallback, useEffect, useRef, useState } from 'react';
import { PROJECTS, type ViewKey } from './data/portfolio';
import { NavBar } from './components/NavBar';
import { HairlineFrame } from './components/HairlineFrame';
import { BootSequence } from './components/BootSequence';
import { CurtainTransition, type TransitionMode } from './components/CurtainTransition';
import { FluidShaderBg } from './components/FluidShaderBg';
import { SpatialGallery, type TileOrigin } from './components/SpatialGallery';
import { DetailView } from './components/DetailView';
import { AboutView } from './components/AboutView';
import { ContactView } from './components/ContactView';
import { Toast } from './components/Toast';

function parseHash(): { view: ViewKey; projectIdx: number | null } {
  const raw = window.location.hash.replace(/^#/, '').trim().toLowerCase();
  if (raw === 'work') return { view: 'work', projectIdx: null };
  if (raw === 'contact') return { view: 'contact', projectIdx: null };
  if (raw.startsWith('work/')) {
    const slug = raw.slice(5);
    const idx = PROJECTS.findIndex((p) => p.slug === slug);
    return { view: 'work', projectIdx: idx >= 0 ? idx : null };
  }
  return { view: 'about', projectIdx: null };
}

export function App() {
  const initial = parseHash();
  const [activeView, setActiveView] = useState<ViewKey>(initial.view);
  const [selectedIndex, setSelectedIndex] = useState<number | null>(initial.projectIdx);
  const [origin, setOrigin] = useState<TileOrigin | null>(null);
  const [hoveredAura, setHoveredAura] = useState<string>(PROJECTS[0].aura);
  const [bootRevealing, setBootRevealing] = useState(false);
  const [bootDone, setBootDone] = useState(false);
  const [curtainCount, setCurtainCount] = useState(0);
  const [curtainTarget, setCurtainTarget] = useState<ViewKey>('work');
  const [transitionMode, setTransitionMode] = useState<TransitionMode>('shutter');
  const [flashCount, setFlashCount] = useState(0);
  const [phase, setPhase] = useState<'idle' | 'exiting' | 'covered' | 'entering'>('idle');
  const [navInverted, setNavInverted] = useState(false);
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  const pendingViewRef = useRef<ViewKey | null>(null);
  const isTransitioningRef = useRef(false);
  const toastTimerRef = useRef<number | null>(null);

  useEffect(() => {
    const onHashChange = () => {
      const parsed = parseHash();
      setActiveView(parsed.view);
      setSelectedIndex(parsed.projectIdx);
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current !== null) {
        window.clearTimeout(toastTimerRef.current);
      }
    };
  }, []);

  const showToast = useCallback((message: string) => {
    setToastMsg(message);
    if (toastTimerRef.current !== null) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => {
      setToastMsg(null);
      toastTimerRef.current = null;
    }, 2400);
  }, []);

  const navigateTo = useCallback(
    (target: ViewKey) => {
      if (target === activeView && selectedIndex === null) return;
      if (isTransitioningRef.current) return;

      isTransitioningRef.current = true;
      pendingViewRef.current = target;
      const isModalSwap =
        selectedIndex === null &&
        ((activeView === 'about' && target === 'contact') ||
          (activeView === 'contact' && target === 'about'));
      setTransitionMode(isModalSwap ? 'curtain' : 'shutter');
      setCurtainTarget(target);
      setCurtainCount((n) => n + 1);
    },
    [activeView, selectedIndex]
  );

  // Swap view safely while fully covered behind opaque shutter / curtain
  const handleCurtainMidpoint = useCallback(() => {
    const target = pendingViewRef.current;
    if (!target) return;
    pendingViewRef.current = null;
    setSelectedIndex(null);
    setOrigin(null);
    setActiveView(target);
    window.history.replaceState(null, '', target === 'work' ? '#work' : `#${target}`);
  }, []);

  // Unlock transition strictly when GSAP timeline truly finishes ('idle')
  const handlePhaseChange = useCallback((nextPhase: 'idle' | 'exiting' | 'covered' | 'entering') => {
    setPhase(nextPhase);
    if (nextPhase === 'idle') {
      isTransitioningRef.current = false;
    }
  }, []);

  const handleOpenProject = useCallback((idx: number, tileOrigin: TileOrigin | null) => {
    setOrigin(tileOrigin);
    setHoveredAura(PROJECTS[idx].aura);
    setSelectedIndex(idx);
    window.history.replaceState(null, '', `#work/${PROJECTS[idx].slug}`);
  }, []);

  const handleChangeProject = useCallback((idx: number) => {
    setOrigin(null);
    setHoveredAura(PROJECTS[idx].aura);
    setSelectedIndex(idx);
    window.history.replaceState(null, '', `#work/${PROJECTS[idx].slug}`);
  }, []);

  const handleCloseProject = useCallback(() => {
    setSelectedIndex(null);
    setOrigin(null);
    window.history.replaceState(null, '', '#work');
  }, []);

  const handleTriggerFlash = useCallback(() => {
    setFlashCount((n) => n + 1);
  }, []);

  const isExiting = phase === 'exiting';
  const enterReady = bootRevealing && (phase === 'entering' || phase === 'idle');
  const activeProject = selectedIndex !== null ? PROJECTS[selectedIndex] : null;
  const activeAura = activeProject ? activeProject.aura : hoveredAura;
  const isLightDetail = activeProject?.theme === 'light';
  const galleryMode: 'interactive' | 'ambient' | 'paused' =
    selectedIndex !== null ? 'paused' : activeView === 'work' ? 'interactive' : 'ambient';

  return (
    <div className="app-shell">
      <FluidShaderBg
        view={activeView}
        auraColor={activeAura}
        detailOpen={selectedIndex !== null}
      />

      <div className="film-grain" aria-hidden="true" />

      <HairlineFrame
        tone={isLightDetail ? 'light' : 'dark'}
        viewKey={`${activeView}-${selectedIndex ?? 'grid'}`}
      />

      <NavBar
        activeView={activeView}
        inverted={navInverted || isLightDetail}
        onSelect={navigateTo}
      />

      <main id="main-content" className="view-root">
        <SpatialGallery
          onOpenProject={handleOpenProject}
          onHoverAura={setHoveredAura}
          onResetToast={() => showToast('CAMERA RESET TO ORIGIN')}
          mode={galleryMode}
          instantAmbient={phase === 'covered' || phase === 'entering'}
          entering={phase === 'entering'}
          ready={bootRevealing}
        />
        {activeView === 'about' && (
          <AboutView exiting={isExiting} enterReady={enterReady} />
        )}
        {activeView === 'contact' && (
          <ContactView
            exiting={isExiting}
            enterReady={enterReady}
            onNotify={showToast}
          />
        )}
      </main>

      {selectedIndex !== null && (
        <DetailView
          projects={PROJECTS}
          index={selectedIndex}
          origin={origin}
          exitingView={isExiting}
          onChangeIndex={handleChangeProject}
          onClose={handleCloseProject}
          onTriggerFlash={handleTriggerFlash}
        />
      )}

      <CurtainTransition
        triggerId={curtainCount}
        targetView={curtainTarget}
        mode={transitionMode}
        flashTrigger={flashCount}
        onMidpoint={handleCurtainMidpoint}
        onPhaseChange={handlePhaseChange}
        onInvertFlash={setNavInverted}
      />

      <Toast message={toastMsg} tone={isLightDetail ? 'light' : 'dark'} />

      {!bootDone && (
        <BootSequence
          onRevealStart={() => setBootRevealing(true)}
          onComplete={() => setBootDone(true)}
        />
      )}
    </div>
  );
}

export default App;
