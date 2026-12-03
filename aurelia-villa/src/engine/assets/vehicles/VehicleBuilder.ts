import * as THREE from 'three';
import { addPart, extrudeSideProfile, latheProfile, rbox } from '../geometry/geometryHelpers';
import { AssetMaterialBank } from '../materials/MaterialFactory';
import { QualityProfile } from '../quality/QualityManager';

const pts2 = (list: [number, number][]) => list.map(([x, y]) => new THREE.Vector2(x, y));

function buildWheelSet(
  parent: THREE.Group,
  mats: AssetMaterialBank,
  axles: [number, number],
  halfWidth: number,
  radius: number,
  curveSegs: number
) {
  const tyreMat = mats.get('car-tyre');
  const rimMat = mats.get('car-rim');
  const blackMat = mats.get('car-black-trim');
  const chromeMat = mats.get('car-chrome');

  const rIn = radius * 0.66;
  const rMid = radius * 0.9;
  const rShoulder = radius * 0.975;
  const tyreGeo = latheProfile(
    [
      [rIn, -0.38],
      [rMid, -0.39],
      [rShoulder, -0.33],
      [radius, -0.2],
      [radius, 0.2],
      [rShoulder, 0.33],
      [rMid, 0.39],
      [rIn, 0.38],
    ],
    curveSegs
  );
  tyreGeo.rotateZ(Math.PI / 2);

  const barrelGeo = new THREE.CylinderGeometry(rIn, rIn, 0.64, curveSegs);
  barrelGeo.rotateZ(Math.PI / 2);
  const discGeo = new THREE.CylinderGeometry(rIn * 0.72, rIn * 0.72, 0.08, 16);
  discGeo.rotateZ(Math.PI / 2);
  const lipGeo = new THREE.TorusGeometry(rIn - 0.02, 0.035, 8, curveSegs);
  lipGeo.rotateY(Math.PI / 2);
  const hubGeo = new THREE.CylinderGeometry(0.15, 0.15, 0.1, 14);
  hubGeo.rotateZ(Math.PI / 2);
  const spokeGeo = new THREE.BoxGeometry(0.06, rIn * 0.78, 0.11);

  for (const axle of axles) {
    for (const sx of [-1, 1]) {
      const wx = sx * (halfWidth - 0.35);
      const wz = -axle;
      const xo = wx + sx * 0.33;

      addPart(parent, tyreGeo, tyreMat, wx, radius, wz);
      addPart(parent, barrelGeo, blackMat, wx, radius, wz);
      addPart(parent, discGeo, chromeMat, wx + sx * 0.1, radius, wz, { castShadow: false });
      addPart(parent, lipGeo, rimMat, xo, radius, wz, { castShadow: false });
      addPart(parent, hubGeo, rimMat, xo, radius, wz, { castShadow: false });

      for (let k = 0; k < 6; k++) {
        const ang = (k / 6) * Math.PI * 2;
        addPart(
          parent,
          spokeGeo,
          rimMat,
          xo - sx * 0.02,
          radius + rIn * 0.48 * Math.cos(ang),
          wz + rIn * 0.48 * Math.sin(ang),
          { rx: ang, castShadow: false }
        );
      }
    }
  }
}

/**
 * Builds a generic luxury Graphite-Grey SUV (~14.2 ft x 5.8 ft)
 * aligned with front toward -Z and rear toward +Z.
 */
export function buildLuxurySUV(mats: AssetMaterialBank, quality: QualityProfile): THREE.Group {
  const g = new THREE.Group();
  g.name = 'vehicle-luxury-suv';

  const W = 5.75;
  const R = 1.1;
  const axF = 4.45;
  const axR = -3.95;
  const segs = quality.curveSegments;
  const rSegs = quality.roundedSegments;

  const paint = mats.get('car-paint-graphite');
  const glass = mats.get('car-glass');
  const black = mats.get('car-black-trim');
  const steel = mats.get('steel-brushed');
  const chrome = mats.get('car-chrome');
  const head = mats.get('car-headlight');
  const tail = mats.get('car-taillight');
  const plate = mats.get('plate-white');

  // Sculpted side profile with circular wheel arches
  const Ra = R + 0.24;
  const a0 = 0.14;
  const ax = Ra * Math.cos(a0);
  const ay = R - Ra * Math.sin(a0);

  const body = new THREE.Shape();
  body.moveTo(-6.95, 1.05);
  body.lineTo(axR - ax - 0.18, 0.95);
  body.lineTo(axR - ax, ay);
  body.absarc(axR, R, Ra, Math.PI + a0, -a0, true);
  body.lineTo(axR + ax + 0.1, 0.78);
  body.lineTo(axF - ax - 0.1, 0.78);
  body.lineTo(axF - ax, ay);
  body.absarc(axF, R, Ra, Math.PI + a0, -a0, true);
  body.lineTo(6.75, 1.02);
  body.lineTo(7.05, 1.48);
  body.lineTo(7.12, 2.75);
  body.quadraticCurveTo(7.08, 3.22, 6.68, 3.32);
  body.lineTo(2.8, 3.6);
  body.lineTo(-6.75, 3.55);
  body.quadraticCurveTo(-7.05, 3.5, -7.08, 3.22);
  body.lineTo(-7.05, 1.38);
  body.closePath();
  addPart(g, extrudeSideProfile(body, W - 0.14, 0.07, segs), paint);

  // Glasshouse & Roof
  const gw = W - 0.58;
  const gh = new THREE.Shape(pts2([[2.75, 3.58], [0.85, 5.42], [-6.25, 5.4], [-6.6, 5.15], [-6.8, 3.54]]));
  addPart(g, extrudeSideProfile(gh, gw, 0.05, segs), glass);

  const roof = new THREE.Shape(pts2([[0.95, 5.36], [-6.3, 5.34], [-6.32, 5.56], [0.72, 5.58]]));
  addPart(g, extrudeSideProfile(roof, gw - 0.1, 0.04, segs), paint);

  // Side window frames with A/B/C/D pillars
  const frame = new THREE.Shape(pts2([[2.82, 3.55], [0.88, 5.46], [-6.28, 5.44], [-6.66, 5.16], [-6.84, 3.52]]));
  const addWin = (list: [number, number][]) => frame.holes.push(new THREE.Path(pts2(list)));
  addWin([[2.28, 3.74], [0.76, 5.22], [-1.18, 5.22], [-1.18, 3.74]]);
  addWin([[-1.6, 3.74], [-1.6, 5.22], [-4.05, 5.22], [-4.05, 3.74]]);
  addWin([[-4.42, 3.74], [-4.42, 5.22], [-6.08, 5.22], [-6.42, 4.9], [-6.52, 3.74]]);
  const frameGeo = extrudeSideProfile(frame, 0.05, 0, segs);
  for (const sx of [-1, 1]) {
    addPart(g, frameGeo, paint, sx * (gw / 2 + 0.08));
    // Chrome beltline & handles & mirrors
    addPart(g, new THREE.BoxGeometry(0.03, 0.08, 9.6), chrome, sx * (gw / 2 + 0.11), 3.66, 1.9);
    for (const u of [0.5, -2.5]) {
      addPart(g, rbox(0.07, 0.09, 0.46, 0.03, rSegs), chrome, sx * (W / 2 + 0.03), 3.18, -u);
    }
    addPart(g, rbox(0.34, 0.34, 0.56, 0.1, rSegs), paint, sx * (W / 2 + 0.32), 3.85, -2.2);
    addPart(g, new THREE.BoxGeometry(0.3, 0.09, 0.16), black, sx * (W / 2 + 0.1), 3.75, -2.35);
    // Side sill & step
    addPart(g, new THREE.BoxGeometry(0.08, 0.45, 5.4), black, sx * (W / 2 + 0.02), 1.0, -0.25);
    addPart(g, rbox(0.42, 0.1, 5.5, 0.03, rSegs), steel, sx * (W / 2 + 0.18), 0.84, -0.25);
  }

  // Wheel arch flares
  const arch = new THREE.Shape();
  const ro = Ra + 0.22;
  const ri = Ra - 0.03;
  arch.moveTo(ro * Math.cos(-a0), ro * Math.sin(-a0));
  arch.absarc(0, 0, ro, -a0, Math.PI + a0, false);
  arch.lineTo(ri * Math.cos(Math.PI + a0), ri * Math.sin(Math.PI + a0));
  arch.absarc(0, 0, ri, Math.PI + a0, -a0, true);
  arch.closePath();
  const archGeo = new THREE.ExtrudeGeometry(arch, { depth: 0.11, bevelEnabled: false, curveSegments: segs });
  archGeo.translate(0, 0, -0.055);
  archGeo.rotateY(Math.PI / 2);
  for (const axle of [axF, axR]) {
    for (const sx of [-1, 1]) {
      addPart(g, archGeo, black, sx * (W / 2 + 0.02), R, -axle);
    }
  }

  // Front bumper, skid plate, grille, LED headlamps, plate
  addPart(g, rbox(W - 0.25, 0.65, 0.46, 0.1, rSegs), black, 0, 1.35, -7.0);
  addPart(g, rbox(W - 1.8, 0.24, 0.38, 0.07, rSegs), steel, 0, 1.12, -7.12);
  addPart(g, new THREE.BoxGeometry(3.2, 1.0, 0.12), black, 0, 2.45, -7.16);
  for (const v of [2.15, 2.45, 2.75]) {
    addPart(g, new THREE.BoxGeometry(3.0, 0.06, 0.05), chrome, 0, v, -7.22);
  }
  for (const sx of [-1, 1]) {
    addPart(g, rbox(0.95, 0.45, 0.14, 0.05, rSegs), black, sx * 2.2, 2.82, -7.12);
    addPart(g, new THREE.BoxGeometry(0.86, 0.06, 0.04), head, sx * 2.2, 3.0, -7.19, { castShadow: false });
    const lens = new THREE.CylinderGeometry(0.14, 0.14, 0.06, 16);
    lens.rotateX(Math.PI / 2);
    addPart(g, lens, head, sx * 2.35, 2.76, -7.19, { castShadow: false });
    addPart(g, lens, head, sx * 2.15, 1.4, -7.24, { castShadow: false });
  }
  addPart(g, new THREE.BoxGeometry(1.5, 0.38, 0.04), plate, 0, 1.52, -7.25);

  // Rear bumper, tail lights, plate, wiper, roof rails
  addPart(g, rbox(W - 0.25, 0.65, 0.46, 0.1, rSegs), black, 0, 1.35, 7.0);
  addPart(g, rbox(W - 2.2, 0.2, 0.36, 0.06, rSegs), steel, 0, 1.12, 7.1);
  for (const sx of [-1, 1]) {
    addPart(g, rbox(0.6, 0.85, 0.12, 0.05, rSegs), tail, sx * 2.35, 2.85, 7.1, { castShadow: false });
    addPart(g, new THREE.CylinderGeometry(0.14, 0.16, 0.25, 12), chrome, sx * 1.9, 1.05, 7.18, { rx: Math.PI / 2 });
  }
  addPart(g, new THREE.BoxGeometry(1.5, 0.38, 0.04), plate, 0, 2.15, 7.12);
  addPart(g, new THREE.BoxGeometry(0.8, 0.04, 0.04), tail, 0, 5.45, 6.38, { castShadow: false });
  for (const sx of [-1, 1]) {
    addPart(g, rbox(0.11, 0.09, 6.5, 0.03, rSegs), steel, sx * (gw / 2 - 0.32), 5.68, 2.75);
  }

  buildWheelSet(g, mats, [axF, axR], W / 2, R, segs);
  return g;
}

/**
 * Builds a generic luxury Pearl-White Sedan (~13.8 ft x 5.6 ft)
 * aligned with front toward -Z and rear toward +Z.
 */
export function buildLuxurySedan(mats: AssetMaterialBank, quality: QualityProfile): THREE.Group {
  const g = new THREE.Group();
  g.name = 'vehicle-luxury-sedan';

  const W = 5.55;
  const R = 0.98;
  const axF = 4.35;
  const axR = -3.85;
  const segs = quality.curveSegments;
  const rSegs = quality.roundedSegments;

  const paint = mats.get('car-paint-pearl');
  const glass = mats.get('car-glass');
  const black = mats.get('car-black-trim');
  const chrome = mats.get('car-chrome');
  const head = mats.get('car-headlight');
  const tail = mats.get('car-taillight');
  const plate = mats.get('plate-white');

  const Ra = R + 0.22;
  const a0 = 0.14;
  const ax = Ra * Math.cos(a0);
  const ay = R - Ra * Math.sin(a0);

  // Sleek sedan lower body
  const body = new THREE.Shape();
  body.moveTo(-6.7, 0.96);
  body.lineTo(axR - ax - 0.16, 0.85);
  body.lineTo(axR - ax, ay);
  body.absarc(axR, R, Ra, Math.PI + a0, -a0, true);
  body.lineTo(axR + ax + 0.1, 0.72);
  body.lineTo(axF - ax - 0.1, 0.72);
  body.lineTo(axF - ax, ay);
  body.absarc(axF, R, Ra, Math.PI + a0, -a0, true);
  body.lineTo(6.55, 0.92);
  body.lineTo(6.85, 1.32);
  body.lineTo(6.9, 2.38);
  body.quadraticCurveTo(6.82, 2.82, 6.35, 2.94);
  body.lineTo(2.4, 3.26);
  body.lineTo(-4.85, 3.3);
  body.lineTo(-6.55, 3.16);
  body.quadraticCurveTo(-6.82, 3.05, -6.82, 2.75);
  body.lineTo(-6.8, 1.28);
  body.closePath();
  addPart(g, extrudeSideProfile(body, W - 0.14, 0.07, segs), paint);

  // Fastback sedan glasshouse & roof
  const gw = W - 0.56;
  const gh = new THREE.Shape(pts2([[2.35, 3.24], [0.45, 4.72], [-3.35, 4.72], [-5.2, 3.28]]));
  addPart(g, extrudeSideProfile(gh, gw, 0.05, segs), glass);

  const roof = new THREE.Shape(pts2([[0.55, 4.68], [-3.4, 4.68], [-3.5, 4.86], [0.42, 4.86]]));
  addPart(g, extrudeSideProfile(roof, gw - 0.1, 0.04, segs), paint);

  // Side window frames (A/B/C pillars)
  const frame = new THREE.Shape(pts2([[2.4, 3.22], [0.48, 4.76], [-3.38, 4.76], [-5.25, 3.25]]));
  const addWin = (list: [number, number][]) => frame.holes.push(new THREE.Path(pts2(list)));
  addWin([[1.85, 3.38], [0.38, 4.55], [-1.35, 4.55], [-1.35, 3.38]]);
  addWin([[-1.72, 3.38], [-1.72, 4.55], [-3.22, 4.55], [-4.65, 3.38]]);
  const frameGeo = extrudeSideProfile(frame, 0.05, 0, segs);

  for (const sx of [-1, 1]) {
    addPart(g, frameGeo, paint, sx * (gw / 2 + 0.08));
    addPart(g, new THREE.BoxGeometry(0.03, 0.07, 7.4), chrome, sx * (gw / 2 + 0.11), 3.32, 1.35);
    for (const u of [0.3, -2.4]) {
      addPart(g, rbox(0.06, 0.08, 0.44, 0.03, rSegs), chrome, sx * (W / 2 + 0.03), 2.88, -u);
    }
    addPart(g, rbox(0.32, 0.3, 0.52, 0.1, rSegs), paint, sx * (W / 2 + 0.3), 3.52, -1.9);
    addPart(g, new THREE.BoxGeometry(0.28, 0.08, 0.15), black, sx * (W / 2 + 0.1), 3.42, -2.05);
  }

  // Front & rear bumpers, grille, LED lamps, exhaust
  addPart(g, rbox(W - 0.25, 0.52, 0.42, 0.09, rSegs), black, 0, 1.2, -6.78);
  addPart(g, new THREE.BoxGeometry(3.1, 0.82, 0.12), black, 0, 2.15, -6.92);
  for (const v of [1.92, 2.15, 2.38]) {
    addPart(g, new THREE.BoxGeometry(2.9, 0.05, 0.04), chrome, 0, v, -6.98);
  }
  for (const sx of [-1, 1]) {
    addPart(g, rbox(0.95, 0.36, 0.12, 0.04, rSegs), black, sx * 2.1, 2.48, -6.88);
    addPart(g, new THREE.BoxGeometry(0.86, 0.06, 0.04), head, sx * 2.1, 2.6, -6.95, { castShadow: false });
    addPart(g, rbox(0.95, 0.38, 0.1, 0.04, rSegs), tail, sx * 2.05, 2.7, 6.84, { castShadow: false });
    addPart(g, new THREE.CylinderGeometry(0.12, 0.14, 0.22, 12), chrome, sx * 1.85, 0.96, 6.88, { rx: Math.PI / 2 });
  }
  addPart(g, rbox(W - 0.25, 0.52, 0.42, 0.09, rSegs), black, 0, 1.2, 6.76);
  addPart(g, new THREE.BoxGeometry(1.45, 0.35, 0.04), plate, 0, 1.38, -7.0);
  addPart(g, new THREE.BoxGeometry(1.45, 0.35, 0.04), plate, 0, 2.1, 6.86);

  buildWheelSet(g, mats, [axF, axR], W / 2, R, segs);
  return g;
}
