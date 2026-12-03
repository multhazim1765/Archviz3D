import * as THREE from 'three';
import { MaterialLibrary } from '../materials/materialLibrary';

function addBox(
  group: THREE.Group,
  w: number,
  h: number,
  d: number,
  x: number,
  y: number,
  z: number,
  mat: THREE.Material,
  castShadow = true,
  receiveShadow = true
) {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
  mesh.position.set(x, y, z);
  mesh.castShadow = castShadow;
  mesh.receiveShadow = receiveShadow;
  group.add(mesh);
  return mesh;
}

export function buildFacadeDetailsGroup(materials: MaterialLibrary): {
  groundFacade: THREE.Group;
  firstFacade: THREE.Group;
  roofFacade: THREE.Group;
} {
  const whiteMat = materials.get('warm-white-plaster');
  const charcoalMat = materials.get('charcoal-panel');
  const teakMat = materials.get('teak-wood');
  const metalMat = materials.get('metal-black');
  const glassMat = materials.get('glass-railing');
  const lightMat = materials.get('warm-light');
  const stoneMat = materials.get('stone-cladding');

  // ================= GROUND FLOOR FACADE =================
  const groundFacade = new THREE.Group();
  groundFacade.name = 'facade-ground';

  // Entry Porch & Steps (X=15..25, Z=-6.5..0)
  addBox(groundFacade, 10.5, 0.3, 4.0, 20.0, 1.35, -2.0, stoneMat);
  addBox(groundFacade, 9.0, 0.4, 1.0, 20.0, 1.0, -4.5, stoneMat);
  addBox(groundFacade, 9.0, 0.4, 1.0, 20.0, 0.6, -5.5, stoneMat);
  addBox(groundFacade, 9.0, 0.3, 1.0, 20.0, 0.15, -6.5, stoneMat);

  // Charcoal feature pier between Double-height living and Foyer/Balcony (Ground portion)
  addBox(groundFacade, 1.6, 11.2, 1.1, 15.0, 7.1, -0.25, charcoalMat);
  // Charcoal right-corner accent pier
  addBox(groundFacade, 1.2, 11.2, 1.1, 39.6, 7.1, -0.25, charcoalMat);

  // Vertical teak wood slats on ground floor right-front (X=36.5..39.0)
  for (let i = 0; i < 6; i++) {
    addBox(groundFacade, 0.18, 10.8, 0.25, 36.8 + i * 0.42, 6.9, -0.45, teakMat);
  }

  // Exterior LED wall sconces (Front, Left, Right, Rear)
  const sconcePositions: [number, number, number][] = [
    [15.0, 7.5, -0.85],
    [25.2, 7.5, -0.45],
    [39.6, 7.5, -0.85],
    [-0.45, 7.5, 22.0],
    [40.45, 7.5, 16.0],
    [15.0, 7.5, 45.45],
    [25.0, 7.5, 45.45],
  ];
  for (const [sx, sy, sz] of sconcePositions) {
    addBox(groundFacade, 0.3, 0.65, 0.25, sx, sy, sz, metalMat);
    addBox(groundFacade, 0.24, 0.14, 0.2, sx, sy + 0.36, sz, lightMat, false, false);
    addBox(groundFacade, 0.24, 0.14, 0.2, sx, sy - 0.36, sz, lightMat, false, false);
  }

  // ================= FIRST FLOOR FACADE =================
  const firstFacade = new THREE.Group();
  firstFacade.name = 'facade-first';

  // Signature White Plaster Wrap-around Balcony Frame (X=14.6..40.4, Z=-0.6..6.0)
  // Bottom overhang soffit
  addBox(firstFacade, 26.0, 0.55, 1.0, 27.5, 12.75, -0.1, whiteMat);
  // Top fascia beam
  addBox(firstFacade, 26.0, 0.8, 6.4, 27.5, 23.4, 2.8, whiteMat);
  // Left & Right frame cheeks
  addBox(firstFacade, 0.7, 10.6, 6.4, 14.9, 18.0, 2.8, whiteMat);
  addBox(firstFacade, 0.7, 10.6, 6.4, 40.1, 18.0, 2.8, whiteMat);

  // Charcoal feature pier continuation (First floor portion)
  addBox(firstFacade, 1.6, 11.0, 1.1, 15.0, 18.2, -0.25, charcoalMat);

  // Vertical teak cladding inside balcony left return (X=15.3..17.8)
  for (let i = 0; i < 6; i++) {
    addBox(firstFacade, 0.16, 9.8, 0.22, 15.5 + i * 0.4, 18.0, 5.55, teakMat);
  }

  // Front Balcony Toughened Glass Railing (Y=13.0..16.5)
  addBox(firstFacade, 24.4, 3.4, 0.08, 27.5, 14.7, 0.15, glassMat, false, false);
  addBox(firstFacade, 24.5, 0.12, 0.16, 27.5, 16.45, 0.15, metalMat);
  // Railing posts
  for (let px = 15.5; px <= 39.5; px += 4.0) {
    addBox(firstFacade, 0.1, 3.45, 0.12, px, 14.72, 0.15, metalMat);
  }

  // Glass Railing overlooking Double-Height Living Void (Z=18.0, X=0.5..14.8)
  addBox(firstFacade, 14.2, 3.4, 0.08, 7.6, 14.7, 18.0, glassMat, false, false);
  addBox(firstFacade, 14.3, 0.12, 0.16, 7.6, 16.45, 18.0, teakMat);

  // ================= ROOF FACADE & PERGOLA =================
  const roofFacade = new THREE.Group();
  roofFacade.name = 'facade-roof';

  // Charcoal Metal Coping on Roof Parapets (Y=27.05)
  addBox(roofFacade, 40.9, 0.18, 0.9, 20.0, 27.08, 0.0, metalMat);
  addBox(roofFacade, 40.9, 0.18, 0.9, 20.0, 27.08, 45.0, metalMat);
  addBox(roofFacade, 0.9, 0.18, 45.0, 0.0, 27.08, 22.5, metalMat);
  addBox(roofFacade, 0.9, 0.18, 45.0, 40.0, 27.08, 22.5, metalMat);

  // Modern Rooftop Pergola (X=25.5..39.5, Z=0.8..14.5, Y=23.5..31.5)
  const postCoords: [number, number][] = [
    [25.8, 1.2],
    [39.2, 1.2],
    [25.8, 14.0],
    [39.2, 14.0],
  ];
  for (const [px, pz] of postCoords) {
    addBox(roofFacade, 0.45, 8.0, 0.45, px, 27.5, pz, metalMat);
  }
  // Perimeter beams
  addBox(roofFacade, 14.0, 0.5, 0.45, 32.5, 31.4, 1.2, metalMat);
  addBox(roofFacade, 14.0, 0.5, 0.45, 32.5, 31.4, 14.0, metalMat);
  addBox(roofFacade, 0.45, 0.5, 13.4, 25.8, 31.4, 7.6, metalMat);
  addBox(roofFacade, 0.45, 0.5, 13.4, 39.2, 31.4, 7.6, metalMat);

  // Teak pergola louvers
  for (let lz = 2.0; lz <= 13.2; lz += 1.1) {
    addBox(roofFacade, 13.0, 0.32, 0.22, 32.5, 31.5, lz, teakMat);
  }

  return { groundFacade, firstFacade, roofFacade };
}
