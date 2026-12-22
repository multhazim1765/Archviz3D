import React, { useEffect, useMemo } from 'react';
import * as THREE from 'three';
import { TicketCounterMaterialBank } from './ticketCounterMaterials';
import { getQueueBarrierPaths, QUEUE_CONFIG, QueuePoint2D } from './queueConfig';

interface TicketCounterModelProps {
  viewMode: 'exterior' | 'dollhouse' | 'plan' | 'walkthrough' | 'tour';
  dollhouseCutY: number;
  showFurniture: boolean;
  onFloorDoubleClick?: (x: number, y: number, z: number) => void;
  measureMode?: boolean;
  onMeasurePick?: (point: THREE.Vector3) => void;
}

/**
 * Single authoritative editable architectural configuration (meters).
 * 1 Three.js world unit = 1.00 m.
 * Both 3D geometry AND 360° measurement annotations read directly from this object.
 *
 * Directional Roof Projections:
 * - sideRoofOverhangX:  0.00 m beyond the 0.60 m side wall projections (flush at X = ±1.85 m)
 * - frontRoofProjZ:     0.90 m EXACT symmetrical horizontal extension (Z = -1.25 .. -2.15 m)
 * - rearRoofProjZ:      0.90 m EXACT symmetrical horizontal extension (Z = +1.25 .. +2.15 m)
 *   Total roof length = 2.50 + 1.80 = 4.30 m (centered at Z = 0.00 m)
 */
export const TICKET_COUNTER_DIMS = {
  internalWidth: 2.1,
  internalDepth: 2.1,
  extWidth: 2.5, // 2.10 + 2 × 0.20 wall thickness
  extDepth: 2.5, // 2.10 + 2 × 0.20 wall thickness
  wallThickness: 0.2,
  wallProjection: 0.6, // 0.60 m (600 mm) left & right wall projections -> X = ±1.85 m (3.70 m span)
  sideRoofOverhangX: 0.0, // flush with 0.60 m side wall projections (NO 0.90 m side projection!)
  frontRoofProjZ: 0.9, // EXACT 0.90 m (900 mm) symmetrical front roof projection (Z = -2.15 m)
  rearRoofProjZ: 0.9, // EXACT 0.90 m (900 mm) symmetrical rear roof projection (Z = +2.15 m)
  plinthHeight: 0.3, // 2 × 0.15 m staff entrance steps -> FFL = 0.30 m world
  eaveAboveFFL: 1.0, // outer roof edge = 1.00 m above FFL (1.30 m world)
  ridgeAboveFFL: 3.0, // ridge = 3.00 m above FFL (3.30 m world) -> 2.00 m vertical rise
  roofThickness: 0.09, // 0.09 m (90 mm) continuous smooth concrete gable roof
  interiorCeilingAboveFFL: 2.18, // flat internal collar ceiling (clears 1.80 m door & windows)
  windowWidth: 0.68,
  windowSillAboveFFL: 0.85,
  windowCrownAboveFFL: 1.8,
  doorWidth: 0.85,
  doorHeightAboveFFL: 1.8,
  stepRiser: 0.15,
  stepTread: 0.35,
  stepWidth: 1.16,
} as const;

/**
 * Builds an exact CurvePath from straight + arc-sampled polyline points so that
 * straight queue runs remain strictly straight and the 90-degree bend is smooth.
 */
function buildRailTubeGeo(points: QueuePoint2D[], yHeight: number, radius: number): THREE.TubeGeometry {
  const path = new THREE.CurvePath<THREE.Vector3>();
  for (let i = 0; i < points.length - 1; i++) {
    const a = points[i];
    const b = points[i + 1];
    path.add(new THREE.LineCurve3(new THREE.Vector3(a.x, yHeight, a.z), new THREE.Vector3(b.x, yHeight, b.z)));
  }
  const tubularSegs = Math.max(24, (points.length - 1) * 2);
  return new THREE.TubeGeometry(path, tubularSegs, radius, 10, false);
}

export const TicketCounterModel: React.FC<TicketCounterModelProps> = ({
  viewMode,
  dollhouseCutY,
  showFurniture,
  onFloorDoubleClick,
  measureMode = false,
  onMeasurePick,
}) => {
  const mats = useMemo(() => new TicketCounterMaterialBank(), []);

  useEffect(() => {
    return () => mats.dispose();
  }, [mats]);

  // Apply Dollhouse / Plan horizontal clipping
  useEffect(() => {
    if (viewMode === 'dollhouse') {
      mats.setClipElevation(dollhouseCutY);
    } else if (viewMode === 'plan') {
      mats.setClipElevation(1.65);
    } else {
      mats.setClipElevation(null);
    }
  }, [viewMode, dollhouseCutY, mats]);

  // Procedural architectural geometries
  const geos = useMemo(() => {
    const {
      extWidth,
      extDepth,
      wallThickness: wallT,
      wallProjection,
      sideRoofOverhangX,
      frontRoofProjZ,
      rearRoofProjZ,
      plinthHeight,
      eaveAboveFFL,
      ridgeAboveFFL,
      roofThickness: roofT,
      interiorCeilingAboveFFL,
    } = TICKET_COUNTER_DIMS;

    const halfW = extWidth / 2; // 1.25 m (original room outer face)
    const wallOuterX = halfW + wallProjection; // 1.85 m (0.60 m wall projection -> 3.70 m wall span)
    const roofOuterX = wallOuterX + sideRoofOverhangX; // 1.85 m (flush with wall projection on X!)
    const roofFrontZ = -extDepth / 2 - frontRoofProjZ; // -2.15 m (EXACT 0.90 m front projection)
    const roofRearZ = extDepth / 2 + rearRoofProjZ; // +2.15 m (EXACT 0.90 m rear projection)
    const roofZLen = roofRearZ - roofFrontZ; // 4.30 m (D + 1.80 m)
    const roofCenterZ = (roofFrontZ + roofRearZ) / 2; // 0.00 m (symmetrical)
    const eaveWorldY = plinthHeight + eaveAboveFFL; // 1.30 m (1.00 m above FFL)
    const ridgeWorldY = plinthHeight + ridgeAboveFFL; // 3.30 m (3.00 m above FFL, 2.00 m rise)
    const roofSlope = (ridgeWorldY - eaveWorldY) / roofOuterX; // 2.00 / 1.85 = 1.0811 (47.23 deg)
    const wallProjOuterTopY = eaveWorldY + sideRoofOverhangX * roofSlope; // 1.30 m world (flush!)
    const gableSideAboveFFL = eaveAboveFFL + (wallProjection + sideRoofOverhangX) * roofSlope; // 1.6486 m above FFL
    const ceilWorldY = plinthHeight + interiorCeilingAboveFFL; // 2.48 m world (2.18 m above FFL)
    const ceilHalfW = Math.max(0.4, (ridgeWorldY - ceilWorldY) / roofSlope - 0.02); // ~0.74 m

    // 1. Service Gable Wall (Z = -1.25 .. -1.05, 0.20 m thick) strictly matching CAD gable profile
    const serviceShape = new THREE.Shape();
    serviceShape.moveTo(-halfW, 0);
    serviceShape.lineTo(halfW, 0);
    serviceShape.lineTo(halfW, gableSideAboveFFL);
    serviceShape.lineTo(0, ridgeAboveFFL);
    serviceShape.lineTo(-halfW, gableSideAboveFFL);
    serviceShape.closePath();

    for (const cx of [-0.48, 0.48]) {
      const wHalf = 0.34;
      const sill = 0.85;
      const spring = 1.46; // crown = 1.46 + 0.34 = 1.80 m above FFL (sketch height)
      const hole = new THREE.Path();
      hole.moveTo(cx - wHalf, sill);
      hole.lineTo(cx + wHalf, sill);
      hole.lineTo(cx + wHalf, spring);
      hole.absarc(cx, spring, wHalf, 0, Math.PI, false);
      hole.lineTo(cx - wHalf, sill);
      serviceShape.holes.push(hole);
    }
    const serviceWallGeo = new THREE.ExtrudeGeometry(serviceShape, {
      depth: wallT,
      bevelEnabled: false,
      curveSegments: 20,
    });

    // 2. Staff Entrance Gable Wall (Z = +1.05 .. +1.25, 0.20 m thick) strictly matching CAD gable profile
    const staffShape = new THREE.Shape();
    staffShape.moveTo(-halfW, 0);
    staffShape.lineTo(halfW, 0);
    staffShape.lineTo(halfW, gableSideAboveFFL);
    staffShape.lineTo(0, ridgeAboveFFL);
    staffShape.lineTo(-halfW, gableSideAboveFFL);
    staffShape.closePath();

    const dHalf = 0.425;
    const dSpring = 1.66; // arched door crown = 1.80 m above FFL (sketch height)
    const doorHole = new THREE.Path();
    doorHole.moveTo(-dHalf, 0);
    doorHole.lineTo(dHalf, 0);
    doorHole.lineTo(dHalf, dSpring);
    doorHole.quadraticCurveTo(0, 1.8, -dHalf, dSpring);
    doorHole.lineTo(-dHalf, 0);
    staffShape.holes.push(doorHole);

    const staffWallGeo = new THREE.ExtrudeGeometry(staffShape, {
      depth: wallT,
      bevelEnabled: false,
      curveSegments: 16,
    });

    // 3. Flush Arched Teak Window Frame (depth = wallT = 0.20 m, NO exterior projection)
    const frameOuter = new THREE.Shape();
    frameOuter.moveTo(-0.34, 0.85);
    frameOuter.lineTo(0.34, 0.85);
    frameOuter.lineTo(0.34, 1.46);
    frameOuter.absarc(0, 1.46, 0.34, 0, Math.PI, false);
    frameOuter.closePath();
    const frameInner = new THREE.Path();
    frameInner.moveTo(-0.29, 0.9);
    frameInner.lineTo(0.29, 0.9);
    frameInner.lineTo(0.29, 1.46);
    frameInner.absarc(0, 1.46, 0.29, 0, Math.PI, false);
    frameInner.closePath();
    frameOuter.holes.push(frameInner);
    const archFrameGeo = new THREE.ExtrudeGeometry(frameOuter, {
      depth: wallT,
      bevelEnabled: false,
      curveSegments: 20,
    });

    // 4. Inner Glass Pane with Semi-circular Transaction Pass-through Cutout
    const glassShape = new THREE.Shape();
    glassShape.moveTo(-0.29, 0.9);
    glassShape.lineTo(-0.14, 0.9);
    glassShape.absarc(0, 0.9, 0.14, Math.PI, 0, true);
    glassShape.lineTo(0.29, 0.9);
    glassShape.lineTo(0.29, 1.46);
    glassShape.absarc(0, 1.46, 0.29, 0, Math.PI, false);
    glassShape.closePath();
    const glassGeo = new THREE.ExtrudeGeometry(glassShape, {
      depth: 0.02,
      bevelEnabled: false,
      curveSegments: 20,
    });

    // 5. Continuous Sloping Concrete Gable Roof (0.90 m roof projection -> 4.30 m width)
    // Outer roof edge = 1.00 m FFL (1.30 m world), Ridge = 3.00 m FFL (3.30 m world), Rise = 2.00 m
    const roofShellShape = new THREE.Shape();
    roofShellShape.moveTo(-roofOuterX, eaveWorldY);
    roofShellShape.lineTo(0, ridgeWorldY);
    roofShellShape.lineTo(roofOuterX, eaveWorldY);
    roofShellShape.lineTo(roofOuterX, eaveWorldY + roofT);
    roofShellShape.lineTo(0, ridgeWorldY + roofT);
    roofShellShape.lineTo(-roofOuterX, eaveWorldY + roofT);
    roofShellShape.closePath();
    const roofShellGeo = new THREE.ExtrudeGeometry(roofShellShape, {
      depth: roofZLen,
      bevelEnabled: false,
    });
    roofShellGeo.translate(0, 0, roofFrontZ);

    // 6. Flat Internal Collar Ceiling (strictly inside room, above 1.80 m door & windows)
    const flatCeilingGeo = new THREE.BoxGeometry(ceilHalfW * 2, 0.06, extDepth - wallT * 2);

    // 7. Left & Right 0.60 m Side Wall Projections (matching CAD plan 02_Original_CAD_Plan_and_Elevations.webp)
    // Return wing walls extending straight out from X = ±1.25 to X = ±1.85 m, meeting roof underside cleanly
    const leftWingShape = new THREE.Shape();
    leftWingShape.moveTo(-wallOuterX, 0);
    leftWingShape.lineTo(-halfW, 0);
    leftWingShape.lineTo(-halfW, plinthHeight + gableSideAboveFFL);
    leftWingShape.lineTo(-wallOuterX, wallProjOuterTopY);
    leftWingShape.closePath();
    const leftWingGeo = new THREE.ExtrudeGeometry(leftWingShape, { depth: wallT, bevelEnabled: false });

    const rightWingShape = new THREE.Shape();
    rightWingShape.moveTo(halfW, 0);
    rightWingShape.lineTo(wallOuterX, 0);
    rightWingShape.lineTo(wallOuterX, wallProjOuterTopY);
    rightWingShape.lineTo(halfW, plinthHeight + gableSideAboveFFL);
    rightWingShape.closePath();
    const rightWingGeo = new THREE.ExtrudeGeometry(rightWingShape, { depth: wallT, bevelEnabled: false });

    // Outer side closure wall of each 0.60 m wall projection (0.20 m thick, Z = -1.05 .. +1.05)
    const sideOuterWallGeo = new THREE.BoxGeometry(wallT, wallProjOuterTopY, extDepth - wallT * 2);

    // 8. Three Curved Passenger Queue Division Barriers (flat ground Y = 0.00 m)
    const r = QUEUE_CONFIG.railing;
    const queueBarriers = getQueueBarrierPaths().map((b) => ({
      id: b.id,
      topRailGeo: buildRailTubeGeo(b.points, r.height, r.topRailRadius),
      midRailGeo: buildRailTubeGeo(b.points, r.midRailHeight, r.midRailRadius),
      postPoints: b.postPoints,
    }));
    const postGeo = new THREE.CylinderGeometry(r.postRadius, r.postRadius, r.height, 10);
    const basePlateGeo = new THREE.BoxGeometry(r.basePlateSize, r.basePlateHeight, r.basePlateSize);

    return {
      serviceWallGeo,
      staffWallGeo,
      archFrameGeo,
      glassGeo,
      roofShellGeo,
      flatCeilingGeo,
      leftWingGeo,
      rightWingGeo,
      sideOuterWallGeo,
      queueBarriers,
      postGeo,
      basePlateGeo,
      gableSideAboveFFL,
      wallProjOuterTopY,
      ceilWorldY,
      wallOuterX,
      wallT,
      extDepth,
      roofCenterZ,
    };
  }, []);

  // Dispose procedural geometries on unmount
  useEffect(() => {
    return () => {
      geos.serviceWallGeo.dispose();
      geos.staffWallGeo.dispose();
      geos.archFrameGeo.dispose();
      geos.glassGeo.dispose();
      geos.roofShellGeo.dispose();
      geos.flatCeilingGeo.dispose();
      geos.leftWingGeo.dispose();
      geos.rightWingGeo.dispose();
      geos.sideOuterWallGeo.dispose();
      geos.postGeo.dispose();
      geos.basePlateGeo.dispose();
      for (const b of geos.queueBarriers) {
        b.topRailGeo.dispose();
        b.midRailGeo.dispose();
      }
    };
  }, [geos]);

  const hideRoof = viewMode === 'dollhouse' || viewMode === 'plan';

  const handleDblClick = (y: number) => (e: { stopPropagation: () => void; point: THREE.Vector3 }) => {
    if (viewMode !== 'walkthrough' || !onFloorDoubleClick) return;
    e.stopPropagation();
    onFloorDoubleClick(e.point.x, y, e.point.z);
  };

  const queueMat = mats.get(QUEUE_CONFIG.railing.materialId);
  const concreteMat = mats.get('smooth-concrete');
  const railH = QUEUE_CONFIG.railing.height;
  const baseH = QUEUE_CONFIG.railing.basePlateHeight;
  const sideOuterWallCenterX = geos.wallOuterX - geos.wallT / 2; // ±1.75 m

  return (
    <group
      name="temple-ticket-counter-root"
      onClick={(e) => {
        if (!measureMode || !onMeasurePick) return;
        e.stopPropagation();
        onMeasurePick(e.point.clone());
      }}
    >
      {/* Flat Continuous Ground Surface / Courtyard Apron (Y = 0.00 m throughout public queue area) */}
      <mesh
        name="courtyard-ground-plane"
        position={[0, -0.02, 0]}
        receiveShadow
        material={mats.get('courtyard')}
        onDoubleClick={handleDblClick(0)}
      >
        <boxGeometry args={[16, 0.04, 16]} />
      </mesh>

      {/* Dark Grey Plinth (2.50 x 2.50 x 0.30 m) */}
      <mesh position={[0, 0.15, 0]} castShadow receiveShadow material={mats.get('dark-plinth')}>
        <boxGeometry args={[2.52, 0.3, 2.52]} />
      </mesh>

      {/* Interior Neutral Stone Tile Floor (2.10 x 2.10 m at Y = 0.30 m) */}
      <mesh
        position={[0, 0.305, 0]}
        receiveShadow
        material={mats.get('stone-floor')}
        onDoubleClick={handleDblClick(0.3)}
      >
        <boxGeometry args={[2.1, 0.02, 2.1]} />
      </mesh>

      {/* Left & Right 0.60 m (600 mm) Wall Projections (X = ±1.25 .. ±1.85 m, matching CAD plan) */}
      <group name="side-wall-projections">
        {/* Front & rear return wing walls */}
        <mesh
          name="wall-proj-left-front"
          position={[0, 0, -geos.extDepth / 2]}
          geometry={geos.leftWingGeo}
          material={mats.get('ivory-plaster')}
          castShadow
          receiveShadow
        />
        <mesh
          name="wall-proj-left-rear"
          position={[0, 0, geos.extDepth / 2 - geos.wallT]}
          geometry={geos.leftWingGeo}
          material={mats.get('ivory-plaster')}
          castShadow
          receiveShadow
        />
        <mesh
          name="wall-proj-right-front"
          position={[0, 0, -geos.extDepth / 2]}
          geometry={geos.rightWingGeo}
          material={mats.get('ivory-plaster')}
          castShadow
          receiveShadow
        />
        <mesh
          name="wall-proj-right-rear"
          position={[0, 0, geos.extDepth / 2 - geos.wallT]}
          geometry={geos.rightWingGeo}
          material={mats.get('ivory-plaster')}
          castShadow
          receiveShadow
        />
        {/* Outer side walls of left & right 0.60 m projections */}
        <mesh
          name="wall-proj-left-outer"
          position={[-sideOuterWallCenterX, geos.wallProjOuterTopY / 2, 0]}
          geometry={geos.sideOuterWallGeo}
          material={mats.get('ivory-plaster')}
          castShadow
          receiveShadow
        />
        <mesh
          name="wall-proj-right-outer"
          position={[sideOuterWallCenterX, geos.wallProjOuterTopY / 2, 0]}
          geometry={geos.sideOuterWallGeo}
          material={mats.get('ivory-plaster')}
          castShadow
          receiveShadow
        />
      </group>

      {/* Three Curved Passenger Queue Division Barriers (on flat Y = 0.00 m ground) */}
      <group name="passenger-queue-barriers">
        {geos.queueBarriers.map((b) => (
          <group key={b.id} name={b.id}>
            <mesh geometry={b.topRailGeo} material={queueMat} castShadow receiveShadow />
            <mesh geometry={b.midRailGeo} material={queueMat} castShadow receiveShadow />
            {b.postPoints.map((pt, idx) => (
              <group key={`${b.id}-p-${idx}`} position={[pt.x, 0, pt.z]}>
                <mesh
                  geometry={geos.postGeo}
                  position={[0, railH / 2, 0]}
                  material={queueMat}
                  castShadow
                  receiveShadow
                />
                <mesh
                  geometry={geos.basePlateGeo}
                  position={[0, baseH / 2, 0]}
                  material={mats.get('black-metal')}
                  receiveShadow
                />
              </group>
            ))}
          </group>
        ))}
      </group>

      {/* Two Staff Entrance Steps (Rear Side Z = 1.25..1.95, each 0.15 m riser -> 0.30 m total) */}
      <group name="staff-entrance-steps">
        {/* Upper step / landing: Y = 0.00..0.30, Z = 1.25..1.60 */}
        <mesh
          position={[0, 0.15, 1.425]}
          castShadow
          receiveShadow
          material={mats.get('step-stone')}
          onDoubleClick={handleDblClick(0.3)}
        >
          <boxGeometry args={[1.16, 0.3, 0.35]} />
        </mesh>
        {/* Lower step: Y = 0.00..0.15, Z = 1.60..1.95 */}
        <mesh
          position={[0, 0.075, 1.775]}
          castShadow
          receiveShadow
          material={mats.get('step-stone')}
          onDoubleClick={handleDblClick(0.15)}
        >
          <boxGeometry args={[1.16, 0.15, 0.35]} />
        </mesh>
      </group>

      {/* Service Wall (Z = -1.25 .. -1.05, 0.20 m thick) */}
      <mesh
        position={[0, 0.3, -1.25]}
        geometry={geos.serviceWallGeo}
        material={mats.get('ivory-plaster')}
        castShadow
        receiveShadow
      />

      {/* Staff Wall (Z = +1.05 .. +1.25, 0.20 m thick) */}
      <mesh
        position={[0, 0.3, 1.05]}
        geometry={geos.staffWallGeo}
        material={mats.get('ivory-plaster')}
        castShadow
        receiveShadow
      />

      {/* Left & Right Side Masonry Walls (0.20 m thick, flush to roof underside at 1.949 m) */}
      <mesh
        position={[-1.15, 0.3 + geos.gableSideAboveFFL / 2, 0]}
        castShadow
        receiveShadow
        material={mats.get('ivory-plaster')}
      >
        <boxGeometry args={[0.2, geos.gableSideAboveFFL, 2.1]} />
      </mesh>
      <mesh
        position={[1.15, 0.3 + geos.gableSideAboveFFL / 2, 0]}
        castShadow
        receiveShadow
        material={mats.get('ivory-plaster')}
      >
        <boxGeometry args={[0.2, geos.gableSideAboveFFL, 2.1]} />
      </mesh>

      {/* Twin Arched Ticket Windows: Flush Teak Frames & Transaction Glass (NO exterior projecting ledges) */}
      {[-0.48, 0.48].map((wx) => (
        <group key={`win-${wx}`} position={[wx, 0.3, -1.25]}>
          <mesh geometry={geos.archFrameGeo} material={mats.get('teak-wood')} castShadow />
          <mesh position={[0, 0, 0.09]} geometry={geos.glassGeo} material={mats.get('glass-window')} />
        </group>
      ))}

      {/* Staff Doorway Frame + Open Teak Door + Metal Handle (Z = +1.15, height 1.80 m) */}
      <group position={[0, 0.3, 1.15]}>
        <mesh position={[-0.44, 0.87, 0]} castShadow material={mats.get('teak-wood')}>
          <boxGeometry args={[0.06, 1.74, 0.24]} />
        </mesh>
        <mesh position={[0.44, 0.87, 0]} castShadow material={mats.get('teak-wood')}>
          <boxGeometry args={[0.06, 1.74, 0.24]} />
        </mesh>
        <mesh position={[0, 1.76, 0]} castShadow material={mats.get('teak-wood')}>
          <boxGeometry args={[0.94, 0.07, 0.24]} />
        </mesh>

        {/* Ajar inward door leaf (pivoted at X = -0.41) */}
        <group position={[-0.41, 0, 0]} rotation={[0, 1.15, 0]}>
          <mesh position={[0.41, 0.86, 0]} castShadow receiveShadow material={mats.get('teak-wood')}>
            <boxGeometry args={[0.82, 1.72, 0.05]} />
          </mesh>
          <mesh position={[0.72, 0.9, 0.04]} material={mats.get('black-metal')}>
            <boxGeometry args={[0.12, 0.03, 0.05]} />
          </mesh>
          <mesh position={[0.72, 0.9, -0.04]} material={mats.get('black-metal')}>
            <boxGeometry args={[0.12, 0.03, 0.05]} />
          </mesh>
        </group>
      </group>

      {/* Continuous Sloping Concrete Gable Roof (1.00 m eave -> 3.00 m ridge FFL) + Flat Internal Ceiling */}
      {!hideRoof && (
        <group name="ticket-counter-roof">
          <mesh
            name="flat-internal-ceiling"
            position={[0, geos.ceilWorldY + 0.03, 0]}
            geometry={geos.flatCeilingGeo}
            material={concreteMat}
            castShadow
            receiveShadow
          />
          <mesh
            name="roof-sloping-shell"
            geometry={geos.roofShellGeo}
            material={concreteMat}
            castShadow
            receiveShadow
          />
        </group>
      )}

      {/* Interior Furniture & Equipment (preserved internal service counter & workstations) */}
      {showFurniture && (
        <group name="ticket-counter-furniture">
          <mesh position={[0, 0.66, -0.82]} castShadow receiveShadow material={mats.get('teak-wood')}>
            <boxGeometry args={[1.94, 0.72, 0.48]} />
          </mesh>
          <mesh position={[0, 1.04, -0.82]} castShadow receiveShadow material={mats.get('dark-granite')}>
            <boxGeometry args={[1.98, 0.04, 0.52]} />
          </mesh>

          {[-0.48, 0.48].map((mx) => (
            <group key={`pos-${mx}`} position={[mx, 1.06, -0.82]}>
              <mesh position={[0, 0.06, -0.06]} material={mats.get('black-metal')}>
                <boxGeometry args={[0.04, 0.12, 0.04]} />
              </mesh>
              <mesh position={[0, 0.21, -0.06]} castShadow material={mats.get('black-metal')}>
                <boxGeometry args={[0.42, 0.26, 0.03]} />
              </mesh>
              <mesh position={[0, 0.21, -0.04]} material={mats.get('monitor-screen')}>
                <boxGeometry args={[0.38, 0.22, 0.01]} />
              </mesh>
              <mesh position={[0, 0.015, 0.1]} material={mats.get('black-metal')}>
                <boxGeometry args={[0.28, 0.02, 0.11]} />
              </mesh>
            </group>
          ))}

          <mesh position={[0, 1.15, -0.82]} castShadow material={mats.get('printer-body')}>
            <boxGeometry args={[0.22, 0.18, 0.24]} />
          </mesh>

          {[-0.48, 0.48].map((cx) => (
            <group key={`chair-${cx}`} position={[cx, 0.3, -0.28]}>
              <mesh position={[0, 0.44, 0]} castShadow material={mats.get('chair-fabric')}>
                <boxGeometry args={[0.4, 0.07, 0.38]} />
              </mesh>
              <mesh position={[0, 0.68, 0.16]} castShadow material={mats.get('chair-fabric')}>
                <boxGeometry args={[0.38, 0.42, 0.06]} />
              </mesh>
              <mesh position={[0, 0.22, 0]} material={mats.get('black-metal')}>
                <cylinderGeometry args={[0.025, 0.025, 0.4, 10]} />
              </mesh>
              <mesh position={[0, 0.03, 0]} material={mats.get('black-metal')}>
                <cylinderGeometry args={[0.2, 0.2, 0.04, 12]} />
              </mesh>
            </group>
          ))}

          <group position={[0, 2.18, 0]}>
            <mesh position={[0, 0.15, 0]} material={mats.get('black-metal')}>
              <cylinderGeometry args={[0.015, 0.015, 0.3, 8]} />
            </mesh>
            <mesh material={mats.get('warm-led')}>
              <sphereGeometry args={[0.09, 14, 12]} />
            </mesh>
          </group>
        </group>
      )}
    </group>
  );
};
