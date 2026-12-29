import { create } from 'zustand';
import { ParametricBuildingModel } from '../phase4/parametricTypes';

const STORAGE_KEY = 'vmakitec_phase5_editor_v1';

export interface SavedVersion {
  id: string;
  label: string;
  savedAt: string;
  snapshot: ParametricBuildingModel;
}

export interface EditorLayers {
  walls: boolean;
  pillars: boolean;
  roof: boolean;
  stairs: boolean;
  railings: boolean;
  measurements: boolean;
}

interface EditorState {
  model: ParametricBuildingModel | null;
  undoStack: ParametricBuildingModel[];
  redoStack: ParametricBuildingModel[];
  versions: SavedVersion[];
  selectedId: string | null;
  gridSnap: number;
  lastSavedAt: string | null;
  layers: EditorLayers;
  materialColors: Record<string, string>;

  setInitialModel: (m: ParametricBuildingModel) => void;
  applyModelEdit: (updater: (cur: ParametricBuildingModel) => ParametricBuildingModel, pushUndo?: boolean) => void;
  undo: () => void;
  redo: () => void;
  saveVersion: (label: string) => void;
  restoreVersion: (id: string) => void;
  selectObject: (id: string | null) => void;
  setGridSnap: (s: number) => void;
  toggleLayer: (k: keyof EditorLayers) => void;
  setMaterialColor: (key: string, hex: string) => void;
}

function deepClone<T>(obj: T): T {
  return JSON.parse(JSON.stringify(obj)) as T;
}

function persist(model: ParametricBuildingModel | null, versions: SavedVersion[]) {
  if (typeof window === 'undefined' || !model) return;
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ model, versions: versions.slice(0, 15) }));
  } catch {
    // Ignore storage quota errors
  }
}

export const usePhase5EditorStore = create<EditorState>((set, get) => ({
  model: null,
  undoStack: [],
  redoStack: [],
  versions: [],
  selectedId: null,
  gridSnap: 0.05,
  lastSavedAt: null,
  layers: {
    walls: true,
    pillars: true,
    roof: true,
    stairs: true,
    railings: true,
    measurements: true,
  },
  materialColors: {
    walls: '#e4ddd0',
    roof: '#7d858f',
    pillars: '#9aa1a9',
    railings: '#64748b',
  },

  setInitialModel: (m) => {
    const clean = deepClone(m);
    const now = new Date().toLocaleTimeString();
    set({ model: clean, undoStack: [], redoStack: [], selectedId: null, lastSavedAt: now });
    persist(clean, get().versions);
  },

  applyModelEdit: (updater, pushUndo = true) => {
    const cur = get().model;
    if (!cur) return;
    const next = updater(deepClone(cur));
    const undoStack = pushUndo ? [...get().undoStack.slice(-29), deepClone(cur)] : get().undoStack;
    const now = new Date().toLocaleTimeString();
    set({ model: next, undoStack, redoStack: [], lastSavedAt: now });
    persist(next, get().versions);
  },

  undo: () => {
    const { undoStack, redoStack, model, versions } = get();
    if (!model || undoStack.length === 0) return;
    const prev = undoStack[undoStack.length - 1];
    const nextUndo = undoStack.slice(0, -1);
    const nextRedo = [...redoStack, deepClone(model)];
    set({ model: prev, undoStack: nextUndo, redoStack: nextRedo, lastSavedAt: new Date().toLocaleTimeString() });
    persist(prev, versions);
  },

  redo: () => {
    const { undoStack, redoStack, model, versions } = get();
    if (!model || redoStack.length === 0) return;
    const nxt = redoStack[redoStack.length - 1];
    const nextRedo = redoStack.slice(0, -1);
    const nextUndo = [...undoStack, deepClone(model)];
    set({ model: nxt, undoStack: nextUndo, redoStack: nextRedo, lastSavedAt: new Date().toLocaleTimeString() });
    persist(nxt, versions);
  },

  saveVersion: (label) => {
    const { model, versions } = get();
    if (!model) return;
    const v: SavedVersion = {
      id: `v-${Date.now().toString(36)}`,
      label: label.trim() || `Snapshot ${versions.length + 1}`,
      savedAt: new Date().toLocaleTimeString(),
      snapshot: deepClone(model),
    };
    const nextVersions = [v, ...versions].slice(0, 15);
    set({ versions: nextVersions });
    persist(model, nextVersions);
  },

  restoreVersion: (id) => {
    const { versions, model, undoStack } = get();
    const target = versions.find((v) => v.id === id);
    if (!target) return;
    const nextUndo = model ? [...undoStack.slice(-29), deepClone(model)] : undoStack;
    const restored = deepClone(target.snapshot);
    set({ model: restored, undoStack: nextUndo, redoStack: [], lastSavedAt: new Date().toLocaleTimeString() });
    persist(restored, versions);
  },

  selectObject: (id) => set({ selectedId: id }),
  setGridSnap: (s) => set({ gridSnap: s }),
  toggleLayer: (k) => set((st) => ({ layers: { ...st.layers, [k]: !st.layers[k] } })),
  setMaterialColor: (key, hex) => set((st) => ({ materialColors: { ...st.materialColors, [key]: hex } })),
}));

