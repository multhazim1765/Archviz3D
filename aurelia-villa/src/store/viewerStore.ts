import { create } from 'zustand';
import { AURELIA_CONFIG } from '../config/aureliaConfig';
import { CameraPreset, HouseConfig, RoomConfig, ViewMode } from '../types/house';
import { QualityPreset } from '../engine/assets/quality/QualityManager';

export interface WalkthroughState {
  position: [number, number, number]; // [x, footY, z]
  yaw: number;
  pitch: number;
  moveForward: number; // -1..1
  moveRight: number;   // -1..1
  sprint: boolean;
}

interface ViewerState {
  config: HouseConfig;
  viewMode: ViewMode;
  activeLevelId: string;
  selectedRoomId: string | null;
  cameraPreset: CameraPreset;
  cameraRequestNonce: number;
  dollhouseCutOffset: number; // Offset above active level elevation
  sunTimeHours: number;       // 7.0 (7:00 AM) to 18.5 (6:30 PM)
  showFurniture: boolean;
  showLabels: boolean;
  autoRotate: boolean;
  qualityPreset: QualityPreset;
  controlsVisible: boolean;
  promptDialogOpen: boolean;
  helpDialogOpen: boolean;
  screenshotRequested: number;
  walkthrough: WalkthroughState;
  performanceStats: {
    drawCalls: number;
    triangles: number;
  };

  setViewMode: (mode: ViewMode) => void;
  setActiveLevelId: (levelId: string) => void;
  stepLevel: (delta: 1 | -1) => void;
  selectRoom: (roomId: string | null, focusCamera?: boolean) => void;
  triggerCameraPreset: (preset: CameraPreset) => void;
  setDollhouseCutOffset: (offset: number) => void;
  setSunTimeHours: (hours: number) => void;
  toggleFurniture: () => void;
  toggleLabels: () => void;
  toggleAutoRotate: () => void;
  setQualityPreset: (preset: QualityPreset) => void;
  toggleControlsVisible: () => void;
  setPromptDialogOpen: (open: boolean) => void;
  setHelpDialogOpen: (open: boolean) => void;
  requestScreenshot: () => void;
  walkInsideRoom: (room: RoomConfig) => void;
  setWalkthroughPose: (pos: [number, number, number], yaw?: number, pitch?: number) => void;
  setJoystickInput: (forward: number, right: number) => void;
  setSprint: (sprint: boolean) => void;
  setPerformanceStats: (drawCalls: number, triangles: number) => void;
}

export const useViewerStore = create<ViewerState>((set, get) => ({
  config: AURELIA_CONFIG,
  viewMode: 'exterior',
  activeLevelId: 'ground',
  selectedRoomId: null,
  cameraPreset: 'home',
  cameraRequestNonce: 0,
  dollhouseCutOffset: 8.5,
  sunTimeHours: 10.5,
  showFurniture: true,
  showLabels: true,
  autoRotate: false,
  qualityPreset: 'medium',
  controlsVisible: true,
  promptDialogOpen: false,
  helpDialogOpen: false,
  screenshotRequested: 0,
  walkthrough: {
    position: [20.0, 1.5, 6.0],
    yaw: Math.PI, // Facing into house (+Z)
    pitch: 0,
    moveForward: 0,
    moveRight: 0,
    sprint: false,
  },
  performanceStats: {
    drawCalls: 0,
    triangles: 0,
  },

  setViewMode: (mode) =>
    set((s) => ({
      viewMode: mode,
      autoRotate: mode === 'walkthrough' ? false : s.autoRotate,
      cameraRequestNonce: s.cameraRequestNonce + 1,
    })),

  setActiveLevelId: (levelId) => {
    const level = get().config.levels.find((l) => l.id === levelId);
    if (!level) return;
    set((s) => ({
      activeLevelId: levelId,
      dollhouseCutOffset: level.dollhouseCutOffset,
      selectedRoomId: null,
      cameraRequestNonce: s.cameraRequestNonce + 1,
    }));
  },

  stepLevel: (delta) => {
    const { config, activeLevelId } = get();
    const idx = config.levels.findIndex((l) => l.id === activeLevelId);
    if (idx === -1) return;
    const nextIdx = Math.max(0, Math.min(config.levels.length - 1, idx + delta));
    if (nextIdx !== idx) {
      get().setActiveLevelId(config.levels[nextIdx].id);
    }
  },

  selectRoom: (roomId, focusCamera = true) => {
    if (!roomId) {
      set({ selectedRoomId: null });
      return;
    }
    const room = get().config.rooms.find((r) => r.id === roomId);
    if (!room) return;
    set((s) => ({
      selectedRoomId: roomId,
      activeLevelId: room.levelId,
      viewMode: focusCamera && s.viewMode === 'exterior' && !room.isOutdoor ? 'dollhouse' : s.viewMode,
      cameraRequestNonce: focusCamera ? s.cameraRequestNonce + 1 : s.cameraRequestNonce,
    }));
  },

  triggerCameraPreset: (preset) =>
    set((s) => ({
      cameraPreset: preset,
      selectedRoomId: null,
      cameraRequestNonce: s.cameraRequestNonce + 1,
    })),

  setDollhouseCutOffset: (offset) => set({ dollhouseCutOffset: offset }),
  setSunTimeHours: (hours) => set({ sunTimeHours: Math.max(7.0, Math.min(18.5, hours)) }),
  toggleFurniture: () => set((s) => ({ showFurniture: !s.showFurniture })),
  toggleLabels: () => set((s) => ({ showLabels: !s.showLabels })),
  toggleAutoRotate: () => set((s) => ({ autoRotate: !s.autoRotate })),
  setQualityPreset: (preset) => set({ qualityPreset: preset }),
  toggleControlsVisible: () => set((s) => ({ controlsVisible: !s.controlsVisible })),
  setPromptDialogOpen: (open) => set({ promptDialogOpen: open }),
  setHelpDialogOpen: (open) => set({ helpDialogOpen: open }),
  requestScreenshot: () => set((s) => ({ screenshotRequested: s.screenshotRequested + 1 })),

  walkInsideRoom: (room) =>
    set((s) => ({
      viewMode: 'walkthrough',
      activeLevelId: room.levelId,
      selectedRoomId: room.id,
      autoRotate: false,
      walkthrough: {
        ...s.walkthrough,
        position: [...room.spawnPoint],
        yaw: 0,
        pitch: 0,
        moveForward: 0,
        moveRight: 0,
      },
    })),

  setWalkthroughPose: (pos, yaw, pitch) =>
    set((s) => ({
      walkthrough: {
        ...s.walkthrough,
        position: pos,
        yaw: yaw ?? s.walkthrough.yaw,
        pitch: pitch ?? s.walkthrough.pitch,
      },
    })),

  setJoystickInput: (forward, right) =>
    set((s) => ({
      walkthrough: {
        ...s.walkthrough,
        moveForward: forward,
        moveRight: right,
      },
    })),

  setSprint: (sprint) =>
    set((s) => ({
      walkthrough: {
        ...s.walkthrough,
        sprint,
      },
    })),

  setPerformanceStats: (drawCalls, triangles) =>
    set({ performanceStats: { drawCalls, triangles } }),
}));
