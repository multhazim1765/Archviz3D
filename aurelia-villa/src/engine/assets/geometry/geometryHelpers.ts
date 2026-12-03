import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';

/**
 * Safely creates a RoundedBoxGeometry with radius clamped below half the smallest dimension
 * to prevent degenerate sliver triangles or z-fighting.
 */
export function rbox(w: number, h: number, d: number, radius = 0.08, segments = 3): RoundedBoxGeometry {
  const safeR = Math.max(0.002, Math.min(radius, w / 2 - 0.008, h / 2 - 0.008, d / 2 - 0.008));
  return new RoundedBoxGeometry(w, h, d, segments, safeR);
}

/**
 * Extrudes a 2D side profile (u = forward, v = up) across a vehicle/object width.
 */
export function extrudeSideProfile(
  shape: THREE.Shape,
  width: number,
  bevel = 0.06,
  curveSegments = 18
): THREE.ExtrudeGeometry {
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: width,
    bevelEnabled: bevel > 0,
    bevelSize: bevel,
    bevelThickness: bevel,
    bevelSegments: 2,
    curveSegments,
  });
  geo.translate(0, 0, -width / 2);
  geo.rotateY(Math.PI / 2);
  return geo;
}

/**
 * Creates a LatheGeometry from [radius, y] pairs.
 */
export function latheProfile(points: [number, number][], segments = 24): THREE.LatheGeometry {
  const vecs = points.map(([r, y]) => new THREE.Vector2(r, y));
  return new THREE.LatheGeometry(vecs, segments);
}

/**
 * Creates a sinusoidal wavy fabric curtain mesh geometry.
 */
export function curtainWaveGeo(w: number, h: number, amplitude = 0.07, freq = 5.5): THREE.PlaneGeometry {
  const segX = Math.max(10, Math.round(w * 7));
  const geo = new THREE.PlaneGeometry(w, h, segX, 1);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    pos.setZ(i, Math.sin((x + w / 2) * freq) * amplitude);
  }
  geo.computeVertexNormals();
  return geo;
}

export function addPart(
  parent: THREE.Object3D,
  geometry: THREE.BufferGeometry,
  material: THREE.Material,
  x = 0,
  y = 0,
  z = 0,
  options: { rx?: number; ry?: number; rz?: number; castShadow?: boolean; receiveShadow?: boolean } = {}
): THREE.Mesh {
  const mesh = new THREE.Mesh(geometry, material);
  mesh.position.set(x, y, z);
  if (options.rx) mesh.rotation.x = options.rx;
  if (options.ry) mesh.rotation.y = options.ry;
  if (options.rz) mesh.rotation.z = options.rz;
  mesh.castShadow = options.castShadow ?? true;
  mesh.receiveShadow = options.receiveShadow ?? true;
  parent.add(mesh);
  return mesh;
}
