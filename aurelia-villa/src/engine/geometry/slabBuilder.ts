import * as THREE from 'three';
import { SlabConfig } from '../../types/house';
import { MaterialLibrary } from '../materials/materialLibrary';

/**
 * Builds a horizontal slab from an outer 2D polygon and any number of cutout holes
 * (such as the Double-Height Living Void and Stairwell openings).
 * Uses THREE.Shape in XY extruded along Z, then rotated -90 deg on X so it lies in XZ.
 */
export function buildSlabGroup(slab: SlabConfig, materials: MaterialLibrary): THREE.Group {
  const group = new THREE.Group();
  group.name = `slab-${slab.id}`;

  const shape = new THREE.Shape();
  slab.outerPolygon.forEach(([x, z], idx) => {
    // When rotated -PI/2 around X, shape Y maps to -Z, so use -z for shape Y
    if (idx === 0) shape.moveTo(x, -z);
    else shape.lineTo(x, -z);
  });
  shape.closePath();

  for (const holePts of slab.cutouts) {
    const hole = new THREE.Path();
    holePts.forEach(([x, z], idx) => {
      if (idx === 0) hole.moveTo(x, -z);
      else hole.lineTo(x, -z);
    });
    hole.closePath();
    shape.holes.push(hole);
  }

  const extrudeGeo = new THREE.ExtrudeGeometry(shape, {
    depth: slab.thickness,
    bevelEnabled: false,
    curveSegments: 1,
  });

  // Rotate so extrusion depth goes downward from slab.elevation
  extrudeGeo.rotateX(-Math.PI / 2);

  // Normalize UVs for clean tiling
  const pos = extrudeGeo.attributes.position;
  const uv = extrudeGeo.attributes.uv;
  for (let i = 0; i < pos.count; i++) {
    const vx = pos.getX(i);
    const vz = pos.getZ(i);
    uv.setXY(i, vx / 12, vz / 12);
  }
  uv.needsUpdate = true;

  const mesh = new THREE.Mesh(extrudeGeo, materials.get(slab.topMaterial));
  mesh.position.y = slab.elevation - slab.thickness;
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  group.add(mesh);

  return group;
}
