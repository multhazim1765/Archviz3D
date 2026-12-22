import React, { useState } from 'react';
import { Camera, Download, Eye, EyeOff, HelpCircle } from 'lucide-react';
import { useViewerStore } from '../store/viewerStore';
import { Minimap } from './Minimap';
import { ExportModal } from './ExportModal';
import { getVillaExportGroup } from '../engine/export/villaExportRef';
import { buildAureliaVillaDxf, buildAureliaVillaMetadata } from '../engine/export/projectExportSpecs';
import { FEET_TO_METERS } from '../utils/units';

export const FloatingControls: React.FC = () => {
  const config = useViewerStore((s) => s.config);
  const controlsVisible = useViewerStore((s) => s.controlsVisible);
  const toggleControlsVisible = useViewerStore((s) => s.toggleControlsVisible);
  const requestScreenshot = useViewerStore((s) => s.requestScreenshot);
  const setHelpDialogOpen = useViewerStore((s) => s.setHelpDialogOpen);
  const [exportOpen, setExportOpen] = useState(false);

  return (
    <>
      {/* Top-right circular icon buttons (matching reference style) */}
      <div className="fixed top-3.5 right-3.5 z-40 flex items-center gap-2">
        {controlsVisible && (
          <>
            <button
              type="button"
              onClick={() => setExportOpen(true)}
              title="Export 3D model (GLB, DAE, OBJ, STL, DXF, SketchUp)"
              aria-label="Export 3D model"
              className="w-9 h-9 rounded-full bg-[#f2b84b] hover:bg-[#f5c565] text-[#0d1117] border border-[#f2b84b]/60 flex items-center justify-center shadow-lg transition-colors"
            >
              <Download className="w-4 h-4" />
            </button>

            <button
              type="button"
              onClick={requestScreenshot}
              title="Save this view as PNG"
              aria-label="Export PNG screenshot"
              className="w-9 h-9 rounded-full bg-[#161b22]/90 hover:bg-[#1f2733] text-slate-200 border border-white/10 flex items-center justify-center backdrop-blur-md shadow-lg transition-colors"
            >
              <Camera className="w-4 h-4" />
            </button>

            <button
              type="button"
              onClick={() => setHelpDialogOpen(true)}
              title="How to explore"
              aria-label="Open help"
              className="w-9 h-9 rounded-full bg-[#161b22]/90 hover:bg-[#1f2733] text-slate-200 border border-white/10 flex items-center justify-center backdrop-blur-md shadow-lg transition-colors"
            >
              <HelpCircle className="w-4 h-4" />
            </button>
          </>
        )}

        <button
          type="button"
          onClick={toggleControlsVisible}
          title={controlsVisible ? 'Hide controls' : 'Show controls'}
          aria-label={controlsVisible ? 'Hide controls' : 'Show controls'}
          className="w-9 h-9 rounded-full bg-[#161b22]/85 hover:bg-[#1f2733] text-slate-200 border border-white/10 flex items-center justify-center backdrop-blur-md shadow-lg transition-colors"
        >
          {controlsVisible ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
        </button>
      </div>

      {/* Bottom-right Minimap */}
      {controlsVisible && (
        <div className="hidden md:block fixed bottom-3.5 right-3.5 z-30">
          <Minimap />
        </div>
      )}

      <ExportModal
        open={exportOpen}
        onClose={() => setExportOpen(false)}
        projectName={config.project.name}
        projectId={config.project.id}
        projectSlug="aurelia-villa"
        scaleToMeters={FEET_TO_METERS}
        getExportSource={getVillaExportGroup}
        getDxfSpec={() => buildAureliaVillaDxf(config)}
        getMetadataJson={() => buildAureliaVillaMetadata(config)}
      />
    </>
  );
};
