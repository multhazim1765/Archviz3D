import React, { useEffect, useState } from 'react';
import { TopBanners } from './components/TopBanners';
import { Viewport3D } from './viewer/Viewport3D';
import { ControlPanel } from './components/ControlPanel';
import { FloatingControls } from './components/FloatingControls';
import { MobileJoystick } from './components/MobileJoystick';
import { HelpDialog } from './components/HelpDialog';
import { ProjectGallery } from './pages/ProjectGallery';
import { TicketCounterViewer } from './projects/templeTicketCounter/TicketCounterViewer';
import { findProjectByPath } from './projects/projectRegistry';
import { useViewerStore } from './store/viewerStore';

export const App: React.FC = () => {
  const helpDialogOpen = useViewerStore((s) => s.helpDialogOpen);
  const path = typeof window !== 'undefined' ? window.location.pathname : '/';
  const activeProject = findProjectByPath(path);
  const isAurelia = activeProject?.slug === 'aurelia-villa';
  const isTicketCounter = activeProject?.slug === 'temple-ticket-counter';
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!isAurelia) return;
    const t = setTimeout(() => setLoading(false), 600);
    return () => clearTimeout(t);
  }, [isAurelia]);

  useEffect(() => {
    if (!isAurelia) return;

    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const tag = target?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || target?.isContentEditable) {
        return;
      }
      if (helpDialogOpen) return;

      const store = useViewerStore.getState();
      switch (e.key) {
        case '1':
          store.setViewMode('exterior');
          break;
        case '2':
          store.setViewMode('dollhouse');
          break;
        case '3':
          store.setViewMode('plan');
          break;
        case '4':
          store.setViewMode('walkthrough');
          break;
        case 'PageUp':
          e.preventDefault();
          store.stepLevel(1);
          break;
        case 'PageDown':
          e.preventDefault();
          store.stepLevel(-1);
          break;
        case 'l':
        case 'L':
          store.toggleLabels();
          break;
        case 'f':
        case 'F':
          store.toggleFurniture();
          break;
        case 'r':
        case 'R':
          store.toggleAutoRotate();
          break;
        case 'h':
        case 'H':
          store.triggerCameraPreset('home');
          break;
        case 'Escape':
          if (store.viewMode === 'walkthrough') {
            store.setViewMode('exterior');
          }
          break;
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isAurelia, helpDialogOpen]);

  if (isTicketCounter) {
    return <TicketCounterViewer />;
  }

  if (!isAurelia) {
    return <ProjectGallery />;
  }

  return (
    <div className="relative w-screen h-dvh bg-[#0d1117] text-slate-100 overflow-hidden">
      <main className="relative w-full h-full">
        <Viewport3D />
        <TopBanners />
        <ControlPanel />
        <FloatingControls />
        <MobileJoystick />
      </main>

      {loading && (
        <div
          role="status"
          aria-live="polite"
          className="fixed inset-0 z-[100] bg-gradient-to-br from-[#161b22] via-[#0d1117] to-[#11161d] flex flex-col items-center justify-center gap-3 transition-opacity"
        >
          <div className="w-10 h-10 rounded-full border-2 border-white/15 border-t-[#f2b84b] animate-spin" />
          <p className="text-sm font-bold tracking-widest uppercase text-white">The Aurelia Villa</p>
          <p className="text-xs text-slate-400">Preparing textures &amp; 3D geometry…</p>
        </div>
      )}

      <HelpDialog />
    </div>
  );
};

export default App;
