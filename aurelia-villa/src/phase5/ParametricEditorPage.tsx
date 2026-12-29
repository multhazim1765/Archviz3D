import React, { useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { Html, Line, OrbitControls } from '@react-three/drei';
import {
  ArrowLeft,
  Camera,
  Check,
  Download,
  History,
  Redo2,
  Save,
  Sparkles,
  Sun,
  Undo2,
  X,
} from 'lucide-react';
import { ParametricModel3D } from '../phase4/ParametricModel3D';
import { ExportPreviewModal } from '../phase6/ExportPreviewModal';
import {
  CollisionAABB,
  compute2DPlanSegments,
  computeCollisionBounds,
  computeDerivedRoofBounds,
  computeMeasurementOverlays,
  resolveWalkCollision,
} from './derivedGeometry';
import { EditorLayers, usePhase5EditorStore } from './editorStore';

const CAD_API = '/cad-api';

type ViewPreset = 'orbit' | 'walk' | 'dollhouse' | 'plan' | 'front' | 'rear' | 'left' | 'right' | 'section';

interface DiffOp {
  op_id: string;
  op: string;
  target_id: string;
  field: string;
  old_value: unknown;
  new_value: unknown;
  summary: string;
}

interface Proposal {
  instruction: string;
  operations: DiffOp[];
  untouched_component_ids: string[];
  warnings: string[];
}

const CAMERA_RIG: Record<Exclude<ViewPreset, 'walk'>, { pos: [number, number, number]; target: [number, number, number] }> = {
  orbit: { pos: [5.8, 4.1, -6.6], target: [0, 1.3, 0] },
  dollhouse: { pos: [5.6, 5.2, -5.6], target: [0, 0.9, 0] },
  plan: { pos: [0, 10.5, -0.01], target: [0, 0, 0] },
  front: { pos: [0, 1.9, -7.8], target: [0, 1.7, 0] },
  rear: { pos: [0, 1.9, 7.8], target: [0, 1.7, 0] },
  left: { pos: [-7.8, 1.9, 0], target: [0, 1.7, 0] },
  right: { pos: [7.8, 1.9, 0], target: [0, 1.7, 0] },
  section: { pos: [0.0, 2.2, -6.8], target: [0, 1.6, 0] },
};

const CameraRigController: React.FC<{ preset: ViewPreset; collisionBoxes: CollisionAABB[] }> = ({
  preset,
  collisionBoxes,
}) => {
  const { camera } = useThree();
  const keys = useRef<Set<string>>(new Set());
  const posRef = useRef(new THREE.Vector3(0, 1.62, -4.6));
  const yawRef = useRef(0);

  useEffect(() => {
    if (preset === 'walk') {
      posRef.current.set(0, 1.62, -4.6);
      yawRef.current = 0;
      camera.position.copy(posRef.current);
      camera.lookAt(0, 1.55, 0);
      return;
    }
    const cfg = CAMERA_RIG[preset];
    camera.position.set(...cfg.pos);
    camera.lookAt(...cfg.target);
  }, [preset, camera]);

  useEffect(() => {
    if (preset !== 'walk') return;
    const onDown = (e: KeyboardEvent) => keys.current.add(e.key.toLowerCase());
    const onUp = (e: KeyboardEvent) => keys.current.delete(e.key.toLowerCase());
    window.addEventListener('keydown', onDown);
    window.addEventListener('keyup', onUp);
    return () => {
      window.removeEventListener('keydown', onDown);
      window.removeEventListener('keyup', onUp);
    };
  }, [preset]);

  useFrame((_, delta) => {
    if (preset !== 'walk') return;
    const dt = Math.min(delta, 0.05);
    const speed = 2.6 * dt;
    if (keys.current.has('arrowleft') || keys.current.has('q')) yawRef.current += 1.6 * dt;
    if (keys.current.has('arrowright') || keys.current.has('e')) yawRef.current -= 1.6 * dt;

    let fwd = 0;
    let strafe = 0;
    if (keys.current.has('w') || keys.current.has('arrowup')) fwd += 1;
    if (keys.current.has('s') || keys.current.has('arrowdown')) fwd -= 1;
    if (keys.current.has('a')) strafe -= 1;
    if (keys.current.has('d')) strafe += 1;

    const dx = (-Math.sin(yawRef.current) * fwd + Math.cos(yawRef.current) * strafe) * speed;
    const dz = (Math.cos(yawRef.current) * fwd + Math.sin(yawRef.current) * strafe) * speed;
    const [nx, nz] = resolveWalkCollision(
      posRef.current.x,
      posRef.current.z,
      posRef.current.x + dx,
      posRef.current.z + dz,
      collisionBoxes
    );
    posRef.current.set(nx, 1.62, nz);
    camera.position.copy(posRef.current);
    camera.lookAt(nx - Math.sin(yawRef.current) * 2, 1.55, nz + Math.cos(yawRef.current) * 2);
  });

  return null;
};

export const ParametricEditorPage: React.FC = () => {
  const {
    model,
    undoStack,
    redoStack,
    versions,
    selectedId,
    gridSnap,
    lastSavedAt,
    layers,
    materialColors,
    setInitialModel,
    applyModelEdit,
    undo,
    redo,
    saveVersion,
    restoreVersion,
    selectObject,
    setGridSnap,
    toggleLayer,
    setMaterialColor,
  } = usePhase5EditorStore();

  const [preset, setPreset] = useState<ViewPreset>('orbit');
  const [sunHour, setSunHour] = useState(11);
  const [aiInput, setAiInput] = useState('Extend the front and rear roofs by 1.20 metres');
  const [proposal, setProposal] = useState<Proposal | null>(null);
  const [versionLabel, setVersionLabel] = useState('');
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [exportOpen, setExportOpen] = useState(false);
  const canvasHostRef = useRef<HTMLDivElement | null>(null);
  const exportGroupRef = useRef<THREE.Group | null>(null);

  useEffect(() => {
    fetch(`${CAD_API}/phase4/build`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ preset: 'ticket-sloped-gable', tolerance_m: 0.01 }),
    })
      .then((r) => r.json())
      .then((d) => {
        if (d?.model) setInitialModel(d.model);
      })
      .catch(() => setStatusMsg('Could not reach CAD Engine on localhost:8010.'));
  }, [setInitialModel]);

  const roofBounds = useMemo(() => (model ? computeDerivedRoofBounds(model) : null), [model]);
  const planSegs = useMemo(() => (model ? compute2DPlanSegments(model) : []), [model]);
  const collisionBoxes = useMemo(() => (model ? computeCollisionBounds(model) : []), [model]);
  const overlays = useMemo(() => (model ? computeMeasurementOverlays(model) : []), [model]);

  const clipPlanes = useMemo(() => {
    if (preset === 'dollhouse') return [new THREE.Plane(new THREE.Vector3(0, -1, 0), 1.95)];
    if (preset === 'section') return [new THREE.Plane(new THREE.Vector3(1, 0, 0), 0.0)];
    return [];
  }, [preset]);

  const sunPos: [number, number, number] = useMemo(() => {
    const t = ((sunHour - 6) / 12) * Math.PI;
    return [Math.cos(t) * 10, Math.max(2.5, Math.sin(t) * 11), -6];
  }, [sunHour]);

  const captureScreenshot = () => {
    const canvas = canvasHostRef.current?.querySelector('canvas');
    if (!canvas) return;
    const url = canvas.toDataURL('image/png');
    const a = document.createElement('a');
    a.href = url;
    a.download = `vmakitec-phase5-${preset}.png`;
    a.click();
    setStatusMsg(`Captured PNG screenshot (${preset}).`);
  };

  const snap = (v: number) => Math.round(v / gridSnap) * gridSnap;

  const updateRoofField = (field: 'overhang_front_m' | 'overhang_rear_m' | 'projection_thickness_m' | 'wall_top_h_m' | 'wall_projection_left_m' | 'wall_projection_right_m', val: number) => {
    if (!Number.isFinite(val)) return;
    applyModelEdit((cur) => {
      if (!cur.roof) return cur;
      const snapped = Number(snap(val).toFixed(3));
      cur.roof[field] = snapped;
      if (field === 'wall_top_h_m') {
        cur.pillars.forEach((p) => { p.top_y_m = snapped; });
        cur.walls.forEach((w) => { w.height_m = Number((snapped - w.base_y_m).toFixed(3)); });
      }
      return cur;
    });
  };

  const proposeAI = async () => {
    if (!model) return;
    setStatusMsg(null);
    const r = await fetch(`${CAD_API}/phase5/ai/propose`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ model, instruction: aiInput }),
    });
    const data = await r.json();
    setProposal(data);
  };

  const applyAI = async () => {
    if (!model || !proposal || proposal.operations.length === 0) return;
    const r = await fetch(`${CAD_API}/phase5/ai/apply`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ model, operations: proposal.operations }),
    });
    const data = await r.json();
    if (data?.model) {
      applyModelEdit(() => data.model, true);
      setStatusMsg(`Applied ${data.applied_count} AI diff operation(s). Undo available.`);
      setProposal(null);
    }
  };

  return (
    <div className="h-dvh w-screen bg-[#0d1117] text-slate-100 flex flex-col overflow-hidden">
      {/* Navbar */}
      <header className="h-14 border-b border-slate-800 px-4 flex items-center justify-between gap-3 bg-[#0d1117] shrink-0">
        <div className="flex items-center gap-3">
          <a href="/parametric-3d" className="p-1.5 rounded-lg bg-[#161b22] border border-slate-700 hover:bg-[#1f2937]">
            <ArrowLeft className="w-4 h-4" />
          </a>
          <div>
            <h1 className="text-sm font-bold text-white leading-none">
              Phase 5 — Interactive 3D Walkthrough &amp; Architectural Editor
            </h1>
            <p className="text-[11px] text-slate-400">
              Single shared model · Synced 2D Plan, 3D Mesh, Overlays &amp; Collisions
              {lastSavedAt ? ` · Auto-saved ${lastSavedAt}` : ''}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            data-testid="undo-btn"
            disabled={undoStack.length === 0}
            onClick={undo}
            className="px-2.5 py-1.5 rounded-lg bg-[#161b22] border border-slate-700 text-[11px] font-semibold inline-flex items-center gap-1 disabled:opacity-40"
          >
            <Undo2 className="w-3.5 h-3.5" /> Undo ({undoStack.length})
          </button>
          <button
            type="button"
            data-testid="redo-btn"
            disabled={redoStack.length === 0}
            onClick={redo}
            className="px-2.5 py-1.5 rounded-lg bg-[#161b22] border border-slate-700 text-[11px] font-semibold inline-flex items-center gap-1 disabled:opacity-40"
          >
            <Redo2 className="w-3.5 h-3.5" /> Redo ({redoStack.length})
          </button>
          <button
            type="button"
            data-testid="screenshot-btn"
            onClick={captureScreenshot}
            className="px-3 py-1.5 rounded-lg bg-[#161b22] border border-slate-700 text-slate-100 text-[11px] font-semibold inline-flex items-center gap-1.5"
          >
            <Camera className="w-3.5 h-3.5" /> Screenshot
          </button>
          <button
            type="button"
            data-testid="open-export-btn"
            disabled={!model}
            onClick={() => setExportOpen(true)}
            className="px-3 py-1.5 rounded-lg bg-[#f2b84b] text-[#0d1117] text-[11px] font-bold inline-flex items-center gap-1.5 disabled:opacity-40"
          >
            <Download className="w-3.5 h-3.5" /> Export (Phase 6)
          </button>
        </div>
      </header>

      <div className="flex-1 min-h-0 grid grid-cols-1 lg:grid-cols-[260px_1fr_330px]">
        {/* Left: Views, Daylight, Layers, Live 2D Plan */}
        <aside className="border-r border-slate-800 p-3 space-y-3 overflow-y-auto bg-[#0f141b] text-xs">
          <div className="space-y-1.5">
            <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400">View Modes (9)</div>
            <div className="grid grid-cols-3 gap-1">
              {(['orbit', 'walk', 'dollhouse', 'plan', 'front', 'rear', 'left', 'right', 'section'] as ViewPreset[]).map((v) => (
                <button
                  key={v}
                  type="button"
                  data-testid={`view-${v}`}
                  onClick={() => setPreset(v)}
                  className={`py-1.5 rounded-lg text-[10px] font-bold capitalize border ${
                    preset === v
                      ? 'bg-[#f2b84b] text-[#0d1117] border-[#f2b84b]'
                      : 'bg-[#161b22] border-slate-700 text-slate-200'
                  }`}
                >
                  {v}
                </button>
              ))}
            </div>
            {preset === 'walk' && (
              <p className="text-[10px] text-sky-300 font-mono">WASD move · Q/E or Arrows turn · Active collision sliding</p>
            )}
          </div>

          {/* Daylight slider */}
          <div className="bg-[#161b22] border border-slate-800 rounded-xl p-2.5 space-y-1">
            <div className="flex justify-between text-[11px]">
              <span className="inline-flex items-center gap-1 text-amber-300 font-semibold"><Sun className="w-3.5 h-3.5" /> Daylight</span>
              <span className="font-mono">{sunHour}:00</span>
            </div>
            <input type="range" min={6} max={18} step={0.5} value={sunHour} onChange={(e) => setSunHour(Number(e.target.value))} className="w-full accent-[#f2b84b]" />
          </div>

          {/* Layers */}
          <div className="space-y-1">
            <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Layers</div>
            <div className="grid grid-cols-2 gap-1">
              {(Object.keys(layers) as (keyof EditorLayers)[]).map((k) => (
                <label key={k} className="flex items-center gap-1.5 bg-[#161b22] border border-slate-800 rounded px-2 py-1 text-[10px] capitalize cursor-pointer">
                  <input type="checkbox" checked={layers[k]} onChange={() => toggleLayer(k)} className="accent-[#f2b84b]" />
                  {k}
                </label>
              ))}
            </div>
          </div>

          {/* Synchronized Live 2D Plan SVG */}
          <div className="space-y-1">
            <div className="text-[11px] font-bold uppercase tracking-wider text-sky-300 flex justify-between">
              <span>Live 2D Plan</span>
              <span data-testid="collision-count" className="text-[10px] font-mono text-slate-400">{collisionBoxes.length} colliders</span>
            </div>
            <svg
              data-testid="live-2d-plan-svg"
              viewBox="-3.5 -4.8 7.0 9.6"
              className="w-full h-44 bg-[#090e15] border border-slate-700 rounded-xl"
            >
              {planSegs.map((s) => (
                <line
                  key={s.id}
                  x1={s.x1}
                  y1={s.z1}
                  x2={s.x2}
                  y2={s.z2}
                  stroke={
                    s.kind === 'roof' ? '#f2b84b' : s.kind === 'wall' ? '#e2e8f0' : s.kind === 'pillar' ? '#38bdf8' : '#34d399'
                  }
                  strokeWidth={s.kind === 'wall' ? 0.14 : s.kind === 'roof' ? 0.08 : 0.06}
                  strokeDasharray={s.kind === 'roof' ? '0.2 0.15' : undefined}
                />
              ))}
            </svg>
            {roofBounds && (
              <div data-testid="derived-bounds-readout" className="font-mono text-[10px] text-emerald-300 text-center">
                Roof: {roofBounds.widthM.toFixed(2)} m × {roofBounds.depthM.toFixed(2)} m · Ridge: {roofBounds.ridgeY.toFixed(2)} m
              </div>
            )}
          </div>
        </aside>

        {/* Center 3D Viewport */}
        <main ref={canvasHostRef} className="relative bg-[#b9d2e6] min-h-[420px]">
          <Canvas shadows dpr={[1, 2]} gl={{ preserveDrawingBuffer: true, localClippingEnabled: true }}>
            <color attach="background" args={['#b9d2e6']} />
            <ambientLight intensity={0.45} />
            <directionalLight position={sunPos} intensity={2.1} castShadow shadow-mapSize={[2048, 2048]} />
            <directionalLight position={[-6, 5, 6]} intensity={0.5} />
            <CameraRigController preset={preset} collisionBoxes={collisionBoxes} />
            {preset !== 'walk' && <OrbitControls makeDefault enableDamping target={[0, 1.3, 0]} />}
            {model && (
              <group ref={exportGroupRef}>
                <ParametricModel3D
                  model={model}
                  layerVisibility={layers}
                  materialColors={materialColors}
                  clippingPlanes={clipPlanes}
                  selectedId={selectedId}
                  onSelectObject={selectObject}
                />
              </group>
            )}
            {layers.measurements &&
              overlays.map((o) => (
                <group key={o.id}>
                  <Line points={[o.start, o.end]} color="#f2b84b" lineWidth={2} />
                  <Html
                    position={[(o.start[0] + o.end[0]) / 2, (o.start[1] + o.end[1]) / 2 + 0.12, (o.start[2] + o.end[2]) / 2]}
                    center
                    zIndexRange={[10, 0]}
                  >
                    <div className="px-1.5 py-0.5 rounded bg-[#0d1117]/90 border border-[#f2b84b]/60 text-[10px] font-mono text-[#f2b84b] whitespace-nowrap">
                      {o.label}
                    </div>
                  </Html>
                </group>
              ))}
          </Canvas>
          {statusMsg && (
            <div className="absolute top-3 left-3 px-3 py-1.5 rounded-lg bg-[#0d1117]/90 border border-emerald-500/40 text-emerald-200 text-[11px]">
              {statusMsg}
            </div>
          )}
        </main>

        {/* Right: Numeric Editor, Materials, Versions, AI Chat Diff */}
        <aside className="border-l border-slate-800 p-3 space-y-3 overflow-y-auto bg-[#0f141b] text-xs">
          {/* Numeric Dimensions */}
          {model?.roof && (
            <div className="bg-[#161b22] border border-slate-800 rounded-xl p-2.5 space-y-2">
              <div className="flex justify-between items-center">
                <span className="text-[11px] font-bold uppercase text-[#f2b84b]">Numeric Editor</span>
                <select
                  value={gridSnap}
                  onChange={(e) => setGridSnap(Number(e.target.value))}
                  className="bg-[#090e15] border border-slate-700 rounded px-1.5 py-0.5 text-[10px] font-mono"
                >
                  <option value={0.01}>Snap 1 cm</option>
                  <option value={0.05}>Snap 5 cm</option>
                  <option value={0.1}>Snap 10 cm</option>
                </select>
              </div>
              {(
                [
                  ['overhang_front_m', 'Front Roof Overhang (m)'],
                  ['overhang_rear_m', 'Rear Roof Overhang (m)'],
                  ['wall_projection_left_m', 'Left Wall Proj (m)'],
                  ['wall_projection_right_m', 'Right Wall Proj (m)'],
                  ['wall_top_h_m', 'Wall / Pillar Top H (m)'],
                  ['projection_thickness_m', 'Slab Thickness (m)'],
                ] as const
              ).map(([field, label]) => (
                <label key={field} className="flex items-center justify-between gap-2 text-[11px]">
                  <span className="text-slate-300">{label}</span>
                  <input
                    data-testid={`input-${field}`}
                    type="number"
                    step={gridSnap}
                    value={model.roof![field]}
                    onChange={(e) => updateRoofField(field, Number(e.target.value))}
                    className="w-20 px-2 py-1 rounded bg-[#090e15] border border-slate-700 font-mono text-white text-right"
                  />
                </label>
              ))}
              {selectedId && (
                <div className="text-[10px] font-mono text-sky-300 pt-1 border-t border-slate-800">
                  Selected object: <strong>{selectedId}</strong>
                </div>
              )}
            </div>
          )}

          {/* Material Swatches */}
          <div className="bg-[#161b22] border border-slate-800 rounded-xl p-2.5 space-y-1.5">
            <div className="text-[11px] font-bold uppercase text-slate-400">Materials</div>
            <div className="grid grid-cols-2 gap-1.5">
              {(['walls', 'roof', 'pillars', 'railings'] as const).map((k) => (
                <label key={k} className="flex items-center justify-between bg-[#090e15] border border-slate-800 rounded px-2 py-1 text-[10px] capitalize">
                  <span>{k}</span>
                  <input type="color" value={materialColors[k]} onChange={(e) => setMaterialColor(k, e.target.value)} className="w-5 h-5 bg-transparent cursor-pointer" />
                </label>
              ))}
            </div>
          </div>

          {/* AI Chat Diff Editor */}
          <div className="bg-[#161b22] border border-emerald-500/30 rounded-xl p-2.5 space-y-2">
            <div className="text-[11px] font-bold uppercase text-emerald-300 flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5" /> AI Chat Diff Editor
            </div>
            <textarea
              data-testid="ai-chat-input"
              rows={2}
              value={aiInput}
              onChange={(e) => setAiInput(e.target.value)}
              className="w-full px-2 py-1.5 rounded bg-[#090e15] border border-slate-700 text-[11px] text-white"
            />
            <button
              type="button"
              data-testid="ai-propose-btn"
              onClick={proposeAI}
              className="w-full py-1.5 rounded-lg bg-emerald-500/20 hover:bg-emerald-500/30 border border-emerald-400/50 text-emerald-200 font-bold text-[11px]"
            >
              Preview Structured Diff
            </button>
            {proposal && (
              <div data-testid="ai-diff-preview" className="bg-[#090e15] border border-slate-700 rounded-lg p-2 space-y-1.5 text-[10px]">
                <div className="font-bold text-sky-300">
                  Proposed Changes ({proposal.operations.length}) · Untouched preserved: {proposal.untouched_component_ids.length}
                </div>
                {proposal.operations.map((op) => (
                  <div key={op.op_id} className="font-mono text-emerald-200">
                    • {op.summary}
                  </div>
                ))}
                {proposal.warnings.map((w, i) => (
                  <div key={i} className="text-amber-300">{w}</div>
                ))}
                <div className="flex gap-1.5 pt-1">
                  <button
                    type="button"
                    data-testid="ai-apply-btn"
                    disabled={proposal.operations.length === 0}
                    onClick={applyAI}
                    className="flex-1 py-1 rounded bg-emerald-500 text-[#090e15] font-bold inline-flex items-center justify-center gap-1 disabled:opacity-40"
                  >
                    <Check className="w-3 h-3" /> Apply
                  </button>
                  <button
                    type="button"
                    onClick={() => setProposal(null)}
                    className="px-2 py-1 rounded bg-[#161b22] border border-slate-700 inline-flex items-center"
                  >
                    <X className="w-3 h-3" />
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Version History */}
          <div className="bg-[#161b22] border border-slate-800 rounded-xl p-2.5 space-y-1.5">
            <div className="text-[11px] font-bold uppercase text-slate-400 flex items-center gap-1.5">
              <History className="w-3.5 h-3.5" /> Version History ({versions.length})
            </div>
            <div className="flex gap-1">
              <input
                value={versionLabel}
                onChange={(e) => setVersionLabel(e.target.value)}
                placeholder="Version label…"
                className="flex-1 px-2 py-1 rounded bg-[#090e15] border border-slate-700 text-[11px]"
              />
              <button
                type="button"
                onClick={() => { saveVersion(versionLabel); setVersionLabel(''); }}
                className="px-2 py-1 rounded bg-[#f2b84b] text-[#0d1117] font-bold text-[10px] inline-flex items-center gap-1"
              >
                <Save className="w-3 h-3" /> Save
              </button>
            </div>
            {versions.map((v) => (
              <div key={v.id} className="flex justify-between items-center text-[10px] bg-[#090e15] px-2 py-1 rounded">
                <span className="truncate">{v.label} ({v.savedAt})</span>
                <button type="button" onClick={() => restoreVersion(v.id)} className="text-sky-300 underline ml-2">Restore</button>
              </div>
            ))}
          </div>
        </aside>
      </div>
      <ExportPreviewModal
        open={exportOpen}
        onClose={() => setExportOpen(false)}
        model={model}
        getExportGroup={() => exportGroupRef.current}
      />
    </div>
  );
};

