import React, { useEffect, useState } from 'react';
import * as THREE from 'three';
import { CheckCircle2, Download, FileCode2, Lock, X } from 'lucide-react';
import {
  buildCleanExportRoot,
  downloadSketchUpRubyScript,
  exportColladaDAE,
  exportConfigJSON,
  exportGLB,
  exportOBJ,
  exportSTL,
} from '../engine/export/archExporter';
import { ParametricBuildingModel } from '../phase4/parametricTypes';
import { computeDerivedRoofBounds } from '../phase5/derivedGeometry';

const CAD_API = '/cad-api';

interface FormatEntry {
  ext: string;
  name: string;
  available: boolean;
  engine: string;
  editable_cad: boolean;
  note?: string;
}

interface Props {
  open: boolean;
  onClose: () => void;
  model: ParametricBuildingModel | null;
  getExportGroup: () => THREE.Object3D | null;
}

export const ExportPreviewModal: React.FC<Props> = ({ open, onClose, model, getExportGroup }) => {
  const [formats, setFormats] = useState<{ mesh_formats: FormatEntry[]; cad_bim_formats: FormatEntry[] } | null>(null);
  const [status, setStatus] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setStatus(null);
    setErr(null);
    fetch(`${CAD_API}/phase6/export-formats`)
      .then((r) => (r.ok ? r.json() : null))
      .then(setFormats)
      .catch(() => {});
  }, [open]);

  if (!open || !model) return null;

  const bounds = computeDerivedRoofBounds(model);
  const slug = model.project_id.replace(/[^a-zA-Z0-9_-]/g, '_');

  const runMeshExport = async (ext: string) => {
    const src = getExportGroup();
    if (!src) {
      setErr('3D scene group not ready.');
      return;
    }
    setBusy(ext);
    setErr(null);
    setStatus(null);
    try {
      const clean = buildCleanExportRoot(src, {
        scaleToMeters: 1.0,
        includeFurniture: true,
        includeGround: false,
        projectName: model.name,
        projectId: model.project_id,
      });
      try {
        let bytes = 0;
        if (ext === '.glb') bytes = await exportGLB(clean.root, `${slug}.glb`);
        else if (ext === '.dae') bytes = exportColladaDAE(clean.root, `${slug}.dae`, model.name);
        else if (ext === '.obj') bytes = exportOBJ(clean.root, `${slug}.obj`);
        else if (ext === '.stl') bytes = exportSTL(clean.root, `${slug}.stl`);
        setStatus(`Exported ${slug}${ext} (${(bytes / 1024).toFixed(1)} KB, ${clean.meshes} meshes, ${clean.triangles} tris, metres).`);
      } finally {
        clean.dispose();
      }
    } catch (e) {
      setErr(e instanceof Error ? e.message : 'Export failed.');
    } finally {
      setBusy(null);
    }
  };

  const runCadExport = async (ext: string) => {
    setBusy(ext);
    setErr(null);
    setStatus(null);
    try {
      if (ext === '.dxf') {
        const res = await fetch(`${CAD_API}/phase6/export/dxf`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(model),
        });
        if (!res.ok) throw new Error('DXF export failed.');
        const blob = await res.blob();
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `${slug}.dxf`;
        a.click();
        URL.revokeObjectURL(url);
        const sha = res.headers.get('X-Export-SHA256') || '';
        setStatus(`Exported R2018 DXF (${(blob.size / 1024).toFixed(1)} KB, $INSUNITS=6 metres)${sha ? ` · SHA256: ${sha.slice(0, 12)}…` : ''}`);
      } else if (ext === '.json') {
        const res = await fetch(`${CAD_API}/phase6/export/json`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(model),
        });
        const bundle = await res.json();
        const bytes = exportConfigJSON(bundle, `${slug}-parametric.json`);
        setStatus(`Exported verified Parametric JSON (${(bytes / 1024).toFixed(1)} KB).`);
      } else if (ext === '.skp') {
        const src = getExportGroup();
        if (!src) throw new Error('3D scene group not ready.');
        const clean = buildCleanExportRoot(src, {
          scaleToMeters: 1.0,
          includeFurniture: true,
          includeGround: false,
          projectName: model.name,
          projectId: model.project_id,
        });
        try {
          exportColladaDAE(clean.root, `${slug}.dae`, model.name);
          downloadSketchUpRubyScript(slug, false);
          setStatus('Downloaded metre-scaled .dae + authorized convert_to_skp.rb script (never renamed to .skp).');
        } finally {
          clean.dispose();
        }
      }
    } catch (e) {
      setErr(e instanceof Error ? e.message : 'CAD export failed.');
    } finally {
      setBusy(null);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4">
      <div className="w-full max-w-4xl max-h-[88vh] bg-[#0f141b] border border-slate-700 rounded-2xl flex flex-col overflow-hidden text-slate-100">
        <div className="px-5 py-3.5 border-b border-slate-800 flex items-center justify-between">
          <div>
            <h2 className="text-sm font-bold text-white">Phase 6 — Preview &amp; Export Center</h2>
            <p className="text-[11px] text-slate-400">
              Latest edits included · Units: <strong>metres</strong> · Roof:{' '}
              <strong data-testid="export-preview-dims" className="text-emerald-300">
                {bounds.widthM.toFixed(2)} m × {bounds.depthM.toFixed(2)} m · Ridge: {bounds.ridgeY.toFixed(2)} m
              </strong>
            </p>
          </div>
          <button type="button" data-testid="close-export-modal" onClick={onClose} className="p-1.5 rounded-lg bg-[#161b22] border border-slate-700">
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-5 space-y-5 text-xs">
          {status && (
            <div className="p-2.5 rounded-xl bg-emerald-500/10 border border-emerald-500/40 text-emerald-200 flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 shrink-0" /> {status}
            </div>
          )}
          {err && (
            <div className="p-2.5 rounded-xl bg-rose-500/10 border border-rose-500/40 text-rose-200">{err}</div>
          )}

          {/* Editable CAD / BIM Formats */}
          <div className="space-y-2" data-testid="cad-bim-section">
            <div className="text-[11px] font-bold uppercase tracking-wider text-[#f2b84b] flex items-center gap-1.5">
              <FileCode2 className="w-3.5 h-3.5" /> Editable CAD / BIM Formats
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {(formats?.cad_bim_formats || []).map((f) => {
                const isSkpScript = f.ext === '.skp';
                return (
                  <div key={f.ext} className="bg-[#161b22] border border-slate-800 rounded-xl p-3 flex flex-col justify-between gap-2">
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-bold text-white">{f.name}</span>
                        <span className={`px-1.5 py-0.5 rounded text-[9px] font-bold uppercase ${f.available ? 'bg-emerald-500/20 text-emerald-300' : 'bg-amber-500/15 text-amber-300'}`}>
                          {f.available ? 'Ready' : isSkpScript ? 'Desktop Script' : 'Worker Optional'}
                        </span>
                      </div>
                      <div className="text-[10px] text-slate-400 mt-0.5">{f.engine}</div>
                      {f.note && <div className="text-[10px] text-amber-200/80 mt-1">{f.note}</div>}
                    </div>
                    {(f.available || isSkpScript) && (
                      <button
                        type="button"
                        data-testid={`export-btn-${f.ext.slice(1)}`}
                        disabled={busy !== null}
                        onClick={() => runCadExport(f.ext)}
                        className="h-8 px-3 rounded-lg bg-[#f2b84b] hover:bg-[#f5c565] text-[#0d1117] font-bold text-[11px] inline-flex items-center justify-center gap-1.5 disabled:opacity-50"
                      >
                        <Download className="w-3.5 h-3.5" />
                        {busy === f.ext ? 'Exporting…' : isSkpScript ? 'Download .DAE + .RB Script' : `Download ${f.ext.toUpperCase()}`}
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          {/* 3D Mesh Formats */}
          <div className="space-y-2" data-testid="mesh-section">
            <div className="text-[11px] font-bold uppercase tracking-wider text-sky-300">
              3D Mesh Formats (Visualization / Printing)
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {(formats?.mesh_formats || []).map((f) => (
                <div key={f.ext} className="bg-[#161b22] border border-slate-800 rounded-xl p-3 flex items-center justify-between gap-3">
                  <div>
                    <div className="font-bold text-white">{f.name}</div>
                    <div className="text-[10px] text-slate-400">{f.engine}</div>
                  </div>
                  <button
                    type="button"
                    data-testid={`export-btn-${f.ext.slice(1)}`}
                    disabled={busy !== null}
                    onClick={() => runMeshExport(f.ext)}
                    className="h-8 px-3 rounded-lg bg-sky-500/20 hover:bg-sky-500/30 border border-sky-400/50 text-sky-200 font-bold text-[11px] inline-flex items-center gap-1.5 shrink-0 disabled:opacity-50"
                  >
                    <Download className="w-3.5 h-3.5" /> {f.ext.toUpperCase()}
                  </button>
                </div>
              ))}
            </div>
          </div>

          {/* Security & Privacy Status */}
          <div className="bg-[#161b22] border border-slate-800 rounded-xl p-3 flex items-start gap-2 text-[11px] text-slate-300">
            <Lock className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
            <div>
              <strong>Workspace RBAC Active:</strong> Private workspace tables (`studio_workspaces`, `studio_versions`, `studio_export_history`) enforce owner-or-admin access (`401` unauthenticated, `403` cross-workspace). Storage adapter stays local-private until Cloudflare R2 credentials are enabled (`STORAGE_BACKEND=r2`).
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
