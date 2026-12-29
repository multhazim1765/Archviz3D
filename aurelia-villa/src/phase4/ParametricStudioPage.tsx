import React, { useEffect, useState } from 'react';
import { Canvas } from '@react-three/fiber';
import { OrbitControls, PerspectiveCamera } from '@react-three/drei';
import { AlertTriangle, ArrowLeft, CheckCircle2, Download, Eye, EyeOff } from 'lucide-react';
import { ParametricModel3D } from './ParametricModel3D';
import { GeometryVerificationReport, ParametricBuildingModel } from './parametricTypes';

const CAD_API = '/cad-api';

const PRESETS = [
  { id: 'ticket-flat-soffit-both', label: 'Flat-Soffit H Pillars (Both 0.60 m)' },
  { id: 'ticket-flat-soffit-left-only', label: 'Flat-Soffit H Pillars (Left-Only 0.60 m)' },
  { id: 'ticket-sloped-gable', label: 'Sloped Gable (1.00 m FFL Eave)' },
  { id: 'irregular-curved-pavilion', label: 'Irregular L-Pavilion (Curved Wall)' },
] as const;

export const ParametricStudioPage: React.FC = () => {
  const [preset, setPreset] = useState<string>('ticket-flat-soffit-both');
  const [model, setModel] = useState<ParametricBuildingModel | null>(null);
  const [report, setReport] = useState<GeometryVerificationReport | null>(null);
  const [hideRoof, setHideRoof] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  useEffect(() => {
    setErr(null);
    fetch(`${CAD_API}/phase4/build`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ preset, tolerance_m: 0.01 }),
    })
      .then(async (r) => {
        const d = await r.json();
        if (!r.ok) throw new Error(d?.detail?.message || 'Build failed');
        setModel(d.model);
        setReport(d.report);
      })
      .catch((e) => setErr(e.message));
  }, [preset]);

  const downloadJson = () => {
    if (!model) return;
    const blob = new Blob([JSON.stringify({ model, report }, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${model.project_id}-parametric.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const cameraTarget: [number, number, number] = React.useMemo(() => {
    if (!model || !model.footprint_polygon.length) return [0, 1.3, 0];
    const xs = model.footprint_polygon.map((p) => p[0]);
    const zs = model.footprint_polygon.map((p) => p[1]);
    return [(Math.min(...xs) + Math.max(...xs)) / 2, 1.4, (Math.min(...zs) + Math.max(...zs)) / 2];
  }, [model]);

  const cameraPos: [number, number, number] =
    preset === 'irregular-curved-pavilion'
      ? [11.5, 6.8, 9.5]
      : [5.8, 4.1, -6.8];

  return (
    <div className="h-dvh w-screen bg-[#0d1117] text-slate-100 flex flex-col overflow-hidden">
      <header className="h-14 border-b border-slate-800 px-4 flex items-center justify-between gap-3 bg-[#0d1117] shrink-0">
        <div className="flex items-center gap-3">
          <a href="/cad-viewer" className="p-1.5 rounded-lg bg-[#161b22] border border-slate-700 hover:bg-[#1f2937]">
            <ArrowLeft className="w-4 h-4" />
          </a>
          <div>
            <h1 className="text-sm font-bold text-white leading-none">
              Phase 4 — Parametric Data Model &amp; Deterministic 3D Engine
            </h1>
            <p className="text-[11px] text-slate-400">
              1 unit = 1.00 m · Hard constraint solver · ≤ 0.01 m Quality Gate
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <a
            href="/parametric-editor"
            className="px-2.5 py-1.5 rounded-lg bg-emerald-500/20 border border-emerald-400/50 hover:bg-emerald-500/30 text-[11px] font-bold text-emerald-200"
          >
            Phase 5 · Walkthrough &amp; Editor
          </a>
          <button
            type="button"
            onClick={() => setHideRoof((v) => !v)}
            className="px-2.5 py-1.5 rounded-lg bg-[#161b22] border border-slate-700 text-[11px] font-semibold inline-flex items-center gap-1"
          >
            {hideRoof ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
            {hideRoof ? 'Show Roof' : 'Hide Roof'}
          </button>
          <button
            type="button"
            onClick={downloadJson}
            disabled={!model}
            className="px-3 py-1.5 rounded-lg bg-[#f2b84b] text-[#0d1117] text-[11px] font-bold inline-flex items-center gap-1.5 disabled:opacity-40"
          >
            <Download className="w-3.5 h-3.5" /> Export JSON
          </button>
        </div>
      </header>

      <div className="flex-1 min-h-0 grid grid-cols-1 lg:grid-cols-[1fr_360px]">
        {/* Live 3D Viewport */}
        <main className="relative bg-[#b9d2e6]">
          <Canvas key={preset} shadows dpr={[1, 2]} gl={{ preserveDrawingBuffer: true }}>
            <PerspectiveCamera makeDefault position={cameraPos} fov={42} />
            <color attach="background" args={['#b9d2e6']} />
            <ambientLight intensity={0.48} />
            <directionalLight position={[9, 12, 6]} intensity={2.0} castShadow shadow-mapSize={[2048, 2048]} />
            <directionalLight position={[-6, 6, -7]} intensity={0.7} />
            {model && <ParametricModel3D model={model} hideRoof={hideRoof} />}
            <OrbitControls makeDefault enableDamping target={cameraTarget} />
          </Canvas>

          {/* Preset selector bar */}
          <div className="absolute top-3 left-3 flex flex-wrap gap-1.5">
            {PRESETS.map((p) => (
              <button
                key={p.id}
                type="button"
                data-testid={`preset-${p.id}`}
                onClick={() => setPreset(p.id)}
                className={`px-2.5 py-1.5 rounded-lg text-[11px] font-semibold border backdrop-blur-md ${
                  preset === p.id
                    ? 'bg-[#f2b84b] text-[#0d1117] border-[#f2b84b]'
                    : 'bg-[#0d1117]/85 text-slate-200 border-white/15 hover:border-[#f2b84b]'
                }`}
              >
                {p.label}
              </button>
            ))}
          </div>
          {err && (
            <div className="absolute bottom-3 left-3 px-3 py-2 rounded-lg bg-rose-900/90 text-rose-100 text-xs">{err}</div>
          )}
        </main>

        {/* Right: Quality Gate Verification Report */}
        <aside className="border-l border-slate-800 p-4 overflow-y-auto bg-[#0f141b] space-y-4 text-xs">
          {report ? (
            <>
              <div
                data-testid="quality-gate-status"
                className={`p-3 rounded-xl border flex items-center gap-2 ${
                  report.ok
                    ? 'bg-emerald-500/10 border-emerald-500/40 text-emerald-200'
                    : 'bg-amber-500/10 border-amber-500/40 text-amber-200'
                }`}
              >
                {report.ok ? <CheckCircle2 className="w-4 h-4 shrink-0" /> : <AlertTriangle className="w-4 h-4 shrink-0" />}
                <div>
                  <div className="font-bold">{report.ok ? 'QUALITY GATE PASSED' : 'QUALITY GATE FAILED'}</div>
                  <div className="text-[11px] opacity-85">Tolerance: ≤ {(report.tolerance_m * 1000).toFixed(0)} mm</div>
                </div>
              </div>

              <div className="space-y-1.5">
                <div className="text-[11px] font-bold uppercase tracking-wider text-[#f2b84b]">Computed Dimensions (m)</div>
                <div className="grid grid-cols-2 gap-1.5 font-mono text-[11px]">
                  {Object.entries(report.computed_bounds_m).map(([k, v]) => (
                    <div key={k} className="bg-[#161b22] border border-slate-800 rounded-lg px-2 py-1.5">
                      <div className="text-[9px] text-slate-400">{k}</div>
                      <div className="text-white font-bold">{v.toFixed(3)} m</div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="space-y-1.5">
                <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Automated Checks</div>
                {report.checks.map((c) => (
                  <div
                    key={c.check}
                    className={`p-2 rounded-lg border text-[11px] ${
                      c.passed
                        ? 'bg-[#161b22] border-emerald-500/25 text-slate-200'
                        : 'bg-rose-500/10 border-rose-500/40 text-rose-200'
                    }`}
                  >
                    <div className="font-mono font-bold flex justify-between">
                      <span>{c.check}</span>
                      <span className={c.passed ? 'text-emerald-400' : 'text-rose-400'}>{c.passed ? 'PASS' : 'FAIL'}</span>
                    </div>
                    <div className="text-[10px] text-slate-400 mt-0.5">{c.detail}</div>
                  </div>
                ))}
              </div>

              {model && model.constraints_applied.length > 0 && (
                <div className="space-y-1.5">
                  <div className="text-[11px] font-bold uppercase tracking-wider text-sky-300">Constraints Enforced</div>
                  <ul className="space-y-1 text-[11px] text-slate-300 list-disc pl-4">
                    {model.constraints_applied.map((c, i) => (
                      <li key={i}>{c}</li>
                    ))}
                  </ul>
                </div>
              )}

              <div className="text-[10px] text-slate-500 bg-[#161b22] border border-slate-800 rounded-lg p-2.5">
                <strong>CadQuery / OpenCascade STEP:</strong>{' '}
                {report.cadquery_solid_export_available ? 'Ready' : 'Optional worker (Python 3.11/3.12 Docker) — Three.js ExtrudeGeometry + Shapely checks active.'}
              </div>
            </>
          ) : (
            <div className="text-slate-500">Building parametric model…</div>
          )}
        </aside>
      </div>
    </div>
  );
};
