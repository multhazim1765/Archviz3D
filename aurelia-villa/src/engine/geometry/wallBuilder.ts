import * as THREE from 'three';
import { LevelConfig, OpeningConfig, WallConfig } from '../../types/house';
import { MaterialLibrary } from '../materials/materialLibrary';
import { AssetMaterialBank } from '../assets/materials/MaterialFactory';
import { buildCurtainPair } from '../assets/furniture/LivingBedroomBuilders';

function addBoxMesh(
  group: THREE.Group,
  w: number,
  h: number,
  d: number,
  x: number,
  y: number,
  z: number,
  material: THREE.Material,
  castShadow = true,
  receiveShadow = true
) {
  if (w <= 0.005 || h <= 0.005 || d <= 0.005) return;
  const geo = new THREE.BoxGeometry(w, h, d);
  const mesh = new THREE.Mesh(geo, material);
  mesh.position.set(x, y, z);
  mesh.castShadow = castShadow;
  mesh.receiveShadow = receiveShadow;
  group.add(mesh);
}

/**
 * Builds a single wall segment with physical rectangular cutouts for doors,
 * windows, ventilation, and archways, plus frames, mullions, glass, and door leaves.
 */
export function buildWallGroup(
  wall: WallConfig,
  openings: OpeningConfig[],
  level: LevelConfig,
  materials: MaterialLibrary,
  assetMats?: AssetMaterialBank
): THREE.Group {
  const group = new THREE.Group();
  group.name = `wall-${wall.id}`;

  const dx = wall.end[0] - wall.start[0];
  const dz = wall.end[1] - wall.start[1];
  const length = Math.hypot(dx, dz);
  if (length < 0.01) return group;

  const angle = Math.atan2(dz, dx);
  group.position.set(wall.start[0], wall.baseElevation ?? level.elevation, wall.start[1]);
  group.rotation.y = -angle;

  const mat = materials.get(wall.isExterior ? wall.exteriorMaterial : wall.interiorMaterial);
  const sorted = [...openings].sort((a, b) => a.offset - b.offset);

  let cursor = 0;
  for (const op of sorted) {
    // Solid wall before opening
    if (op.offset > cursor + 0.01) {
      const segW = op.offset - cursor;
      addBoxMesh(group, segW, wall.height, wall.thickness, cursor + segW / 2, wall.height / 2, 0, mat);
    }

    // Sill below opening
    if (op.sillHeight > 0.01) {
      addBoxMesh(group, op.width, op.sillHeight, wall.thickness, op.offset + op.width / 2, op.sillHeight / 2, 0, mat);
    }

    // Lintel above opening
    const topY = op.sillHeight + op.height;
    if (wall.height > topY + 0.01) {
      const lintelH = wall.height - topY;
      addBoxMesh(group, op.width, lintelH, wall.thickness, op.offset + op.width / 2, topY + lintelH / 2, 0, mat);
    }

    // Opening frame, glazing, or door leaf
    buildOpeningDetail(group, op, wall.thickness, materials);

    // Wavy sheer drapery curtains on exterior bedroom/living windows
    if (assetMats && wall.isExterior && op.type === 'window' && op.width >= 4.5 && op.sillHeight < 4.0) {
      const curtains = buildCurtainPair(op.width, Math.min(op.height + 0.5, wall.height - op.sillHeight), assetMats);
      const interiorOffset = wall.thickness / 2 + 0.22;
      curtains.position.set(op.offset + op.width / 2, op.sillHeight + op.height / 2, interiorOffset);
      group.add(curtains);
    }

    cursor = Math.max(cursor, op.offset + op.width);
  }

  // Remaining solid wall after last opening
  if (length > cursor + 0.01) {
    const segW = length - cursor;
    addBoxMesh(group, segW, wall.height, wall.thickness, cursor + segW / 2, wall.height / 2, 0, mat);
  }

  return group;
}

function buildOpeningDetail(
  wallGroup: THREE.Group,
  op: OpeningConfig,
  wallThickness: number,
  materials: MaterialLibrary
) {
  const cx = op.offset + op.width / 2;
  const cy = op.sillHeight + op.height / 2;
  const frameMat = materials.get(op.frameMaterial ?? 'metal-black');
  const glassMat = materials.get(op.panelMaterial ?? 'glass-arch');
  const doorMat = materials.get(op.panelMaterial ?? 'teak-wood');
  const frameT = 0.14;
  const frameD = wallThickness + 0.06;

  if (op.type === 'archway') {
    return; // Open passage
  }

  // Outer perimeter frame (left, right, top)
  addBoxMesh(wallGroup, frameT, op.height, frameD, op.offset + frameT / 2, cy, 0, frameMat);
  addBoxMesh(wallGroup, frameT, op.height, frameD, op.offset + op.width - frameT / 2, cy, 0, frameMat);
  addBoxMesh(wallGroup, op.width, frameT, frameD, cx, op.sillHeight + op.height - frameT / 2, 0, frameMat);

  if (op.type === 'window' || op.type === 'ventilation' || op.type === 'sliding-door') {
    // Bottom frame sill
    addBoxMesh(wallGroup, op.width, frameT, frameD, cx, op.sillHeight + frameT / 2, 0, frameMat);

    // Glass pane
    addBoxMesh(wallGroup, op.width - frameT * 2, op.height - frameT * 2, 0.08, cx, cy, 0, glassMat, false, false);

    // Vertical mullions for wide windows / curtain walls
    const mullionCount = Math.max(1, Math.floor(op.width / 3.5));
    for (let i = 1; i < mullionCount; i++) {
      const mx = op.offset + (op.width * i) / mullionCount;
      addBoxMesh(wallGroup, 0.1, op.height - frameT * 2, 0.16, mx, cy, 0, frameMat);
    }

    // Horizontal transom for tall windows
    if (op.height > 7.5) {
      const transomCount = Math.floor(op.height / 5.5);
      for (let t = 1; t <= transomCount; t++) {
        const ty = op.sillHeight + (op.height * t) / (transomCount + 1);
        addBoxMesh(wallGroup, op.width - frameT * 2, 0.12, 0.16, cx, ty, 0, frameMat);
      }
    }
  } else if (op.type === 'door' || op.type === 'double-door') {
    // Slightly ajar door leaf so doorway is clearly readable and inviting
    const isDouble = op.type === 'double-door';
    const leafW = isDouble ? (op.width - frameT * 2) / 2 : op.width - frameT * 2;
    const leafH = op.height - frameT;
    const leafD = 0.16;
    const handleMat = materials.get('metal-brushed');

    if (isDouble) {
      // Left leaf slightly open
      const leftPivot = new THREE.Group();
      leftPivot.position.set(op.offset + frameT, op.sillHeight, 0);
      leftPivot.rotation.y = 0.35;
      addBoxMesh(leftPivot, leafW, leafH, leafD, leafW / 2, leafH / 2, 0, doorMat);
      addBoxMesh(leftPivot, 0.08, 1.2, 0.24, leafW - 0.25, 3.3, 0, handleMat);
      wallGroup.add(leftPivot);

      // Right leaf slightly open
      const rightPivot = new THREE.Group();
      rightPivot.position.set(op.offset + op.width - frameT, op.sillHeight, 0);
      rightPivot.rotation.y = -0.35;
      addBoxMesh(rightPivot, leafW, leafH, leafD, -leafW / 2, leafH / 2, 0, doorMat);
      addBoxMesh(rightPivot, 0.08, 1.2, 0.24, -leafW + 0.25, 3.3, 0, handleMat);
      wallGroup.add(rightPivot);
    } else {
      // Single interior/exterior door ajar
      const pivot = new THREE.Group();
      pivot.position.set(op.offset + frameT, op.sillHeight, 0);
      pivot.rotation.y = 0.55;
      addBoxMesh(pivot, leafW, leafH, leafD, leafW / 2, leafH / 2, 0, doorMat);
      addBoxMesh(pivot, 0.08, 0.45, 0.24, leafW - 0.25, 3.3, 0, handleMat);
      wallGroup.add(pivot);
    }
  }
}
