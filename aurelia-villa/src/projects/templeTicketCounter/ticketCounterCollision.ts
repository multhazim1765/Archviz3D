import { getQueueBarrierPaths, QUEUE_CONFIG } from './queueConfig';

/**
 * Collision & Navigation Engine for Temple Ticket Counter (VMK-ARCH-002)
 * Coordinate system in meters:
 *   X: -1.20 .. +1.20 (building width 2.40 m)
 *   Y:  0.00 (flat continuous public ground & queue area), 0.30 (plinth / interior FFL)
 *   Z: -1.20 (Service Gable Wall) .. +1.20 (Staff Entrance Gable Wall)
 */

export interface BoxCollider2D3D {
  id: string;
  minX: number;
  maxX: number;
  minY: number;
  maxY: number;
  minZ: number;
  maxZ: number;
}

export interface SegmentCollider2D {
  id: string;
  ax: number;
  az: number;
  bx: number;
  bz: number;
  minY: number;
  maxY: number;
  thickness: number;
}

export const TICKET_COUNTER_COLLIDERS: BoxCollider2D3D[] = [
  // Service Wall (Z = -1.25 .. -1.05, 0.20 m thick)
  { id: 'tc-wall-service', minX: -1.26, maxX: 1.26, minY: 0.0, maxY: 2.34, minZ: -1.26, maxZ: -1.03 },
  // Left & Right Side Walls (0.20 m thick)
  { id: 'tc-wall-left', minX: -1.26, maxX: -1.03, minY: 0.0, maxY: 2.34, minZ: -1.25, maxZ: 1.25 },
  { id: 'tc-wall-right', minX: 1.03, maxX: 1.26, minY: 0.0, maxY: 2.34, minZ: -1.25, maxZ: 1.25 },
  // Rear Staff Wall split around open doorway (X = -0.42 .. +0.42)
  { id: 'tc-wall-staff-left', minX: -1.26, maxX: -0.43, minY: 0.0, maxY: 2.34, minZ: 1.03, maxZ: 1.26 },
  { id: 'tc-wall-staff-right', minX: 0.43, maxX: 1.26, minY: 0.0, maxY: 2.34, minZ: 1.03, maxZ: 1.26 },
  // Left & Right 0.60 m (600 mm) Side Wall Projections (X = ±1.25 .. ±1.85 m, Z = -1.25 .. +1.25 m)
  { id: 'tc-wall-proj-left', minX: -1.85, maxX: -1.25, minY: 0.0, maxY: 1.58, minZ: -1.25, maxZ: 1.25 },
  { id: 'tc-wall-proj-right', minX: 1.25, maxX: 1.85, minY: 0.0, maxY: 1.58, minZ: -1.25, maxZ: 1.25 },
  // Interior Staff Work Counter along service wall (Z = -1.05 .. -0.56)
  { id: 'tc-staff-counter', minX: -1.02, maxX: 1.02, minY: 0.3, maxY: 1.2, minZ: -1.05, maxZ: -0.54 },
  // Compact Staff Chairs
  { id: 'tc-chair-left', minX: -0.68, maxX: -0.28, minY: 0.3, maxY: 1.15, minZ: -0.48, maxZ: -0.08 },
  { id: 'tc-chair-right', minX: 0.28, maxX: 0.68, minY: 0.3, maxY: 1.15, minZ: -0.48, maxZ: -0.08 },
];

/**
 * Segment colliders generated directly from the exact same polylines that
 * render the three curved queue division barriers and the minimap.
 */
export const QUEUE_BARRIER_SEGMENTS: SegmentCollider2D[] = (() => {
  const segs: SegmentCollider2D[] = [];
  const halfT = QUEUE_CONFIG.railing.topRailRadius;
  const maxY = QUEUE_CONFIG.railing.height;

  for (const barrier of getQueueBarrierPaths()) {
    for (let i = 0; i < barrier.points.length - 1; i++) {
      const a = barrier.points[i];
      const b = barrier.points[i + 1];
      segs.push({
        id: `${barrier.id}-seg-${i}`,
        ax: a.x,
        az: a.z,
        bx: b.x,
        bz: b.z,
        minY: 0.0,
        maxY,
        thickness: halfT,
      });
    }
  }
  return segs;
})();

function pointToSegmentDistSq(px: number, pz: number, ax: number, az: number, bx: number, bz: number): number {
  const abx = bx - ax;
  const abz = bz - az;
  const lenSq = abx * abx + abz * abz;
  if (lenSq < 1e-8) {
    const dx = px - ax;
    const dz = pz - az;
    return dx * dx + dz * dz;
  }
  const t = Math.max(0, Math.min(1, ((px - ax) * abx + (pz - az) * abz) / lenSq));
  const cx = ax + t * abx;
  const cz = az + t * abz;
  const dx = px - cx;
  const dz = pz - cz;
  return dx * dx + dz * dz;
}

/**
 * Computes walkable elevation Y (in meters) at (x, z):
 * - Interior room & rear staff entrance platform: Y = 0.30 m
 * - Public queue area & surrounding courtyard: FLAT continuous Y = 0.00 m
 */
export function getTicketCounterSupportY(x: number, z: number): number | null {
  if (x < -7.5 || x > 7.5 || z < -7.5 || z > 7.5) return null;

  // Interior room
  if (x >= -1.05 && x <= 1.05 && z >= -1.05 && z <= 1.27) {
    return 0.3;
  }

  // Two Staff Entrance Steps outside rear door (each 0.15 m riser -> 0.30 m combined rise)
  if (x >= -0.58 && x <= 0.58 && z > 1.25 && z <= 1.6) {
    return 0.3; // Upper step / landing
  }
  if (x >= -0.58 && x <= 0.58 && z > 1.6 && z <= 1.95) {
    return 0.15; // Lower step
  }

  // Continuous flat ground everywhere outside the building plinth & staff platform
  return 0.0;
}

function collides(x: number, z: number, footY: number, radius: number, height: number): boolean {
  const minY = footY + 0.12;
  const maxY = footY + height;

  for (const c of TICKET_COUNTER_COLLIDERS) {
    if (maxY <= c.minY || minY >= c.maxY) continue;
    if (x + radius > c.minX && x - radius < c.maxX && z + radius > c.minZ && z - radius < c.maxZ) {
      return true;
    }
  }

  for (const s of QUEUE_BARRIER_SEGMENTS) {
    if (maxY <= s.minY || minY >= s.maxY) continue;
    const hitR = radius + s.thickness;
    if (pointToSegmentDistSq(x, z, s.ax, s.az, s.bx, s.bz) < hitR * hitR) {
      return true;
    }
  }

  return false;
}

export function resolveTicketCounterMovement(
  curX: number,
  curY: number,
  curZ: number,
  targetX: number,
  targetZ: number,
  radius = 0.2,
  playerHeight = 1.7
): [number, number, number] {
  let nx = curX;
  let ny = curY;
  let nz = curZ;

  const elevX = getTicketCounterSupportY(targetX, nz);
  if (elevX !== null && Math.abs(elevX - ny) <= 0.35 && !collides(targetX, nz, elevX, radius, playerHeight)) {
    nx = targetX;
    ny = elevX;
  }

  const elevZ = getTicketCounterSupportY(nx, targetZ);
  if (elevZ !== null && Math.abs(elevZ - ny) <= 0.35 && !collides(nx, targetZ, elevZ, radius, playerHeight)) {
    nz = targetZ;
    ny = elevZ;
  }

  return [nx, ny, nz];
}
