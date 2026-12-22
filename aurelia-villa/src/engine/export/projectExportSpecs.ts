import { DxfDrawingSpec, DxfLine, DxfText } from './archExporter';
import { TICKET_COUNTER_DIMS } from '../../projects/templeTicketCounter/TicketCounterModel';
import { getQueueBarrierPaths, QUEUE_CONFIG } from '../../projects/templeTicketCounter/queueConfig';
import { HouseConfig } from '../../types/house';
import { FEET_TO_METERS } from '../../utils/units';

function rectLines(layer: string, x: number, y: number, w: number, h: number): DxfLine[] {
  return [
    { layer, x1: x, y1: y, x2: x + w, y2: y },
    { layer, x1: x + w, y1: y, x2: x + w, y2: y + h },
    { layer, x1: x + w, y1: y + h, x2: x, y2: y + h },
    { layer, x1: x, y1: y + h, x2: x, y2: y },
  ];
}

/** Builds DXF Plan + Front, Rear, Side Elevations for Temple Ticket Counter (meters) */
export function buildTicketCounterDxf(): DxfDrawingSpec {
  const d = TICKET_COUNTER_DIMS;
  const lines: DxfLine[] = [];
  const texts: DxfText[] = [];

  const halfW = d.extWidth / 2;
  const wallOuterX = halfW + d.wallProjection; // 1.85 m
  const roofFrontZ = -d.extDepth / 2 - d.frontRoofProjZ; // -2.15 m
  const roofRearZ = d.extDepth / 2 + d.rearRoofProjZ; // +2.15 m

  // 1. FLOOR PLAN (origin X=0, Y=0)
  texts.push({ layer: 'TEXT', x: -1.8, y: -3.2, height: 0.2, text: 'FLOOR PLAN (METERS) - TEMPLE TICKET COUNTER' });
  lines.push(...rectLines('WALLS', -halfW, -d.extDepth / 2, d.extWidth, d.extDepth));
  lines.push(...rectLines('WALLS', -d.internalWidth / 2, -d.internalDepth / 2, d.internalWidth, d.internalDepth));
  // 0.60 m side wall projections
  lines.push(...rectLines('WALLS', -wallOuterX, -d.extDepth / 2, d.wallProjection, d.extDepth));
  lines.push(...rectLines('WALLS', halfW, -d.extDepth / 2, d.wallProjection, d.extDepth));
  // Roof outline (3.70 x 4.30 m)
  lines.push(...rectLines('ROOF', -wallOuterX, roofFrontZ, wallOuterX * 2, roofRearZ - roofFrontZ));
  // Two staff steps
  lines.push(...rectLines('STAIRS', -d.stepWidth / 2, d.extDepth / 2, d.stepWidth, d.stepTread));
  lines.push(...rectLines('STAIRS', -d.stepWidth / 2, d.extDepth / 2 + d.stepTread, d.stepWidth, d.stepTread));
  // Queue barriers
  for (const b of getQueueBarrierPaths()) {
    for (let i = 0; i < b.points.length - 1; i++) {
      lines.push({
        layer: 'QUEUE',
        x1: b.points[i].x,
        y1: b.points[i].z,
        x2: b.points[i + 1].x,
        y2: b.points[i + 1].z,
      });
    }
  }
  texts.push({ layer: 'DIMENSIONS', x: -0.65, y: 0.0, height: 0.14, text: '2.10 x 2.10 m (4.41 m2)' });
  texts.push({ layer: 'DIMENSIONS', x: -1.8, y: 2.55, height: 0.14, text: 'Wall span: 3.70 m | Roof: 3.70 x 4.30 m' });

  // 2. FRONT ELEVATION (shifted X=+7.0)
  const fx = 7.0;
  texts.push({ layer: 'TEXT', x: fx - 1.8, y: -0.6, height: 0.2, text: 'FRONT ELEVATION (SERVICE)' });
  lines.push(...rectLines('WALLS', fx - wallOuterX, 0, wallOuterX * 2, d.plinthHeight + d.eaveAboveFFL));
  // Gable roof triangle
  const eY = d.plinthHeight + d.eaveAboveFFL;
  const rY = d.plinthHeight + d.ridgeAboveFFL;
  lines.push(
    { layer: 'ROOF', x1: fx - wallOuterX, y1: eY, x2: fx, y2: rY },
    { layer: 'ROOF', x1: fx, y1: rY, x2: fx + wallOuterX, y2: eY },
    { layer: 'ROOF', x1: fx - wallOuterX, y1: eY + d.roofThickness, x2: fx, y2: rY + d.roofThickness },
    { layer: 'ROOF', x1: fx, y1: rY + d.roofThickness, x2: fx + wallOuterX, y2: eY + d.roofThickness }
  );
  // Twin windows
  for (const cx of [-0.48, 0.48]) {
    lines.push(
      ...rectLines('OPENINGS', fx + cx - d.windowWidth / 2, d.plinthHeight + d.windowSillAboveFFL, d.windowWidth, d.windowCrownAboveFFL - d.windowSillAboveFFL)
    );
  }
  texts.push({ layer: 'DIMENSIONS', x: fx - 1.0, y: rY + 0.35, height: 0.14, text: 'Ridge: 3.00 m FFL | Eave: 1.00 m FFL' });

  // 3. SIDE ELEVATION (shifted X=+14.0)
  const sx = 14.0;
  texts.push({ layer: 'TEXT', x: sx - 1.8, y: -0.6, height: 0.2, text: 'SIDE ELEVATION (SHOWING 0.90 m FRONT & REAR PROJ)' });
  lines.push(...rectLines('WALLS', sx - d.extDepth / 2, 0, d.extDepth, eY));
  lines.push(...rectLines('ROOF', sx + roofFrontZ, eY, roofRearZ - roofFrontZ, rY - eY + d.roofThickness));
  texts.push({ layer: 'DIMENSIONS', x: sx - 1.6, y: rY + 0.35, height: 0.14, text: 'Roof L: 4.30 m (0.90 + 2.50 + 0.90)' });

  return {
    projectName: 'Temple Ticket Counter (VMK-ARCH-002)',
    units: 'meters',
    lines,
    texts,
  };
}

export function buildTicketCounterMetadata() {
  return {
    projectId: 'VMK-ARCH-002',
    projectName: 'Temple Ticket Counter',
    units: 'meters',
    scale: '1 unit = 1.00 m',
    dimensions: TICKET_COUNTER_DIMS,
    derived: {
      internalAreaSqM: Number((TICKET_COUNTER_DIMS.internalWidth * TICKET_COUNTER_DIMS.internalDepth).toFixed(2)),
      totalWallSpanX: TICKET_COUNTER_DIMS.extWidth + TICKET_COUNTER_DIMS.wallProjection * 2,
      overallRoofWidthX: TICKET_COUNTER_DIMS.extWidth + (TICKET_COUNTER_DIMS.wallProjection + TICKET_COUNTER_DIMS.sideRoofOverhangX) * 2,
      overallRoofLengthZ: TICKET_COUNTER_DIMS.extDepth + TICKET_COUNTER_DIMS.frontRoofProjZ + TICKET_COUNTER_DIMS.rearRoofProjZ,
      roofRiseM: TICKET_COUNTER_DIMS.ridgeAboveFFL - TICKET_COUNTER_DIMS.eaveAboveFFL,
      roofPitchDeg: 47.23,
    },
    queueBarriers: QUEUE_CONFIG,
    exportedAt: new Date().toISOString(),
  };
}

/** Builds DXF Plan (Ground & First Floor) for The Aurelia Villa converted to METERS */
export function buildAureliaVillaDxf(config: HouseConfig): DxfDrawingSpec {
  const lines: DxfLine[] = [];
  const texts: DxfText[] = [];
  const s = FEET_TO_METERS;

  const levelOffsets: Record<string, number> = {
    ground: 0,
    first: 18,
    roof: 36,
  };

  for (const lvl of config.levels) {
    const ox = levelOffsets[lvl.id] ?? 0;
    texts.push({ layer: 'TEXT', x: ox, y: -1.5, height: 0.45, text: `AURELIA VILLA - ${lvl.name.toUpperCase()} (METERS)` });

    for (const w of config.walls) {
      if (w.levelId !== lvl.id) continue;
      lines.push({
        layer: 'WALLS',
        x1: ox + w.start[0] * s,
        y1: w.start[1] * s,
        x2: ox + w.end[0] * s,
        y2: w.end[1] * s,
      });
    }

    for (const r of config.rooms) {
      if (r.levelId !== lvl.id || !r.zone) continue;
      const [rx, rz, rw, rd] = r.zone;
      texts.push({
        layer: 'TEXT',
        x: ox + (rx + rw / 2 - 2) * s,
        y: (rz + rd / 2) * s,
        height: 0.25,
        text: r.name,
      });
    }
  }

  return {
    projectName: 'The Aurelia Villa (VMK-VILLA-001)',
    units: 'meters',
    lines,
    texts,
  };
}

export function buildAureliaVillaMetadata(config: HouseConfig) {
  return {
    projectId: config.project.id,
    projectName: config.project.name,
    units: 'meters',
    conversionNote: 'Source authored in feet; 3D exports scaled by 0.3048 to true meters.',
    siteMeters: {
      plotWidth: Number((config.site.plotWidth * FEET_TO_METERS).toFixed(3)),
      plotDepth: Number((config.site.plotDepth * FEET_TO_METERS).toFixed(3)),
      buildingWidth: Number((config.site.buildingWidth * FEET_TO_METERS).toFixed(3)),
      buildingDepth: Number((config.site.buildingDepth * FEET_TO_METERS).toFixed(3)),
    },
    levels: config.levels.map((l) => ({
      id: l.id,
      name: l.name,
      elevationM: Number((l.elevation * FEET_TO_METERS).toFixed(3)),
      clearHeightM: Number((l.clearHeight * FEET_TO_METERS).toFixed(3)),
    })),
    rooms: config.rooms.map((r) => ({
      id: r.id,
      name: r.name,
      levelId: r.levelId,
      netAreaSqFt: r.netAreaSqFt,
      netAreaSqM: Number((r.netAreaSqFt * FEET_TO_METERS * FEET_TO_METERS).toFixed(2)),
    })),
    exportedAt: new Date().toISOString(),
  };
}
