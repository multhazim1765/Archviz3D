import * as THREE from 'three';
import { StaircaseConfig } from '../../types/house';
import { MaterialLibrary } from '../materials/materialLibrary';

/**
 * Builds physical dog-legged staircase geometry:
 * individual risers & treads, mid-landings, side stringers, and glass/teak balustrades.
 */
export function buildStaircaseGroup(stair: StaircaseConfig, materials: MaterialLibrary): THREE.Group {
  const group = new THREE.Group();
  group.name = `stair-${stair.id}`;

  const treadMat = materials.get('oak-wood');
  const riserMat = materials.get('warm-white-plaster');
  const glassMat = materials.get('glass-railing');
  const railMat = materials.get('teak-wood');
  const postMat = materials.get('metal-black');

  for (const flight of stair.flights) {
    const rise = (flight.topY - flight.bottomY) / flight.risers;
    const signZ = flight.direction === 'posZ' ? 1 : -1;
    const centerX = (flight.startX + flight.endX) / 2;

    for (let i = 0; i < flight.risers; i++) {
      const stepBottomY = flight.bottomY + i * rise;
      const stepZ = flight.startZ + signZ * (i + 0.5) * flight.treadDepth;

      // Riser/step block
      const blockGeo = new THREE.BoxGeometry(flight.width, rise, flight.treadDepth);
      const block = new THREE.Mesh(blockGeo, riserMat);
      block.position.set(centerX, stepBottomY + rise / 2, stepZ);
      block.castShadow = true;
      block.receiveShadow = true;
      group.add(block);

      // Oak tread nosing
      const treadGeo = new THREE.BoxGeometry(flight.width + 0.08, 0.1, flight.treadDepth + 0.08);
      const tread = new THREE.Mesh(treadGeo, treadMat);
      tread.position.set(centerX, stepBottomY + rise + 0.02, stepZ);
      tread.castShadow = true;
      tread.receiveShadow = true;
      group.add(tread);
    }

    // Sloped glass balustrade & teak handrail on inner edge of flight
    const innerX = flight.startX < 20 ? flight.endX : flight.startX;
    const runLen = flight.risers * flight.treadDepth;
    const totalRise = flight.topY - flight.bottomY;
    const slopeLen = Math.hypot(runLen, totalRise);
    const slopeAngle = Math.atan2(totalRise, runLen) * (signZ > 0 ? -1 : 1);

    const midZ = flight.startZ + signZ * (runLen / 2);
    const midY = (flight.bottomY + flight.topY) / 2;

    const glassGeo = new THREE.BoxGeometry(0.06, stair.guardrailHeight * 0.75, slopeLen);
    const glass = new THREE.Mesh(glassGeo, glassMat);
    glass.position.set(innerX, midY + stair.guardrailHeight * 0.45, midZ);
    glass.rotation.x = slopeAngle;
    group.add(glass);

    const handGeo = new THREE.BoxGeometry(0.16, 0.14, slopeLen);
    const hand = new THREE.Mesh(handGeo, railMat);
    hand.position.set(innerX, midY + stair.guardrailHeight * 0.85, midZ);
    hand.rotation.x = slopeAngle;
    hand.castShadow = true;
    group.add(hand);

    // End posts
    for (const endZ of [flight.startZ, flight.startZ + signZ * runLen]) {
      const postY = endZ === flight.startZ ? flight.bottomY : flight.topY;
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.14, stair.guardrailHeight * 0.85, 0.14), postMat);
      post.position.set(innerX, postY + stair.guardrailHeight * 0.425, endZ);
      group.add(post);
    }
  }

  for (const landing of stair.landings) {
    const [lx, lz, lw, ld] = landing.zone;
    const mesh = new THREE.Mesh(
      new THREE.BoxGeometry(lw, landing.thickness, ld),
      materials.get('marble-floor')
    );
    mesh.position.set(lx + lw / 2, landing.elevation - landing.thickness / 2, lz + ld / 2);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    group.add(mesh);
  }

  return group;
}
