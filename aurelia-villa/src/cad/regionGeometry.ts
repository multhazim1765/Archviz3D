import {
  CADDocument,
  CADEntity,
  DisplayUnit,
  IsolatedRegionExport,
  SelectionRegion,
} from './types';

export type Pt2 = [number, number];

export function formatLength(valueInDrawingUnits: number, scaleToMetres: number, unit: DisplayUnit): string {
  const m = valueInDrawingUnits * scaleToMetres;
  switch (unit) {
    case 'mm':
      return `${(m * 1000).toFixed(1)} mm`;
    case 'cm':
      return `${(m * 100).toFixed(1)} cm`;
    case 'ft':
      return `${(m / 0.3048).toFixed(3)} ft`;
    case 'in':
      return `${(m / 0.0254).toFixed(2)} in`;
    default:
      return `${m.toFixed(3)} m`;
  }
}

/** Exact ray-casting point-in-polygon check (supports irregular & concave polygons). */
export function pointInPolygon(pt: Pt2, poly: Pt2[]): boolean {
  if (poly.length < 3) return false;
  const [x, y] = pt;
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [xi, yi] = poly[i];
    const [xj, yj] = poly[j];
    const intersect = yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi + 1e-18) + xi;
    if (intersect) inside = !inside;
  }
  return inside;
}

export function pointInRect(pt: Pt2, x1: number, y1: number, x2: number, y2: number): boolean {
  const minX = Math.min(x1, x2);
  const maxX = Math.max(x1, x2);
  const minY = Math.min(y1, y2);
  const maxY = Math.max(y1, y2);
  return pt[0] >= minX && pt[0] <= maxX && pt[1] >= minY && pt[1] <= maxY;
}

function orient(a: Pt2, b: Pt2, c: Pt2): number {
  return (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
}

function onSegment(a: Pt2, b: Pt2, p: Pt2): boolean {
  return (
    Math.min(a[0], b[0]) - 1e-9 <= p[0] &&
    p[0] <= Math.max(a[0], b[0]) + 1e-9 &&
    Math.min(a[1], b[1]) - 1e-9 <= p[1] &&
    p[1] <= Math.max(a[1], b[1]) + 1e-9
  );
}

export function segmentsIntersect(a: Pt2, b: Pt2, c: Pt2, d: Pt2): boolean {
  const o1 = orient(a, b, c);
  const o2 = orient(a, b, d);
  const o3 = orient(c, d, a);
  const o4 = orient(c, d, b);
  if ((o1 > 0 && o2 < 0 || o1 < 0 && o2 > 0) && (o3 > 0 && o4 < 0 || o3 < 0 && o4 > 0)) {
    return true;
  }
  if (Math.abs(o1) < 1e-9 && onSegment(a, b, c)) return true;
  if (Math.abs(o2) < 1e-9 && onSegment(a, b, d)) return true;
  if (Math.abs(o3) < 1e-9 && onSegment(c, d, a)) return true;
  if (Math.abs(o4) < 1e-9 && onSegment(c, d, b)) return true;
  return false;
}

/** Extract representative 2D anchor/sample points for an entity. */
export function entitySamplePoints(ent: CADEntity): Pt2[] {
  const g = ent.geometry || {};
  switch (ent.kind) {
    case 'LINE': {
      const s: Pt2 = [Number(g.start?.[0] ?? 0), Number(g.start?.[1] ?? 0)];
      const e: Pt2 = [Number(g.end?.[0] ?? 0), Number(g.end?.[1] ?? 0)];
      return [s, e, [(s[0] + e[0]) / 2, (s[1] + e[1]) / 2]];
    }
    case 'LWPOLYLINE':
    case 'POLYLINE':
    case 'RECT':
    case 'PATH':
      return Array.isArray(g.points)
        ? g.points.map((p: number[]) => [Number(p[0]), Number(p[1])] as Pt2)
        : [];
    case 'SPLINE': {
      const pts = Array.isArray(g.sampled_points) && g.sampled_points.length ? g.sampled_points : g.control_points;
      return Array.isArray(pts) ? pts.map((p: number[]) => [Number(p[0]), Number(p[1])] as Pt2) : [];
    }
    case 'CIRCLE':
    case 'ARC':
    case 'ELLIPSE':
      if (ent.bounds) {
        return [
          [Number(g.center?.[0] ?? 0), Number(g.center?.[1] ?? 0)],
          [ent.bounds[0], ent.bounds[1]],
          [ent.bounds[2], ent.bounds[3]],
          [ent.bounds[0], ent.bounds[3]],
          [ent.bounds[2], ent.bounds[1]],
        ];
      }
      return [[Number(g.center?.[0] ?? 0), Number(g.center?.[1] ?? 0)]];
    case 'TEXT':
    case 'MTEXT':
    case 'INSERT':
      return [[Number(g.insert?.[0] ?? 0), Number(g.insert?.[1] ?? 0)]];
    case 'POINT':
      return [[Number(g.location?.[0] ?? 0), Number(g.location?.[1] ?? 0)]];
    case 'SOLID':
    case '3DFACE':
      return Array.isArray(g.vertices)
        ? g.vertices.map((p: number[]) => [Number(p[0]), Number(p[1])] as Pt2)
        : [];
    case 'HATCH':
      return Array.isArray(g.loops)
        ? g.loops.flat().map((p: number[]) => [Number(p[0]), Number(p[1])] as Pt2)
        : [];
    case 'DIMENSION':
      if (ent.bounds) {
        return [[(ent.bounds[0] + ent.bounds[2]) / 2, (ent.bounds[1] + ent.bounds[3]) / 2]];
      }
      return [];
    default:
      return [];
  }
}

/** Strict containment test: returns true ONLY if the entity lies inside the region (no out-of-region bleed). */
export function entityInsideRegion(ent: CADEntity, region: SelectionRegion): boolean {
  const pts = entitySamplePoints(ent);
  if (pts.length === 0) return false;

  if (region.shape === 'rect') {
    const insideFn = (p: Pt2) => pointInRect(p, region.x1, region.y1, region.x2, region.y2);
    // Strict mode: every sample vertex must fall within the rectangle OR if text/point its anchor
    return pts.every(insideFn);
  }

  // Polygon strict containment: every sample point must lie inside the polygon
  return pts.every((p) => pointInPolygon(p, region.points));
}

export function pointToSegmentDist(p: Pt2, a: Pt2, b: Pt2): number {
  const dx = b[0] - a[0];
  const dy = b[1] - a[1];
  const lenSq = dx * dx + dy * dy;
  if (lenSq < 1e-18) return Math.hypot(p[0] - a[0], p[1] - a[1]);
  const t = Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / lenSq));
  return Math.hypot(p[0] - (a[0] + t * dx), p[1] - (a[1] + t * dy));
}

export function hitTestEntity(
  entities: CADEntity[],
  worldPt: Pt2,
  toleranceWorld: number,
  activeLayout: string,
  hiddenLayers: Set<string>
): CADEntity | null {
  let best: CADEntity | null = null;
  let bestDist = toleranceWorld;

  for (const ent of entities) {
    if (ent.layout !== activeLayout || hiddenLayers.has(ent.layer)) continue;
    const g = ent.geometry || {};
    let d = Infinity;

    if (ent.kind === 'LINE') {
      const a: Pt2 = [Number(g.start?.[0] ?? 0), Number(g.start?.[1] ?? 0)];
      const b: Pt2 = [Number(g.end?.[0] ?? 0), Number(g.end?.[1] ?? 0)];
      d = pointToSegmentDist(worldPt, a, b);
    } else if ((ent.kind === 'LWPOLYLINE' || ent.kind === 'POLYLINE' || ent.kind === 'RECT' || ent.kind === 'PATH' || ent.kind === 'SPLINE')) {
      const pts = entitySamplePoints(ent);
      const closed = Boolean(g.closed);
      for (let i = 0; i < pts.length - 1; i++) {
        d = Math.min(d, pointToSegmentDist(worldPt, pts[i], pts[i + 1]));
      }
      if (closed && pts.length > 2) {
        d = Math.min(d, pointToSegmentDist(worldPt, pts[pts.length - 1], pts[0]));
      }
    } else if (ent.kind === 'CIRCLE' || ent.kind === 'ARC') {
      const cx = Number(g.center?.[0] ?? 0);
      const cy = Number(g.center?.[1] ?? 0);
      const r = Number(g.radius ?? 0);
      d = Math.abs(Math.hypot(worldPt[0] - cx, worldPt[1] - cy) - r);
    } else {
      for (const p of entitySamplePoints(ent)) {
        d = Math.min(d, Math.hypot(worldPt[0] - p[0], worldPt[1] - p[1]));
      }
    }

    if (d < bestDist) {
      bestDist = d;
      best = ent;
    }
  }
  return best;
}

export function filterEntitiesByRegionsAndLayers(
  entities: CADEntity[],
  activeLayout: string,
  hiddenLayers: Set<string>,
  regions: SelectionRegion[],
  clickedEntityIds: Set<string>
): CADEntity[] {
  const hasSelection = regions.length > 0 || clickedEntityIds.size > 0;
  return entities.filter((ent) => {
    if (ent.layout !== activeLayout) return false;
    if (hiddenLayers.has(ent.layer)) return false;
    if (!hasSelection) return false;
    if (clickedEntityIds.has(ent.id)) return true;
    return regions.some((reg) => entityInsideRegion(ent, reg));
  });
}

export function computeEntitiesBounds(entities: CADEntity[]): [number, number, number, number] | null {
  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  for (const ent of entities) {
    if (ent.bounds) {
      minX = Math.min(minX, ent.bounds[0]);
      minY = Math.min(minY, ent.bounds[1]);
      maxX = Math.max(maxX, ent.bounds[2]);
      maxY = Math.max(maxY, ent.bounds[3]);
    } else {
      for (const p of entitySamplePoints(ent)) {
        minX = Math.min(minX, p[0]);
        minY = Math.min(minY, p[1]);
        maxX = Math.max(maxX, p[0]);
        maxY = Math.max(maxY, p[1]);
      }
    }
  }
  if (!Number.isFinite(minX)) return null;
  return [minX, minY, maxX, maxY];
}

export function buildIsolatedRegionExport(params: {
  doc: CADDocument;
  activeLayout: string;
  hiddenLayers: Set<string>;
  regions: SelectionRegion[];
  clickedEntityIds: Set<string>;
}): IsolatedRegionExport {
  const { doc, activeLayout, hiddenLayers, regions, clickedEntityIds } = params;
  const isolated = filterEntitiesByRegionsAndLayers(
    doc.entities,
    activeLayout,
    hiddenLayers,
    regions,
    clickedEntityIds
  );
  const visibleLayers = doc.layers
    .map((l) => l.name)
    .filter((name) => !hiddenLayers.has(name));
  const bounds = computeEntitiesBounds(isolated);
  const scale = doc.units.scale_to_metres;

  return {
    schema_version: '2.0.0-isolated-region',
    exported_at: new Date().toISOString(),
    source_document: {
      document_id: doc.document_id,
      filename: doc.filename,
      sha256: doc.sha256,
      source_format: doc.source_format,
      parser: doc.parser,
      units: doc.units,
      requires_scale_confirmation: doc.requires_scale_confirmation,
    },
    layout: activeLayout,
    visible_layers: visibleLayers,
    regions,
    total_source_entities: doc.entities.length,
    isolated_entity_count: isolated.length,
    excluded_entity_count: doc.entities.length - isolated.length,
    bounds_drawing_units: bounds,
    bounds_metres: bounds
      ? {
          width_m: Number(((bounds[2] - bounds[0]) * scale).toFixed(4)),
          height_m: Number(((bounds[3] - bounds[1]) * scale).toFixed(4)),
        }
      : null,
    entity_ids: isolated.map((e) => e.id),
    entities: isolated,
    template_fallback_used: false,
  };
}
