import React, { useEffect } from 'react';
import { TopBanners } from './components/TopBanners';
import { Viewport3D } from './viewer/Viewport3D';
import { ControlPanel } from './components/ControlPanel';
import { FloatingControls } from './components/FloatingControls';
import { MobileJoystick } from './components/MobileJoystick';
import { PromptDialog } from './components/PromptDialog';
import { HelpDialog } from './components/HelpDialog';
import { useViewerStore } from './store/viewerStore';

export const App: React.FC = () => {
  const promptDialogOpen = useViewerStore((s) => s.promptDialogOpen);
  const helpDialogOpen = useViewerStore((s) => s.helpDialogOpen);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const tag = target?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || target?.isContentEditable) {
        return;
      }
      if (promptDialogOpen || helpDialogOpen) {
        return;
      }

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
  }, [promptDialogOpen, helpDialogOpen]);

  return (
    <div className="w-full h-full bg-[#0d1117] text-slate-100">
      <TopBanners />

      {/* Main 3D Viewport starting at exactly 102px */}
      <main
        className="relative w-full mt-[102px]"
        style={{ height: 'calc(100dvh - 102px)' }}
      >
        <Viewport3D />
        <ControlPanel />
        <FloatingControls />
        <MobileJoystick />
      </main>

      <PromptDialog />
      <HelpDialog />
    </div>
  );
};

export default App;
