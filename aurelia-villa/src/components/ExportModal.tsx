import React, { useState } from 'react';
import {
  Box,
  CheckCircle2,
  Download,
  FileCode2,
  FileJson,
  FileText,
  Layers,
  Loader2,
  X,
} from 'lucide-react';
import * as THREE from 'three';
import {
  buildCleanExportRoot,
  downloadSketchUpRubyScript,
  DxfDrawingSpec,
  exportColladaDAE,
  exportConfigJSON,
  exportDXF,
  exportGLB,
  exportOBJ,
  exportSTL,
} from '../engine/export/archExporter';

export interface ExportModalProps {
  open: boolean;
  onClose: () => void;
  projectName: string;
  projectId: string;
  projectSlug: string;
  scaleToMeters: number;
  isTicketCounter?: boolean;
  /** Returns the complete Three.js scene group to export (unclipped, full model) */
  getExportSource: () => THREE.Object3D | null;
  getDxfSpec: () => DxfDrawingSpec;
  getMetadataJson: () => unknown;
}

type FormatKey = 'glb' | 'dae' | 'obj' | 'stl' | 'dxf' | 'json' | 'skp';

export const ExportModal: React.FC<ExportModalProps> = ({
  open,
  onClose,
  projectName,
  projectId,
  projectSlug,
  scaleToMeters,
  isTicketCounter = false,
  getExportSource,
  getDxfSpec,
  getMetadataJson,
}) => {
  const [includeFurniture, setIncludeFurniture] = useState(true);
  const [includeGround, setIncludeGround] = useState(false);
  const [busyFormat, setBusyFormat] = useState<FormatKey | null>(null);
  const [status, setStatus] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  if (!open) return null;

  const runExport = async (fmt: FormatKey) => {
    setBusyFormat(fmt);
    setError(null);
    setStatus(null);
    try {
      if (fmt === 'dxf') {
        const bytes = exportDXF(getDxfSpec(), `${projectSlug}-drawings.dxf`);
        setStatus(`Exported DXF plan & elevations (${(bytes / 1024).toFixed(1)} KB, meters).`);
        return;
      }
      if (fmt === 'json') {
        const bytes = exportConfigJSON(getMetadataJson(), `${projectSlug}-config.json`);
        setStatus(`Exported JSON configuration & dimensions (${(bytes / 1024).toFixed(1)} KB).`);
        return;
      }
      if (fmt === 'skp') {
        const src = getExportSource();
        if (!src) throw new Error('3D model is not ready for export yet.');
        const clean = buildCleanExportRoot(src, {
          scaleToMeters,
          includeFurniture,
          includeGround,
          projectName,
          projectId,
        });
        try {
          exportColladaDAE(clean.root, `${projectSlug}.dae`, projectName);
          downloadSketchUpRubyScript(projectSlug, isTicketCounter);
          setStatus(
            `Downloaded ${projectSlug}.dae (${clean.meshes} meshes) + convert_${projectSlug}_to_skp.rb. Run the script in SketchUp Desktop Ruby Console to generate a genuine native .skp file.`
          );
        } finally {
          clean.dispose();
        }
        return;
      }

      const src = getExportSource();
      if (!src) throw new Error('3D model is not ready for export yet.');
      const clean = buildCleanExportRoot(src, {
        scaleToMeters,
        includeFurniture,
        includeGround,
        projectName,
        projectId,
      });

      try {
        let bytes = 0;
        if (fmt === 'glb') bytes = await exportGLB(clean.root, `${projectSlug}.glb`);
        else if (fmt === 'dae') bytes = exportColladaDAE(clean.root, `${projectSlug}.dae`, projectName);
        else if (fmt === 'obj') bytes = exportOBJ(clean.root, `${projectSlug}.obj`);
        else if (fmt === 'stl') bytes = exportSTL(clean.root, `${projectSlug}.stl`);

        setStatus(
          `Exported ${projectSlug}.${fmt} — ${(bytes / 1024).toFixed(1)} KB · ${clean.meshes} meshes · ${clean.triangles.toLocaleString()} tris (1 unit = 1 m).`
        );
      } finally {
        clean.dispose();
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Export failed.');
    } finally {
      setBusyFormat(null);
    }
  };

  const formats: { key: FormatKey; title: string; ext: string; desc: string; icon: React.FC<{ className?: string }>; accent?: boolean }[] = [
    { key: 'glb', title: 'GLB (glTF 2.0)', ext: '.glb', desc: 'Binary 3D model with materials & groups (Blender / Web / Three.js)', icon: Box, accent: true },
    { key: 'dae', title: 'COLLADA DAE', ext: '.dae', desc: 'Direct SketchUp import format in meters with named nodes', icon: Layers, accent: true },
    { key: 'obj', title: 'Wavefront OBJ', ext: '.obj', desc: 'Universal CAD/3D mesh geometry in meters', icon: FileCode2 },
    { key: 'stl', title: 'Binary STL', ext: '.stl', desc: 'Solid triangle mesh for 3D printing & fabrication', icon: FileCode2 },
    { key: 'dxf', title: 'AutoCAD DXF', ext: '.dxf', desc: '2D Plan, Front, and Side Elevations with layers (meters)', icon: FileText },
    { key: 'json', title: 'Config & Metadata', ext: '.json', desc: 'Complete dimensions, openings, materials & metadata', icon: FileJson },
  ];

  return (
    <div
      className="fixed inset-0 z-[100] bg-black/70 backdrop-blur-sm flex items-center justify-center p-4"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Export 3D Architectural Model"
    >
      <div
        className="w-full max-w-2xl bg-[#161b22] border border-white/15 rounded-2xl shadow-2xl overflow-hidden text-slate-100"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-5 py-4 border-b border-white/10">
          <div>
            <h2 className="text-base font-bold text-white flex items-center gap-2">
              <Download className="w-4 h-4 text-[#f2b84b]" />
              Export 3D Model — {projectName}
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">
              {projectId} · True Metre Scale (1 unit = 1.00 m) · Full unclipped architectural geometry
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close export modal"
            className="p-1.5 rounded-lg hover:bg-white/10 text-slate-300"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-4 max-h-[80dvh] overflow-y-auto">
          {/* Options */}
          <div className="flex flex-wrap items-center gap-4 text-xs bg-black/25 border border-white/10 rounded-xl px-3.5 py-2.5">
            <label className="inline-flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={includeFurniture}
                onChange={() => setIncludeFurniture((v) => !v)}
                className="accent-[#f2b84b]"
              />
              <span>Include Furniture</span>
            </label>
            <label className="inline-flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={includeGround}
                onChange={() => setIncludeGround((v) => !v)}
                className="accent-[#f2b84b]"
              />
              <span>Include Ground / Courtyard Mesh</span>
            </label>
            <span className="ml-auto text-[10px] text-slate-400">
              Excludes lights, cameras, labels &amp; colliders
            </span>
          </div>

          {/* Standard Format Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {formats.map((f) => {
              const Icon = f.icon;
              const busy = busyFormat === f.key;
              return (
                <button
                  key={f.key}
                  type="button"
                  disabled={busyFormat !== null}
                  onClick={() => runExport(f.key)}
                  className={`text-left p-3 rounded-xl border transition-all flex items-start gap-3 ${
                    f.accent
                      ? 'bg-[#f2b84b]/10 border-[#f2b84b]/40 hover:bg-[#f2b84b]/20'
                      : 'bg-white/[0.03] border-white/10 hover:bg-white/[0.08]'
                  } disabled:opacity-50`}
                >
                  <div className="w-8 h-8 rounded-lg bg-black/40 flex items-center justify-center shrink-0 mt-0.5">
                    {busy ? <Loader2 className="w-4 h-4 animate-spin text-[#f2b84b]" /> : <Icon className="w-4 h-4 text-[#f2b84b]" />}
                  </div>
                  <div className="min-w-0">
                    <div className="text-xs font-semibold text-white flex items-center gap-1.5">
                      <span>{f.title}</span>
                      <span className="text-[10px] font-mono text-[#f2b84b]">{f.ext}</span>
                    </div>
                    <p className="text-[11px] text-slate-400 mt-0.5 leading-snug">{f.desc}</p>
                  </div>
                </button>
              );
            })}
          </div>

          {/* Authorized Native SketchUp SKP Workflow */}
          <div className="rounded-xl border border-sky-500/35 bg-sky-500/10 p-3.5 space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="text-xs font-bold text-sky-200">Native SketchUp (.skp) Conversion Workflow</h3>
                <p className="text-[11px] text-sky-100/80 mt-0.5 leading-snug">
                  Browser apps cannot generate proprietary binary <code>.skp</code> files directly (and we never rename DAE/GLB to .skp).
                  Download the <strong>COLLADA (.dae) + SketchUp Ruby Script (.rb)</strong> to generate a genuine native <code>.skp</code> with native linear dimensions inside SketchUp Desktop.
                </p>
              </div>
              <button
                type="button"
                disabled={busyFormat !== null}
                onClick={() => runExport('skp')}
                className="px-3 py-1.5 rounded-lg bg-sky-500 hover:bg-sky-400 text-[#0d1117] font-semibold text-xs flex items-center gap-1.5 shrink-0 disabled:opacity-50"
              >
                {busyFormat === 'skp' ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Download className="w-3.5 h-3.5" />}
                <span>Download DAE + .rb Script</span>
              </button>
            </div>
          </div>

          {status && (
            <div className="rounded-lg border border-emerald-500/40 bg-emerald-500/10 px-3 py-2 text-xs text-emerald-200 flex items-start gap-2">
              <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5 text-emerald-400" />
              <span>{status}</span>
            </div>
          )}
          {error && (
            <div className="rounded-lg border border-rose-500/40 bg-rose-500/10 px-3 py-2 text-xs text-rose-200">
              {error}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
