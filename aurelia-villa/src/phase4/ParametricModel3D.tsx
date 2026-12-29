import React, { useMemo } from 'react';
import * as THREE from 'three';
import { ParametricBuildingModel, ParametricRailing, ParametricWall, WallOpening } from './parametricTypes';

function buildStraightWallGeo(wall: ParametricWall): { geo: THREE.ExtrudeGeometry; angle: number; length: number } {
  const dx = wall.end[0] - wall.start[0];
  const dz = wall.end[1] - wall.start[1];
  const length = Math.hypot(dx, dz);
  const angle = Math.atan2(dz, dx);

  const shape = new THREE.Shape();
  shape.moveTo(0, 0);
  shape.lineTo(length, 0);
  shape.lineTo(length, wall.height_m);
  shape.lineTo(0, wall.height_m);
  shape.closePath();

  // Real physical cutouts for doors, windows, and arched openings (NO fake overlays!)
  for (const op of wall.openings) {
    const x0 = op.offset_m;
    const x1 = op.offset_m + op.width_m;
    const y0 = op.sill_m;
    const y1 = op.sill_m + op.height_m;
    const hole = new THREE.Path();
    if ((op.kind === 'arch_window' || op.kind === 'arch_door') && op.arch_radius_m && op.arch_radius_m > 0) {
      const r = Math.min(op.arch_radius_m, op.width_m / 2, op.height_m);
      const spring = y1 - r;
      const cx = (x0 + x1) / 2;
      hole.moveTo(x0, y0);
      hole.lineTo(x1, y0);
      hole.lineTo(x1, spring);
      hole.absarc(cx, spring, r, 0, Math.PI, false);
      hole.lineTo(x0, spring);
      hole.closePath();
    } else {
      hole.moveTo(x0, y0);
      hole.lineTo(x1, y0);
      hole.lineTo(x1, y1);
      hole.lineTo(x0, y1);
      hole.closePath();
    }
    shape.holes.push(hole);
  }

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: wall.thickness_m,
    bevelEnabled: false,
    curveSegments: 24,
  });
  // Center thickness symmetrically on wall centerline Z = 0
  geo.translate(0, 0, -wall.thickness_m / 2);
  return { geo, angle, length };
}

function buildArchFrameGeo(op: WallOpening, thickness: number): THREE.ExtrudeGeometry {
  const x0 = op.offset_m;
  const x1 = op.offset_m + op.width_m;
  const y0 = op.sill_m;
  const y1 = op.sill_m + op.height_m;
  const r = Math.min(op.arch_radius_m || op.width_m / 2, op.width_m / 2, op.height_m);
  const spring = y1 - r;
  const cx = (x0 + x1) / 2;
  const fw = 0.04;

  const outer = new THREE.Shape();
  outer.moveTo(x0, y0);
  outer.lineTo(x1, y0);
  outer.lineTo(x1, spring);
  outer.absarc(cx, spring, r, 0, Math.PI, false);
  outer.lineTo(x0, spring);
  outer.closePath();

  const inner = new THREE.Path();
  const rIn = Math.max(0.05, r - fw);
  inner.moveTo(x0 + fw, y0 + (op.kind === 'arch_door' ? 0 : fw));
  inner.lineTo(x1 - fw, y0 + (op.kind === 'arch_door' ? 0 : fw));
  inner.lineTo(x1 - fw, spring);
  inner.absarc(cx, spring, rIn, 0, Math.PI, false);
  inner.lineTo(x0 + fw, spring);
  inner.closePath();
  outer.holes.push(inner);

  const geo = new THREE.ExtrudeGeometry(outer, { depth: thickness + 0.008, bevelEnabled: false, curveSegments: 24 });
  geo.translate(0, 0, -(thickness + 0.008) / 2);
  return geo;
}

function buildCurvedWallGeo(wall: ParametricWall): THREE.ExtrudeGeometry | null {
  if (!wall.arc_center || !wall.arc_radius_m || wall.arc_start_deg == null || wall.arc_end_deg == null) {
    return null;
  }
  const [cx, cz] = wall.arc_center;
  const rIn = Math.max(0.05, wall.arc_radius_m - wall.thickness_m / 2);
  const rOut = wall.arc_radius_m + wall.thickness_m / 2;
  const a0 = (wall.arc_start_deg * Math.PI) / 180;
  const a1 = (wall.arc_end_deg * Math.PI) / 180;
  const segs = 32;

  const shape = new THREE.Shape();
  for (let i = 0; i <= segs; i++) {
    const a = a0 + ((a1 - a0) * i) / segs;
    const x = cx + rOut * Math.cos(a);
    const y = -(cz + rOut * Math.sin(a));
    if (i === 0) shape.moveTo(x, y);
    else shape.lineTo(x, y);
  }
  for (let i = segs; i >= 0; i--) {
    const a = a0 + ((a1 - a0) * i) / segs;
    const x = cx + rIn * Math.cos(a);
    const y = -(cz + rIn * Math.sin(a));
    shape.lineTo(x, y);
  }
  shape.closePath();

  const geo = new THREE.ExtrudeGeometry(shape, { depth: wall.height_m, bevelEnabled: false });
  geo.rotateX(-Math.PI / 2);
  return geo;
}

function buildRailingGeos(rail: ParametricRailing) {
  const pathTop = new THREE.CurvePath<THREE.Vector3>();
  const pathMid = new THREE.CurvePath<THREE.Vector3>();
  const posts: [number, number][] = [];

  for (let i = 0; i < rail.points.length - 1; i++) {
    const [x1, z1] = rail.points[i];
    const [x2, z2] = rail.points[i + 1];
    pathTop.add(new THREE.LineCurve3(new THREE.Vector3(x1, rail.height_m, z1), new THREE.Vector3(x2, rail.height_m, z2)));
    pathMid.add(new THREE.LineCurve3(new THREE.Vector3(x1, rail.mid_rail_height_m, z1), new THREE.Vector3(x2, rail.mid_rail_height_m, z2)));
  }

  let acc = 0;
  posts.push(rail.points[0]);
  for (let i = 0; i < rail.points.length - 1; i++) {
    const [x1, z1] = rail.points[i];
    const [x2, z2] = rail.points[i + 1];
    const len = Math.hypot(x2 - x1, z2 - z1);
    acc += len;
    if (acc >= rail.post_spacing_m) {
      posts.push([x2, z2]);
      acc = 0;
    }
  }
  posts.push(rail.points[rail.points.length - 1]);

  return {
    topGeo: new THREE.TubeGeometry(pathTop, Math.max(24, rail.points.length * 2), rail.tube_radius_m, 10, false),
    midGeo: new THREE.TubeGeometry(pathMid, Math.max(24, rail.points.length * 2), rail.tube_radius_m * 0.72, 8, false),
    posts,
  };
}

interface Props {
  model: ParametricBuildingModel;
  hideRoof?: boolean;
  layerVisibility?: { walls?: boolean; pillars?: boolean; roof?: boolean; stairs?: boolean; railings?: boolean };
  materialColors?: { walls?: string; roof?: string; pillars?: string; railings?: string };
  clippingPlanes?: THREE.Plane[];
  selectedId?: string | null;
  onSelectObject?: (id: string) => void;
}

export const ParametricModel3D: React.FC<Props> = ({
  model,
  hideRoof = false,
  layerVisibility,
  materialColors,
  clippingPlanes,
  selectedId,
  onSelectObject,
}) => {
  const showWalls = layerVisibility?.walls ?? true;
  const showPillars = layerVisibility?.pillars ?? true;
  const showRoof = !hideRoof && (layerVisibility?.roof ?? true);
  const showStairs = layerVisibility?.stairs ?? true;
  const showRailings = layerVisibility?.railings ?? true;
  const wallCol = materialColors?.walls ?? '#e4ddd0';
  const roofCol = materialColors?.roof ?? '#7d858f';
  const pillarCol = materialColors?.pillars ?? '#9aa1a9';
  const railCol = materialColors?.railings ?? '#64748b';
  const clips = clippingPlanes && clippingPlanes.length > 0 ? clippingPlanes : undefined;
  const plinthGeo = useMemo(() => {
    const s = new THREE.Shape();
    model.footprint_polygon.forEach(([x, z], i) => {
      if (i === 0) s.moveTo(x, -z);
      else s.lineTo(x, -z);
    });
    s.closePath();
    const g = new THREE.ExtrudeGeometry(s, { depth: model.plinth_height_m, bevelEnabled: false });
    g.rotateX(-Math.PI / 2);
    return g;
  }, [model.footprint_polygon, model.plinth_height_m]);

  const roofGeos = useMemo(() => {
    const r = model.roof;
    if (!r) return null;
    // Derive roof XZ span directly from actual footprint_polygon (supports asymmetric & off-origin buildings!)
    const fxs = model.footprint_polygon.map((p) => p[0]);
    const fzs = model.footprint_polygon.map((p) => p[1]);
    const fpMinX = Math.min(...fxs);
    const fpMaxX = Math.max(...fxs);
    const fpMinZ = Math.min(...fzs);
    const fpMaxZ = Math.max(...fzs);
    const minX = fpMinX - r.wall_projection_left_m - r.overhang_left_m;
    const maxX = fpMaxX + r.wall_projection_right_m + r.overhang_right_m;
    const minZ = fpMinZ - r.overhang_front_m;
    const maxZ = fpMaxZ + r.overhang_rear_m;
    const w = maxX - minX;
    const d = maxZ - minZ;
    const cx = (minX + maxX) / 2;
    const cz = (minZ + maxZ) / 2;

    if (r.mode === 'flat_slab') {
      return {
        mode: 'flat_slab' as const,
        slabGeo: new THREE.BoxGeometry(w, r.roof_shell_thickness_m, d),
        slabPos: [cx, r.wall_top_h_m + r.roof_shell_thickness_m / 2, cz] as [number, number, number],
      };
    }

    const bearingY = r.mode === 'flat_soffit_gable' ? r.wall_top_h_m + r.projection_thickness_m : r.wall_top_h_m;
    const ridgeY = bearingY + r.ridge_above_bearing_m;
    const t = r.roof_shell_thickness_m;

    const shellShape = new THREE.Shape();
    shellShape.moveTo(minX, bearingY);
    shellShape.lineTo(cx, ridgeY);
    shellShape.lineTo(maxX, bearingY);
    shellShape.lineTo(maxX, bearingY + t);
    shellShape.lineTo(cx, ridgeY + t);
    shellShape.lineTo(minX, bearingY + t);
    shellShape.closePath();
    const shellGeo = new THREE.ExtrudeGeometry(shellShape, { depth: d, bevelEnabled: false });
    shellGeo.translate(0, 0, minZ);

    // Closed watertight triangular gable infill matching exact pitch
    const gableShape = new THREE.Shape();
    gableShape.moveTo(minX, bearingY);
    gableShape.lineTo(maxX, bearingY);
    gableShape.lineTo(cx, ridgeY);
    gableShape.closePath();
    const gableGeo = new THREE.ExtrudeGeometry(gableShape, { depth: 0.18, bevelEnabled: false });

    return {
      mode: r.mode,
      soffitGeo: r.mode === 'flat_soffit_gable' ? new THREE.BoxGeometry(w, r.projection_thickness_m, d) : null,
      soffitPos: [cx, r.wall_top_h_m + r.projection_thickness_m / 2, cz] as [number, number, number],
      shellGeo,
      gableGeo,
      frontGableZ: fpMinZ,
      rearGableZ: fpMaxZ - 0.18,
    };
  }, [model.roof, model.footprint_polygon]);

  return (
    <group name="ParametricBuilding">
      {/* Ground plane */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, model.ground_level_m - 0.005, 0]} receiveShadow>
        <planeGeometry args={[28, 28]} />
        <meshStandardMaterial color="#3c4450" roughness={0.95} />
      </mesh>

      {/* Validated closed footprint plinth */}
      {model.plinth_height_m > 0 && (
        <mesh geometry={plinthGeo} position={[0, model.ground_level_m, 0]} receiveShadow castShadow>
          <meshStandardMaterial color="#8f949c" roughness={0.85} />
        </mesh>
      )}

      {/* Walls (straight + curved) with real cutouts */}
      {showWalls && model.walls.map((w) => {
        const isSel = selectedId === w.id;
        if (w.wall_type === 'arc') {
          const cGeo = buildCurvedWallGeo(w);
          if (!cGeo) return null;
          return (
            <mesh
              key={w.id}
              name={w.id}
              geometry={cGeo}
              position={[0, w.base_y_m, 0]}
              castShadow
              receiveShadow
              onClick={(e) => { e.stopPropagation(); onSelectObject?.(w.id); }}
            >
              <meshStandardMaterial color={isSel ? '#38bdf8' : wallCol} roughness={0.82} clippingPlanes={clips} />
            </mesh>
          );
        }
        const { geo, angle } = buildStraightWallGeo(w);
        return (
          <group
            key={w.id}
            name={w.id}
            position={[w.start[0], w.base_y_m, w.start[1]]}
            rotation={[0, -angle, 0]}
          >
            <mesh
              geometry={geo}
              castShadow
              receiveShadow
              onClick={(e) => { e.stopPropagation(); onSelectObject?.(w.id); }}
            >
              <meshStandardMaterial color={isSel ? '#38bdf8' : wallCol} roughness={0.82} clippingPlanes={clips} />
            </mesh>
            {/* Flush dark teak framing around arched doors & service windows */}
            {w.openings
              .filter((op) => op.kind === 'arch_window' || op.kind === 'arch_door')
              .map((op) => (
                <mesh
                  key={`${op.id}-frame`}
                  geometry={buildArchFrameGeo(op, w.thickness_m)}
                  castShadow
                  receiveShadow
                >
                  <meshStandardMaterial color="#3b2316" roughness={0.55} clippingPlanes={clips} />
                </mesh>
              ))}
          </group>
        );
      })}

      {/* Supporting pillars (flush GL -> H) */}
      {showPillars && model.pillars.map((p) => {
        const h = p.top_y_m - p.base_y_m;
        const isSel = selectedId === p.id;
        return (
          <mesh
            key={p.id}
            name={p.id}
            position={[p.center[0], p.base_y_m + h / 2, p.center[1]]}
            castShadow
            receiveShadow
            onClick={(e) => { e.stopPropagation(); onSelectObject?.(p.id); }}
          >
            <boxGeometry args={[p.width_m, h, p.depth_m]} />
            <meshStandardMaterial color={isSel ? '#38bdf8' : pillarCol} roughness={0.72} clippingPlanes={clips} />
          </mesh>
        );
      })}

      {/* Roof & horizontal concrete soffit */}
      {showRoof && roofGeos && (
        <group
          name="RoofAssembly"
          onClick={(e) => { e.stopPropagation(); if (model.roof) onSelectObject?.(model.roof.id); }}
        >
          {roofGeos.mode === 'flat_slab' ? (
            <mesh geometry={roofGeos.slabGeo} position={roofGeos.slabPos} castShadow receiveShadow>
              <meshStandardMaterial color={selectedId === model.roof?.id ? '#38bdf8' : roofCol} roughness={0.7} clippingPlanes={clips} />
            </mesh>
          ) : (
            <>
              {roofGeos.soffitGeo && (
                <mesh geometry={roofGeos.soffitGeo} position={roofGeos.soffitPos} castShadow receiveShadow>
                  <meshStandardMaterial color={selectedId === model.roof?.id ? '#38bdf8' : '#a6acb4'} roughness={0.72} clippingPlanes={clips} />
                </mesh>
              )}
              <mesh geometry={roofGeos.shellGeo} castShadow receiveShadow>
                <meshStandardMaterial color={selectedId === model.roof?.id ? '#38bdf8' : roofCol} roughness={0.68} clippingPlanes={clips} />
              </mesh>
              <mesh geometry={roofGeos.gableGeo} position={[0, 0, roofGeos.frontGableZ]} castShadow receiveShadow>
                <meshStandardMaterial color={wallCol} roughness={0.82} clippingPlanes={clips} />
              </mesh>
              <mesh geometry={roofGeos.gableGeo} position={[0, 0, roofGeos.rearGableZ]} castShadow receiveShadow>
                <meshStandardMaterial color={wallCol} roughness={0.82} clippingPlanes={clips} />
              </mesh>
            </>
          )}
        </group>
      )}

      {/* Solid stair flights */}
      {showStairs && model.stairs.map((st) => (
        <group
          key={st.id}
          name={st.id}
          onClick={(e) => { e.stopPropagation(); onSelectObject?.(st.id); }}
        >
          {Array.from({ length: st.steps_count }).map((_, i) => {
            const stepH = (st.steps_count - i) * st.riser_m;
            const zPos = st.anchor[1] + st.direction_z * (st.tread_m * (i + 0.5));
            return (
              <mesh key={i} position={[st.anchor[0], st.base_y_m + stepH / 2, zPos]} castShadow receiveShadow>
                <boxGeometry args={[st.width_m, stepH, st.tread_m]} />
                <meshStandardMaterial color={selectedId === st.id ? '#38bdf8' : '#737982'} roughness={0.8} clippingPlanes={clips} />
              </mesh>
            );
          })}
        </group>
      ))}

      {/* Curved metal railings / queue barriers */}
      {showRailings && model.railings.map((rl) => {
        const { topGeo, midGeo, posts } = buildRailingGeos(rl);
        const col = selectedId === rl.id ? '#38bdf8' : railCol;
        return (
          <group
            key={rl.id}
            name={rl.id}
            position={[0, rl.base_y_m, 0]}
            onClick={(e) => { e.stopPropagation(); onSelectObject?.(rl.id); }}
          >
            <mesh geometry={topGeo} castShadow>
              <meshStandardMaterial color={col} metalness={0.78} roughness={0.28} clippingPlanes={clips} />
            </mesh>
            <mesh geometry={midGeo} castShadow>
              <meshStandardMaterial color={col} metalness={0.78} roughness={0.28} clippingPlanes={clips} />
            </mesh>
            {posts.map(([px, pz], idx) => (
              <group key={idx} position={[px, 0, pz]}>
                <mesh position={[0, rl.height_m / 2, 0]} castShadow>
                  <cylinderGeometry args={[rl.tube_radius_m * 0.85, rl.tube_radius_m * 0.85, rl.height_m, 10]} />
                  <meshStandardMaterial color={col} metalness={0.8} roughness={0.3} clippingPlanes={clips} />
                </mesh>
                <mesh position={[0, 0.01, 0]}>
                  <boxGeometry args={[0.09, 0.02, 0.09]} />
                  <meshStandardMaterial color="#334155" metalness={0.7} roughness={0.4} clippingPlanes={clips} />
                </mesh>
              </group>
            ))}
          </group>
        );
      })}
    </group>
  );
};
