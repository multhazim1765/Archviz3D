import queueJson from './queue-config.json';

export interface QueueBarrierSpec {
  id: string;
  label: string;
  xStart: number;
  curveRadius: number;
}

export interface QueuePoint2D {
  x: number;
  z: number;
}

export interface QueueBarrierPath {
  id: string;
  label: string;
  points: QueuePoint2D[];
  postPoints: QueuePoint2D[];
}

export const QUEUE_CONFIG = queueJson;

/**
 * Generates exact 2D centerline points (world X, world Z) for a single curved
 * queue barrier:
 * 1) Straight segment from (xStart, startZ) -> (xStart, curveStartZ)
 * 2) 90-degree concentric arc centered at (curveCenterX, curveStartZ) curving toward -X
 * 3) Straight segment from (curveCenterX, curveStartZ - curveRadius) -> (endX, curveStartZ - curveRadius)
 */
export function buildBarrierPolyline(spec: QueueBarrierSpec): QueuePoint2D[] {
  const { startZ, curveStartZ, curveCenterX, endX, curveSegments } = QUEUE_CONFIG.geometry;
  const pts: QueuePoint2D[] = [];

  // 1. Straight run outward from service wall (-Z)
  pts.push({ x: spec.xStart, z: startZ });
  pts.push({ x: spec.xStart, z: curveStartZ });

  // 2. Smooth 90-degree circular arc toward -X
  // At t=0: (curveCenterX + r, curveStartZ) == (spec.xStart, curveStartZ)
  // At t=PI/2: (curveCenterX, curveStartZ - r)
  for (let i = 1; i <= curveSegments; i++) {
    const theta = (i / curveSegments) * (Math.PI / 2);
    pts.push({
      x: curveCenterX + Math.cos(theta) * spec.curveRadius,
      z: curveStartZ - Math.sin(theta) * spec.curveRadius,
    });
  }

  // 3. Straight tail heading left (-X)
  pts.push({ x: endX, z: curveStartZ - spec.curveRadius });
  return pts;
}

/**
 * Samples evenly spaced vertical support post positions along a polyline,
 * always including both endpoints.
 */
export function samplePostPositions(points: QueuePoint2D[], spacing: number): QueuePoint2D[] {
  if (points.length === 0) return [];
  const posts: QueuePoint2D[] = [points[0]];
  let accum = 0;

  for (let i = 1; i < points.length; i++) {
    const a = points[i - 1];
    const b = points[i];
    const segLen = Math.hypot(b.x - a.x, b.z - a.z);
    if (segLen < 1e-5) continue;

    let remaining = segLen;
    let cur = { x: a.x, z: a.z };
    while (accum + remaining >= spacing) {
      const need = spacing - accum;
      const t = need / segLen;
      const next = {
        x: a.x + (b.x - a.x) * ((segLen - remaining + need) / segLen),
        z: a.z + (b.z - a.z) * ((segLen - remaining + need) / segLen),
      };
      void t;
      posts.push(next);
      cur = next;
      remaining -= need;
      accum = 0;
    }
    accum += Math.hypot(b.x - cur.x, b.z - cur.z);
  }

  const last = points[points.length - 1];
  const prev = posts[posts.length - 1];
  if (Math.hypot(last.x - prev.x, last.z - prev.z) > 0.18) {
    posts.push(last);
  }
  return posts;
}

export function getQueueBarrierPaths(): QueueBarrierPath[] {
  return QUEUE_CONFIG.geometry.barriers.map((spec) => {
    const points = buildBarrierPolyline(spec);
    const postPoints = samplePostPositions(points, QUEUE_CONFIG.railing.postSpacing);
    return {
      id: spec.id,
      label: spec.label,
      points,
      postPoints,
    };
  });
}

/**
 * Generates an SVG path string (`M x z L x z ...`) for the top-down minimap
 * using the exact same geometry as the 3D barriers and colliders.
 */
export function barrierToSvgPath(points: QueuePoint2D[]): string {
  return points
    .map((p, idx) => `${idx === 0 ? 'M' : 'L'} ${p.x.toFixed(3)} ${p.z.toFixed(3)}`)
    .join(' ');
}
