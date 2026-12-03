import { HouseConfig, StaircaseConfig } from '../../types/house';

export interface BoxCollider {
  id: string;
  minX: number;
  maxX: number;
  minY: number;
  maxY: number;
  minZ: number;
  maxZ: number;
}

const PASSABLE_OPENINGS = new Set(['door', 'double-door', 'sliding-door', 'archway']);

export function buildCollisionBoxes(config: HouseConfig, includeFurniture = true): BoxCollider[] {
  const boxes: BoxCollider[] = [];
  const levelMap = new Map(config.levels.map((l) => [l.id, l]));
  const openingsByWall = new Map<string, typeof config.openings>();

  for (const op of config.openings) {
    const list = openingsByWall.get(op.wallId) ?? [];
    list.push(op);
    openingsByWall.set(op.wallId, list);
  }

  // 1. Wall colliders (split around passable openings)
  for (const wall of config.walls) {
    const level = levelMap.get(wall.levelId);
    if (!level) continue;
    const baseY = wall.baseElevation ?? level.elevation;
    const topY = baseY + wall.height;

    const dx = wall.end[0] - wall.start[0];
    const dz = wall.end[1] - wall.start[1];
    const len = Math.hypot(dx, dz);
    if (len < 0.01) continue;

    const ux = dx / len;
    const uz = dz / len;
    const halfT = wall.thickness / 2;

    const passable = (openingsByWall.get(wall.id) ?? [])
      .filter((op) => PASSABLE_OPENINGS.has(op.type))
      .sort((a, b) => a.offset - b.offset);

    let cursor = 0;
    const segments: [number, number][] = [];
    for (const op of passable) {
      if (op.offset > cursor + 0.05) {
        segments.push([cursor, op.offset]);
      }
      cursor = Math.max(cursor, op.offset + op.width);
    }
    if (len > cursor + 0.05) {
      segments.push([cursor, len]);
    }

    for (let i = 0; i < segments.length; i++) {
      const [s0, s1] = segments[i];
      const p0x = wall.start[0] + ux * s0;
      const p0z = wall.start[1] + uz * s0;
      const p1x = wall.start[0] + ux * s1;
      const p1z = wall.start[1] + uz * s1;

      boxes.push({
        id: `col-${wall.id}-${i}`,
        minX: Math.min(p0x, p1x) - halfT,
        maxX: Math.max(p0x, p1x) + halfT,
        minY: baseY,
        maxY: topY,
        minZ: Math.min(p0z, p1z) - halfT,
        maxZ: Math.max(p0z, p1z) + halfT,
      });
    }
  }

  // 2. Furniture colliders (active only when furniture is visible)
  if (includeFurniture) {
    for (const item of config.furniture) {
      if (!item.collidable) continue;
      const level = levelMap.get(item.levelId);
      if (!level) continue;
      const [w, h, d] = item.size;
      const cos = Math.abs(Math.cos(item.rotationY));
      const sin = Math.abs(Math.sin(item.rotationY));
      const effW = w * cos + d * sin;
      const effD = w * sin + d * cos;
      const [px, py, pz] = item.position;
      const baseY = level.elevation + py;

      boxes.push({
        id: `col-${item.id}`,
        minX: px - effW / 2,
        maxX: px + effW / 2,
        minY: baseY,
        maxY: baseY + h,
        minZ: pz - effD / 2,
        maxZ: pz + effD / 2,
      });
    }
  }

  // 3. Guardrails & Void protection on First Floor
  boxes.push(
    // Balcony front & side railings
    { id: 'col-balcony-front', minX: 15, maxX: 40, minY: 13.0, maxY: 17.0, minZ: -0.2, maxZ: 0.4 },
    { id: 'col-balcony-left', minX: 14.8, maxX: 15.3, minY: 13.0, maxY: 17.0, minZ: 0, maxZ: 6.0 },
    // Void railing in Upper Family Lounge
    { id: 'col-void-railing', minX: 0, maxX: 15, minY: 13.0, maxY: 17.0, minZ: 17.7, maxZ: 18.3 },
    // Plot boundary walls
    { id: 'col-bound-left', minX: -5.5, maxX: -4.6, minY: 0, maxY: 6, minZ: -15, maxZ: 55 },
    { id: 'col-bound-right', minX: 44.6, maxX: 45.5, minY: 0, maxY: 6, minZ: -15, maxZ: 55 },
    { id: 'col-bound-rear', minX: -5, maxX: 45, minY: 0, maxY: 6, minZ: 54.6, maxZ: 55.5 },
    { id: 'col-bound-front-l', minX: -5, maxX: 17.0, minY: 0, maxY: 6, minZ: -15.5, maxZ: -14.6 },
    { id: 'col-bound-front-r', minX: 39.0, maxX: 45, minY: 0, maxY: 6, minZ: -15.5, maxZ: -14.6 },
    // Parked luxury SUV & Sedan colliders in front-right driveway
    { id: 'col-vehicle-suv', minX: 25.2, maxX: 39.8, minY: 0, maxY: 5.8, minZ: -14.2, maxZ: -8.2 },
    { id: 'col-vehicle-sedan', minX: 25.5, maxX: 39.5, minY: 0, maxY: 5.0, minZ: -7.7, maxZ: -1.9 }
  );

  return boxes;
}

/**
 * Computes the walkable support elevation Y at (x, z) nearest to currentFootY.
 * Returns null if (x, z) is an unsupported void or outside walkable bounds.
 */
export function getSupportElevation(
  x: number,
  z: number,
  currentFootY: number,
  stairs: StaircaseConfig[]
): number | null {
  // Check stairs first (within tolerance of currentFootY)
  for (const stair of stairs) {
    for (const landing of stair.landings) {
      const [lx, lz, lw, ld] = landing.zone;
      if (x >= lx && x <= lx + lw && z >= lz && z <= lz + ld) {
        if (Math.abs(landing.elevation - currentFootY) <= 2.2) {
          return landing.elevation;
        }
      }
    }

    for (const f of stair.flights) {
      const minX = Math.min(f.startX, f.endX) - 0.1;
      const maxX = Math.max(f.startX, f.endX) + 0.1;
      const minZ = Math.min(f.startZ, f.endZ) - 0.3;
      const maxZ = Math.max(f.startZ, f.endZ) + 0.3;

      if (x >= minX && x <= maxX && z >= minZ && z <= maxZ) {
        const totalRun = f.risers * f.treadDepth;
        const progress =
          f.direction === 'posZ'
            ? (z - f.startZ) / totalRun
            : (f.startZ - z) / totalRun;
        const clamped = Math.max(0, Math.min(1, progress));
        const elev = f.bottomY + clamped * (f.topY - f.bottomY);
        if (Math.abs(elev - currentFootY) <= 2.2) {
          return elev;
        }
      }
    }
  }

  // Roof Terrace (Y = 23.5)
  if (currentFootY >= 20.5) {
    const inBuilding = x >= 0.4 && x <= 39.6 && z >= 0.4 && z <= 44.6;
    const inRoofStairHole = x >= 15.2 && x <= 21.6 && z >= 15.0 && z <= 27.0;
    if (inBuilding && !inRoofStairHole) return 23.5;
    return null;
  }

  // First Floor (Y = 13.0)
  if (currentFootY >= 10.0) {
    const inBuilding = x >= 0.4 && x <= 39.6 && z >= 0.4 && z <= 44.6;
    const inVoid = x < 15.0 && z < 18.0;
    const inStairHole = x >= 15.2 && x <= 21.6 && z >= 15.0 && z <= 27.0;
    if (inBuilding && !inVoid && !inStairHole) return 13.0;
    return null;
  }

  // Ground Floor & Site
  const inBuilding = x >= 0 && x <= 40 && z >= 0 && z <= 45;
  if (inBuilding) return 1.5;

  // Front porch steps (X=15..25, Z=-6.5..0)
  if (x >= 15 && x <= 25 && z >= -6.5 && z < 0) {
    if (z >= -4.0) return 1.5;
    if (z >= -5.0) return 1.2;
    if (z >= -6.0) return 0.8;
    return 0.3;
  }

  // Site ground
  if (x >= -4.8 && x <= 44.8 && z >= -14.8 && z <= 54.8) {
    return 0.0;
  }

  return null;
}

function collidesAny(
  x: number,
  z: number,
  footY: number,
  radius: number,
  playerHeight: number,
  colliders: BoxCollider[]
): boolean {
  const checkMinY = footY + 0.85;
  const checkMaxY = footY + playerHeight;
  for (const c of colliders) {
    if (checkMaxY <= c.minY || checkMinY >= c.maxY) continue;
    if (x + radius > c.minX && x - radius < c.maxX && z + radius > c.minZ && z - radius < c.maxZ) {
      return true;
    }
  }
  return false;
}

export function resolvePlayerMovement(
  curX: number,
  curY: number,
  curZ: number,
  targetX: number,
  targetZ: number,
  radius: number,
  playerHeight: number,
  colliders: BoxCollider[],
  stairs: StaircaseConfig[]
): [number, number, number] {
  let nextX = curX;
  let nextY = curY;
  let nextZ = curZ;

  // Slide X
  const elevX = getSupportElevation(targetX, nextZ, nextY, stairs);
  if (elevX !== null && Math.abs(elevX - nextY) <= 1.2 && !collidesAny(targetX, nextZ, elevX, radius, playerHeight, colliders)) {
    nextX = targetX;
    nextY = elevX;
  }

  // Slide Z
  const elevZ = getSupportElevation(nextX, targetZ, nextY, stairs);
  if (elevZ !== null && Math.abs(elevZ - nextY) <= 1.2 && !collidesAny(nextX, targetZ, elevZ, radius, playerHeight, colliders)) {
    nextZ = targetZ;
    nextY = elevZ;
  }

  return [nextX, nextY, nextZ];
}
