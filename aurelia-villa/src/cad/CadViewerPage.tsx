import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  Check,
  Code2,
  Download,
  Eye,
  EyeOff,
  FileUp,
  Filter,
  Hexagon,
  Layers,
  Maximize2,
  MousePointer2,
  Move,
  Ruler,
  Sparkles,
  Square,
  Trash2,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { ReconciliationPanel } from './ReconciliationPanel';
import {
  buildIsolatedRegionExport,
  computeEntitiesBounds,
  entitySamplePoints,
  filterEntitiesByRegionsAndLayers,
  formatLength,
  hitTestEntity,
  Pt2,
} from './regionGeometry';
import {
  CADDocument,
  CADEntity,
  CadTool,
  DisplayUnit,
  IsolatedRegionExport,
  RegionTag,
  SelectionRegion,
} from './types';

const LAYER_COLORS = [
  '#f2b84b',
  '#60a5fa',
  '#34d399',
  '#f472b6',
  '#a78bfa',
  '#fb923c',
  '#2dd4bf',
  '#e2e8f0',
  '#facc15',
  '#fb7185',
];

const REGION_TAGS: { value: RegionTag; label: string }[] = [
  { value: 'floor-plan', label: 'Floor Plan' },
  { value: 'front-elevation', label: 'Front Elevation' },
  { value: 'rear-elevation', label: 'Rear Elevation' },
  { value: 'side-elevation', label: 'Side Elevation' },
  { value: 'section', label: 'Section' },
  { value: 'roof-plan', label: 'Roof Plan' },
  { value: 'custom', label: 'Custom Region' },
];

const CAD_API = '/cad-api';

function makeRegionId(): string {
  return `reg-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
}

export const CadViewerPage: React.FC = () => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);

  const [doc, setDoc] = useState<CADDocument | null>(null);
  const [loading, setLoading] = useState(false);
  const [errorBanner, setErrorBanner] = useState<{ code: string; message: string; suggestion?: string } | null>(null);

  const [activeLayout, setActiveLayout] = useState('Model');
  const [hiddenLayers, setHiddenLayers] = useState<Set<string>>(new Set());
  const [showText, setShowText] = useState(true);
  const [displayUnit, setDisplayUnit] = useState<DisplayUnit>('m');

  const [tool, setTool] = useState<CadTool>('pan');
  const [activeTag, setActiveTag] = useState<RegionTag>('floor-plan');
  const [multiRegion, setMultiRegion] = useState(true);
  const [regions, setRegions] = useState<SelectionRegion[]>([]);
  const [clickedEntityIds, setClickedEntityIds] = useState<Set<string>>(new Set());
  const [inspectedEntity, setInspectedEntity] = useState<CADEntity | null>(null);
  const [isolatedOnly, setIsolatedOnly] = useState(false);

  const [canvasSize, setCanvasSize] = useState({ w: 960, h: 640 });
  const [view, setView] = useState({ cx: 0, cy: 0, scale: 35 });
  const [panAnchor, setPanAnchor] = useState<{ x: number; y: number } | null>(null);
  const [rectDraft, setRectDraft] = useState<{ x1: number; y1: number; x2: number; y2: number } | null>(null);
  const [polyDraft, setPolyDraft] = useState<Pt2[]>([]);
  const [measurePts, setMeasurePts] = useState<Pt2[]>([]);
  const [cursorWorld, setCursorWorld] = useState<Pt2 | null>(null);

  const [jsonModal, setJsonModal] = useState<IsolatedRegionExport | null>(null);
  const [reconcileOpen, setReconcileOpen] = useState(false);

  // Responsive canvas sizing
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const update = () => {
      const r = el.getBoundingClientRect();
      if (r.width > 50 && r.height > 50) {
        setCanvasSize({ w: Math.round(r.width), h: Math.round(r.height) });
      }
    };
    update();
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const layerColorMap = useMemo(() => {
    const map: Record<string, string> = {};
    (doc?.layers || []).forEach((l, i) => {
      map[l.name] = LAYER_COLORS[i % LAYER_COLORS.length];
    });
    return map;
  }, [doc]);

  const layoutEntities = useMemo(() => {
    if (!doc) return [];
    return doc.entities.filter((e) => e.layout === activeLayout);
  }, [doc, activeLayout]);

  const isolatedEntities = useMemo(() => {
    if (!doc) return [];
    return filterEntitiesByRegionsAndLayers(
      doc.entities,
      activeLayout,
      hiddenLayers,
      regions,
      clickedEntityIds
    );
  }, [doc, activeLayout, hiddenLayers, regions, clickedEntityIds]);

  const isolatedIdSet = useMemo(() => new Set(isolatedEntities.map((e) => e.id)), [isolatedEntities]);

  const currentIsolatedExport = useMemo(() => {
    if (!doc || isolatedEntities.length === 0) return null;
    return buildIsolatedRegionExport({
      doc,
      activeLayout,
      hiddenLayers,
      regions,
      clickedEntityIds,
    });
  }, [doc, activeLayout, hiddenLayers, regions, clickedEntityIds, isolatedEntities.length]);

  const fitBounds = useCallback(
    (bounds: [number, number, number, number] | null, size = canvasSize) => {
      if (!bounds) return;
      const dx = Math.max(bounds[2] - bounds[0], 0.05);
      const dy = Math.max(bounds[3] - bounds[1], 0.05);
      const scale = Math.min((size.w * 0.82) / dx, (size.h * 0.82) / dy);
      setView({
        cx: (bounds[0] + bounds[2]) / 2,
        cy: (bounds[1] + bounds[3]) / 2,
        scale: Number.isFinite(scale) && scale > 0 ? scale : 30,
      });
    },
    [canvasSize]
  );

  const loadDocument = useCallback(
    (next: CADDocument) => {
      setDoc(next);
      setErrorBanner(null);
      setRegions([]);
      setClickedEntityIds(new Set());
      setInspectedEntity(null);
      setPolyDraft([]);
      setRectDraft(null);
      setMeasurePts([]);
      setIsolatedOnly(false);
      setHiddenLayers(new Set());
      const modelLayout = next.layouts.find((l) => l.is_model_space)?.name || next.layouts[0]?.name || 'Model';
      setActiveLayout(modelLayout);
      const b = computeEntitiesBounds(next.entities.filter((e) => e.layout === modelLayout));
      setTimeout(() => fitBounds(b), 30);
    },
    [fitBounds]
  );

  const loadSample = useCallback(
    async (sampleName: 'ticket-counter-dxf' | 'aurelia-villa-dxf' | 'ticket-counter-dwg') => {
      setLoading(true);
      setErrorBanner(null);
      try {
        const res = await fetch(`${CAD_API}/cad/sample/${sampleName}`);
        const data = await res.json();
        if (!res.ok) {
          const det = data?.detail;
          setErrorBanner({
            code: det?.error || `HTTP_${res.status}`,
            message: typeof det === 'string' ? det : det?.message || 'Failed to load drawing.',
            suggestion: det?.suggestion,
          });
          return;
        }
        loadDocument(data as CADDocument);
      } catch {
        setErrorBanner({
          code: 'ENGINE_UNREACHABLE',
          message: 'Could not reach the Phase 1 CAD Engine (http://localhost:8010 via /cad-api).',
          suggestion: 'Start the FastAPI CAD Engine: cad-engine\\.venv\\Scripts\\python.exe -m uvicorn app.main:app --port 8010',
        });
      } finally {
        setLoading(false);
      }
    },
    [loadDocument]
  );

  // Auto-load multi-view DXF sample ONCE on mount (never re-fetch on canvas resize!)
  const didAutoLoadRef = useRef(false);
  useEffect(() => {
    if (didAutoLoadRef.current) return;
    didAutoLoadRef.current = true;
    loadSample('ticket-counter-dxf');
  }, [loadSample]);

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setLoading(true);
    setErrorBanner(null);
    try {
      const fd = new FormData();
      fd.append('file', file);
      const res = await fetch(`${CAD_API}/cad/import`, { method: 'POST', body: fd });
      const data = await res.json();
      if (!res.ok) {
        const det = data?.detail;
        setErrorBanner({
          code: det?.error || `HTTP_${res.status}`,
          message: typeof det === 'string' ? det : det?.message || 'CAD import failed.',
          suggestion: det?.suggestion,
        });
        return;
      }
      loadDocument(data as CADDocument);
    } catch {
      setErrorBanner({
        code: 'ENGINE_UNREACHABLE',
        message: 'Could not reach the Phase 1 CAD Engine (http://localhost:8010).',
      });
    } finally {
      setLoading(false);
      e.target.value = '';
    }
  };

  const worldToScreen = useCallback(
    (wx: number, wy: number): Pt2 => [
      canvasSize.w / 2 + (wx - view.cx) * view.scale,
      canvasSize.h / 2 - (wy - view.cy) * view.scale,
    ],
    [canvasSize, view]
  );

  const screenToWorld = useCallback(
    (sx: number, sy: number): Pt2 => [
      view.cx + (sx - canvasSize.w / 2) / view.scale,
      view.cy - (sy - canvasSize.h / 2) / view.scale,
    ],
    [canvasSize, view]
  );

  // Render 2D CAD canvas
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const { w, h } = canvasSize;
    ctx.fillStyle = '#090e15';
    ctx.fillRect(0, 0, w, h);

    // Subtle CAD grid
    ctx.strokeStyle = 'rgba(148,163,184,0.08)';
    ctx.lineWidth = 1;
    const gridPx = 48;
    for (let x = 0; x < w; x += gridPx) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, h);
      ctx.stroke();
    }
    for (let y = 0; y < h; y += gridPx) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(w, y);
      ctx.stroke();
    }

    if (!doc) return;

    const hasAnySelection = regions.length > 0 || clickedEntityIds.size > 0;

    for (const ent of layoutEntities) {
      if (hiddenLayers.has(ent.layer)) continue;
      const isSelected = isolatedIdSet.has(ent.id) || inspectedEntity?.id === ent.id;
      if (isolatedOnly && hasAnySelection && !isSelected) continue;

      const dimmed = !isolatedOnly && hasAnySelection && !isSelected;
      ctx.globalAlpha = dimmed ? 0.22 : 1.0;
      ctx.strokeStyle = isSelected ? '#38bdf8' : layerColorMap[ent.layer] || '#f2b84b';
      ctx.fillStyle = isSelected ? 'rgba(56,189,248,0.22)' : 'rgba(242,184,75,0.12)';
      ctx.lineWidth = isSelected ? 2.4 : 1.3;

      const g = ent.geometry || {};

      if (ent.kind === 'LINE') {
        const [x1, y1] = worldToScreen(Number(g.start?.[0] ?? 0), Number(g.start?.[1] ?? 0));
        const [x2, y2] = worldToScreen(Number(g.end?.[0] ?? 0), Number(g.end?.[1] ?? 0));
        ctx.beginPath();
        ctx.moveTo(x1, y1);
        ctx.lineTo(x2, y2);
        ctx.stroke();
      } else if (
        ent.kind === 'LWPOLYLINE' ||
        ent.kind === 'POLYLINE' ||
        ent.kind === 'RECT' ||
        ent.kind === 'PATH' ||
        ent.kind === 'SPLINE'
      ) {
        const pts = entitySamplePoints(ent);
        if (pts.length > 0) {
          ctx.beginPath();
          pts.forEach(([px, py], idx) => {
            const [sx, sy] = worldToScreen(px, py);
            if (idx === 0) ctx.moveTo(sx, sy);
            else ctx.lineTo(sx, sy);
          });
          if (g.closed) ctx.closePath();
          ctx.stroke();
        }
      } else if (ent.kind === 'CIRCLE') {
        const [sx, sy] = worldToScreen(Number(g.center?.[0] ?? 0), Number(g.center?.[1] ?? 0));
        ctx.beginPath();
        ctx.arc(sx, sy, Math.max(Number(g.radius ?? 0) * view.scale, 1.5), 0, Math.PI * 2);
        ctx.stroke();
      } else if (ent.kind === 'ARC') {
        const [sx, sy] = worldToScreen(Number(g.center?.[0] ?? 0), Number(g.center?.[1] ?? 0));
        const a1 = -((Number(g.end_angle_deg ?? 360) * Math.PI) / 180);
        const a2 = -((Number(g.start_angle_deg ?? 0) * Math.PI) / 180);
        ctx.beginPath();
        ctx.arc(sx, sy, Math.max(Number(g.radius ?? 0) * view.scale, 1.5), a1, a2);
        ctx.stroke();
      } else if (ent.kind === 'ELLIPSE') {
        const [sx, sy] = worldToScreen(Number(g.center?.[0] ?? 0), Number(g.center?.[1] ?? 0));
        const rx = Math.hypot(Number(g.major_axis?.[0] ?? 1), Number(g.major_axis?.[1] ?? 0)) * view.scale;
        const ry = rx * Number(g.ratio ?? 1);
        const rot = -Math.atan2(Number(g.major_axis?.[1] ?? 0), Number(g.major_axis?.[0] ?? 1));
        ctx.beginPath();
        ctx.ellipse(sx, sy, Math.max(rx, 1), Math.max(ry, 1), rot, 0, Math.PI * 2);
        ctx.stroke();
      } else if (ent.kind === 'HATCH' && Array.isArray(g.loops)) {
        for (const lp of g.loops) {
          if (!lp.length) continue;
          ctx.beginPath();
          lp.forEach(([px, py]: Pt2, idx: number) => {
            const [sx, sy] = worldToScreen(px, py);
            if (idx === 0) ctx.moveTo(sx, sy);
            else ctx.lineTo(sx, sy);
          });
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
        }
      } else if (ent.kind === 'SOLID' || ent.kind === '3DFACE') {
        const pts = entitySamplePoints(ent);
        if (pts.length >= 3) {
          ctx.beginPath();
          pts.forEach(([px, py], idx) => {
            const [sx, sy] = worldToScreen(px, py);
            if (idx === 0) ctx.moveTo(sx, sy);
            else ctx.lineTo(sx, sy);
          });
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
        }
      } else if ((ent.kind === 'TEXT' || ent.kind === 'MTEXT' || ent.kind === 'DIMENSION') && showText && ent.text) {
        const anchor = entitySamplePoints(ent)[0];
        if (anchor) {
          const [sx, sy] = worldToScreen(anchor[0], anchor[1]);
          ctx.font = ent.kind === 'DIMENSION' ? '11px ui-monospace, monospace' : '11px system-ui, sans-serif';
          ctx.fillStyle = isSelected ? '#38bdf8' : ent.kind === 'DIMENSION' ? '#34d399' : '#e2e8f0';
          ctx.fillText(ent.text, sx + 2, sy - 2);
        }
      } else if (ent.kind === 'POINT') {
        const [sx, sy] = worldToScreen(Number(g.location?.[0] ?? 0), Number(g.location?.[1] ?? 0));
        ctx.beginPath();
        ctx.arc(sx, sy, 3, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.globalAlpha = 1.0;

    // Saved selection regions
    for (const reg of regions) {
      ctx.fillStyle = 'rgba(56,189,248,0.10)';
      ctx.strokeStyle = '#38bdf8';
      ctx.lineWidth = 1.75;
      ctx.setLineDash([7, 4]);
      if (reg.shape === 'rect') {
        const [sx1, sy1] = worldToScreen(reg.x1, reg.y1);
        const [sx2, sy2] = worldToScreen(reg.x2, reg.y2);
        ctx.fillRect(sx1, sy1, sx2 - sx1, sy2 - sy1);
        ctx.strokeRect(sx1, sy1, sx2 - sx1, sy2 - sy1);
        ctx.setLineDash([]);
        ctx.fillStyle = '#38bdf8';
        ctx.font = 'bold 11px system-ui, sans-serif';
        ctx.fillText(reg.name, Math.min(sx1, sx2) + 6, Math.min(sy1, sy2) + 14);
      } else if (reg.points.length >= 3) {
        ctx.beginPath();
        reg.points.forEach(([px, py], i) => {
          const [sx, sy] = worldToScreen(px, py);
          if (i === 0) ctx.moveTo(sx, sy);
          else ctx.lineTo(sx, sy);
        });
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.setLineDash([]);
        const [lx, ly] = worldToScreen(reg.points[0][0], reg.points[0][1]);
        ctx.fillStyle = '#38bdf8';
        ctx.font = 'bold 11px system-ui, sans-serif';
        ctx.fillText(reg.name, lx + 6, ly - 6);
      }
    }

    // Active rectangle draft
    if (rectDraft) {
      const [sx1, sy1] = worldToScreen(rectDraft.x1, rectDraft.y1);
      const [sx2, sy2] = worldToScreen(rectDraft.x2, rectDraft.y2);
      ctx.fillStyle = 'rgba(242,184,75,0.14)';
      ctx.strokeStyle = '#f2b84b';
      ctx.lineWidth = 1.6;
      ctx.setLineDash([5, 3]);
      ctx.fillRect(sx1, sy1, sx2 - sx1, sy2 - sy1);
      ctx.strokeRect(sx1, sy1, sx2 - sx1, sy2 - sy1);
      ctx.setLineDash([]);
    }

    // Active polygon draft
    if (polyDraft.length > 0) {
      ctx.strokeStyle = '#f2b84b';
      ctx.fillStyle = 'rgba(242,184,75,0.14)';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      polyDraft.forEach(([px, py], i) => {
        const [sx, sy] = worldToScreen(px, py);
        if (i === 0) ctx.moveTo(sx, sy);
        else ctx.lineTo(sx, sy);
      });
      if (cursorWorld) {
        const [cx, cy] = worldToScreen(cursorWorld[0], cursorWorld[1]);
        ctx.lineTo(cx, cy);
      }
      ctx.stroke();
      polyDraft.forEach(([px, py]) => {
        const [sx, sy] = worldToScreen(px, py);
        ctx.beginPath();
        ctx.arc(sx, sy, 4, 0, Math.PI * 2);
        ctx.fillStyle = '#f2b84b';
        ctx.fill();
      });
    }

    // Measure tool line
    if (measurePts.length > 0) {
      const pA = worldToScreen(measurePts[0][0], measurePts[0][1]);
      const pBWorld = measurePts[1] || cursorWorld;
      ctx.strokeStyle = '#34d399';
      ctx.fillStyle = '#34d399';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(pA[0], pA[1], 4, 0, Math.PI * 2);
      ctx.fill();
      if (pBWorld) {
        const pB = worldToScreen(pBWorld[0], pBWorld[1]);
        ctx.beginPath();
        ctx.moveTo(pA[0], pA[1]);
        ctx.lineTo(pB[0], pB[1]);
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(pB[0], pB[1], 4, 0, Math.PI * 2);
        ctx.fill();
        const dist = Math.hypot(pBWorld[0] - measurePts[0][0], pBWorld[1] - measurePts[0][1]);
        const label = formatLength(dist, doc.units.scale_to_metres, displayUnit);
        ctx.font = 'bold 12px ui-monospace, monospace';
        ctx.fillStyle = '#090e15';
        ctx.fillRect((pA[0] + pB[0]) / 2 - 38, (pA[1] + pB[1]) / 2 - 22, 92, 18);
        ctx.fillStyle = '#34d399';
        ctx.fillText(label, (pA[0] + pB[0]) / 2 - 34, (pA[1] + pB[1]) / 2 - 9);
      }
    }
  }, [
    doc,
    layoutEntities,
    canvasSize,
    view,
    hiddenLayers,
    showText,
    regions,
    clickedEntityIds,
    isolatedIdSet,
    isolatedOnly,
    inspectedEntity,
    rectDraft,
    polyDraft,
    measurePts,
    cursorWorld,
    layerColorMap,
    displayUnit,
    worldToScreen,
  ]);

  const addRegion = (reg: SelectionRegion) => {
    setRegions((prev) => (multiRegion ? [...prev, reg] : [reg]));
  };

  const commitPolygon = () => {
    if (polyDraft.length < 3) return;
    addRegion({
      id: makeRegionId(),
      name: `${activeTag} #${regions.length + 1}`,
      tag: activeTag,
      shape: 'polygon',
      points: polyDraft,
    });
    setPolyDraft([]);
  };

  const getLocalXY = (e: React.MouseEvent<HTMLCanvasElement>): Pt2 => {
    const rect = e.currentTarget.getBoundingClientRect();
    return [e.clientX - rect.left, e.clientY - rect.top];
  };

  const onMouseDown = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (!doc) return;
    const [sx, sy] = getLocalXY(e);
    const wpt = screenToWorld(sx, sy);

    if (tool === 'pan') {
      setPanAnchor({ x: sx, y: sy });
      return;
    }
    if (tool === 'select') {
      const tol = 10 / view.scale;
      const hit = hitTestEntity(doc.entities, wpt, tol, activeLayout, hiddenLayers);
      setInspectedEntity(hit);
      if (hit) {
        setClickedEntityIds((prev) => {
          const next = new Set(e.shiftKey || multiRegion ? prev : []);
          if (next.has(hit.id)) next.delete(hit.id);
          else next.add(hit.id);
          return next;
        });
      }
      return;
    }
    if (tool === 'rect') {
      setRectDraft({ x1: wpt[0], y1: wpt[1], x2: wpt[0], y2: wpt[1] });
      return;
    }
    if (tool === 'polygon') {
      setPolyDraft((prev) => [...prev, wpt]);
      return;
    }
    if (tool === 'measure') {
      setMeasurePts((prev) => (prev.length >= 2 ? [wpt] : [...prev, wpt]));
    }
  };

  const onMouseMove = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const [sx, sy] = getLocalXY(e);
    const wpt = screenToWorld(sx, sy);
    setCursorWorld(wpt);

    if (tool === 'pan' && panAnchor) {
      const dx = sx - panAnchor.x;
      const dy = sy - panAnchor.y;
      setView((v) => ({ ...v, cx: v.cx - dx / v.scale, cy: v.cy + dy / v.scale }));
      setPanAnchor({ x: sx, y: sy });
    } else if (tool === 'rect' && rectDraft) {
      setRectDraft({ ...rectDraft, x2: wpt[0], y2: wpt[1] });
    }
  };

  const onMouseUp = () => {
    setPanAnchor(null);
    if (tool === 'rect' && rectDraft) {
      const dx = Math.abs(rectDraft.x2 - rectDraft.x1);
      const dy = Math.abs(rectDraft.y2 - rectDraft.y1);
      if (dx > 1e-4 && dy > 1e-4) {
        addRegion({
          id: makeRegionId(),
          name: `${activeTag} #${regions.length + 1}`,
          tag: activeTag,
          shape: 'rect',
          ...rectDraft,
        });
      }
      setRectDraft(null);
    }
  };

  const onWheel = (e: React.WheelEvent<HTMLCanvasElement>) => {
    e.preventDefault();
    const factor = e.deltaY < 0 ? 1.18 : 0.85;
    setView((v) => ({ ...v, scale: Math.max(0.2, Math.min(5000, v.scale * factor)) }));
  };

  const toggleLayer = (name: string) => {
    setHiddenLayers((prev) => {
      const next = new Set(prev);
      if (next.has(name)) next.delete(name);
      else next.add(name);
      return next;
    });
  };

  const handleExportIsolated = (downloadFile: boolean) => {
    if (!doc) return;
    const payload = buildIsolatedRegionExport({
      doc,
      activeLayout,
      hiddenLayers,
      regions,
      clickedEntityIds,
    });
    setJsonModal(payload);
    if (downloadFile) {
      const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${doc.filename.replace(/\.[^.]+$/, '')}-isolated-region.json`;
      a.click();
      URL.revokeObjectURL(url);
    }
  };

  const fitAll = () => {
    if (!doc) return;
    if (isolatedOnly && isolatedEntities.length > 0) {
      fitBounds(computeEntitiesBounds(isolatedEntities));
    } else {
      fitBounds(computeEntitiesBounds(layoutEntities));
    }
  };

  const measureDistance =
    measurePts.length === 2 && doc
      ? formatLength(
          Math.hypot(measurePts[1][0] - measurePts[0][0], measurePts[1][1] - measurePts[0][1]),
          doc.units.scale_to_metres,
          displayUnit
        )
      : null;

  return (
    <div className="h-dvh w-screen bg-[#0d1117] text-slate-100 flex flex-col overflow-hidden">
      {/* Top Navbar */}
      <header className="h-14 shrink-0 border-b border-slate-800 px-4 flex items-center justify-between gap-3 bg-[#0d1117]">
        <div className="flex items-center gap-3 min-w-0">
          <a
            href="/"
            className="p-1.5 rounded-lg bg-[#161b22] border border-slate-700 hover:bg-[#1f2937]"
            title="Back to Gallery"
          >
            <ArrowLeft className="w-4 h-4" />
          </a>
          <div className="min-w-0">
            <h1 className="text-sm font-bold text-white leading-none truncate">
              VMAKITEC 2D CAD Viewer &amp; Region Isolation
            </h1>
            <p className="text-[11px] text-slate-400 truncate">
              Phase 2 · Vector-preserving isolation · Zero template fallback
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0 flex-wrap">
          <a
            href="/parametric-3d"
            className="px-2.5 py-1.5 rounded-lg bg-emerald-500/20 border border-emerald-400/50 hover:bg-emerald-500/30 text-[11px] font-bold text-emerald-200"
          >
            Phase 4 · 3D Engine
          </a>
          <button
            type="button"
            data-testid="sample-ticket-dxf"
            onClick={() => loadSample('ticket-counter-dxf')}
            className="px-2.5 py-1.5 rounded-lg bg-[#161b22] border border-slate-700 hover:border-[#f2b84b] text-[11px] font-semibold"
          >
            Ticket Counter DXF
          </button>
          <button
            type="button"
            data-testid="sample-aurelia-dxf"
            onClick={() => loadSample('aurelia-villa-dxf')}
            className="px-2.5 py-1.5 rounded-lg bg-[#161b22] border border-slate-700 hover:border-[#f2b84b] text-[11px] font-semibold"
          >
            Aurelia DXF
          </button>
          <button
            type="button"
            data-testid="sample-temple-dwg"
            onClick={() => loadSample('ticket-counter-dwg')}
            className="px-2.5 py-1.5 rounded-lg bg-[#161b22] border border-amber-500/40 hover:border-amber-400 text-[11px] font-semibold text-amber-200"
          >
            Test DWG (AC1032)
          </button>
          <label className="px-3 py-1.5 rounded-lg bg-[#f2b84b] text-[#0d1117] text-[11px] font-bold cursor-pointer inline-flex items-center gap-1.5 hover:bg-[#f5c565]">
            <FileUp className="w-3.5 h-3.5" />
            <span>Upload CAD</span>
            <input
              data-testid="cad-file-input"
              type="file"
              accept=".dwg,.dxf,.ifc,.pdf,.svg,.png,.jpg,.jpeg"
              onChange={handleFileUpload}
              className="hidden"
            />
          </label>
        </div>
      </header>

      {/* Real Error / DWG Converter Diagnostic Banner */}
      {errorBanner && (
        <div
          data-testid="cad-error-banner"
          className="mx-4 mt-2.5 p-3 rounded-xl bg-amber-500/10 border border-amber-500/40 text-amber-100 text-xs flex items-start gap-2.5 shrink-0"
        >
          <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
          <div className="flex-1 min-w-0">
            <div className="font-bold text-amber-300">
              {errorBanner.code} — No Template Fallback Applied
            </div>
            <p className="mt-0.5 leading-relaxed">{errorBanner.message}</p>
            {errorBanner.suggestion && (
              <p className="mt-1 text-[11px] text-amber-200/80 font-mono">{errorBanner.suggestion}</p>
            )}
          </div>
          <button type="button" onClick={() => setErrorBanner(null)} className="text-amber-300 hover:text-white">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Scale Verification Banner */}
      {doc?.requires_scale_confirmation && (
        <div
          data-testid="scale-warning-banner"
          className="mx-4 mt-2 px-3 py-1.5 rounded-lg bg-sky-500/10 border border-sky-500/35 text-sky-200 text-[11px] shrink-0"
        >
          Scale confirmation required: <strong>{doc.units.name}</strong>. Do not proceed to metric 3D reconstruction until scale is verified.
        </div>
      )}

      {/* Main 3-Pane Workspace */}
      <div className="flex-1 min-h-0 grid grid-cols-1 lg:grid-cols-[265px_1fr_300px]">
        {/* Left Sidebar: Tools, Layout, Layers */}
        <aside className="border-r border-slate-800 p-3 space-y-4 overflow-y-auto bg-[#0f141b]">
          {/* Tool buttons */}
          <div className="space-y-2">
            <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Selection Tools</div>
            <div className="grid grid-cols-2 gap-1.5">
              {(
                [
                  ['pan', 'Pan', Move],
                  ['select', 'Click Entity', MousePointer2],
                  ['rect', 'Rectangle', Square],
                  ['polygon', 'Polygon', Hexagon],
                  ['measure', 'Measure', Ruler],
                ] as [CadTool, string, React.ElementType][]
              ).map(([id, label, Icon]) => (
                <button
                  key={id}
                  type="button"
                  data-testid={`tool-${id}`}
                  onClick={() => {
                    setTool(id);
                    if (id !== 'polygon') setPolyDraft([]);
                  }}
                  className={`px-2 py-1.5 rounded-lg text-[11px] font-semibold border inline-flex items-center justify-center gap-1.5 ${
                    tool === id
                      ? 'bg-[#f2b84b] text-[#0d1117] border-[#f2b84b]'
                      : 'bg-[#161b22] border-slate-700 text-slate-200 hover:border-slate-500'
                  } ${id === 'measure' ? 'col-span-2' : ''}`}
                >
                  <Icon className="w-3.5 h-3.5" /> {label}
                </button>
              ))}
            </div>

            {tool === 'polygon' && (
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  data-testid="polygon-commit"
                  disabled={polyDraft.length < 3}
                  onClick={commitPolygon}
                  className="flex-1 py-1.5 rounded-lg bg-sky-500 text-[#090e15] text-[11px] font-bold disabled:opacity-40 inline-flex items-center justify-center gap-1"
                >
                  <Check className="w-3.5 h-3.5" /> Close ({polyDraft.length})
                </button>
                <button
                  type="button"
                  onClick={() => setPolyDraft([])}
                  className="px-2 py-1.5 rounded-lg bg-[#161b22] border border-slate-700 text-[11px]"
                >
                  Cancel
                </button>
              </div>
            )}

            <div className="flex items-center gap-1.5 pt-1">
              <label className="text-[11px] text-slate-400">Region Tag:</label>
              <select
                data-testid="region-tag-select"
                value={activeTag}
                onChange={(e) => setActiveTag(e.target.value as RegionTag)}
                className="flex-1 bg-[#161b22] border border-slate-700 rounded-lg px-2 py-1 text-[11px] text-slate-100"
              >
                {REGION_TAGS.map((t) => (
                  <option key={t.value} value={t.value}>
                    {t.label}
                  </option>
                ))}
              </select>
            </div>

            <label className="flex items-center gap-2 text-[11px] text-slate-300 cursor-pointer">
              <input
                type="checkbox"
                data-testid="multi-region-toggle"
                checked={multiRegion}
                onChange={(e) => setMultiRegion(e.target.checked)}
                className="accent-[#f2b84b]"
              />
              <span>Multi-region mode (keep previous regions)</span>
            </label>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setView((v) => ({ ...v, scale: v.scale * 1.25 }))}
                className="flex-1 py-1.5 rounded bg-[#161b22] border border-slate-700 flex justify-center"
                title="Zoom In"
              >
                <ZoomIn className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => setView((v) => ({ ...v, scale: v.scale * 0.8 }))}
                className="flex-1 py-1.5 rounded bg-[#161b22] border border-slate-700 flex justify-center"
                title="Zoom Out"
              >
                <ZoomOut className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                data-testid="fit-view-btn"
                onClick={fitAll}
                className="flex-1 py-1.5 rounded bg-[#161b22] border border-slate-700 text-[11px] font-semibold inline-flex items-center justify-center gap-1"
              >
                <Maximize2 className="w-3 h-3" /> Fit
              </button>
            </div>

            <div className="flex items-center gap-1 flex-wrap">
              {(['m', 'cm', 'mm', 'ft', 'in'] as DisplayUnit[]).map((u) => (
                <button
                  key={u}
                  type="button"
                  onClick={() => setDisplayUnit(u)}
                  className={`px-2 py-0.5 rounded text-[10px] font-bold border ${
                    displayUnit === u
                      ? 'bg-[#f2b84b] text-[#0d1117] border-[#f2b84b]'
                      : 'bg-[#161b22] border-slate-700 text-slate-300'
                  }`}
                >
                  {u}
                </button>
              ))}
              <button
                type="button"
                onClick={() => setShowText((v) => !v)}
                className="ml-auto px-2 py-0.5 rounded text-[10px] border border-slate-700 bg-[#161b22]"
              >
                {showText ? 'Text On' : 'Text Off'}
              </button>
            </div>
          </div>

          {/* Layout Switching */}
          {doc && doc.layouts.length > 0 && (
            <div className="space-y-1.5">
              <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                Layouts ({doc.layouts.length})
              </div>
              <select
                data-testid="layout-select"
                value={activeLayout}
                onChange={(e) => {
                  const next = e.target.value;
                  setActiveLayout(next);
                  setTimeout(() => fitBounds(computeEntitiesBounds(doc.entities.filter((x) => x.layout === next))), 20);
                }}
                className="w-full bg-[#161b22] border border-slate-700 rounded-lg px-2 py-1.5 text-xs text-slate-100"
              >
                {doc.layouts.map((l) => (
                  <option key={l.name} value={l.name}>
                    {l.name} ({l.entity_count} entities)
                  </option>
                ))}
              </select>
            </div>
          )}

          {/* Layer Visibility */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400 inline-flex items-center gap-1.5">
                <Layers className="w-3.5 h-3.5" /> Layers ({doc?.layers.length ?? 0})
              </span>
              <div className="flex gap-1 text-[10px]">
                <button
                  type="button"
                  onClick={() => setHiddenLayers(new Set())}
                  className="text-slate-400 hover:text-white underline"
                >
                  All
                </button>
                <button
                  type="button"
                  onClick={() => setHiddenLayers(new Set((doc?.layers || []).map((l) => l.name)))}
                  className="text-slate-400 hover:text-white underline"
                >
                  None
                </button>
              </div>
            </div>
            {(doc?.layers || []).map((l) => {
              const hidden = hiddenLayers.has(l.name);
              return (
                <button
                  key={l.name}
                  type="button"
                  data-testid={`layer-toggle-${l.name}`}
                  aria-pressed={!hidden}
                  onClick={() => toggleLayer(l.name)}
                  className={`w-full px-2 py-1.5 rounded-lg text-left text-xs flex items-center gap-2 border ${
                    hidden
                      ? 'bg-[#0b0f14] border-slate-800 text-slate-500'
                      : 'bg-[#161b22] border-slate-700 text-slate-200'
                  }`}
                >
                  <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: layerColorMap[l.name] }} />
                  <span className="truncate flex-1 font-mono text-[11px]">{l.name}</span>
                  <span className="text-[10px] text-slate-500">{l.entity_count}</span>
                  {hidden ? <EyeOff className="w-3 h-3" /> : <Eye className="w-3 h-3" />}
                </button>
              );
            })}
          </div>
        </aside>

        {/* Center Interactive CAD Canvas */}
        <main ref={containerRef} className="relative bg-[#090e15] overflow-hidden min-h-[420px]">
          <canvas
            ref={canvasRef}
            data-testid="cad-canvas"
            width={canvasSize.w}
            height={canvasSize.h}
            onMouseDown={onMouseDown}
            onMouseMove={onMouseMove}
            onMouseUp={onMouseUp}
            onMouseLeave={() => setPanAnchor(null)}
            onDoubleClick={() => {
              if (tool === 'polygon') commitPolygon();
            }}
            onWheel={onWheel}
            className={`block ${
              tool === 'pan'
                ? 'cursor-grab active:cursor-grabbing'
                : tool === 'select'
                  ? 'cursor-pointer'
                  : 'cursor-crosshair'
            }`}
          />

          {loading && (
            <div className="absolute inset-0 bg-black/55 flex items-center justify-center text-xs text-slate-200">
              Parsing CAD vector geometry via Phase 1 Engine…
            </div>
          )}

          {/* Top Floating Isolation Status Pill */}
          {(regions.length > 0 || clickedEntityIds.size > 0) && (
            <div className="absolute top-3 left-3 flex items-center gap-2 bg-[#0d1117]/90 border border-sky-500/40 rounded-xl px-3 py-1.5 backdrop-blur-md text-xs">
              <span data-testid="isolated-count-badge" className="text-sky-300 font-semibold">
                {isolatedEntities.length} / {layoutEntities.length} entities selected
              </span>
              <button
                type="button"
                data-testid="toggle-isolated-preview"
                onClick={() => {
                  const next = !isolatedOnly;
                  setIsolatedOnly(next);
                  if (next && isolatedEntities.length > 0) {
                    fitBounds(computeEntitiesBounds(isolatedEntities));
                  } else {
                    fitBounds(computeEntitiesBounds(layoutEntities));
                  }
                }}
                className={`px-2 py-0.5 rounded-lg text-[11px] font-bold inline-flex items-center gap-1 ${
                  isolatedOnly ? 'bg-sky-400 text-[#090e15]' : 'bg-[#161b22] border border-sky-400/50 text-sky-200'
                }`}
              >
                <Filter className="w-3 h-3" /> {isolatedOnly ? 'Isolated View ON' : 'Isolate Preview'}
              </button>
            </div>
          )}

          {/* Bottom Coordinates / Measure HUD */}
          <div className="absolute bottom-3 left-3 px-2.5 py-1 rounded-lg bg-[#0d1117]/90 border border-slate-700 font-mono text-[11px] text-slate-300">
            {cursorWorld && doc
              ? `X: ${formatLength(cursorWorld[0], doc.units.scale_to_metres, displayUnit)} · Y: ${formatLength(cursorWorld[1], doc.units.scale_to_metres, displayUnit)}`
              : 'Hover canvas for coordinates'}
            {measureDistance ? ` · Distance: ${measureDistance}` : ''}
          </div>
        </main>

        {/* Right Sidebar: Regions, Entity Inspector, Export Isolated JSON */}
        <aside className="border-l border-slate-800 p-3 space-y-4 overflow-y-auto bg-[#0f141b] text-xs">
          {/* Document Summary */}
          <div className="space-y-1.5">
            <div className="text-[11px] font-bold uppercase tracking-wider text-[#f2b84b]">Source Document</div>
            {doc ? (
              <div className="bg-[#161b22] border border-slate-800 rounded-xl p-2.5 font-mono text-[11px] space-y-1">
                <div className="text-white font-bold truncate">{doc.filename}</div>
                <div className="text-slate-400">Parser: {doc.parser}</div>
                <div className="text-slate-400">Units: {doc.units.name}</div>
                <div className="text-slate-400">Entities: {doc.entities.length}</div>
                {doc.bounds && (
                  <div className="text-emerald-300 pt-1 border-t border-slate-800">
                    {formatLength(doc.bounds.width_drawing_units, doc.units.scale_to_metres, displayUnit)} ×{' '}
                    {formatLength(doc.bounds.height_drawing_units, doc.units.scale_to_metres, displayUnit)}
                  </div>
                )}
              </div>
            ) : (
              <div className="text-slate-500">No drawing loaded.</div>
            )}
          </div>

          {/* Selected Regions & Isolation Export */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold uppercase tracking-wider text-sky-300">
                Selected Regions ({regions.length})
              </span>
              {(regions.length > 0 || clickedEntityIds.size > 0) && (
                <button
                  type="button"
                  data-testid="clear-regions-btn"
                  onClick={() => {
                    setRegions([]);
                    setClickedEntityIds(new Set());
                    setIsolatedOnly(false);
                  }}
                  className="text-[10px] text-rose-300 hover:text-rose-200 underline"
                >
                  Clear all
                </button>
              )}
            </div>

            {regions.length === 0 && clickedEntityIds.size === 0 ? (
              <p className="text-[11px] text-slate-500 leading-relaxed">
                Choose <strong>Rectangle</strong> or <strong>Polygon</strong> to isolate a single structure (e.g., left-side floor plan only) without unrelated drawing regions.
              </p>
            ) : (
              <div className="space-y-1.5" data-testid="regions-list">
                {regions.map((r) => (
                  <div
                    key={r.id}
                    className="bg-sky-500/10 border border-sky-500/35 rounded-lg px-2.5 py-1.5 flex items-center justify-between gap-2"
                  >
                    <div className="min-w-0">
                      <div className="text-[11px] font-semibold text-sky-200 truncate">{r.name}</div>
                      <div className="text-[10px] text-slate-400 font-mono">
                        {r.shape === 'rect' ? 'rectangle' : `polygon (${r.points.length} pts)`}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => setRegions((prev) => prev.filter((x) => x.id !== r.id))}
                      className="text-slate-400 hover:text-rose-300"
                      title="Remove region"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
                {clickedEntityIds.size > 0 && (
                  <div className="bg-[#161b22] border border-slate-700 rounded-lg px-2.5 py-1.5 text-[11px] text-slate-300">
                    Manually clicked entities: <strong>{clickedEntityIds.size}</strong>
                  </div>
                )}
              </div>
            )}

            <div className="grid grid-cols-2 gap-1.5 pt-1">
              <button
                type="button"
                data-testid="preview-json-btn"
                disabled={!doc || isolatedEntities.length === 0}
                onClick={() => handleExportIsolated(false)}
                className="py-2 px-2 rounded-lg bg-[#161b22] border border-sky-500/40 text-sky-200 text-[11px] font-semibold inline-flex items-center justify-center gap-1 disabled:opacity-40"
              >
                <Code2 className="w-3.5 h-3.5" /> View JSON
              </button>
              <button
                type="button"
                data-testid="export-json-btn"
                disabled={!doc || isolatedEntities.length === 0}
                onClick={() => handleExportIsolated(true)}
                className="py-2 px-2 rounded-lg bg-[#f2b84b] text-[#0d1117] text-[11px] font-bold inline-flex items-center justify-center gap-1 disabled:opacity-40"
              >
                <Download className="w-3.5 h-3.5" /> Export JSON
              </button>
            </div>
            <button
              type="button"
              data-testid="open-reconcile-btn"
              disabled={!currentIsolatedExport}
              onClick={() => setReconcileOpen(true)}
              className="w-full py-2 px-3 rounded-lg bg-emerald-500/20 hover:bg-emerald-500/30 border border-emerald-400/50 text-emerald-200 text-[11px] font-bold inline-flex items-center justify-center gap-1.5 disabled:opacity-40"
            >
              <Sparkles className="w-3.5 h-3.5" /> Analyze &amp; Reconcile (Phase 3)
            </button>
          </div>

          {/* Clicked Entity Inspector */}
          <div className="space-y-1.5">
            <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Entity Inspector</div>
            {inspectedEntity ? (
              <div
                data-testid="entity-inspector"
                className="bg-[#161b22] border border-slate-800 rounded-xl p-2.5 font-mono text-[11px] space-y-1"
              >
                <div className="text-[#f2b84b] font-bold">ID: {inspectedEntity.id}</div>
                <div className="text-slate-200">Kind: {inspectedEntity.kind}</div>
                <div className="text-slate-300">Layer: {inspectedEntity.layer}</div>
                <div className="text-slate-400">Layout: {inspectedEntity.layout}</div>
                {inspectedEntity.source_block_path.length > 0 && (
                  <div className="text-sky-300 break-all">
                    Blocks: {inspectedEntity.source_block_path.join(' → ')}
                  </div>
                )}
                {inspectedEntity.text && <div className="text-emerald-300">Text: {inspectedEntity.text}</div>}
                <pre className="text-[10px] text-slate-400 max-h-36 overflow-auto pt-1 border-t border-slate-800">
                  {JSON.stringify(inspectedEntity.geometry, null, 2)}
                </pre>
              </div>
            ) : (
              <p className="text-[11px] text-slate-500">Use <strong>Click Entity</strong> to inspect exact handles and coordinates.</p>
            )}
          </div>
        </aside>
      </div>

      {/* Isolated Region JSON Preview Modal */}
      {jsonModal && (
        <div className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4">
          <div className="w-full max-w-3xl max-h-[85vh] bg-[#0f141b] border border-slate-700 rounded-2xl flex flex-col overflow-hidden">
            <div className="px-4 py-3 border-b border-slate-800 flex items-center justify-between">
              <div>
                <h2 className="text-sm font-bold text-white">Isolated Region Export JSON</h2>
                <p className="text-[11px] text-slate-400">
                  Isolated: <strong className="text-sky-300">{jsonModal.isolated_entity_count}</strong> · Excluded:{' '}
                  <strong>{jsonModal.excluded_entity_count}</strong> · Source IDs &amp; raw coordinates preserved
                </p>
              </div>
              <button
                type="button"
                data-testid="close-json-modal"
                onClick={() => setJsonModal(null)}
                className="p-1.5 rounded-lg bg-[#161b22] border border-slate-700"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <pre
              data-testid="isolated-json-preview"
              className="flex-1 overflow-auto p-4 font-mono text-[11px] text-emerald-200 bg-[#090e15]"
            >
              {JSON.stringify(jsonModal, null, 2)}
            </pre>
          </div>
        </div>
      )}
      <ReconciliationPanel
        open={reconcileOpen}
        onClose={() => setReconcileOpen(false)}
        isolatedExport={currentIsolatedExport}
      />
    </div>
  );
};
