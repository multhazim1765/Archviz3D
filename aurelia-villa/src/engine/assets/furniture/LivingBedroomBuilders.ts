import * as THREE from 'three';
import { addPart, curtainWaveGeo, rbox } from '../geometry/geometryHelpers';
import { AssetMaterialBank } from '../materials/MaterialFactory';
import { QualityProfile } from '../quality/QualityManager';

export function buildSofa(
  g: THREE.Group,
  w: number,
  _h: number,
  d: number,
  mats: AssetMaterialBank,
  q: QualityProfile,
  variant: 'sofa' | 'sectional' | 'armchair' | 'outdoor'
) {
  const seg = q.roundedSegments;
  const fabric = variant === 'armchair' ? mats.get('upholstery-teal') : mats.get('upholstery-sand');
  const frameMat = variant === 'outdoor' ? mats.get('wood-teak') : fabric;
  const mustard = mats.get('pillow-mustard');
  const charcoal = mats.get('pillow-charcoal');
  const legMat = mats.get('metal-black');

  if (variant === 'sectional') {
    const mainD = 2.9;
    // Main 3-seater body
    addPart(g, rbox(w, 1.05, mainD, 0.14, seg), fabric, 0, 0.78, -d / 2 + mainD / 2);
    addPart(g, rbox(w, 1.5, 0.55, 0.18, seg), fabric, 0, 1.85, -d / 2 + 0.28);
    addPart(g, rbox(0.5, 1.0, mainD, 0.16, seg), fabric, w / 2 - 0.25, 1.55, -d / 2 + mainD / 2);
    // 3 seat & back cushions
    const sw = (w - 0.6) / 3;
    for (let i = 0; i < 3; i++) {
      const cx = -w / 2 + 0.1 + sw * (i + 0.5);
      addPart(g, rbox(sw - 0.06, 0.42, mainD - 0.65, 0.14, seg), fabric, cx, 1.48, -d / 2 + mainD / 2 + 0.22);
      addPart(g, rbox(sw - 0.1, 1.15, 0.42, 0.15, seg), fabric, cx, 2.05, -d / 2 + 0.72);
    }
    // Chaise extension on left (-X)
    const chW = 2.9;
    const chD = d - mainD;
    addPart(g, rbox(chW, 1.05, chD, 0.14, seg), fabric, -w / 2 + chW / 2, 0.78, -d / 2 + mainD + chD / 2);
    addPart(g, rbox(chW - 0.12, 0.42, chD - 0.08, 0.14, seg), fabric, -w / 2 + chW / 2, 1.48, -d / 2 + mainD + chD / 2);
    addPart(g, rbox(0.5, 1.0, d, 0.16, seg), fabric, -w / 2 + 0.25, 1.55, 0);
    // Throw pillows
    addPart(g, rbox(1.0, 0.9, 0.32, 0.14, seg), mustard, -w / 2 + 1.0, 1.95, -d / 2 + 1.05, { ry: 0.2 });
    addPart(g, rbox(1.0, 0.9, 0.32, 0.14, seg), charcoal, w / 2 - 1.0, 1.95, -d / 2 + 1.05, { ry: -0.2 });
    // Legs
    const legGeo = new THREE.CylinderGeometry(0.06, 0.04, 0.26, 8);
    for (const lx of [-w / 2 + 0.3, w / 2 - 0.3]) {
      for (const lz of [-d / 2 + 0.3, -d / 2 + mainD - 0.3]) {
        addPart(g, legGeo, legMat, lx, 0.13, lz);
      }
    }
    addPart(g, legGeo, legMat, -w / 2 + 0.3, 0.13, d / 2 - 0.3);
    addPart(g, legGeo, legMat, -w / 2 + chW - 0.3, 0.13, d / 2 - 0.3);
    return;
  }

  const seats = variant === 'armchair' ? 1 : Math.max(2, Math.round(w / 2.4));
  addPart(g, rbox(w, 1.05, d, 0.14, seg), frameMat, 0, 0.78, 0);
  addPart(g, rbox(w, 1.5, 0.55, 0.18, seg), fabric, 0, 1.85, -d / 2 + 0.28);
  for (const sx of [-1, 1]) {
    addPart(g, rbox(0.5, 1.0, d, 0.16, seg), frameMat, sx * (w / 2 - 0.25), 1.55, 0);
  }
  const sw = (w - 1.0) / seats;
  for (let i = 0; i < seats; i++) {
    const cx = -w / 2 + 0.5 + sw * (i + 0.5);
    addPart(g, rbox(sw - 0.06, 0.42, d - 0.65, 0.14, seg), fabric, cx, 1.48, 0.22);
    addPart(g, rbox(sw - 0.1, 1.15, 0.42, 0.15, seg), fabric, cx, 2.05, -d / 2 + 0.72);
  }
  addPart(g, rbox(0.95, 0.85, 0.3, 0.14, seg), mustard, -w / 2 + 0.9, 1.95, -d / 2 + 0.98, { ry: 0.18 });
  if (seats > 1) {
    addPart(g, rbox(0.95, 0.85, 0.3, 0.14, seg), charcoal, w / 2 - 0.9, 1.95, -d / 2 + 0.98, { ry: -0.18 });
  }
  const legGeo = new THREE.CylinderGeometry(0.06, 0.04, 0.26, 8);
  for (const lx of [-w / 2 + 0.28, w / 2 - 0.28]) {
    for (const lz of [-d / 2 + 0.28, d / 2 - 0.28]) {
      addPart(g, legGeo, legMat, lx, 0.13, lz);
    }
  }
}

export function buildBed(
  g: THREE.Group,
  w: number,
  _h: number,
  d: number,
  mats: AssetMaterialBank,
  q: QualityProfile,
  isKing: boolean
) {
  const seg = q.roundedSegments;
  const wood = mats.get('wood-walnut');
  const linen = mats.get('linen-white');
  const headboardUph = mats.get('upholstery-sand');
  const duvet = mats.get(isKing ? 'duvet-navy' : 'duvet-beige');

  // Platform frame & legs
  addPart(g, rbox(w, 0.85, d, 0.08, seg), wood, 0, 0.55, 0);
  const legGeo = new THREE.CylinderGeometry(0.08, 0.06, 0.2, 8);
  for (const lx of [-w / 2 + 0.25, w / 2 - 0.25]) {
    for (const lz of [-d / 2 + 0.25, d / 2 - 0.25]) {
      addPart(g, legGeo, wood, lx, 0.1, lz);
    }
  }
  // Rounded mattress
  addPart(g, rbox(w - 0.24, 0.68, d - 0.34, 0.18, seg), linen, 0, 1.28, 0.1);
  // Wood + upholstered headboard
  addPart(g, rbox(w + 0.15, 3.4, 0.3, 0.08, seg), wood, 0, 1.75, -d / 2 + 0.05);
  addPart(g, rbox(w - 0.4, 1.85, 0.22, 0.12, seg), headboardUph, 0, 2.45, -d / 2 + 0.22);
  // Pillows
  for (const sx of [-1, 1]) {
    addPart(g, rbox(w * 0.4, 0.4, 1.05, 0.16, seg), linen, sx * w * 0.23, 1.78, -d / 2 + 0.88);
  }
  // Folded duvet & overhang lip
  addPart(g, rbox(w + 0.08, 0.16, d * 0.56, 0.07, seg), duvet, 0, 1.66, d * 0.18);
  addPart(g, rbox(w + 0.1, 0.45, 0.14, 0.05, seg), duvet, 0, 1.44, d * 0.46);
}

export function buildBedsideTable(
  g: THREE.Group,
  w: number,
  h: number,
  d: number,
  mats: AssetMaterialBank,
  q: QualityProfile
) {
  const seg = q.roundedSegments;
  const wood = mats.get('wood-walnut');
  const brass = mats.get('brass');
  const shade = mats.get('lamp-shade');

  addPart(g, rbox(w, h * 0.82, d, 0.05, seg), wood, 0, h * 0.48, 0);
  addPart(g, new THREE.BoxGeometry(w * 0.78, 0.05, 0.04), brass, 0, h * 0.65, d / 2 + 0.02);
  addPart(g, new THREE.CylinderGeometry(0.09, 0.16, 0.65, 12), brass, 0, h + 0.25, 0);
  addPart(g, new THREE.CylinderGeometry(0.28, 0.4, 0.5, 16), shade, 0, h + 0.75, 0, { castShadow: false });
}

export function buildWardrobe(
  g: THREE.Group,
  w: number,
  h: number,
  d: number,
  mats: AssetMaterialBank,
  q: QualityProfile
) {
  const seg = q.roundedSegments;
  const body = mats.get('laminate-cream');
  const trim = mats.get('wood-oak');
  const brass = mats.get('brass');

  addPart(g, new THREE.BoxGeometry(w, 0.24, d - 0.15), mats.get('metal-black'), 0, 0.12, -0.05);
  addPart(g, rbox(w, h - 0.24, d, 0.04, seg), body, 0, h / 2 + 0.12, 0);

  const doors = Math.max(2, Math.round(w / 1.7));
  for (let i = 1; i < doors; i++) {
    addPart(g, new THREE.BoxGeometry(0.03, h - 0.35, 0.03), trim, -w / 2 + (w * i) / doors, h / 2 + 0.1, d / 2 + 0.01);
  }
  for (let i = 0; i < doors; i++) {
    const cx = -w / 2 + (w * (i + 0.5)) / doors + (i % 2 ? -1 : 1) * (w / doors) * 0.32;
    addPart(g, new THREE.BoxGeometry(0.05, 1.3, 0.06), brass, cx, h * 0.52, d / 2 + 0.04);
  }
}

export function buildStudyDesk(
  g: THREE.Group,
  w: number,
  _h: number,
  d: number,
  mats: AssetMaterialBank,
  q: QualityProfile
) {
  const seg = q.roundedSegments;
  const oak = mats.get('wood-oak');
  const metal = mats.get('metal-black');
  const screen = mats.get('tv-screen');
  const bezel = mats.get('tv-bezel');
  const seatMat = mats.get('upholstery-slate');

  addPart(g, rbox(w, 0.16, d, 0.04, seg), oak, 0, 2.42, 0);
  for (const lx of [-w / 2 + 0.18, w / 2 - 0.18]) {
    addPart(g, new THREE.BoxGeometry(0.14, 2.35, d - 0.2), metal, lx, 1.18, 0);
  }
  // Monitor & keyboard
  addPart(g, new THREE.BoxGeometry(0.14, 0.5, 0.14), metal, 0, 2.75, -0.35);
  addPart(g, rbox(1.8, 1.05, 0.08, 0.02, seg), bezel, 0, 3.25, -0.35);
  addPart(g, new THREE.BoxGeometry(1.7, 0.95, 0.02), screen, 0, 3.25, -0.3, { castShadow: false });
  addPart(g, rbox(1.1, 0.04, 0.4, 0.01, seg), metal, 0, 2.52, 0.25);

  // Office chair tucked in front (+Z)
  addPart(g, rbox(1.5, 0.22, 1.45, 0.08, seg), seatMat, 0, 1.5, 1.35);
  addPart(g, rbox(1.4, 1.45, 0.2, 0.08, seg), seatMat, 0, 2.25, 1.98);
  addPart(g, new THREE.CylinderGeometry(0.08, 0.08, 1.1, 10), metal, 0, 0.85, 1.35);
  addPart(g, new THREE.CylinderGeometry(0.75, 0.75, 0.1, 12), metal, 0, 0.15, 1.35);
}

export function buildCoffeeTable(
  g: THREE.Group,
  w: number,
  h: number,
  d: number,
  mats: AssetMaterialBank,
  q: QualityProfile
) {
  const seg = q.roundedSegments;
  const wood = mats.get('wood-walnut');
  const glass = mats.get('glass-clear');
  const metal = mats.get('metal-black');
  const ceramic = mats.get('ceramic-sanitary');

  addPart(g, rbox(w, 0.12, d, 0.04, seg), wood, 0, h - 0.08, 0);
  addPart(g, new THREE.BoxGeometry(w - 0.25, 0.04, d - 0.25), glass, 0, h, 0, { castShadow: false });
  addPart(g, new THREE.BoxGeometry(w - 0.3, 0.06, d - 0.3), wood, 0, 0.35, 0);
  for (const lx of [-w / 2 + 0.18, w / 2 - 0.18]) {
    for (const lz of [-d / 2 + 0.18, d / 2 - 0.18]) {
      addPart(g, new THREE.CylinderGeometry(0.07, 0.05, h - 0.1, 8), metal, lx, (h - 0.1) / 2, lz);
    }
  }
  // Decorative ceramic bowl & coffee book
  addPart(g, new THREE.CylinderGeometry(0.38, 0.24, 0.26, 16), ceramic, 0.2, h + 0.14, -0.3);
  addPart(g, rbox(0.8, 0.1, 0.6, 0.02, seg), mats.get('duvet-navy'), -0.4, h + 0.06, 0.4, { ry: 0.25 });
}

export function buildTVConsole(
  g: THREE.Group,
  w: number,
  _h: number,
  d: number,
  mats: AssetMaterialBank,
  q: QualityProfile
) {
  const seg = q.roundedSegments;
  const wood = mats.get('wood-walnut');
  const lam = mats.get('laminate-cream');
  const brass = mats.get('brass');

  addPart(g, new THREE.BoxGeometry(w, 0.14, d - 0.15), mats.get('metal-black'), 0, 0.07, 0);
  addPart(g, rbox(w, 1.4, d, 0.05, seg), wood, 0, 0.84, 0);
  const doors = 3;
  for (let i = 0; i < doors; i++) {
    const cx = -w / 2 + (w * (i + 0.5)) / doors;
    addPart(g, new THREE.BoxGeometry(w / doors - 0.12, 1.1, 0.04), lam, cx, 0.84, d / 2 + 0.01);
    addPart(g, new THREE.BoxGeometry(0.28, 0.04, 0.05), brass, cx, 1.15, d / 2 + 0.04);
  }
  // Slim TV screen
  addPart(g, rbox(w * 0.82, 2.7, 0.12, 0.03, seg), mats.get('tv-bezel'), 0, 3.45, -d * 0.15);
  addPart(g, new THREE.BoxGeometry(w * 0.79, 2.55, 0.02), mats.get('tv-screen'), 0, 3.45, -d * 0.15 + 0.07, {
    castShadow: false,
  });
}

export function buildBookshelf(
  g: THREE.Group,
  w: number,
  h: number,
  d: number,
  mats: AssetMaterialBank,
  q: QualityProfile
) {
  const seg = q.roundedSegments;
  const wood = mats.get('wood-oak');
  const bookMats = [mats.get('duvet-navy'), mats.get('pillow-mustard'), mats.get('upholstery-teal')];

  addPart(g, rbox(w, h, 0.1, 0.02, seg), wood, 0, h / 2, -d / 2 + 0.05);
  for (const sx of [-w / 2 + 0.06, w / 2 - 0.06]) {
    addPart(g, new THREE.BoxGeometry(0.12, h, d), wood, sx, h / 2, 0);
  }
  for (let sy = 0.15; sy <= h - 0.1; sy += 1.35) {
    addPart(g, new THREE.BoxGeometry(w - 0.12, 0.1, d), wood, 0, sy, 0);
    if (sy < h - 1.4) {
      for (let b = 0; b < 4; b++) {
        addPart(
          g,
          new THREE.BoxGeometry(0.18, 0.78, d * 0.68),
          bookMats[b % bookMats.length],
          -w / 2 + 0.6 + b * 0.24,
          sy + 0.44,
          0
        );
      }
    }
  }
}

export function buildCurtainPair(w: number, h: number, mats: AssetMaterialBank): THREE.Group {
  const g = new THREE.Group();
  const rodMat = mats.get('brass');
  const fabric = mats.get('curtain-sheer');
  addPart(g, new THREE.CylinderGeometry(0.04, 0.04, w + 0.8, 10), rodMat, 0, h / 2 + 0.12, 0, { rz: Math.PI / 2 });
  const panelW = Math.min(2.2, w * 0.28);
  const geo = curtainWaveGeo(panelW, h);
  addPart(g, geo, fabric, -w / 2 + panelW * 0.45, 0, 0, { castShadow: false });
  addPart(g, geo, fabric, w / 2 - panelW * 0.45, 0, 0, { castShadow: false });
  return g;
}
