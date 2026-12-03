import React from 'react';
import {
  Armchair,
  Camera,
  Eye,
  EyeOff,
  HelpCircle,
  Maximize2,
  RotateCw,
  Tag,
} from 'lucide-react';
import { useViewerStore } from '../store/viewerStore';
import { CameraPreset } from '../types/house';
import { Minimap } from './Minimap';

const PRESETS: { id: CameraPreset; label: string }[] = [
  { id: 'home', label: 'Home' },
  { id: 'front', label: 'Front' },
  { id: 'left', label: 'Left' },
  { id: 'back', label: 'Back' },
  { id: 'right', label: 'Right' },
  { id: 'top', label: 'Top' },
];

export const FloatingControls: React.FC = () => {
  const viewMode = useViewerStore((s) => s.viewMode);
  const triggerCameraPreset = useViewerStore((s) => s.triggerCameraPreset);
  const showFurniture = useViewerStore((s) => s.showFurniture);
  const toggleFurniture = useViewerStore((s) => s.toggleFurniture);
  const showLabels = useViewerStore((s) => s.showLabels);
  const toggleLabels = useViewerStore((s) => s.toggleLabels);
  const autoRotate = useViewerStore((s) => s.autoRotate);
  const toggleAutoRotate = useViewerStore((s) => s.toggleAutoRotate);
  const controlsVisible = useViewerStore((s) => s.controlsVisible);
  const toggleControlsVisible = useViewerStore((s) => s.toggleControlsVisible);
  const requestScreenshot = useViewerStore((s) => s.requestScreenshot);
  const setHelpDialogOpen = useViewerStore((s) => s.setHelpDialogOpen);

  const toggleFullscreen = () => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen?.().catch(() => {});
    } else {
      document.exitFullscreen?.().catch(() => {});
    }
  };

  return (
    <>
      {/* Top-right Quick Toolbar (always accessible, including Hide/Show toggle) */}
      <div className="fixed top-[116px] right-4 z-20 flex flex-wrap items-center justify-end gap-1.5">
        {controlsVisible && (
          <>
            <button
              type="button"
              onClick={toggleFurniture}
              title="Toggle Furniture (F)"
              aria-label="Toggle furniture visibility"
              className={`min-h-[38px] px-2.5 rounded-lg border text-xs font-medium flex items-center gap-1.5 backdrop-blur-md transition-colors ${
                showFurniture
                  ? 'bg-[#131922]/90 text-[#f2b84b] border-[#f2b84b]/60'
                  : 'bg-[#131922]/80 text-slate-400 border-slate-700'
              }`}
            >
              <Armchair className="w-4 h-4" />
              <span className="hidden lg:inline">Furniture</span>
            </button>

            <button
              type="button"
              onClick={toggleLabels}
              title="Toggle Room Labels (L)"
              aria-label="Toggle room labels"
              className={`min-h-[38px] px-2.5 rounded-lg border text-xs font-medium flex items-center gap-1.5 backdrop-blur-md transition-colors ${
                showLabels
                  ? 'bg-[#131922]/90 text-[#f2b84b] border-[#f2b84b]/60'
                  : 'bg-[#131922]/80 text-slate-400 border-slate-700'
              }`}
            >
              <Tag className="w-4 h-4" />
              <span className="hidden lg:inline">Labels</span>
            </button>

            {viewMode !== 'walkthrough' && viewMode !== 'plan' && (
              <button
                type="button"
                onClick={toggleAutoRotate}
                title="Toggle Auto-Rotate (R)"
                aria-label="Toggle auto-rotation"
                className={`min-h-[38px] px-2.5 rounded-lg border text-xs font-medium flex items-center gap-1.5 backdrop-blur-md transition-colors ${
                  autoRotate
                    ? 'bg-[#f2b84b] text-[#0d1117] border-[#f2b84b]'
                    : 'bg-[#131922]/80 text-slate-300 border-slate-700'
                }`}
              >
                <RotateCw className="w-4 h-4" />
                <span className="hidden lg:inline">Rotate</span>
              </button>
            )}

            <button
              type="button"
              onClick={requestScreenshot}
              title="Export PNG Screenshot"
              aria-label="Export PNG screenshot"
              className="min-h-[38px] px-2.5 rounded-lg bg-[#131922]/90 hover:border-[#f2b84b] text-slate-200 border border-slate-700 text-xs font-medium flex items-center gap-1.5 backdrop-blur-md"
            >
              <Camera className="w-4 h-4 text-[#f2b84b]" />
              <span className="hidden lg:inline">PNG</span>
            </button>

            <button
              type="button"
              onClick={toggleFullscreen}
              title="Fullscreen"
              aria-label="Toggle fullscreen"
              className="min-h-[38px] px-2.5 rounded-lg bg-[#131922]/90 hover:border-[#f2b84b] text-slate-200 border border-slate-700 text-xs flex items-center backdrop-blur-md"
            >
              <Maximize2 className="w-4 h-4" />
            </button>

            <button
              type="button"
              onClick={() => setHelpDialogOpen(true)}
              title="Keyboard Shortcuts & Help"
              aria-label="Open help"
              className="min-h-[38px] px-2.5 rounded-lg bg-[#131922]/90 hover:border-[#f2b84b] text-slate-200 border border-slate-700 text-xs flex items-center backdrop-blur-md"
            >
              <HelpCircle className="w-4 h-4" />
            </button>
          </>
        )}

        <button
          type="button"
          onClick={toggleControlsVisible}
          title={controlsVisible ? 'Hide Controls' : 'Show Controls'}
          aria-label={controlsVisible ? 'Hide controls' : 'Show controls'}
          className="min-h-[38px] px-2.5 rounded-lg bg-[#131922]/90 hover:border-[#f2b84b] text-slate-200 border border-slate-700 text-xs flex items-center gap-1 backdrop-blur-md"
        >
          {controlsVisible ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
          <span className="hidden sm:inline">{controlsVisible ? 'Hide UI' : 'Show UI'}</span>
        </button>
      </div>

      {/* Bottom-right Minimap (Desktop) */}
      {controlsVisible && (
        <div className="hidden md:block fixed bottom-4 right-4 z-20">
          <Minimap />
        </div>
      )}

      {/* Bottom-center Camera Presets (when not in walkthrough or plan) */}
      {controlsVisible && viewMode !== 'walkthrough' && viewMode !== 'plan' && (
        <div className="hidden md:flex fixed bottom-4 left-1/2 -translate-x-1/2 z-20 items-center gap-1 bg-[#131922]/90 border border-slate-700/80 rounded-xl p-1 shadow-xl backdrop-blur-md">
          {PRESETS.map((p) => (
            <button
              key={p.id}
              type="button"
              onClick={() => triggerCameraPreset(p.id)}
              className="px-3 py-1.5 rounded-lg text-xs font-medium text-slate-200 hover:bg-slate-800 hover:text-[#f2b84b] transition-colors"
            >
              {p.label}
            </button>
          ))}
        </div>
      )}
    </>
  );
};
