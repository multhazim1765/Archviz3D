import { describe, expect, it } from 'vitest';
import { AURELIA_CONFIG } from '../../src/config/aureliaConfig';
import {
  buildCollisionBoxes,
  getSupportElevation,
  resolvePlayerMovement,
} from '../../src/engine/collision/collisionEngine';
import { MaterialLibrary } from '../../src/engine/materials/materialLibrary';
import { buildWallGroup } from '../../src/engine/geometry/wallBuilder';
import { buildSlabGroup } from '../../src/engine/geometry/slabBuilder';

describe('Geometry builders', () => {
  it('builds physical wall openings and slab cutouts', () => {
    const mats = new MaterialLibrary(AURELIA_CONFIG.materials);
    const gf = AURELIA_CONFIG.levels[0];
    const frontFoyerWall = AURELIA_CONFIG.walls.find((w) => w.id === 'gf-ext-front-foyer')!;
    const foyerOpenings = AURELIA_CONFIG.openings.filter((o) => o.wallId === frontFoyerWall.id);
    const wallGroup = buildWallGroup(frontFoyerWall, foyerOpenings, gf, mats);
    expect(wallGroup.children.length).toBeGreaterThan(2);

    const firstSlab = AURELIA_CONFIG.slabs.find((s) => s.id === 'slab-first')!;
    const slabGroup = buildSlabGroup(firstSlab, mats);
    expect(slabGroup.children.length).toBe(1);
    mats.dispose();
  });
});

describe('Collision and Stair Navigation', () => {
  const colliders = buildCollisionBoxes(AURELIA_CONFIG);

  it('allows walking through open entrance foyer into living room archway', () => {
    // Foyer spawn [20, 1.5, 6] moving left toward Living [15, 1.5, 6]
    const [nx, ny, nz] = resolvePlayerMovement(
      17.0,
      1.5,
      6.0,
      14.5,
      6.0,
      0.8,
      5.5,
      colliders,
      AURELIA_CONFIG.stairs
    );
    expect(nx).toBeCloseTo(14.5, 2);
    expect(ny).toBeCloseTo(1.5, 2);
    expect(nz).toBeCloseTo(6.0, 2);
  });

  it('blocks walking through solid exterior walls', () => {
    // Attempt to walk through rear solid wall at Z=45 (Guest bed at X=3)
    const [, , nz] = resolvePlayerMovement(
      3.0,
      1.5,
      43.8,
      3.0,
      46.0,
      0.8,
      5.5,
      colliders,
      AURELIA_CONFIG.stairs
    );
    expect(nz).toBeLessThan(44.5);
  });

  it('supports climbing GF->FF stair flight and protects against First Floor void', () => {
    const midFlightY = getSupportElevation(17.3, 19.5, 4.3, AURELIA_CONFIG.stairs);
    expect(midFlightY).not.toBeNull();
    expect(midFlightY!).toBeGreaterThan(1.5);
    expect(midFlightY!).toBeLessThan(7.25);

    // Open-to-Below void [0..15, 0..18] on First Floor must return null!
    const voidElev = getSupportElevation(7.5, 9.0, 13.0, AURELIA_CONFIG.stairs);
    expect(voidElev).toBeNull();
  });

  it('supports walking from First Floor onto FF->Roof staircase without blockage', () => {
    const [nx, ny, nz] = resolvePlayerMovement(
      17.0,
      13.0,
      14.3,
      17.0,
      15.5,
      0.8,
      5.5,
      colliders,
      AURELIA_CONFIG.stairs
    );
    expect(nx).toBeCloseTo(17.0, 2);
    expect(nz).toBeCloseTo(15.5, 2);
    expect(ny).toBeGreaterThan(13.0);
  });

  it('supports walking along First Floor gallery (X=23.7) to Rear Passage and Upper Family Lounge', () => {
    const [gx, gy, gz] = resolvePlayerMovement(
      23.7,
      13.0,
      20.0,
      23.7,
      21.5,
      0.8,
      5.5,
      colliders,
      AURELIA_CONFIG.stairs
    );
    expect(gx).toBeCloseTo(23.7, 2);
    expect(gy).toBe(13.0);
    expect(gz).toBeCloseTo(21.5, 2);

    const [fx, fy, fz] = resolvePlayerMovement(
      16.0,
      13.0,
      28.3,
      14.2,
      28.3,
      0.8,
      5.5,
      colliders,
      AURELIA_CONFIG.stairs
    );
    expect(fx).toBeCloseTo(14.2, 2);
    expect(fy).toBe(13.0);
    expect(fz).toBeCloseTo(28.3, 2);
  });

  it('allows walking into Common Bathroom without vanity overlap', () => {
    const [bx, by, bz] = resolvePlayerMovement(
      17.4,
      13.0,
      36.2,
      17.4,
      38.4,
      0.65,
      5.5,
      colliders,
      AURELIA_CONFIG.stairs
    );
    expect(bx).toBeCloseTo(17.4, 2);
    expect(by).toBe(13.0);
    expect(bz).toBeCloseTo(38.4, 2);
  });

  it('allows walking through furniture spaces when furniture is hidden', () => {
    const noFurnColliders = buildCollisionBoxes(AURELIA_CONFIG, false);
    // Coffee table in Double-Height Living is at [7.8, 1.5, 9.5]
    const [fx, , fz] = resolvePlayerMovement(
      7.8,
      1.5,
      6.8,
      7.8,
      9.5,
      0.65,
      5.5,
      noFurnColliders,
      AURELIA_CONFIG.stairs
    );
    expect(fx).toBeCloseTo(7.8, 2);
    expect(fz).toBeCloseTo(9.5, 2);
  });

  it('allows walking from Rear Passage into Bedroom 4 and keeps Master Bath wall solid', () => {
    const [b4x, b4y, b4z] = resolvePlayerMovement(
      23.8,
      13.0,
      32.4,
      26.2,
      32.4,
      0.65,
      5.5,
      colliders,
      AURELIA_CONFIG.stairs
    );
    expect(b4x).toBeCloseTo(26.2, 2);
    expect(b4y).toBe(13.0);
    expect(b4z).toBeCloseTo(32.4, 2);

    // Master Bath <-> Bedroom 4 wall at Z=30 must block movement
    const [, , mbz] = resolvePlayerMovement(
      30.0,
      13.0,
      31.5,
      30.0,
      28.5,
      0.65,
      5.5,
      colliders,
      AURELIA_CONFIG.stairs
    );
    expect(mbz).toBeGreaterThan(30.2);
  });

  it('supports Roof Terrace walkable elevation', () => {
    const roofElev = getSupportElevation(7.5, 9.0, 23.5, AURELIA_CONFIG.stairs);
    expect(roofElev).toBe(23.5);
  });
});
