import * as THREE from 'three';
import { addPart, rbox } from '../geometry/geometryHelpers';
import { AssetMaterialBank } from '../materials/MaterialFactory';
import { QualityProfile } from '../quality/QualityManager';

export function buildDiningTable(
  g: THREE.Group,
  w: number,
  h: number,
  d: number,
  mats: AssetMaterialBank,
  q: QualityProfile
) {
  const seg = q.roundedSegments;
  const topMat = mats.get('quartz-white');
  const legMat = mats.get('wood-walnut');
  const ceramic = mats.get('ceramic-sanitary');

  addPart(g, rbox(w, 0.18, d, 0.06, seg), topMat, 0, h - 0.09, 0);
  for (const sx of [-w * 0.34, w * 0.34]) {
    addPart(g, rbox(0.28, h - 0.18, d * 0.55, 0.05, seg), legMat, sx, (h - 0.18) / 2, 0);
  }
  // Centerpiece bowl & plates
  addPart(g, new THREE.CylinderGeometry(0.42, 0.25, 0.25, 16), ceramic, 0, h + 0.12, 0);
  const plateGeo = new THREE.CylinderGeometry(0.36, 0.28, 0.04, 16);
  for (const px of [-w * 0.28, 0, w * 0.28]) {
    for (const pz of [-d * 0.3, d * 0.3]) {
      addPart(g, plateGeo, ceramic, px, h + 0.02, pz, { castShadow: false });
    }
  }
}

export function buildDiningChair(
  g: THREE.Group,
  w: number,
  _h: number,
  d: number,
  mats: AssetMaterialBank,
  q: QualityProfile
) {
  const seg = q.roundedSegments;
  const seat = mats.get('upholstery-sand');
  const frame = mats.get('wood-walnut');

  addPart(g, rbox(w - 0.1, 0.2, d - 0.1, 0.06, seg), seat, 0, 1.52, 0);
  addPart(g, rbox(w - 0.15, 1.35, 0.2, 0.08, seg), seat, 0, 2.28, -d / 2 + 0.12);
  const legGeo = new THREE.CylinderGeometry(0.05, 0.04, 1.48, 8);
  for (const lx of [-w / 2 + 0.14, w / 2 - 0.14]) {
    for (const lz of [-d / 2 + 0.14, d / 2 - 0.14]) {
      addPart(g, legGeo, frame, lx, 0.74, lz);
    }
  }
}

export function buildKitchenCounter(
  g: THREE.Group,
  w: number,
  h: number,
  d: number,
  mats: AssetMaterialBank,
  q: QualityProfile
) {
  const seg = q.roundedSegments;
  const cab = mats.get('laminate-sage');
  const top = mats.get('quartz-white');
  const kick = mats.get('metal-black');
  const steel = mats.get('steel-brushed');

  addPart(g, new THREE.BoxGeometry(w - 0.15, 0.35, d - 0.25), kick, 0, 0.175, -0.08);
  addPart(g, rbox(w, h - 0.52, d - 0.08, 0.03, seg), cab, 0, 0.35 + (h - 0.52) / 2, 0);
  addPart(g, rbox(w + 0.1, 0.16, d + 0.08, 0.03, seg), top, 0, h - 0.08, 0);

  const doors = Math.max(2, Math.round(w / 1.8));
  for (let i = 0; i < doors; i++) {
    const cx = -w / 2 + (w * (i + 0.5)) / doors;
    addPart(g, new THREE.BoxGeometry(0.55, 0.05, 0.06), steel, cx, h - 0.38, d / 2 + 0.01);
  }
}

export function buildKitchenIsland(
  g: THREE.Group,
  w: number,
  h: number,
  d: number,
  mats: AssetMaterialBank,
  q: QualityProfile
) {
  buildKitchenCounter(g, w, h, d, mats, q);
  // Two bar stools on the -Z side
  const seat = mats.get('leather-cognac');
  const metal = mats.get('metal-black');
  for (const sx of [-w * 0.25, w * 0.25]) {
    addPart(g, rbox(1.1, 0.18, 1.1, 0.07, q.roundedSegments), seat, sx, 2.2, -d / 2 - 0.85);
    addPart(g, new THREE.CylinderGeometry(0.06, 0.06, 2.1, 10), metal, sx, 1.05, -d / 2 - 0.85);
    addPart(g, new THREE.CylinderGeometry(0.55, 0.55, 0.08, 14), metal, sx, 0.04, -d / 2 - 0.85);
  }
}

export function buildRefrigerator(
  g: THREE.Group,
  w: number,
  h: number,
  d: number,
  mats: AssetMaterialBank,
  q: QualityProfile
) {
  const seg = q.roundedSegments;
  const steel = mats.get('steel-brushed');
  const chrome = mats.get('chrome');
  const black = mats.get('metal-black');

  addPart(g, rbox(w, h, d, 0.08, seg), steel, 0, h / 2, 0);
  // Center French-door seam & handles
  addPart(g, new THREE.BoxGeometry(0.03, h * 0.72, 0.04), black, 0, h * 0.62, d / 2 + 0.01);
  addPart(g, new THREE.BoxGeometry(w - 0.05, 0.03, 0.04), black, 0, h * 0.28, d / 2 + 0.01);
  for (const hx of [-0.14, 0.14]) {
    addPart(g, rbox(0.07, h * 0.45, 0.1, 0.02, seg), chrome, hx, h * 0.62, d / 2 + 0.07);
  }
  addPart(g, new THREE.BoxGeometry(0.65, 0.9, 0.03), black, -w * 0.25, h * 0.6, d / 2 + 0.02);
}

export function buildStoveChimney(
  g: THREE.Group,
  w: number,
  _h: number,
  d: number,
  mats: AssetMaterialBank,
  q: QualityProfile
) {
  const seg = q.roundedSegments;
  const glass = mats.get('granite-black');
  const steel = mats.get('steel-brushed');
  const black = mats.get('metal-black');

  // Glass hob & 4 burners
  addPart(g, rbox(w * 0.92, 0.08, d * 0.76, 0.03, seg), glass, 0, 3.04, 0);
  const burnerGeo = new THREE.CylinderGeometry(0.28, 0.28, 0.05, 16);
  const grateGeo = new THREE.CylinderGeometry(0.14, 0.14, 0.07, 12);
  for (const bx of [-0.7, 0.7]) {
    for (const bz of [-0.35, 0.35]) {
      addPart(g, burnerGeo, steel, bx, 3.09, bz);
      addPart(g, grateGeo, black, bx, 3.11, bz);
    }
  }
  // Chimney hood & duct
  addPart(g, rbox(w * 0.95, 0.85, d * 0.75, 0.04, seg), steel, 0, 6.1, 0);
  addPart(g, new THREE.BoxGeometry(w * 0.8, 0.04, 0.12), mats.get('bulb-glow'), 0, 5.67, -0.25, { castShadow: false });
  addPart(g, new THREE.BoxGeometry(1.0, 2.4, 0.9), steel, 0, 7.6, -0.15);
}

export function buildSink(
  g: THREE.Group,
  w: number,
  _h: number,
  d: number,
  mats: AssetMaterialBank,
  _q: QualityProfile
) {
  const steel = mats.get('steel-brushed');
  const chrome = mats.get('chrome');
  const dark = mats.get('metal-black');

  addPart(g, new THREE.BoxGeometry(w * 0.78, 0.04, d * 0.68), steel, 0, 3.02, 0);
  addPart(g, new THREE.BoxGeometry(w * 0.34, 0.05, d * 0.56), dark, -w * 0.19, 3.04, 0);
  addPart(g, new THREE.BoxGeometry(w * 0.34, 0.05, d * 0.56), dark, w * 0.19, 3.04, 0);
  // Gooseneck faucet
  addPart(g, new THREE.CylinderGeometry(0.05, 0.05, 0.85, 10), chrome, 0, 3.45, -d * 0.3);
  addPart(g, new THREE.TorusGeometry(0.24, 0.04, 8, 14, Math.PI), chrome, 0, 3.85, -d * 0.3 + 0.24, {
    ry: Math.PI / 2,
  });
}

export function buildWashingMachine(
  g: THREE.Group,
  w: number,
  h: number,
  d: number,
  mats: AssetMaterialBank,
  q: QualityProfile
) {
  const seg = q.roundedSegments;
  const body = mats.get('quartz-white');
  const chrome = mats.get('chrome');
  const glass = mats.get('car-glass');

  addPart(g, rbox(w, h, d, 0.06, seg), body, 0, h / 2, 0);
  addPart(g, new THREE.TorusGeometry(0.62, 0.08, 10, 20), chrome, 0, h * 0.46, d / 2 + 0.02);
  addPart(g, new THREE.CylinderGeometry(0.56, 0.56, 0.06, 18), glass, 0, h * 0.46, d / 2 + 0.02, { rx: Math.PI / 2 });
  addPart(g, new THREE.BoxGeometry(w * 0.85, 0.32, 0.04), mats.get('metal-black'), 0, h * 0.86, d / 2 + 0.02);
}
