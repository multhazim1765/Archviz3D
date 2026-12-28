import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Lock,
  Play,
  ShieldCheck,
  Sparkles,
  X,
} from 'lucide-react';
import { IsolatedRegionExport } from './types';

const CAD_API = '/cad-api';

interface TaggedEntity {
  entity_id: string;
  component_type: string;
  source_layer: string;
  measured_length_m: number | null;
  confidence: number;
  method: string;
  note?: string | null;
}

interface ReconciliationRow {
  id: string;
  component: string;
  component_type: string;
  region_name?: string | null;
  region_tag?: string | null;
  extracted_value_m: number | null;
  extracted_display: string;
  annotation_value_m: number | null;
  annotation_text?: string | null;
  source_drawing: string;
  entity_ids: string[];
  confidence: number;
  status: 'verified' | 'unverified' | 'conflict' | 'missing';
  conflict_flag: boolean;
  conflict_reason?: string | null;
  user_override_m: number | null;
  user_confirmed: boolean;
}

interface JobState {
  job_id: string;
  status: 'queued' | 'running' | 'paused_confirmation_required' | 'completed' | 'failed';
  progress_pct: number;
  stage: string;
  privacy_report: {
    external_ai_allowed: boolean;
    external_calls_made: number;
    providers_invoked: string[];
    providers_skipped: string[];
    drawing_left_server: boolean;
  };
  tagged_entities: TaggedEntity[];
  summary_counts: Record<string, number>;
  reconciliation_table: ReconciliationRow[];
  paused_reasons: string[];
  can_proceed_to_phase4: boolean;
  error?: string | null;
}

interface Props {
  open: boolean;
  onClose: () => void;
  isolatedExport: IsolatedRegionExport | null;
}

export const ReconciliationPanel: React.FC<Props> = ({ open, onClose, isolatedExport }) => {
  const [allowExternalAI, setAllowExternalAI] = useState(false);
  const [providers, setProviders] = useState<Record<string, any> | null>(null);
  const [job, setJob] = useState<JobState | null>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [overrides, setOverrides] = useState<Record<string, string>>({});
  const [confirmed, setConfirmed] = useState<Record<string, boolean>>({});

  useEffect(() => {
    if (!open) return;
    fetch(`${CAD_API}/ai/providers`)
      .then((r) => (r.ok ? r.json() : null))
      .then(setProviders)
      .catch(() => {});
  }, [open]);

  if (!open || !isolatedExport) return null;

  const pollJob = async (jobId: string) => {
    for (let i = 0; i < 40; i++) {
      const r = await fetch(`${CAD_API}/ai/jobs/${jobId}`);
      if (!r.ok) break;
      const st: JobState = await r.json();
      setJob(st);
      if (st.status === 'paused_confirmation_required' || st.status === 'completed' || st.status === 'failed') {
        const initOv: Record<string, string> = {};
        const initCf: Record<string, boolean> = {};
        for (const row of st.reconciliation_table) {
          if (row.user_override_m != null) initOv[row.id] = String(row.user_override_m);
          else if (row.extracted_value_m != null) initOv[row.id] = String(row.extracted_value_m);
          else if (row.annotation_value_m != null) initOv[row.id] = String(row.annotation_value_m);
          initCf[row.id] = row.user_confirmed || row.status === 'verified';
        }
        setOverrides(initOv);
        setConfirmed(initCf);
        return;
      }
      await new Promise((res) => setTimeout(res, 120));
    }
  };

  const runAnalysis = async () => {
    setBusy(true);
    setErr(null);
    setJob(null);
    try {
      const res = await fetch(`${CAD_API}/ai/reconcile`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          isolated_export: isolatedExport,
          consent: {
            allow_external_ai: allowExternalAI,
            enable_paddleocr: false,
            enable_qwen3_vl: allowExternalAI,
            enable_cadtransformer_licensed: false,
            enable_resnet_unet_licensed: false,
          },
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setErr(data?.detail?.message || 'Failed to start reconciliation job.');
        return;
      }
      setJob(data);
      await pollJob(data.job_id);
    } catch {
      setErr('Could not reach Phase 3 API on http://localhost:8010.');
    } finally {
      setBusy(false);
    }
  };

  const submitConfirmations = async () => {
    if (!job) return;
    setBusy(true);
    setErr(null);
    try {
      const confirmations = job.reconciliation_table.map((row) => {
        const raw = overrides[row.id];
        const parsed = raw !== undefined && raw.trim() !== '' ? Number(raw) : null;
        return {
          row_id: row.id,
          user_override_m: parsed !== null && Number.isFinite(parsed) ? parsed : null,
          user_confirmed: Boolean(confirmed[row.id]),
        };
      });
      const res = await fetch(`${CAD_API}/ai/jobs/${job.job_id}/confirm`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ confirmations }),
      });
      const data = await res.json();
      if (!res.ok) {
        setErr(data?.detail?.message || 'Failed to confirm reconciliation values.');
        return;
      }
      setJob(data);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4">
      <div className="w-full max-w-5xl max-h-[90vh] bg-[#0f141b] border border-slate-700 rounded-2xl flex flex-col overflow-hidden text-slate-100">
        {/* Header */}
        <div className="px-5 py-3.5 border-b border-slate-800 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-[#f2b84b]/15 border border-[#f2b84b]/40 text-[#f2b84b] flex items-center justify-center">
              <Sparkles className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-white">
                Phase 3 — Hybrid AI Semantic Recognition &amp; Measurement Reconciliation
              </h2>
              <p className="text-[11px] text-slate-400">
                Running strictly on <strong className="text-sky-300">{isolatedExport.isolated_entity_count}</strong> isolated entities from{' '}
                <code>{isolatedExport.source_document.filename}</code> · Tolerance: 0.01 m
              </p>
            </div>
          </div>
          <button type="button" data-testid="close-reconcile-modal" onClick={onClose} className="p-1.5 rounded-lg bg-[#161b22] border border-slate-700">
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-5 space-y-4 text-xs">
          {/* Provider Status & Privacy Gate */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <div className="bg-[#161b22] border border-slate-800 rounded-xl p-3 space-y-1.5">
              <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400">AI &amp; Geometry Providers</div>
              <div className="flex flex-wrap gap-1.5 text-[10px] font-mono">
                <span className="px-2 py-0.5 rounded bg-emerald-500/15 border border-emerald-500/40 text-emerald-300">
                  Vector Engine: ACTIVE
                </span>
                <span className="px-2 py-0.5 rounded bg-slate-800 border border-slate-700 text-slate-300">
                  PaddleOCR (Apache-2.0): {providers?.paddleocr?.available ? 'Ready' : 'Optional'}
                </span>
                <span className="px-2 py-0.5 rounded bg-slate-800 border border-slate-700 text-slate-300">
                  Qwen3-VL-4B (Apache-2.0): {providers?.qwen3_vl?.available ? 'Configured' : 'Optional'}
                </span>
                <span className="px-2 py-0.5 rounded bg-amber-500/10 border border-amber-500/35 text-amber-300">
                  CADTransformer: HELD (NC)
                </span>
                <span className="px-2 py-0.5 rounded bg-amber-500/10 border border-amber-500/35 text-amber-300">
                  ResNet U-Net: HELD (NC)
                </span>
              </div>
            </div>

            <div className="bg-[#161b22] border border-slate-800 rounded-xl p-3 flex flex-col justify-between gap-2">
              <label className="flex items-start gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={allowExternalAI}
                  onChange={(e) => setAllowExternalAI(e.target.checked)}
                  className="mt-0.5 accent-[#f2b84b]"
                />
                <span className="text-[11px] text-slate-300 leading-snug">
                  <Lock className="w-3 h-3 inline mr-1 text-emerald-400" />
                  Allow sending this isolated region to external AI providers (OFF by default — zero data leaves the server).
                </span>
              </label>
              <button
                type="button"
                data-testid="run-reconcile-btn"
                disabled={busy}
                onClick={runAnalysis}
                className="h-9 rounded-lg bg-[#f2b84b] hover:bg-[#f5c565] text-[#0d1117] font-bold text-xs inline-flex items-center justify-center gap-1.5 disabled:opacity-50"
              >
                <Play className="w-3.5 h-3.5" /> {busy ? 'Running Background Job…' : 'Run Semantic Recognition & Reconciliation'}
              </button>
            </div>
          </div>

          {err && (
            <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/40 text-rose-200 text-xs">{err}</div>
          )}

          {job && (
            <>
              {/* Status Banner */}
              <div
                data-testid="reconcile-status-banner"
                className={`p-3 rounded-xl border flex items-start gap-2.5 ${
                  job.status === 'paused_confirmation_required'
                    ? 'bg-amber-500/10 border-amber-500/40 text-amber-100'
                    : job.status === 'completed'
                      ? 'bg-emerald-500/10 border-emerald-500/40 text-emerald-100'
                      : 'bg-sky-500/10 border-sky-500/40 text-sky-100'
                }`}
              >
                {job.status === 'paused_confirmation_required' ? (
                  <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
                ) : (
                  <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                )}
                <div className="flex-1 space-y-1">
                  <div className="font-bold flex items-center gap-2 flex-wrap">
                    <span>{job.stage}</span>
                    <span className="font-mono text-[10px] px-2 py-0.5 rounded bg-black/30">
                      drawing_left_server: {String(job.privacy_report.drawing_left_server)}
                    </span>
                    <span className="font-mono text-[10px] px-2 py-0.5 rounded bg-black/30">
                      Phase 4 gate: {job.can_proceed_to_phase4 ? 'UNLOCKED' : 'PAUSED'}
                    </span>
                  </div>
                  {job.paused_reasons.length > 0 && (
                    <ul className="list-disc pl-4 text-[11px] text-amber-200/90 space-y-0.5">
                      {job.paused_reasons.map((r, i) => (
                        <li key={i}>{r}</li>
                      ))}
                    </ul>
                  )}
                </div>
              </div>

              {/* Semantic Component Counts */}
              <div className="flex flex-wrap gap-1.5" data-testid="semantic-counts">
                {Object.entries(job.summary_counts).map(([k, v]) => (
                  <span
                    key={k}
                    className="px-2.5 py-1 rounded-lg bg-[#161b22] border border-slate-700 font-mono text-[11px]"
                  >
                    <span className="text-sky-300">{k}</span>: <strong className="text-white">{v}</strong>
                  </span>
                ))}
              </div>

              {/* Measurement Reconciliation Table */}
              <div className="overflow-x-auto border border-slate-800 rounded-xl">
                <table className="w-full text-left text-[11px]" data-testid="reconciliation-table">
                  <thead className="bg-[#161b22] text-slate-400 uppercase text-[10px]">
                    <tr>
                      <th className="p-2.5">Component</th>
                      <th className="p-2.5">Vector Value</th>
                      <th className="p-2.5">Annotation / OCR</th>
                      <th className="p-2.5">Entity IDs</th>
                      <th className="p-2.5">Conf.</th>
                      <th className="p-2.5">Status</th>
                      <th className="p-2.5">User Override (m)</th>
                      <th className="p-2.5">Confirm</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800">
                    {job.reconciliation_table.map((row) => (
                      <tr key={row.id} className={row.conflict_flag ? 'bg-amber-500/5' : ''}>
                        <td className="p-2.5 font-semibold text-white">
                          <div>{row.component}</div>
                          {row.region_name && (
                            <span className="inline-block mt-0.5 px-1.5 py-0.2 rounded bg-sky-500/15 border border-sky-500/30 text-sky-300 font-mono text-[9px]">
                              frame: {row.region_name}
                            </span>
                          )}
                          {row.conflict_reason && (
                            <div className="text-[10px] font-normal text-amber-300 mt-0.5 max-w-[230px]">
                              {row.conflict_reason}
                            </div>
                          )}
                        </td>
                        <td className="p-2.5 font-mono text-sky-200">{row.extracted_display}</td>
                        <td className="p-2.5 font-mono text-slate-300 max-w-[180px] truncate" title={row.annotation_text || ''}>
                          {row.annotation_text || '—'}
                        </td>
                        <td className="p-2.5 font-mono text-slate-400 max-w-[130px] truncate" title={row.entity_ids.join(', ')}>
                          {row.entity_ids.length > 0 ? `${row.entity_ids.slice(0, 3).join(', ')}${row.entity_ids.length > 3 ? ` (+${row.entity_ids.length - 3})` : ''}` : '—'}
                        </td>
                        <td className="p-2.5 font-mono">{Math.round(row.confidence * 100)}%</td>
                        <td className="p-2.5">
                          <span
                            className={`px-2 py-0.5 rounded font-bold uppercase text-[10px] ${
                              row.status === 'verified'
                                ? 'bg-emerald-500/20 text-emerald-300'
                                : row.status === 'conflict' || row.status === 'missing'
                                  ? 'bg-amber-500/20 text-amber-300'
                                  : 'bg-slate-700 text-slate-200'
                            }`}
                          >
                            {row.status}
                          </span>
                        </td>
                        <td className="p-2.5">
                          <input
                            type="number"
                            step="0.01"
                            value={overrides[row.id] ?? ''}
                            onChange={(e) => setOverrides((prev) => ({ ...prev, [row.id]: e.target.value }))}
                            placeholder="m"
                            className="w-20 px-2 py-1 rounded bg-[#090e15] border border-slate-700 font-mono text-white"
                          />
                        </td>
                        <td className="p-2.5 text-center">
                          <input
                            type="checkbox"
                            checked={Boolean(confirmed[row.id])}
                            onChange={(e) => setConfirmed((prev) => ({ ...prev, [row.id]: e.target.checked }))}
                            className="accent-emerald-400"
                          />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="flex items-center justify-end gap-2">
                <button
                  type="button"
                  data-testid="confirm-reconcile-btn"
                  disabled={busy}
                  onClick={submitConfirmations}
                  className="h-9 px-4 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-[#090e15] font-bold text-xs inline-flex items-center gap-1.5"
                >
                  <ShieldCheck className="w-4 h-4" /> Confirm &amp; Lock Reconciled Dimensions
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
};
