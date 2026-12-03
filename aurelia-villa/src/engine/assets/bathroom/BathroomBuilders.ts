import * as THREE from 'three';
import { addPart, rbox } from '../geometry/geometryHelpers';
import { AssetMaterialBank } from '../materials/MaterialFactory';
import { QualityProfile } from '../quality/QualityManager';

export function buildWC(
  g: THREE.Group,
  w: number,
  _h: number,
  d: number,
  mats: AssetMaterialBank,
  q: QualityProfile
) {
  const seg = q.roundedSegments;
  const ceramic = mats.get('ceramic-sanitary');
  const chrome = mats.get('chrome');

  // Curved ceramic bowl, seat/lid, and cistern
  addPart(g, rbox(w * 0.82, 1.25, d * 0.72, 0.32, seg), ceramic, 0, 0.62, 0.12);
  addPart(g, rbox(w * 0.86, 0.09, d * 0.74, 0.28, seg), ceramic, 0, 1.3, 0.14);
  addPart(g, rbox(w * 0.92, 1.2, 0.58, 0.1, seg), ceramic, 0, 1.85, -d / 2 + 0.32);
  addPart(g, new THREE.CylinderGeometry(0.08, 0.08, 0.05, 12), chrome, 0, 2.46, -d / 2 + 0.32);
}

export function buildVanity(
  g: THREE.Group,
  w: number,
  _h: number,
  d: number,
  mats: AssetMaterialBank,
  q: QualityProfile
) {
  const seg = q.roundedSegments;
  const wood = mats.get('wood-oak');
  const quartz = mats.get('quartz-white');
  const ceramic = mats.get('ceramic-sanitary');
  const basinInner = mats.get('basin-inner');
  const chrome = mats.get('chrome');
  const mirror = mats.get('mirror');

  addPart(g, rbox(w, 2.5, d, 0.05, seg), wood, 0, 1.25, 0);
  addPart(g, rbox(w + 0.08, 0.14, d + 0.08, 0.03, seg), quartz, 0, 2.57, 0);
  // Curved ceramic wash basin
  addPart(g, rbox(w * 0.55, 0.36, d * 0.68, 0.14, seg), ceramic, 0, 2.78, 0.05);
  addPart(g, new THREE.BoxGeometry(w * 0.44, 0.04, d * 0.52), basinInner, 0, 2.97, 0.06);
  addPart(g, new THREE.CylinderGeometry(0.04, 0.04, 0.48, 8), chrome, 0, 3.15, -d * 0.28);
  addPart(g, new THREE.CylinderGeometry(0.035, 0.035, 0.32, 8), chrome, 0, 3.38, -d * 0.16, { rx: Math.PI / 2 });
  // Framed mirror
  addPart(g, rbox(w * 0.85, 2.6, 0.08, 0.02, seg), mats.get('metal-black'), 0, 4.9, -d / 2 + 0.08);
  addPart(g, new THREE.BoxGeometry(w * 0.8, 2.48, 0.03), mirror, 0, 4.9, -d / 2 + 0.12, { castShadow: false });
}

export function buildShower(
  g: THREE.Group,
  w: number,
  h: number,
  d: number,
  mats: AssetMaterialBank,
  _q: QualityProfile
) {
  const tray = mats.get('granite-black');
  const glass = mats.get('glass-clear');
  const chrome = mats.get('chrome');
  const towel = mats.get('duvet-beige');

  addPart(g, new THREE.BoxGeometry(w, 0.14, d), tray, 0, 0.07, 0);
  addPart(g, new THREE.CylinderGeometry(0.18, 0.18, 0.03, 14), chrome, 0, 0.15, 0);
  // Frameless glass screens
  addPart(g, new THREE.BoxGeometry(0.06, h, d), glass, -w / 2 + 0.03, h / 2, 0, { castShadow: false });
  addPart(g, new THREE.BoxGeometry(w, h, 0.06), glass, 0, h / 2, -d / 2 + 0.03, { castShadow: false });
  // Rain showerhead, pipe, mixer, and towel rail
  addPart(g, new THREE.CylinderGeometry(0.42, 0.42, 0.06, 20), chrome, 0, h - 0.5, 0);
  addPart(g, new THREE.CylinderGeometry(0.04, 0.04, 0.65, 8), chrome, 0, h - 0.18, 0);
  addPart(g, new THREE.BoxGeometry(0.32, 0.4, 0.1), chrome, 0, 3.6, -d / 2 + 0.1);
  addPart(g, new THREE.CylinderGeometry(0.03, 0.03, 1.3, 8), chrome, w / 2 - 0.12, 4.1, 0, { rx: Math.PI / 2 });
  addPart(g, rbox(0.18, 0.85, 0.9, 0.04, 2), towel, w / 2 - 0.12, 3.65, 0);
}
