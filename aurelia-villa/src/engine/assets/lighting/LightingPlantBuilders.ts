import * as THREE from 'three';
import { addPart, latheProfile, rbox } from '../geometry/geometryHelpers';
import { AssetMaterialBank } from '../materials/MaterialFactory';
import { QualityProfile } from '../quality/QualityManager';

export function buildChandelier(
  g: THREE.Group,
  _w: number,
  _h: number,
  _d: number,
  mats: AssetMaterialBank,
  _q: QualityProfile
) {
  const brass = mats.get('brass');
  const glow = mats.get('bulb-glow');

  addPart(g, new THREE.CylinderGeometry(0.45, 0.45, 0.14, 16), brass, 0, 6.0, 0);
  addPart(g, new THREE.CylinderGeometry(0.05, 0.05, 6.0, 8), brass, 0, 3.0, 0);

  for (const [ry, rad, globes] of [
    [0, 2.0, 6],
    [-1.7, 1.4, 4],
    [-3.2, 0.85, 3],
  ] as [number, number, number][]) {
    addPart(g, new THREE.TorusGeometry(rad, 0.06, 10, 32), brass, 0, ry, 0, { rx: Math.PI / 2, castShadow: false });
    for (let i = 0; i < globes; i++) {
      const a = (i / globes) * Math.PI * 2;
      addPart(
        g,
        new THREE.SphereGeometry(0.2, 12, 10),
        glow,
        Math.cos(a) * rad,
        ry - 0.16,
        Math.sin(a) * rad,
        { castShadow: false }
      );
    }
  }
}

export function buildPendantLight(
  g: THREE.Group,
  _w: number,
  _h: number,
  _d: number,
  mats: AssetMaterialBank
) {
  const brass = mats.get('brass');
  const glow = mats.get('bulb-glow');
  addPart(g, rbox(3.4, 0.08, 0.35, 0.02, 2), brass, 0, 3.0, 0);
  for (const px of [-1.25, 0, 1.25]) {
    addPart(g, new THREE.CylinderGeometry(0.025, 0.025, 3.0, 6), brass, px, 1.5, 0, { castShadow: false });
    addPart(g, new THREE.SphereGeometry(0.28, 14, 12), glow, px, 0, 0, { castShadow: false });
  }
}

export function buildCeilingFan(
  g: THREE.Group,
  w: number,
  _h: number,
  _d: number,
  mats: AssetMaterialBank
) {
  const brass = mats.get('brass');
  const wood = mats.get('wood-walnut');
  addPart(g, new THREE.CylinderGeometry(0.25, 0.32, 0.14, 14), brass, 0, 0.65, 0);
  addPart(g, new THREE.CylinderGeometry(0.06, 0.06, 0.65, 10), brass, 0, 0.32, 0);
  addPart(g, new THREE.CylinderGeometry(0.38, 0.38, 0.32, 16), brass, 0, 0, 0);
  const bladeGeo = rbox(w * 0.45, 0.04, 0.44, 0.015, 2);
  for (let b = 0; b < 3; b++) {
    const ang = (b * Math.PI * 2) / 3;
    addPart(g, bladeGeo, wood, Math.cos(ang) * (w * 0.26), 0, Math.sin(ang) * (w * 0.26), { ry: -ang });
  }
}

export function buildPlant(
  g: THREE.Group,
  w: number,
  h: number,
  _d: number,
  mats: AssetMaterialBank,
  q: QualityProfile
) {
  const potMat = mats.get('pot-terracotta');
  const soilMat = mats.get('soil');
  const barkMat = mats.get('bark');
  const fMats = [mats.get('foliage-dark'), mats.get('foliage-mid'), mats.get('foliage-light')];

  const potH = h * 0.34;
  const potR = w * 0.42;
  const potGeo = latheProfile(
    [
      [potR * 0.65, 0],
      [potR, potH * 0.92],
      [potR * 1.06, potH],
      [potR * 0.92, potH],
      [potR * 0.85, potH * 0.85],
    ],
    16
  );
  addPart(g, potGeo, potMat, 0, 0, 0);
  addPart(g, new THREE.CylinderGeometry(potR * 0.88, potR * 0.88, 0.08, 12), soilMat, 0, potH * 0.88, 0);

  // Branching stems & layered foliage clusters
  const count = q.foliageClusters;
  for (let i = 0; i < count; i++) {
    const a = (i / count) * Math.PI * 2;
    const rSpread = potR * 0.45;
    const stemH = h * (0.35 + (i % 3) * 0.14);
    addPart(
      g,
      new THREE.CylinderGeometry(0.03, 0.05, stemH, 6),
      barkMat,
      Math.cos(a) * rSpread * 0.4,
      potH * 0.8 + stemH * 0.45,
      Math.sin(a) * rSpread * 0.4,
      { rx: Math.sin(a) * 0.25, rz: -Math.cos(a) * 0.25 }
    );
    addPart(
      g,
      new THREE.DodecahedronGeometry(w * (0.28 + (i % 2) * 0.08), 1),
      fMats[i % fMats.length],
      Math.cos(a) * rSpread,
      potH * 0.85 + stemH * 0.85,
      Math.sin(a) * rSpread
    );
  }
}

export function buildSolarPanel(
  g: THREE.Group,
  w: number,
  _h: number,
  d: number,
  mats: AssetMaterialBank
) {
  const metal = mats.get('steel-brushed');
  const cell = mats.get('car-glass');
  addPart(g, new THREE.BoxGeometry(w - 0.6, 0.9, d - 0.8), mats.get('metal-black'), 0, 0.45, 0);
  const frame = addPart(g, rbox(w, 0.14, d, 0.03, 2), metal, 0, 1.35, 0, { rx: 0.28 });
  addPart(frame, new THREE.BoxGeometry(w - 0.22, 0.04, d - 0.22), cell, 0, 0.08, 0, { castShadow: false });
}

export function buildWaterTank(
  g: THREE.Group,
  w: number,
  h: number,
  _d: number,
  mats: AssetMaterialBank
) {
  const body = mats.get('metal-black');
  const steel = mats.get('steel-brushed');
  addPart(g, new THREE.CylinderGeometry(w * 0.44, w * 0.44, h, 20), body, 0, h / 2, 0);
  for (const ry of [h * 0.25, h * 0.55, h * 0.85]) {
    addPart(g, new THREE.TorusGeometry(w * 0.445, 0.04, 8, 20), steel, 0, ry, 0, { rx: Math.PI / 2 });
  }
  addPart(g, new THREE.CylinderGeometry(w * 0.2, w * 0.2, 0.22, 12), steel, 0, h + 0.1, 0);
}

export function buildACUnit(
  g: THREE.Group,
  w: number,
  h: number,
  d: number,
  mats: AssetMaterialBank
) {
  const body = mats.get('quartz-white');
  const dark = mats.get('metal-black');
  addPart(g, rbox(w, h, d, 0.04, 2), body, 0, h / 2, 0);
  addPart(g, new THREE.CylinderGeometry(0.7, 0.7, 0.08, 16), dark, -0.3, h * 0.5, d / 2 + 0.02, { rx: Math.PI / 2 });
}
