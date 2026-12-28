import { describe, expect, it } from 'vitest';
import {
  buildIsolatedRegionExport,
  filterEntitiesByRegionsAndLayers,
  hitTestEntity,
  pointInPolygon,
} from '../../src/cad/regionGeometry';
import { CADDocument, CADEntity, SelectionRegion } from '../../src/cad/types';

const makeLine = (id: string, layer: string, x1: number, y1: number, x2: number, y2: number, layout = 'Model'): CADEntity => ({
  id,
  kind: 'LINE',
  layer,
  layout,
  source_block_path: [],
  geometry: { start: [x1, y1, 0], end: [x2, y2, 0] },
  bounds: [Math.min(x1, x2), Math.min(y1, y2), Math.max(x1, x2), Math.max(y1, y2)],
});

const SAMPLE_DOC: CADDocument = {
  schema_version: '1.0.0',
  document_id: 'doc-multi',
  filename: 'multi.dxf',
  source_format: 'dxf',
  sha256: 'abc123',
  size_bytes: 100,
  parser: 'ezdxf-test',
  units: { code: 6, canonical: 'm', name: 'metres', scale_to_metres: 1, verified: true },
  requires_scale_confirmation: false,
  layouts: [
    { name: 'Model', is_model_space: true, entity_count: 4 },
    { name: 'Layout1', is_model_space: false, entity_count: 1 },
  ],
  layers: [
    { name: 'WALLS', is_on: true, is_frozen: false, is_locked: false, entity_count: 4 },
    { name: 'ROOF', is_on: true, is_frozen: false, is_locked: false, entity_count: 1 },
  ],
  blocks: [],
  bounds: null,
  counts_by_kind: { LINE: 5 },
  entities: [
    makeLine('L-LEFT-1', 'WALLS', -2, -2, 2, -2),
    makeLine('L-LEFT-ROOF', 'ROOF', -2, 2, 2, 2),
    makeLine('L-RIGHT-1', 'WALLS', 10, -2, 14, -2),
    makeLine('L-CROSSING', 'WALLS', 1, 0, 12, 0),
    makeLine('L-PAPER', 'WALLS', 0, 0, 1, 0, 'Layout1'),
  ],
  warnings: [],
  template_fallback_used: false,
};

describe('Phase 2 CAD Region Geometry & Zero-Leakage Isolation', () => {
  it('supports irregular polygon ray-casting', () => {
    const lShape: [number, number][] = [
      [0, 0],
      [4, 0],
      [4, 2],
      [2, 2],
      [2, 4],
      [0, 4],
    ];
    expect(pointInPolygon([1, 1], lShape)).toBe(true);
    expect(pointInPolygon([1, 3], lShape)).toBe(true);
    expect(pointInPolygon([3, 3], lShape)).toBe(false);
  });

  it('strictly excludes out-of-region, crossing, hidden-layer, and other-layout entities', () => {
    const leftRect: SelectionRegion = {
      id: 'r1',
      name: 'Ticket Counter',
      tag: 'floor-plan',
      shape: 'rect',
      x1: -3,
      y1: -3,
      x2: 3,
      y2: 3,
    };

    const exp = buildIsolatedRegionExport({
      doc: SAMPLE_DOC,
      activeLayout: 'Model',
      hiddenLayers: new Set(['ROOF']),
      regions: [leftRect],
      clickedEntityIds: new Set(),
    });

    expect(exp.entity_ids).toEqual(['L-LEFT-1']);
    expect(exp.isolated_entity_count).toBe(1);
    expect(exp.excluded_entity_count).toBe(4);
    expect(exp.entity_ids).not.toContain('L-RIGHT-1');
    expect(exp.entity_ids).not.toContain('L-CROSSING');
    expect(exp.entity_ids).not.toContain('L-LEFT-ROOF');
    expect(exp.entity_ids).not.toContain('L-PAPER');
    expect(exp.template_fallback_used).toBe(false);
  });

  it('supports multi-region union using rect + polygon', () => {
    const leftRect: SelectionRegion = {
      id: 'r1', name: 'Left', tag: 'floor-plan', shape: 'rect', x1: -3, y1: -3, x2: 3, y2: 3,
    };
    const rightPoly: SelectionRegion = {
      id: 'r2',
      name: 'Right',
      tag: 'side-elevation',
      shape: 'polygon',
      points: [
        [9, -3],
        [15, -3],
        [15, 3],
        [9, 3],
      ],
    };
    const res = filterEntitiesByRegionsAndLayers(
      SAMPLE_DOC.entities,
      'Model',
      new Set(),
      [leftRect, rightPoly],
      new Set()
    );
    expect(res.map((e) => e.id).sort()).toEqual(['L-LEFT-1', 'L-LEFT-ROOF', 'L-RIGHT-1']);
  });

  it('hit-tests entities accurately in world space', () => {
    const hit = hitTestEntity(SAMPLE_DOC.entities, [0, -2.05], 0.2, 'Model', new Set());
    expect(hit?.id).toBe('L-LEFT-1');
    const miss = hitTestEntity(SAMPLE_DOC.entities, [0, -2.05], 0.2, 'Model', new Set(['WALLS']));
    expect(miss).toBeNull();
  });
});
