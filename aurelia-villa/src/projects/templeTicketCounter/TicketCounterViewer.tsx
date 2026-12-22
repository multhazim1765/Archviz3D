import React, { Suspense, useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { OrbitControls, OrthographicCamera, PerspectiveCamera } from '@react-three/drei';
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib';
import {
  ArrowLeft,
  Box,
  Camera,
  ChevronDown,
  ChevronUp,
  Download,
  Eye,
  EyeOff,
  Film,
  Footprints,
  HelpCircle,
  Home,
  Map as MapIcon,
  Pause,
  Play,
  RotateCcw,
  Ruler,
  Trash2,
  X,
  Zap,
} from 'lucide-react';
import { TicketCounterModel } from './TicketCounterModel';
import {
  DimensionFilters,
  DimUnit,
  MeasureSegment,
  TicketCounterDimensions,
} from './TicketCounterDimensions';
import { ExportModal } from '../../components/ExportModal';
import { buildTicketCounterDxf, buildTicketCounterMetadata } from '../../engine/export/projectExportSpecs';
import { resolveTicketCounterMovement } from './ticketCounterCollision';
import { barrierToSvgPath, getQueueBarrierPaths } from './queueConfig';

type TCViewMode = 'exterior' | 'dollhouse' | 'plan' | 'walkthrough' | 'tour';
type TCCameraPreset = 'home' | 'front' | 'left' | 'back' | 'right' | 'top';

// 10-step 35-second Guided Cinematic Tour (flat queue area & clear paths)
const TOUR_DURATION = 35;
const TOUR_KEYFRAMES: { t: number; pos: [number, number, number]; look: [number, number, number]; label: string }[] = [
  { t: 0, pos: [4.8, 3.1, -5.6], look: [-0.3, 1.1, -1.6], label: '1. Exterior Introduction' },
  { t: 4, pos: [-3.2, 1.8, -4.6], look: [-0.6, 0.8, -2.5], label: '2. Approaching Queue Lanes' },
  { t: 8, pos: [-1.7, 1.65, -3.7], look: [-0.46, 1.2, -1.5], label: '3. Following Curved Queue Barriers' },
  { t: 12, pos: [0.0, 1.62, -2.35], look: [0, 1.4, -1.1], label: '4. Twin Arched Service Windows' },
  { t: 15.5, pos: [0.48, 1.38, -1.78], look: [0.48, 1.35, -1.1], label: '5. Flush Teak Arch Frame Detail' },
  { t: 19, pos: [4.2, 2.8, -1.8], look: [0, 1.5, 0], label: '6. Continuous Sloping Concrete Roof' },
  { t: 23, pos: [2.2, 1.85, 3.1], look: [0, 1.35, 1.2], label: '7. Transition to Staff Entrance' },
  { t: 26.5, pos: [0.0, 1.68, 2.1], look: [0, 1.35, -0.4], label: '8. Entering Staff Doorway' },
  { t: 30.5, pos: [0.0, 1.68, 0.55], look: [0, 1.15, -0.82], label: '9. Ticket Workstations & Interior' },
  { t: 35, pos: [4.4, 3.8, 4.0], look: [-0.2, 1.0, -0.8], label: '10. Elevated Architectural Overview' },
];

function sampleTourPose(elapsed: number) {
  const t = Math.max(0, Math.min(TOUR_DURATION, elapsed));
  for (let i = 0; i < TOUR_KEYFRAMES.length - 1; i++) {
    const a = TOUR_KEYFRAMES[i];
    const b = TOUR_KEYFRAMES[i + 1];
    if (t >= a.t && t <= b.t) {
      const raw = (t - a.t) / (b.t - a.t);
      const u = raw * raw * (3 - 2 * raw); // smoothstep
      const pos: [number, number, number] = [
        THREE.MathUtils.lerp(a.pos[0], b.pos[0], u),
        THREE.MathUtils.lerp(a.pos[1], b.pos[1], u),
        THREE.MathUtils.lerp(a.pos[2], b.pos[2], u),
      ];
      const look: [number, number, number] = [
        THREE.MathUtils.lerp(a.look[0], b.look[0], u),
        THREE.MathUtils.lerp(a.look[1], b.look[1], u),
        THREE.MathUtils.lerp(a.look[2], b.look[2], u),
      ];
      return { pos, look, label: a.label };
    }
  }
  const last = TOUR_KEYFRAMES[TOUR_KEYFRAMES.length - 1];
  return { pos: last.pos, look: last.look, label: last.label };
}

interface RigProps {
  viewMode: TCViewMode;
  preset: TCCameraPreset;
  presetNonce: number;
  autoRotate: boolean;
  screenshotNonce: number;
  walkPoseRef: React.MutableRefObject<{ pos: [number, number, number]; yaw: number; pitch: number; fwd: number; right: number; sprint: boolean }>;
  onWalkUpdate: (pos: [number, number, number], yaw: number) => void;
  tourState: { playing: boolean; elapsed: number };
  onTourTick: (dt: number, label: string) => void;
}

const TicketCounterRig: React.FC<RigProps> = ({
  viewMode,
  preset,
  presetNonce,
  autoRotate,
  screenshotNonce,
  walkPoseRef,
  onWalkUpdate,
  tourState,
  onTourTick,
}) => {
  const { camera, gl, scene } = useThree();
  const controlsRef = useRef<OrbitControlsImpl | null>(null);
  const keysRef = useRef<Record<string, boolean>>({});
  const dragRef = useRef<{ active: boolean; lx: number; ly: number }>({ active: false, lx: 0, ly: 0 });
  const animRef = useRef({ active: false, targetPos: new THREE.Vector3(4.2, 2.8, -4.4), targetLook: new THREE.Vector3(0, 1.2, 0) });

  useEffect(() => {
    if (viewMode === 'walkthrough' || viewMode === 'tour') {
      animRef.current.active = false;
      return;
    }
    if (viewMode === 'plan') {
      animRef.current.targetPos.set(-0.35, 10.5, -1.4);
      animRef.current.targetLook.set(-0.35, 0.0, -1.41);
      animRef.current.active = true;
      return;
    }
    const look = new THREE.Vector3(-0.2, viewMode === 'dollhouse' ? 0.85 : 1.35, -0.4);
    switch (preset) {
      case 'front':
        animRef.current.targetPos.set(0, viewMode === 'dollhouse' ? 3.8 : 2.3, -8.2);
        break;
      case 'back':
        animRef.current.targetPos.set(0, viewMode === 'dollhouse' ? 3.8 : 2.3, 7.6);
        break;
      case 'left':
        animRef.current.targetPos.set(-8.6, viewMode === 'dollhouse' ? 3.8 : 2.3, -0.4);
        break;
      case 'right':
        animRef.current.targetPos.set(8.6, viewMode === 'dollhouse' ? 3.8 : 2.3, -0.4);
        break;
      case 'top':
        animRef.current.targetPos.set(-0.2, 11.2, -0.39);
        break;
      case 'home':
      default:
        animRef.current.targetPos.set(
          viewMode === 'dollhouse' ? 5.6 : 6.2,
          viewMode === 'dollhouse' ? 5.0 : 4.2,
          viewMode === 'dollhouse' ? -5.8 : -7.0
        );
        break;
    }
    animRef.current.targetLook.copy(look);
    animRef.current.active = true;
  }, [viewMode, preset, presetNonce]);

  useEffect(() => {
    if (screenshotNonce === 0) return;
    gl.render(scene, camera);
    const url = gl.domElement.toDataURL('image/png');
    const a = document.createElement('a');
    a.href = url;
    a.download = `temple-ticket-counter-${viewMode}-${Date.now()}.png`;
    a.click();
  }, [screenshotNonce, gl, scene, camera, viewMode]);

  useEffect(() => {
    if (viewMode !== 'walkthrough') return;
    const onKD = (e: KeyboardEvent) => {
      keysRef.current[e.code] = true;
    };
    const onKU = (e: KeyboardEvent) => {
      keysRef.current[e.code] = false;
    };
    const dom = gl.domElement;
    const onPD = (e: PointerEvent) => {
      dragRef.current = { active: true, lx: e.clientX, ly: e.clientY };
    };
    const onPM = (e: PointerEvent) => {
      if (!dragRef.current.active) return;
      const dx = e.clientX - dragRef.current.lx;
      const dy = e.clientY - dragRef.current.ly;
      dragRef.current.lx = e.clientX;
      dragRef.current.ly = e.clientY;
      walkPoseRef.current.yaw -= dx * 0.0045;
      walkPoseRef.current.pitch = Math.max(-1.25, Math.min(1.25, walkPoseRef.current.pitch - dy * 0.0045));
    };
    const onPU = () => {
      dragRef.current.active = false;
    };
    window.addEventListener('keydown', onKD);
    window.addEventListener('keyup', onKU);
    dom.addEventListener('pointerdown', onPD);
    window.addEventListener('pointermove', onPM);
    window.addEventListener('pointerup', onPU);
    return () => {
      window.removeEventListener('keydown', onKD);
      window.removeEventListener('keyup', onKU);
      dom.removeEventListener('pointerdown', onPD);
      window.removeEventListener('pointermove', onPM);
      window.removeEventListener('pointerup', onPU);
    };
  }, [viewMode, gl, walkPoseRef]);

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.05);

    if (viewMode === 'tour') {
      const sample = sampleTourPose(tourState.elapsed);
      camera.position.set(...sample.pos);
      camera.lookAt(...sample.look);
      if (tourState.playing) {
        onTourTick(dt, sample.label);
      }
      return;
    }

    if (viewMode === 'walkthrough') {
      const w = walkPoseRef.current;
      const k = keysRef.current;
      let fwd = w.fwd;
      let right = w.right;
      if (k['KeyW'] || k['ArrowUp']) fwd += 1;
      if (k['KeyS'] || k['ArrowDown']) fwd -= 1;
      if (k['KeyD'] || k['ArrowRight']) right += 1;
      if (k['KeyA'] || k['ArrowLeft']) right -= 1;
      const speed = w.sprint || k['ShiftLeft'] || k['ShiftRight'] ? 3.2 : 2.0;

      if (Math.abs(fwd) > 0.01 || Math.abs(right) > 0.01) {
        const len = Math.hypot(fwd, right);
        const nf = fwd / Math.max(1, len);
        const nr = right / Math.max(1, len);
        const sy = Math.sin(w.yaw);
        const cy = Math.cos(w.yaw);
        const dx = -sy * nf + cy * nr;
        const dz = -cy * nf - sy * nr;
        w.pos = resolveTicketCounterMovement(w.pos[0], w.pos[1], w.pos[2], w.pos[0] + dx * speed * dt, w.pos[2] + dz * speed * dt);
        onWalkUpdate(w.pos, w.yaw);
      }
      camera.position.set(w.pos[0], w.pos[1] + 1.62, w.pos[2]);
      camera.rotation.order = 'YXZ';
      camera.rotation.y = w.yaw;
      camera.rotation.x = w.pitch;
      camera.rotation.z = 0;
      return;
    }

    if (animRef.current.active) {
      const alpha = 1 - Math.exp(-6.5 * dt);
      camera.position.lerp(animRef.current.targetPos, alpha);
      if (controlsRef.current) {
        controlsRef.current.target.lerp(animRef.current.targetLook, alpha);
        controlsRef.current.update();
      }
      if (camera.position.distanceTo(animRef.current.targetPos) < 0.05) {
        animRef.current.active = false;
      }
    }
  });

  if (viewMode === 'walkthrough' || viewMode === 'tour') return null;

  return (
    <OrbitControls
      ref={controlsRef}
      makeDefault
      enableDamping
      dampingFactor={0.07}
      autoRotate={autoRotate}
      autoRotateSpeed={0.9}
      enableRotate={viewMode !== 'plan'}
      minDistance={1.8}
      maxDistance={16}
      maxPolarAngle={viewMode === 'plan' ? 0.01 : Math.PI * 0.485}
      onStart={() => {
        animRef.current.active = false;
      }}
    />
  );
};

export const TicketCounterViewer: React.FC = () => {
  const [viewMode, setViewMode] = useState<TCViewMode>('exterior');
  const [preset, setPreset] = useState<TCCameraPreset>('home');
  const [presetNonce, setPresetNonce] = useState(0);
  const [dollhouseCutY, setDollhouseCutY] = useState(1.45);
  const [sunHours, setSunHours] = useState(10.5);
  const [showFurniture, setShowFurniture] = useState(true);
  const [autoRotate, setAutoRotate] = useState(false);
  const [controlsVisible, setControlsVisible] = useState(true);
  const [helpOpen, setHelpOpen] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [screenshotNonce, setScreenshotNonce] = useState(0);
  const [exportOpen, setExportOpen] = useState(false);
  const exportGroupRef = useRef<THREE.Group | null>(null);
  const [dimFilters, setDimFilters] = useState<DimensionFilters>({
    enabled: false,
    overall: true,
    roof: true,
    interior: false,
    openings: false,
    stairs: false,
    queue: false,
  });
  const [dimUnit, setDimUnit] = useState<DimUnit>('m');
  const [measureMode, setMeasureMode] = useState(false);
  const [measureSegments, setMeasureSegments] = useState<MeasureSegment[]>([]);
  const [pendingPoint, setPendingPoint] = useState<[number, number, number] | null>(null);
  const [tourState, setTourState] = useState({ playing: true, elapsed: 0, label: TOUR_KEYFRAMES[0].label });
  const [walkMarker, setWalkMarker] = useState<{ pos: [number, number, number]; yaw: number }>({
    pos: [-0.46, 0, -2.55],
    yaw: Math.PI,
  });

  const walkPoseRef = useRef({
    pos: [-0.46, 0, -2.55] as [number, number, number],
    yaw: Math.PI,
    pitch: 0,
    fwd: 0,
    right: 0,
    sprint: false,
  });

  const queueSvgPaths = useMemo(
    () => getQueueBarrierPaths().map((b) => ({ id: b.id, d: barrierToSvgPath(b.points) })),
    []
  );

  const sunPos = useMemo<[number, number, number]>(() => {
    const t = (sunHours - 7.0) / 11.5;
    const ang = t * Math.PI;
    return [6 * Math.sin(ang * 0.8), Math.max(3, 12 * Math.sin(ang)), -10 * Math.cos(ang)];
  }, [sunHours]);

  const startWalk = () => {
    walkPoseRef.current.pos = [-0.46, 0, -2.55];
    walkPoseRef.current.yaw = Math.PI;
    walkPoseRef.current.pitch = 0;
    setWalkMarker({ pos: [-0.46, 0, -2.55], yaw: Math.PI });
    setAutoRotate(false);
    setViewMode('walkthrough');
  };

  const startTour = () => {
    setAutoRotate(false);
    setTourState({ playing: true, elapsed: 0, label: TOUR_KEYFRAMES[0].label });
    setViewMode('tour');
  };

  const padRef = useRef<HTMLDivElement | null>(null);
  const [knob, setKnob] = useState<[number, number]>([0, 0]);
  const joyPtr = useRef<number | null>(null);

  return (
    <div className="relative w-screen h-dvh bg-[#0d1117] text-slate-100 overflow-hidden">
      <Canvas
        shadows
        dpr={[1, 2]}
        gl={{ antialias: true, preserveDrawingBuffer: true, toneMapping: THREE.ACESFilmicToneMapping, toneMappingExposure: 1.05 }}
        onCreated={({ gl }) => {
          gl.localClippingEnabled = true;
        }}
      >
        {viewMode === 'plan' ? (
          <OrthographicCamera makeDefault position={[-0.35, 10.5, -1.4]} zoom={64} near={0.1} far={50} />
        ) : (
          <PerspectiveCamera makeDefault position={[6.2, 4.2, -7.0]} fov={46} near={0.1} far={80} />
        )}
        <color attach="background" args={['#b8d1e5']} />
        <ambientLight intensity={0.28} color="#f5f8fc" />
        <hemisphereLight args={['#dcebff', '#7a7265', 1.05]} />
        <directionalLight
          position={sunPos}
          intensity={2.0}
          color="#fff6e6"
          castShadow
          shadow-mapSize={[2048, 2048]}
          shadow-camera-left={-7}
          shadow-camera-right={7}
          shadow-camera-top={7}
          shadow-camera-bottom={-7}
          shadow-bias={-0.0002}
          shadow-normalBias={0.035}
        />
        <pointLight position={[0, 1.98, 0]} intensity={2.6} distance={7} color="#ffe4b5" />

        <Suspense fallback={null}>
          <group ref={exportGroupRef} name="ticket-counter-export-root">
            <TicketCounterModel
              viewMode={exportOpen ? 'exterior' : viewMode}
              dollhouseCutY={dollhouseCutY}
              showFurniture={exportOpen ? true : showFurniture}
              measureMode={measureMode}
              onMeasurePick={(pt) => {
                const p: [number, number, number] = [pt.x, pt.y, pt.z];
                if (!pendingPoint) {
                  setPendingPoint(p);
                } else {
                  setMeasureSegments((prev) => [
                    ...prev,
                    { id: `m-${Date.now()}-${prev.length}`, a: pendingPoint, b: p },
                  ]);
                  setPendingPoint(null);
                }
              }}
              onFloorDoubleClick={(x, y, z) => {
                walkPoseRef.current.pos = [x, y, z];
                setWalkMarker({ pos: [x, y, z], yaw: walkPoseRef.current.yaw });
              }}
            />
          </group>
          <TicketCounterDimensions
            filters={dimFilters}
            unit={dimUnit}
            segments={measureSegments}
            pendingPoint={pendingPoint}
          />
          <TicketCounterRig
            viewMode={viewMode}
            preset={preset}
            presetNonce={presetNonce}
            autoRotate={autoRotate}
            screenshotNonce={screenshotNonce}
            walkPoseRef={walkPoseRef}
            onWalkUpdate={(pos, yaw) => setWalkMarker({ pos, yaw })}
            tourState={tourState}
            onTourTick={(dt, label) => {
              setTourState((prev) => {
                const next = prev.elapsed + dt;
                if (next >= TOUR_DURATION) return { playing: false, elapsed: TOUR_DURATION, label };
                return { playing: true, elapsed: next, label };
              });
            }}
          />
        </Suspense>
      </Canvas>

      {/* Top-left Brand Card */}
      <header className="fixed top-3.5 left-3.5 z-40">
        <div className="bg-[#161b22]/90 backdrop-blur-md border border-white/10 rounded-xl px-3 py-2 shadow-xl flex items-center gap-2.5">
          <a
            href="/"
            title="Back to Project Gallery"
            className="w-8 h-8 rounded-lg bg-[#f2b84b] hover:bg-[#f5c565] text-[#0d1117] flex items-center justify-center transition-colors shrink-0"
          >
            <ArrowLeft className="w-4 h-4" />
          </a>
          <div>
            <h1 className="text-[13px] font-bold tracking-wide text-white leading-tight uppercase">
              Temple Ticket Counter
            </h1>
            <p className="text-[11px] text-slate-400 leading-tight">
              2.10 × 2.10 m (approx.) · Institutional Booth
            </p>
          </div>
        </div>
      </header>

      {/* Top-right Circular Action Buttons */}
      <div className="fixed top-3.5 right-3.5 z-40 flex items-center gap-2">
        {controlsVisible && (
          <>
            <button
              type="button"
              onClick={() => setExportOpen(true)}
              aria-label="Export 3D model"
              title="Export 3D model (GLB, DAE, OBJ, STL, DXF, SketchUp)"
              className="w-9 h-9 rounded-full bg-[#f2b84b] hover:bg-[#f5c565] text-[#0d1117] border border-[#f2b84b]/60 flex items-center justify-center shadow-lg transition-colors"
            >
              <Download className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => setScreenshotNonce((n) => n + 1)}
              aria-label="Export PNG screenshot"
              className="w-9 h-9 rounded-full bg-[#161b22]/90 hover:bg-[#1f2733] text-slate-200 border border-white/10 flex items-center justify-center backdrop-blur-md shadow-lg"
            >
              <Camera className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => setHelpOpen((o) => !o)}
              aria-label="Open help"
              className="w-9 h-9 rounded-full bg-[#161b22]/90 hover:bg-[#1f2733] text-slate-200 border border-white/10 flex items-center justify-center backdrop-blur-md shadow-lg"
            >
              <HelpCircle className="w-4 h-4" />
            </button>
          </>
        )}
        <button
          type="button"
          onClick={() => setControlsVisible((v) => !v)}
          aria-label="Toggle controls"
          className="w-9 h-9 rounded-full bg-[#161b22]/90 hover:bg-[#1f2733] text-slate-200 border border-white/10 flex items-center justify-center backdrop-blur-md shadow-lg"
        >
          {controlsVisible ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
        </button>
      </div>

      {/* Left Control Panel */}
      {controlsVisible && (
        <aside className="hidden md:block fixed top-[74px] left-3.5 w-[252px] max-h-[calc(100dvh-90px)] z-30 bg-[#161b22]/90 border border-white/10 rounded-xl p-2.5 shadow-2xl backdrop-blur-md overflow-y-auto space-y-3">
          <div className="grid grid-cols-5 gap-1 bg-black/25 p-1 rounded-lg">
            {[
              { id: 'exterior', label: 'Ext', icon: Home, onClick: () => setViewMode('exterior') },
              { id: 'dollhouse', label: 'Doll', icon: Box, onClick: () => setViewMode('dollhouse') },
              { id: 'plan', label: 'Plan', icon: MapIcon, onClick: () => setViewMode('plan') },
              { id: 'walkthrough', label: 'Walk', icon: Footprints, onClick: startWalk },
              { id: 'tour', label: 'Tour', icon: Film, onClick: startTour },
            ].map((m) => {
              const Icon = m.icon;
              const active = viewMode === m.id;
              return (
                <button
                  key={m.id}
                  type="button"
                  onClick={m.onClick}
                  className={`py-1.5 rounded-md flex flex-col items-center gap-0.5 text-[10px] font-medium transition-colors ${
                    active ? 'bg-[#3b82f6] text-white shadow' : 'text-slate-300 hover:bg-white/5'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span>{m.label}</span>
                </button>
              );
            })}
          </div>

          {viewMode !== 'walkthrough' && viewMode !== 'tour' && viewMode !== 'plan' && (
            <div className="flex items-center justify-between gap-1 pt-1 border-t border-white/10">
              <span className="text-[11px] text-slate-400">Angle</span>
              <div className="flex gap-0.5">
                {(['front', 'left', 'back', 'right', 'top'] as TCCameraPreset[]).map((p) => (
                  <button
                    key={p}
                    type="button"
                    onClick={() => {
                      setPreset(p);
                      setPresetNonce((n) => n + 1);
                    }}
                    className="px-1.5 py-1 rounded text-[10px] capitalize text-slate-300 hover:bg-white/10 hover:text-white"
                  >
                    {p}
                  </button>
                ))}
              </div>
            </div>
          )}

          {viewMode === 'dollhouse' && (
            <div className="space-y-1 pt-1 border-t border-white/10">
              <div className="flex justify-between text-[11px]">
                <span className="text-slate-400">Wall cut</span>
                <span>{dollhouseCutY.toFixed(2)} m</span>
              </div>
              <input
                type="range"
                min={0.6}
                max={2.8}
                step={0.05}
                value={dollhouseCutY}
                onChange={(e) => setDollhouseCutY(parseFloat(e.target.value))}
                className="w-full accent-[#3b82f6] h-1.5"
              />
            </div>
          )}

          <div className="space-y-1 pt-1 border-t border-white/10">
            <div className="flex justify-between text-[11px]">
              <span className="text-slate-400">Sun</span>
              <span>{Math.floor(sunHours)}:{Math.round((sunHours % 1) * 60).toString().padStart(2, '0')}</span>
            </div>
            <input
              type="range"
              min={7}
              max={18.5}
              step={0.25}
              value={sunHours}
              onChange={(e) => setSunHours(parseFloat(e.target.value))}
              className="w-full accent-[#3b82f6] h-1.5"
            />
          </div>

          <div className="flex flex-wrap gap-3 pt-1 border-t border-white/10 text-[11px]">
            <label className="inline-flex items-center gap-1.5 cursor-pointer">
              <input
                type="checkbox"
                checked={showFurniture}
                onChange={() => setShowFurniture((f) => !f)}
                className="accent-[#3b82f6]"
              />
              <span>Furniture</span>
            </label>
            {viewMode !== 'walkthrough' && viewMode !== 'tour' && (
              <label className="inline-flex items-center gap-1.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={autoRotate}
                  onChange={() => setAutoRotate((r) => !r)}
                  className="accent-[#3b82f6]"
                />
                <span>Auto-rotate</span>
              </label>
            )}
          </div>

          {/* Interactive 360° Dimensions & Point-to-Point Measure Controls */}
          <div className="pt-2 border-t border-white/10 space-y-2 text-[11px]">
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5 font-semibold text-white">
                <Ruler className="w-3.5 h-3.5 text-[#f2b84b]" />
                Dimensions
              </span>
              <button
                type="button"
                onClick={() => setDimFilters((f) => ({ ...f, enabled: !f.enabled }))}
                className={`px-2 py-0.5 rounded text-[10px] font-semibold transition-colors ${
                  dimFilters.enabled ? 'bg-[#f2b84b] text-[#0d1117]' : 'bg-white/10 text-slate-300 hover:bg-white/20'
                }`}
              >
                {dimFilters.enabled ? 'Hide' : 'Show'}
              </button>
            </div>

            {dimFilters.enabled && (
              <div className="grid grid-cols-2 gap-1.5 text-[10px] text-slate-200">
                {(
                  [
                    ['overall', 'Overall'],
                    ['roof', 'Roof'],
                    ['interior', 'Interior'],
                    ['openings', 'Doors/Win'],
                    ['stairs', 'Stairs'],
                    ['queue', 'Queue'],
                  ] as const
                ).map(([key, label]) => (
                  <label key={key} className="inline-flex items-center gap-1.5 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={dimFilters[key]}
                      onChange={() => setDimFilters((f) => ({ ...f, [key]: !f[key] }))}
                      className="accent-[#f2b84b]"
                    />
                    <span>{label}</span>
                  </label>
                ))}
              </div>
            )}

            <div className="flex items-center justify-between gap-1">
              <span className="text-[10px] text-slate-400">Unit</span>
              <div className="flex gap-1">
                {(['m', 'cm', 'mm'] as DimUnit[]).map((u) => (
                  <button
                    key={u}
                    type="button"
                    onClick={() => setDimUnit(u)}
                    className={`px-1.5 py-0.5 rounded text-[10px] font-mono ${
                      dimUnit === u ? 'bg-[#3b82f6] text-white' : 'bg-white/10 text-slate-300 hover:bg-white/20'
                    }`}
                  >
                    {u}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex gap-1.5">
              <button
                type="button"
                onClick={() => {
                  setMeasureMode((m) => !m);
                  setPendingPoint(null);
                }}
                className={`flex-1 py-1 rounded text-[10px] font-semibold transition-colors ${
                  measureMode ? 'bg-[#facc15] text-[#0d1117]' : 'bg-white/10 text-slate-200 hover:bg-white/20'
                }`}
              >
                {measureMode ? (pendingPoint ? 'Pick 2nd pt…' : 'Pick 1st pt…') : 'Measure 2 Pts'}
              </button>
              <button
                type="button"
                onClick={() => {
                  setMeasureSegments([]);
                  setPendingPoint(null);
                }}
                aria-label="Clear measurements"
                className="px-2 py-1 rounded bg-white/10 hover:bg-white/20 text-slate-300"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          {/* Project Info Card */}
          <div className="pt-2 border-t border-white/10 space-y-1.5 text-[11px]">
            <div className="flex items-center justify-between">
              <span className="font-semibold text-white">Project Info</span>
              <span className="text-[10px] font-mono text-[#f2b84b]">VMK-ARCH-002</span>
            </div>
            <p className="text-slate-400">Category: Institutional Architecture</p>
            <p className="text-slate-400">Internal Area: 4.41 m² (2.10 × 2.10 m)</p>
            <ul className="space-y-1 text-slate-300 pt-1">
              <li>• 0.60 m side wall projections (3.70 m span)</li>
              <li>• 0.90 m front &amp; rear roof projections (4.30 m)</li>
              <li>• 1.00 m eave → 3.00 m ridge · 1.80 m arches</li>
              <li>• 3 curved queue lanes · 2 × 0.15 m steps</li>
            </ul>
          </div>
        </aside>
      )}

      {/* Guided Cinematic Tour HUD */}
      {viewMode === 'tour' && (
        <div className="fixed bottom-5 left-1/2 -translate-x-1/2 z-40 bg-[#161b22]/95 border border-white/15 rounded-2xl px-4 py-2.5 shadow-2xl backdrop-blur-md flex items-center gap-3">
          <span className="text-xs font-semibold text-[#f2b84b] whitespace-nowrap">{tourState.label}</span>
          <span className="text-[11px] font-mono text-slate-400">
            {Math.round(tourState.elapsed)}s / {TOUR_DURATION}s
          </span>
          <button
            type="button"
            onClick={() => setTourState((s) => ({ ...s, playing: !s.playing }))}
            className="p-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-white"
            aria-label={tourState.playing ? 'Pause tour' : 'Play tour'}
          >
            {tourState.playing ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
          </button>
          <button
            type="button"
            onClick={() => setTourState({ playing: true, elapsed: 0, label: TOUR_KEYFRAMES[0].label })}
            className="p-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-white"
            aria-label="Restart tour"
          >
            <RotateCcw className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => setViewMode('exterior')}
            className="px-3 py-1 rounded-lg bg-rose-600 hover:bg-rose-500 text-white text-xs font-semibold"
          >
            Exit tour
          </button>
        </div>
      )}

      {/* Walkthrough HUD + Mobile Joystick */}
      {viewMode === 'walkthrough' && (
        <>
          <div className="fixed top-3.5 left-1/2 -translate-x-1/2 z-40 flex items-center gap-2.5 bg-[#161b22]/90 border border-white/10 rounded-full px-3.5 py-1.5 shadow-xl backdrop-blur-md">
            <span className="text-[10px] font-bold tracking-wider text-[#f2b84b] uppercase">Ground Level</span>
            <span className="text-xs font-semibold text-white">Ticket Counter</span>
            <button
              type="button"
              onClick={() => setViewMode('exterior')}
              className="px-3 py-1 rounded-full bg-[#3b82f6] hover:bg-[#2563eb] text-white font-semibold text-[11px]"
            >
              Exit walk
            </button>
          </div>
          <div className="fixed top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-1.5 h-1.5 rounded-full bg-white/80 pointer-events-none z-20" />
          <div className="fixed bottom-4 left-4 z-30 flex items-end gap-3">
            <div
              ref={padRef}
              onPointerDown={(e) => {
                e.stopPropagation();
                joyPtr.current = e.pointerId;
                (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
              }}
              onPointerMove={(e) => {
                if (joyPtr.current !== e.pointerId || !padRef.current) return;
                const r = padRef.current.getBoundingClientRect();
                const maxR = r.width * 0.38;
                let dx = e.clientX - (r.left + r.width / 2);
                let dy = e.clientY - (r.top + r.height / 2);
                const d = Math.hypot(dx, dy);
                if (d > maxR) {
                  dx = (dx / d) * maxR;
                  dy = (dy / d) * maxR;
                }
                setKnob([dx, dy]);
                walkPoseRef.current.fwd = -dy / maxR;
                walkPoseRef.current.right = dx / maxR;
              }}
              onPointerUp={() => {
                joyPtr.current = null;
                setKnob([0, 0]);
                walkPoseRef.current.fwd = 0;
                walkPoseRef.current.right = 0;
              }}
              className="relative w-24 h-24 rounded-full bg-[#161b22]/85 border border-white/15 backdrop-blur-md flex items-center justify-center touch-none shadow-xl"
            >
              <div className="w-10 h-10 rounded-full bg-[#f2b84b]" style={{ transform: `translate(${knob[0]}px, ${knob[1]}px)` }} />
            </div>
            <button
              type="button"
              onClick={() => {
                walkPoseRef.current.sprint = !walkPoseRef.current.sprint;
              }}
              className="min-h-[38px] px-3 rounded-full bg-[#161b22]/90 border border-white/15 text-xs font-medium flex items-center gap-1"
            >
              <Zap className="w-3.5 h-3.5 text-[#f2b84b]" />
              <span>Sprint</span>
            </button>
          </div>
        </>
      )}

      {/* Bottom-right Minimap */}
      {controlsVisible && (
        <div className="hidden md:block fixed bottom-3.5 right-3.5 z-30 bg-[#161b22]/90 border border-white/10 rounded-xl p-2.5 shadow-xl backdrop-blur-md">
          <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-300 mb-1">
            Plan Minimap
          </div>
          <svg viewBox="-2.9 -5.5 5.4 7.9" className="w-36 h-40 bg-[#0d1117] rounded-lg border border-slate-800">
            {/* Three curved passenger queue barriers (synced with 3D geometry & colliders) */}
            {queueSvgPaths.map((qp) => (
              <path
                key={qp.id}
                d={qp.d}
                fill="none"
                stroke="#3b82f6"
                strokeWidth="0.09"
                strokeLinecap="round"
              />
            ))}
            {/* Dashed Symmetrical Roof Overhang (0.90 m front & rear, 0.00 m side -> 3.70 × 4.30 m) */}
            <rect
              x="-1.85"
              y="-2.15"
              width="3.70"
              height="4.30"
              fill="none"
              stroke="#94a3b8"
              strokeWidth="0.06"
              strokeDasharray="0.18 0.12"
            />
            {/* Left & Right 0.60 m Side Wall Projections (outer X = ±1.85 m) */}
            <rect x="-1.85" y="-1.25" width="0.60" height="2.50" fill="none" stroke="#c7c2b8" strokeWidth="0.14" />
            <rect x="1.25" y="-1.25" width="0.60" height="2.50" fill="none" stroke="#c7c2b8" strokeWidth="0.14" />
            {/* Main booth (2.50 × 2.50 m outer, 0.20 m walls) */}
            <rect x="-1.25" y="-1.25" width="2.5" height="2.5" fill="#1e293b" stroke="#e2e8f0" strokeWidth="0.18" />
            {/* Two Staff Entrance Steps */}
            <rect x="-0.58" y="1.25" width="1.16" height="0.35" fill="#475569" />
            <rect x="-0.58" y="1.60" width="1.16" height="0.35" fill="#334155" />
            {/* Twin windows */}
            <line x1="-0.82" y1="-1.25" x2="-0.14" y2="-1.25" stroke="#f2b84b" strokeWidth="0.18" />
            <line x1="0.14" y1="-1.25" x2="0.82" y2="-1.25" stroke="#f2b84b" strokeWidth="0.18" />
            {/* Staff door */}
            <line x1="-0.42" y1="1.25" x2="0.42" y2="1.25" stroke="#38bdf8" strokeWidth="0.18" />
            {viewMode === 'walkthrough' && (
              <g transform={`translate(${walkMarker.pos[0]}, ${walkMarker.pos[2]}) rotate(${(-walkMarker.yaw * 180) / Math.PI})`}>
                <circle cx="0" cy="0" r="0.22" fill="#f2b84b" />
                <polygon points="0,-0.45 -0.16,-0.15 0.16,-0.15" fill="#f2b84b" />
              </g>
            )}
          </svg>
        </div>
      )}

      {/* Mobile Bottom Sheet */}
      {controlsVisible && viewMode !== 'walkthrough' && (
        <div className="md:hidden fixed bottom-0 left-0 right-0 z-30 bg-[#161b22]/95 border-t border-white/10 rounded-t-2xl p-3">
          <button
            type="button"
            onClick={() => setMobileOpen((o) => !o)}
            className="w-full flex items-center justify-between text-xs font-semibold text-white"
          >
            <span>Temple Ticket Counter · {viewMode}</span>
            <span className="flex items-center gap-1 text-[#f2b84b]">
              {mobileOpen ? 'Hide' : 'Controls'}
              {mobileOpen ? <ChevronDown className="w-4 h-4" /> : <ChevronUp className="w-4 h-4" />}
            </span>
          </button>
          {mobileOpen && (
            <div className="mt-3 grid grid-cols-5 gap-1">
              <button type="button" onClick={() => setViewMode('exterior')} className="py-2 rounded bg-white/10 text-[11px]">Ext</button>
              <button type="button" onClick={() => setViewMode('dollhouse')} className="py-2 rounded bg-white/10 text-[11px]">Doll</button>
              <button type="button" onClick={() => setViewMode('plan')} className="py-2 rounded bg-white/10 text-[11px]">Plan</button>
              <button type="button" onClick={startWalk} className="py-2 rounded bg-white/10 text-[11px]">Walk</button>
              <button type="button" onClick={startTour} className="py-2 rounded bg-[#f2b84b] text-[#0d1117] font-semibold text-[11px]">Tour</button>
            </div>
          )}
        </div>
      )}

      {/* Help Panel */}
      {helpOpen && (
        <div className="fixed top-16 right-3.5 z-50 w-80 bg-[#161b22]/95 border border-white/15 rounded-xl p-4 shadow-2xl text-xs text-slate-100 space-y-2">
          <div className="flex justify-between items-center">
            <h2 className="font-bold text-sm">How to explore</h2>
            <button type="button" onClick={() => setHelpOpen(false)} aria-label="Close help">
              <X className="w-4 h-4" />
            </button>
          </div>
          <p className="text-slate-300">
            Use <b>Ext / Doll / Plan / Walk / Tour</b> to orbit, slice the gable roof in Dollhouse mode,
            walk through the curved passenger queue lanes on flat ground, enter through the open staff door,
            or play the 35s Guided Cinematic Tour. Use the amber <b>Export</b> button to download GLB, COLLADA DAE,
            OBJ, STL, DXF, JSON, or the SketchUp conversion script.
          </p>
        </div>
      )}

      <ExportModal
        open={exportOpen}
        onClose={() => setExportOpen(false)}
        projectName="Temple Ticket Counter"
        projectId="VMK-ARCH-002"
        projectSlug="temple-ticket-counter"
        scaleToMeters={1.0}
        isTicketCounter
        getExportSource={() => exportGroupRef.current}
        getDxfSpec={buildTicketCounterDxf}
        getMetadataJson={buildTicketCounterMetadata}
      />
    </div>
  );
};
