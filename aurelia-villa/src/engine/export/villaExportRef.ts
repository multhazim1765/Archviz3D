import * as THREE from 'three';

/**
 * Shared handle holding a getter that builds/returns the complete unclipped
 * Aurelia Villa architectural group (all floors, slabs, walls, stairs, facade, furniture).
 */
let _getter: (() => THREE.Object3D | null) | null = null;

export function registerVillaExportGetter(fn: (() => THREE.Object3D | null) | null) {
  _getter = fn;
}

export function getVillaExportGroup(): THREE.Object3D | null {
  return _getter ? _getter() : null;
}
