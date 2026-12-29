import { ParametricBuildingModel } from '../phase4/parametricTypes';

export interface Segment2D {
  id: string;
  kind: 'wall' | 'pillar' | 'roof' | 'stair' | 'railing';
  x1: number;
  z1: number;
  x2: number;
  z2: number;
}

export interface CollisionAABB {
  id: string;
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
  heightM: number;
}

export interface MeasurementOverlay {
  id: string;
  label: string;
  start: [number, number, number];
  end: [number, number, number];
  valueM: number;
}

/** Computes 3D bounding dimensions & roof edge coordinates directly from the model. */
export function computeDerivedRoofBounds(model: ParametricBuildingModel) {
  const fxs = model.footprint_polygon.map((p) => p[0]);
  const fzs = model.footprint_polygon.map((p) => p[1]);
  const fpMinX = Math.min(...fxs);
  const fpMaxX = Math.max(...fxs);
  const fpMinZ = Math.min(...fzs);
  const fpMaxZ = Math.max(...fzs);
  const r = model.roof;
  if (!r) {
    return { minX: fpMinX, maxX: fpMaxX, minZ: fpMinZ, maxZ: fpMaxZ, widthM: fpMaxX - fpMinX, depthM: fpMaxZ - fpMinZ, bearingY: 0, ridgeY: 0 };
  }
  const minX = fpMinX - r.wall_projection_left_m - r.overhang_left_m;
  const maxX = fpMaxX + r.wall_projection_right_m + r.overhang_right_m;
  const minZ = fpMinZ - r.overhang_front_m;
  const maxZ = fpMaxZ + r.overhang_rear_m;
  const bearingY = r.mode === 'flat_soffit_gable' ? r.wall_top_h_m + r.projection_thickness_m : r.wall_top_h_m;
  const ridgeY = bearingY + r.ridge_above_bearing_m + r.roof_shell_thickness_m;
  return {
    minX,
    maxX,
    minZ,
    maxZ,
    widthM: Number((maxX - minX).toFixed(4)),
    depthM: Number((maxZ - minZ).toFixed(4)),
    bearingY: Number(bearingY.toFixed(4)),
    ridgeY: Number(ridgeY.toFixed(4)),
  };
}

/** Derives synchronized 2D plan lines from the single shared parametric model. */
export function compute2DPlanSegments(model: ParametricBuildingModel): Segment2D[] {
  const segs: Segment2D[] = [];
  for (const w of model.walls) {
    segs.push({ id: w.id, kind: 'wall', x1: w.start[0], z1: w.start[1], x2: w.end[0], z2: w.end[1] });
  }
  for (const p of model.pillars) {
    const hw = p.width_m / 2;
    const hd = p.depth_m / 2;
    const [cx, cz] = p.center;
    segs.push(
      { id: `${p.id}-n`, kind: 'pillar', x1: cx - hw, z1: cz - hd, x2: cx + hw, z2: cz - hd },
      { id: `${p.id}-e`, kind: 'pillar', x1: cx + hw, z1: cz - hd, x2: cx + hw, z2: cz + hd },
      { id: `${p.id}-s`, kind: 'pillar', x1: cx + hw, z1: cz + hd, x2: cx - hw, z2: cz + hd },
      { id: `${p.id}-w`, kind: 'pillar', x1: cx - hw, z1: cz + hd, x2: cx - hw, z2: cz - hd }
    );
  }
  if (model.roof) {
    const b = computeDerivedRoofBounds(model);
    segs.push(
      { id: `${model.roof.id}-f`, kind: 'roof', x1: b.minX, z1: b.minZ, x2: b.maxX, z2: b.minZ },
      { id: `${model.roof.id}-r`, kind: 'roof', x1: b.maxX, z1: b.minZ, x2: b.maxX, z2: b.maxZ },
      { id: `${model.roof.id}-b`, kind: 'roof', x1: b.maxX, z1: b.maxZ, x2: b.minX, z2: b.maxZ },
      { id: `${model.roof.id}-l`, kind: 'roof', x1: b.minX, z1: b.maxZ, x2: b.minX, z2: b.minZ }
    );
  }
  for (const rl of model.railings) {
    for (let i = 0; i < rl.points.length - 1; i++) {
      segs.push({
        id: `${rl.id}-${i}`,
        kind: 'railing',
        x1: rl.points[i][0],
        z1: rl.points[i][1],
        x2: rl.points[i + 1][0],
        z2: rl.points[i + 1][1],
      });
    }
  }
  return segs;
}

/** Derives synchronized walkthrough collision AABBs directly from walls (splitting doorways!), pillars & railings. */
export function computeCollisionBounds(model: ParametricBuildingModel): CollisionAABB[] {
  const boxes: CollisionAABB[] = [];
  for (const w of model.walls) {
    const dx = w.end[0] - w.start[0];
    const dz = w.end[1] - w.start[1];
    const len = Math.hypot(dx, dz) || 1;
    const ux = dx / len;
    const uz = dz / len;
    const halfT = w.thickness_m / 2;

    const doors = w.openings
      .filter((o) => o.kind === 'door' || o.kind === 'arch_door')
      .sort((a, b) => a.offset_m - b.offset_m);

    let cursor = 0;
    const intervals: [number, number][] = [];
    for (const d of doors) {
      if (d.offset_m > cursor + 0.05) intervals.push([cursor, d.offset_m]);
      cursor = d.offset_m + d.width_m;
    }
    if (cursor < len - 0.05) intervals.push([cursor, len]);

    intervals.forEach(([t0, t1], idx) => {
      const ax = w.start[0] + ux * t0;
      const az = w.start[1] + uz * t0;
      const bx = w.start[0] + ux * t1;
      const bz = w.start[1] + uz * t1;
      boxes.push({
        id: `${w.id}-col-${idx}`,
        minX: Math.min(ax, bx) - halfT,
        maxX: Math.max(ax, bx) + halfT,
        minZ: Math.min(az, bz) - halfT,
        maxZ: Math.max(az, bz) + halfT,
        heightM: w.base_y_m + w.height_m,
      });
    });
  }
  for (const p of model.pillars) {
    boxes.push({
      id: `${p.id}-col`,
      minX: p.center[0] - p.width_m / 2,
      maxX: p.center[0] + p.width_m / 2,
      minZ: p.center[1] - p.depth_m / 2,
      maxZ: p.center[1] + p.depth_m / 2,
      heightM: p.top_y_m,
    });
  }
  for (const rl of model.railings) {
    for (let i = 0; i < rl.points.length - 1; i++) {
      const [x1, z1] = rl.points[i];
      const [x2, z2] = rl.points[i + 1];
      boxes.push({
        id: `${rl.id}-col-${i}`,
        minX: Math.min(x1, x2) - 0.04,
        maxX: Math.max(x1, x2) + 0.04,
        minZ: Math.min(z1, z2) - 0.04,
        maxZ: Math.max(z1, z2) + 0.04,
        heightM: rl.base_y_m + rl.height_m,
      });
    }
  }
  return boxes;
}

/** Derives geometry-computed 3D dimension overlays (ZERO hardcoded labels!). */
export function computeMeasurementOverlays(model: ParametricBuildingModel): MeasurementOverlay[] {
  const b = computeDerivedRoofBounds(model);
  const items: MeasurementOverlay[] = [
    {
      id: 'dim-roof-width',
      label: `Roof W: ${b.widthM.toFixed(2)} m`,
      start: [b.minX, 0.05, b.minZ - 0.55],
      end: [b.maxX, 0.05, b.minZ - 0.55],
      valueM: b.widthM,
    },
    {
      id: 'dim-roof-depth',
      label: `Roof D: ${b.depthM.toFixed(2)} m`,
      start: [b.maxX + 0.55, 0.05, b.minZ],
      end: [b.maxX + 0.55, 0.05, b.maxZ],
      valueM: b.depthM,
    },
  ];
  if (model.roof) {
    items.push({
      id: 'dim-wall-top-h',
      label: `H: ${model.roof.wall_top_h_m.toFixed(2)} m`,
      start: [b.minX - 0.45, model.ground_level_m, b.minZ],
      end: [b.minX - 0.45, model.roof.wall_top_h_m, b.minZ],
      valueM: model.roof.wall_top_h_m,
    });
    items.push({
      id: 'dim-ridge',
      label: `Ridge: ${b.ridgeY.toFixed(2)} m`,
      start: [b.maxX + 0.45, model.ground_level_m, (b.minZ + b.maxZ) / 2],
      end: [b.maxX + 0.45, b.ridgeY, (b.minZ + b.maxZ) / 2],
      valueM: b.ridgeY,
    });
  }
  return items;
}

/** Resolves a circle move (radius r) against collision boxes with axis sliding. */
export function resolveWalkCollision(
  curX: number,
  curZ: number,
  nextX: number,
  nextZ: number,
  boxes: CollisionAABB[],
  radius = 0.28
): [number, number] {
  const hits = (x: number, z: number) =>
    boxes.some((b) => x + radius > b.minX && x - radius < b.maxX && z + radius > b.minZ && z - radius < b.maxZ);
  let rx = curX;
  let rz = curZ;
  if (!hits(nextX, curZ)) rx = nextX;
  if (!hits(rx, nextZ)) rz = nextZ;
  return [rx, rz];
}

