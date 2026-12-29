import { describe, expect, it } from 'vitest';
import {
  compute2DPlanSegments,
  computeCollisionBounds,
  computeDerivedRoofBounds,
  computeMeasurementOverlays,
  resolveWalkCollision,
} from '../../src/phase5/derivedGeometry';
import { usePhase5EditorStore } from '../../src/phase5/editorStore';
import { ParametricBuildingModel } from '../../src/phase4/parametricTypes';

const BASE_MODEL: ParametricBuildingModel = {
  schema_version: '4.0.0-parametric',
  project_id: 'test-p5',
  name: 'Test Booth',
  units: 'meters',
  ground_level_m: 0,
  plinth_height_m: 0.3,
  footprint_polygon: [[-1.25, -1.25], [1.25, -1.25], [1.25, 1.25], [-1.25, 1.25]],
  walls: [
    {
      id: 'w-rear',
      wall_type: 'straight',
      start: [-1.25, 1.15],
      end: [1.25, 1.15],
      thickness_m: 0.2,
      base_y_m: 0.3,
      height_m: 2.04,
      material: 'plaster',
      openings: [{ id: 'door-1', kind: 'arch_door', offset_m: 0.825, width_m: 0.85, sill_m: 0, height_m: 1.8, arch_radius_m: 0.425 }],
    },
  ],
  pillars: [{ id: 'p-1', center: [-1.75, -2.05], width_m: 0.2, depth_m: 0.2, base_y_m: 0, top_y_m: 2.34, material: 'concrete' }],
  roof: {
    id: 'roof-main',
    mode: 'flat_soffit_gable',
    footprint_width_m: 2.5,
    footprint_depth_m: 2.5,
    wall_projection_left_m: 0.6,
    wall_projection_right_m: 0.6,
    overhang_front_m: 0.9,
    overhang_rear_m: 0.9,
    overhang_left_m: 0,
    overhang_right_m: 0,
    wall_top_h_m: 2.34,
    projection_thickness_m: 0.09,
    ridge_above_bearing_m: 1.41,
    roof_shell_thickness_m: 0.09,
    material: 'concrete',
  },
  stairs: [],
  railings: [],
  expected_bounds_m: {},
  constraints_applied: [],
};

describe('Phase 5 Synchronized Derived Geometry & Undo/Redo', () => {
  it('updates 2D plan, bounds, overlays, and collision bounds simultaneously + rolls back on undo/redo', () => {
    const store = usePhase5EditorStore.getState();
    store.setInitialModel(BASE_MODEL);

    const beforeBounds = computeDerivedRoofBounds(usePhase5EditorStore.getState().model!);
    expect(beforeBounds.depthM).toBeCloseTo(4.3, 3);
    // Wall split around doorway -> 2 collision boxes + 1 pillar = 3 colliders
    expect(computeCollisionBounds(BASE_MODEL)).toHaveLength(3);
    // Walk through door center X=0 must NOT collide!
    const [wx, wz] = resolveWalkCollision(0, 0.5, 0, 1.5, computeCollisionBounds(BASE_MODEL), 0.25);
    expect(wz).toBeCloseTo(1.5, 3);
    expect(wx).toBeCloseTo(0, 3);

    // Edit overhang & pillar position
    store.applyModelEdit((cur) => {
      cur.roof!.overhang_front_m = 1.2;
      cur.roof!.overhang_rear_m = 1.2;
      cur.pillars[0].center = [-2.0, -2.35];
      return cur;
    });

    const edited = usePhase5EditorStore.getState().model!;
    expect(computeDerivedRoofBounds(edited).depthM).toBeCloseTo(4.9, 3);
    expect(computeMeasurementOverlays(edited).find((o) => o.id === 'dim-roof-depth')?.valueM).toBeCloseTo(4.9, 3);
    expect(compute2DPlanSegments(edited).find((s) => s.id === 'roof-main-f')?.z1).toBeCloseTo(-2.45, 3);
    expect(computeCollisionBounds(edited).find((c) => c.id === 'p-1-col')?.minX).toBeCloseTo(-2.1, 3);

    // Undo restores EXACT previous state
    store.undo();
    const rolled = usePhase5EditorStore.getState().model!;
    expect(computeDerivedRoofBounds(rolled).depthM).toBeCloseTo(4.3, 3);
    expect(computeCollisionBounds(rolled).find((c) => c.id === 'p-1-col')?.minX).toBeCloseTo(-1.85, 3);

    // Redo re-applies exact edit
    store.redo();
    expect(computeDerivedRoofBounds(usePhase5EditorStore.getState().model!).depthM).toBeCloseTo(4.9, 3);
  });
});

