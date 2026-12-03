import * as THREE from 'three';
import { MaterialLibrary } from '../materials/materialLibrary';
import { AssetMaterialBank } from '../assets/materials/MaterialFactory';
import { QualityProfile } from '../assets/quality/QualityManager';
import { buildLuxurySedan, buildLuxurySUV } from '../assets/vehicles/VehicleBuilder';
import { addPart, rbox } from '../assets/geometry/geometryHelpers';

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

function createEntranceNameboard(assetMats: AssetMaterialBank): THREE.Group {
  const board = new THREE.Group();
  board.name = 'entrance-nameboard';

  // Brass outer frame & dark backing
  addPart(board, rbox(5.0, 1.7, 0.14, 0.04, 2), assetMats.get('brass'), 0, 0, 0);
  addPart(board, rbox(4.76, 1.46, 0.16, 0.03, 2), assetMats.get('metal-black'), 0, 0, 0.01);

  if (typeof document !== 'undefined') {
    const canvas = document.createElement('canvas');
    canvas.width = 768;
    canvas.height = 256;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      ctx.fillStyle = '#14181f';
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      ctx.strokeStyle = '#c9a24d';
      ctx.lineWidth = 6;
      ctx.strokeRect(14, 14, canvas.width - 28, canvas.height - 28);

      ctx.fillStyle = '#f2b84b';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.font = 'bold 48px Inter, Segoe UI, Arial, sans-serif';
      ctx.fillText('VMAKITEC-Aurelia(Villa)', canvas.width / 2, 108);

      ctx.fillStyle = '#cbd5e1';
      ctx.font = '600 22px Inter, Segoe UI, Arial, sans-serif';
      ctx.fillText('VMK-VILLA-001 · MODERN LUXURY DUPLEX', canvas.width / 2, 178);

      const tex = new THREE.CanvasTexture(canvas);
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.anisotropy = 4;
      const faceMat = new THREE.MeshStandardMaterial({
        map: tex,
        roughness: 0.3,
        metalness: 0.25,
      });
      addPart(board, new THREE.PlaneGeometry(4.64, 1.38), faceMat, 0, 0, 0.095, { castShadow: false });
    }
  }

  return board;
}

function createLayeredTree(
  x: number,
  z: number,
  height: number,
  assetMats: AssetMaterialBank,
  clusters: number
): THREE.Group {
  const tree = new THREE.Group();
  tree.position.set(x, 0, z);

  const bark = assetMats.get('bark');
  const fMats = [assetMats.get('foliage-dark'), assetMats.get('foliage-mid'), assetMats.get('foliage-light')];

  addPart(tree, new THREE.CylinderGeometry(0.26, 0.44, height * 0.46, 10), bark, 0, height * 0.23, 0);
  for (let i = 0; i < clusters; i++) {
    const ang = (i / clusters) * Math.PI * 2;
    const rad = i === 0 ? 0 : height * 0.14;
    const fy = height * (0.62 + (i % 3) * 0.11);
    const fr = height * (i === 0 ? 0.28 : 0.21);
    if (i > 0) {
      addPart(
        tree,
        new THREE.CylinderGeometry(0.08, 0.14, height * 0.25, 6),
        bark,
        Math.cos(ang) * rad * 0.5,
        height * 0.48,
        Math.sin(ang) * rad * 0.5,
        { rx: Math.sin(ang) * 0.45, rz: -Math.cos(ang) * 0.45 }
      );
    }
    addPart(tree, new THREE.DodecahedronGeometry(fr, 1), fMats[i % fMats.length], Math.cos(ang) * rad, fy, Math.sin(ang) * rad);
  }
  return tree;
}

/**
 * Builds the 50x70 ft plot, setbacks, boundary walls, gates, driveway,
 * detailed Luxury SUV + Sedan in parallel parking, gardens, layered trees, and East road.
 */
export function buildLandscapeGroup(
  materials: MaterialLibrary,
  assetMats: AssetMaterialBank,
  quality: QualityProfile
): THREE.Group {
  const group = new THREE.Group();
  group.name = 'landscape';

  const grassMat = materials.get('grass-lawn');
  const paverMat = materials.get('driveway-paver');
  const asphaltMat = materials.get('asphalt-road');
  const stoneMat = materials.get('stone-cladding');
  const whiteMat = materials.get('warm-white-plaster');
  const metalMat = materials.get('metal-black');
  const teakMat = materials.get('teak-wood');
  const lightMat = materials.get('warm-light');

  // Plot ground base (50 x 70: X=-5..45, Z=-15..55)
  addBox(group, 50, 0.2, 70, 20, -0.1, 20, grassMat, false, true);

  // East Road (Z=-45..-17, X=-15..55) & Footpath (Z=-17..-15)
  addBox(group, 70, 0.16, 28, 20, -0.18, -31, asphaltMat, false, true);
  addBox(group, 70, 0.22, 2.2, 20, -0.05, -16.1, stoneMat, false, true);

  // Front Driveway (X=23..44, Z=-15..0)
  addBox(group, 21, 0.12, 15, 33.5, 0.04, -7.5, paverMat, false, true);

  // Pedestrian Stepping Stones (X=17..22.5, Z=-15..-6.5)
  for (let sz = -14.0; sz <= -7.5; sz += 2.1) {
    addBox(group, 4.5, 0.12, 1.3, 19.75, 0.06, sz, stoneMat, false, true);
  }

  // Rear Garden Timber Deck (X=25..39, Z=46..54) + Garden Bench
  addBox(group, 14, 0.25, 8, 32, 0.125, 50, teakMat, true, true);
  addPart(group, rbox(5.2, 0.18, 1.8, 0.04, 2), assetMats.get('wood-teak'), 32, 1.6, 51.5);
  addPart(group, rbox(5.2, 1.4, 0.16, 0.04, 2), assetMats.get('wood-teak'), 32, 2.35, 52.3);
  addPart(group, new THREE.BoxGeometry(0.18, 1.5, 1.6), assetMats.get('metal-black'), 29.7, 0.8, 51.5);
  addPart(group, new THREE.BoxGeometry(0.18, 1.5, 1.6), assetMats.get('metal-black'), 34.3, 0.8, 51.5);

  // Boundary Walls (height 5.5 ft)
  addBox(group, 50.6, 5.5, 0.6, 20, 2.75, 55.0, whiteMat);
  addBox(group, 0.6, 5.5, 70.6, -5.0, 2.75, 20.0, whiteMat);
  addBox(group, 0.6, 5.5, 70.6, 45.0, 2.75, 20.0, whiteMat);

  // Front boundary wall segments (Z=-15)
  addBox(group, 22.0, 5.2, 0.6, 6.0, 2.6, -15.0, stoneMat);
  addBox(group, 2.0, 5.5, 0.7, 23.0, 2.75, -15.0, stoneMat);
  addBox(group, 6.0, 5.2, 0.6, 42.0, 2.6, -15.0, stoneMat);

  for (const lx of [1.0, 10.0, 42.0]) {
    addBox(group, 0.35, 0.6, 0.2, lx, 3.5, -15.35, metalMat);
    addBox(group, 0.25, 0.2, 0.15, lx, 3.5, -15.42, lightMat, false, false);
  }

  // Entrance Nameboard on front boundary wall next to pedestrian gate
  const nameboard = createEntranceNameboard(assetMats);
  nameboard.position.set(13.6, 3.35, -15.32);
  nameboard.rotation.y = Math.PI; // Face East toward the road (-Z)
  group.add(nameboard);

  // Slatted Metal Gates
  for (let gx = 24.4; gx <= 38.6; gx += 0.7) {
    addBox(group, 0.14, 4.6, 0.14, gx, 2.4, -15.0, metalMat);
  }
  addBox(group, 15.0, 0.2, 0.22, 31.5, 4.7, -15.0, metalMat);
  addBox(group, 15.0, 0.2, 0.22, 31.5, 0.3, -15.0, metalMat);
  for (let px = 17.3; px <= 21.7; px += 0.55) {
    addBox(group, 0.12, 4.6, 0.12, px, 2.4, -15.0, metalMat);
  }

  // Detailed Luxury Graphite SUV & Pearl-White Sedan in Front-Right Driveway
  const suv = buildLuxurySUV(assetMats, quality);
  suv.position.set(32.5, 0.1, -11.2);
  suv.rotation.y = Math.PI / 2;
  group.add(suv);

  const sedan = buildLuxurySedan(assetMats, quality);
  sedan.position.set(32.5, 0.1, -4.8);
  sedan.rotation.y = Math.PI / 2;
  group.add(sedan);

  // Layered Multi-Branch Trees
  const treeCoords: [number, number, number][] = [
    [-1.5, -11.0, 11.0],
    [8.0, -11.5, 9.5],
    [-2.0, 51.0, 12.0],
    [12.0, 51.5, 10.5],
    [42.2, 51.0, 11.0],
  ];
  for (const [tx, tz, th] of treeCoords) {
    group.add(createLayeredTree(tx, tz, th, assetMats, quality.foliageClusters));
  }

  // Front planter shrubs (layered foliage clusters)
  const fMats = [assetMats.get('foliage-dark'), assetMats.get('foliage-mid'), assetMats.get('foliage-light')];
  for (let sx = -3.0; sx <= 15.0; sx += 2.2) {
    const idx = Math.abs(Math.round(sx));
    addPart(group, new THREE.DodecahedronGeometry(0.95, 1), fMats[idx % fMats.length], sx, 0.72, -13.6);
    addPart(group, new THREE.DodecahedronGeometry(0.65, 1), fMats[(idx + 1) % fMats.length], sx + 0.35, 1.0, -13.4);
  }

  return group;
}
