import React, { useState } from 'react';
import {
  Box,
  ChevronDown,
  ChevronUp,
  Compass,
  Eye,
  Footprints,
  Home,
  Layers,
  Map as MapIcon,
  Scissors,
  Sliders,
  Sun,
} from 'lucide-react';
import { useViewerStore } from '../store/viewerStore';
import { ViewMode } from '../types/house';
import { QualityPreset } from '../engine/assets/quality/QualityManager';

function formatSunTime(hours: number): string {
  const h24 = Math.floor(hours);
  const mins = Math.round((hours - h24) * 60);
  const period = h24 >= 12 ? 'PM' : 'AM';
  const h12 = h24 % 12 === 0 ? 12 : h24 % 12;
  return `${h12}:${mins.toString().padStart(2, '0')} ${period}`;
}

const VIEW_MODES: { id: ViewMode; label: string; icon: React.FC<{ className?: string }> }[] = [
  { id: 'exterior', label: 'Exterior', icon: Home },
  { id: 'dollhouse', label: 'Dollhouse', icon: Box },
  { id: 'plan', label: 'Plan', icon: MapIcon },
  { id: 'walkthrough', label: 'Walk', icon: Footprints },
];

export const ControlPanel: React.FC = () => {
  const config = useViewerStore((s) => s.config);
  const viewMode = useViewerStore((s) => s.viewMode);
  const setViewMode = useViewerStore((s) => s.setViewMode);
  const activeLevelId = useViewerStore((s) => s.activeLevelId);
  const setActiveLevelId = useViewerStore((s) => s.setActiveLevelId);
  const selectedRoomId = useViewerStore((s) => s.selectedRoomId);
  const selectRoom = useViewerStore((s) => s.selectRoom);
  const walkInsideRoom = useViewerStore((s) => s.walkInsideRoom);
  const dollhouseCutOffset = useViewerStore((s) => s.dollhouseCutOffset);
  const setDollhouseCutOffset = useViewerStore((s) => s.setDollhouseCutOffset);
  const sunTimeHours = useViewerStore((s) => s.sunTimeHours);
  const setSunTimeHours = useViewerStore((s) => s.setSunTimeHours);
  const qualityPreset = useViewerStore((s) => s.qualityPreset);
  const setQualityPreset = useViewerStore((s) => s.setQualityPreset);
  const controlsVisible = useViewerStore((s) => s.controlsVisible);
  const performanceStats = useViewerStore((s) => s.performanceStats);

  const [mobileExpanded, setMobileExpanded] = useState(false);

  if (!controlsVisible || viewMode === 'walkthrough') return null;

  const activeLevel = config.levels.find((l) => l.id === activeLevelId) ?? config.levels[0];
  const levelRooms = config.rooms.filter((r) => r.levelId === activeLevelId);
  const selectedRoom = levelRooms.find((r) => r.id === selectedRoomId) ?? null;
  const materialMap = new Map(config.materials.map((m) => [m.id, m.name]));

  const panelBody = (
    <div className="space-y-4">
      {/* Project Header */}
      <div className="border-b border-slate-800 pb-3">
        <div className="flex items-center justify-between">
          <h1 className="text-sm font-bold text-white tracking-tight">{config.project.name}</h1>
          <span className="text-[10px] px-2 py-0.5 rounded-full bg-slate-800 text-[#f2b84b] font-mono">
            {config.project.id}
          </span>
        </div>
        <p className="text-[11px] text-slate-400 mt-0.5">
          {config.site.plotWidth}×{config.site.plotDepth} ft Plot · 4BHK Modern Duplex
        </p>
      </div>

      {/* View Mode Switcher */}
      <div>
        <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 mb-1.5 flex items-center gap-1.5">
          <Eye className="w-3.5 h-3.5 text-[#f2b84b]" />
          <span>View Mode</span>
        </div>
        <div className="grid grid-cols-4 gap-1.5">
          {VIEW_MODES.map((m) => {
            const Icon = m.icon;
            const active = viewMode === m.id;
            return (
              <button
                key={m.id}
                type="button"
                onClick={() => setViewMode(m.id)}
                className={`min-h-[42px] rounded-lg flex flex-col items-center justify-center gap-0.5 text-[11px] font-medium border transition-colors ${
                  active
                    ? 'bg-[#f2b84b] text-[#0d1117] border-[#f2b84b] font-semibold'
                    : 'bg-[#1a2230] text-slate-300 border-slate-700 hover:border-slate-500'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{m.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Level Selector */}
      <div>
        <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 mb-1.5 flex items-center gap-1.5">
          <Layers className="w-3.5 h-3.5 text-[#f2b84b]" />
          <span>Level</span>
        </div>
        <div className="grid grid-cols-3 gap-1.5">
          {config.levels.map((lvl) => {
            const active = lvl.id === activeLevelId;
            return (
              <button
                key={lvl.id}
                type="button"
                onClick={() => setActiveLevelId(lvl.id)}
                className={`min-h-[38px] px-2 rounded-lg text-xs font-medium border transition-colors ${
                  active
                    ? 'bg-slate-200 text-[#0d1117] border-slate-200 font-semibold'
                    : 'bg-[#1a2230] text-slate-300 border-slate-700 hover:border-slate-500'
                }`}
              >
                {lvl.name.replace(' Floor', '').replace(' Terrace', '')}
              </button>
            );
          })}
        </div>
      </div>

      {/* Dollhouse Wall Section Slider */}
      {viewMode === 'dollhouse' && (
        <div className="bg-[#1a2230]/80 border border-slate-700/70 rounded-xl p-2.5">
          <div className="flex items-center justify-between text-xs mb-1.5">
            <span className="flex items-center gap-1.5 text-slate-300 font-medium">
              <Scissors className="w-3.5 h-3.5 text-[#f2b84b]" />
              Wall Cut Height
            </span>
            <span className="font-mono text-[#f2b84b]">{dollhouseCutOffset.toFixed(1)} ft</span>
          </div>
          <input
            type="range"
            min={2.5}
            max={activeLevel.clearHeight + 0.5}
            step={0.5}
            value={dollhouseCutOffset}
            onChange={(e) => setDollhouseCutOffset(parseFloat(e.target.value))}
            aria-label="Wall section cut height"
            className="w-full accent-[#f2b84b] cursor-pointer"
          />
        </div>
      )}

      {/* Sunlight Time Slider */}
      <div className="bg-[#1a2230]/80 border border-slate-700/70 rounded-xl p-2.5">
        <div className="flex items-center justify-between text-xs mb-1.5">
          <span className="flex items-center gap-1.5 text-slate-300 font-medium">
            <Sun className="w-3.5 h-3.5 text-[#f2b84b]" />
            Sunlight (East Facing)
          </span>
          <span className="font-mono text-[#f2b84b]">{formatSunTime(sunTimeHours)}</span>
        </div>
        <input
          type="range"
          min={7.0}
          max={18.5}
          step={0.25}
          value={sunTimeHours}
          onChange={(e) => setSunTimeHours(parseFloat(e.target.value))}
          aria-label="Sunlight time of day"
          className="w-full accent-[#f2b84b] cursor-pointer"
        />
      </div>

      {/* Graphics Quality Preset */}
      <div>
        <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 mb-1.5 flex items-center gap-1.5">
          <Sliders className="w-3.5 h-3.5 text-[#f2b84b]" />
          <span>Graphics Quality</span>
        </div>
        <div className="grid grid-cols-3 gap-1.5">
          {(['low', 'medium', 'high'] as QualityPreset[]).map((qId) => (
            <button
              key={qId}
              type="button"
              onClick={() => setQualityPreset(qId)}
              className={`min-h-[34px] px-2 rounded-lg text-[11px] font-medium uppercase border transition-colors ${
                qualityPreset === qId
                  ? 'bg-[#f2b84b] text-[#0d1117] border-[#f2b84b] font-semibold'
                  : 'bg-[#1a2230] text-slate-300 border-slate-700 hover:border-slate-500'
              }`}
            >
              {qId}
            </button>
          ))}
        </div>
      </div>

      {/* Room List for Active Level */}
      <div>
        <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 mb-1.5 flex items-center justify-between">
          <span className="flex items-center gap-1.5">
            <Compass className="w-3.5 h-3.5 text-[#f2b84b]" />
            <span>Rooms ({levelRooms.length})</span>
          </span>
          {selectedRoom && (
            <button
              type="button"
              onClick={() => selectRoom(null, false)}
              className="text-[10px] text-slate-400 hover:text-white underline"
            >
              Clear
            </button>
          )}
        </div>
        <div className="max-h-44 overflow-y-auto space-y-1 pr-1">
          {levelRooms.map((room) => {
            const isSelected = room.id === selectedRoomId;
            return (
              <button
                key={room.id}
                type="button"
                onClick={() => selectRoom(room.id, true)}
                className={`w-full text-left px-2.5 py-2 rounded-lg text-xs flex items-center justify-between border transition-colors ${
                  isSelected
                    ? 'bg-[#f2b84b]/15 border-[#f2b84b] text-[#f2b84b] font-semibold'
                    : 'bg-[#1a2230]/60 border-slate-800 text-slate-300 hover:border-slate-600'
                }`}
              >
                <span className="truncate">{room.name}</span>
                <span className="text-[10px] font-mono text-slate-400 ml-2 shrink-0">
                  {Math.round(room.netAreaSqFt)} sq ft
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Selected Room Metadata Card */}
      {selectedRoom && (
        <div className="bg-[#0d1117] border border-[#f2b84b]/50 rounded-xl p-3 space-y-2">
          <div className="flex items-start justify-between gap-2">
            <div>
              <h3 className="text-xs font-bold text-[#f2b84b]">{selectedRoom.name}</h3>
              <p className="text-[10px] text-slate-400 font-mono">
                {selectedRoom.id} · {activeLevel.name}
              </p>
            </div>
            {!selectedRoom.isVoid && (
              <button
                type="button"
                onClick={() => walkInsideRoom(selectedRoom)}
                className="px-2.5 py-1.5 rounded-lg bg-[#f2b84b] hover:bg-[#f5c565] text-[#0d1117] text-[11px] font-semibold flex items-center gap-1 shrink-0"
              >
                <Footprints className="w-3 h-3" />
                <span>Walk inside</span>
              </button>
            )}
          </div>
          <div className="grid grid-cols-2 gap-1.5 text-[11px] text-slate-300">
            <div>
              <span className="text-slate-500 block text-[10px]">Dimensions</span>
              {selectedRoom.finishedDimensions}
            </div>
            <div>
              <span className="text-slate-500 block text-[10px]">Net Area</span>
              {selectedRoom.netAreaSqFt.toFixed(1)} sq ft
            </div>
            <div>
              <span className="text-slate-500 block text-[10px]">Floor Finish</span>
              {materialMap.get(selectedRoom.floorMaterial) ?? 'Unavailable'}
            </div>
            <div>
              <span className="text-slate-500 block text-[10px]">Wall Finish</span>
              {materialMap.get(selectedRoom.wallMaterial) ?? 'Unavailable'}
            </div>
          </div>
          <p className="text-[11px] text-slate-400 leading-snug border-t border-slate-800 pt-1.5">
            {selectedRoom.furnitureSummary}
          </p>
        </div>
      )}

      {/* Subtle WebGL Stats */}
      <div className="text-[10px] text-slate-500 flex items-center justify-between pt-1 border-t border-slate-800/80 font-mono">
        <span>Calls: {performanceStats.drawCalls}</span>
        <span>Tris: {performanceStats.triangles.toLocaleString()}</span>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop Left Sidebar */}
      <aside
        aria-label="Villa controls"
        className="hidden md:block fixed top-[116px] left-4 bottom-4 w-72 z-20 bg-[#131922]/92 border border-slate-700/80 rounded-2xl p-3.5 shadow-2xl backdrop-blur-md overflow-y-auto"
      >
        {panelBody}
      </aside>

      {/* Mobile Bottom Sheet */}
      <aside
        aria-label="Mobile villa controls"
        className="md:hidden fixed bottom-0 left-0 right-0 z-20 bg-[#131922]/95 border-t border-slate-700 rounded-t-2xl shadow-2xl backdrop-blur-md"
      >
        <button
          type="button"
          onClick={() => setMobileExpanded(!mobileExpanded)}
          className="w-full min-h-[46px] px-4 flex items-center justify-between text-xs font-semibold text-slate-200"
        >
          <span>
            {activeLevel.name} · {VIEW_MODES.find((v) => v.id === viewMode)?.label} Mode
          </span>
          <span className="flex items-center gap-1 text-[#f2b84b]">
            <span>{mobileExpanded ? 'Hide' : 'Controls'}</span>
            {mobileExpanded ? <ChevronDown className="w-4 h-4" /> : <ChevronUp className="w-4 h-4" />}
          </span>
        </button>
        {mobileExpanded && <div className="px-4 pb-5 max-h-[62dvh] overflow-y-auto">{panelBody}</div>}
      </aside>
    </>
  );
};
