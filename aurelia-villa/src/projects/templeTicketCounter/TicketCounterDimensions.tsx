import React, { useMemo } from 'react';
import * as THREE from 'three';
import { Html, Line } from '@react-three/drei';
import { TICKET_COUNTER_DIMS } from './TicketCounterModel';
import { QUEUE_CONFIG } from './queueConfig';

export type DimUnit = 'm' | 'cm' | 'mm';

export interface DimensionFilters {
  enabled: boolean;
  overall: boolean;
  roof: boolean;
  interior: boolean;
  openings: boolean;
  stairs: boolean;
  queue: boolean;
}

export interface MeasureSegment {
  id: string;
  a: [number, number, number];
  b: [number, number, number];
}

interface TicketCounterDimensionsProps {
  filters: DimensionFilters;
  unit: DimUnit;
  segments: MeasureSegment[];
  pendingPoint: [number, number, number] | null;
}

interface DimDef {
  id: string;
  group: 'overall' | 'roof' | 'interior' | 'openings' | 'stairs' | 'queue';
  a: [number, number, number];
  b: [number, number, number];
  extA?: [number, number, number];
  extB?: [number, number, number];
  label?: string;
  color: string;
}

export function formatLength(meters: number, unit: DimUnit): string {
  if (unit === 'cm') return `${(meters * 100).toFixed(0)} cm`;
  if (unit === 'mm') return `${Math.round(meters * 1000)} mm`;
  return `${meters.toFixed(2)} m`;
}

function buildTickOffsets(a: [number, number, number], b: [number, number, number], size = 0.08): [[number, number, number], [number, number, number]] {
  const va = new THREE.Vector3(...a);
  const vb = new THREE.Vector3(...b);
  const dir = vb.clone().sub(va).normalize();
  const up = Math.abs(dir.y) > 0.9 ? new THREE.Vector3(1, 0, 0) : new THREE.Vector3(0, 1, 0);
  const perp = new THREE.Vector3().crossVectors(dir, up).normalize().multiplyScalar(size);
  return [
    [perp.x, perp.y, perp.z],
    [-perp.x, -perp.y, -perp.z],
  ];
}

const DimLineItem: React.FC<{ dim: DimDef; unit: DimUnit }> = ({ dim, unit }) => {
  const dist = Math.hypot(dim.b[0] - dim.a[0], dim.b[1] - dim.a[1], dim.b[2] - dim.a[2]);
  const mid: [number, number, number] = [
    (dim.a[0] + dim.b[0]) / 2,
    (dim.a[1] + dim.b[1]) / 2,
    (dim.a[2] + dim.b[2]) / 2,
  ];
  const [tp, tm] = useMemo(() => buildTickOffsets(dim.a, dim.b, 0.075), [dim.a, dim.b]);

  const text = dim.label ?? formatLength(dist, unit);

  return (
    <group name={`dim-${dim.id}`}>
      {/* Main dimension line */}
      <Line points={[dim.a, dim.b]} color={dim.color} lineWidth={1.6} />
      {/* End tick markers */}
      <Line
        points={[
          [dim.a[0] + tp[0], dim.a[1] + tp[1], dim.a[2] + tp[2]],
          [dim.a[0] + tm[0], dim.a[1] + tm[1], dim.a[2] + tm[2]],
        ]}
        color={dim.color}
        lineWidth={2}
      />
      <Line
        points={[
          [dim.b[0] + tp[0], dim.b[1] + tp[1], dim.b[2] + tp[2]],
          [dim.b[0] + tm[0], dim.b[1] + tm[1], dim.b[2] + tm[2]],
        ]}
        color={dim.color}
        lineWidth={2}
      />
      {/* Extension lines */}
      {dim.extA && <Line points={[dim.extA, dim.a]} color={dim.color} lineWidth={1} dashed dashSize={0.08} gapSize={0.05} />}
      {dim.extB && <Line points={[dim.extB, dim.b]} color={dim.color} lineWidth={1} dashed dashSize={0.08} gapSize={0.05} />}
      {/* Camera-facing readable label */}
      <Html position={mid} center style={{ pointerEvents: 'none' }}>
        <div
          className="px-1.5 py-0.5 rounded bg-[#0d1117]/90 border text-[10px] font-mono font-semibold text-white whitespace-nowrap shadow-md"
          style={{ borderColor: dim.color }}
        >
          {text}
        </div>
      </Html>
    </group>
  );
};

export const TicketCounterDimensions: React.FC<TicketCounterDimensionsProps> = ({
  filters,
  unit,
  segments,
  pendingPoint,
}) => {
  const dims = useMemo<DimDef[]>(() => {
    const d = TICKET_COUNTER_DIMS;
    const halfW = d.extWidth / 2; // 1.25 m
    const wallOuterX = halfW + d.wallProjection; // 1.85 m
    const roofOuterX = wallOuterX + d.sideRoofOverhangX; // 1.85 m
    const roofFrontZ = -d.extDepth / 2 - d.frontRoofProjZ; // -2.15 m
    const roofRearZ = d.extDepth / 2 + d.rearRoofProjZ; // +1.43 m
    const eaveY = d.plinthHeight + d.eaveAboveFFL; // 1.30 m
    const ridgeY = d.plinthHeight + d.ridgeAboveFFL; // 3.30 m
    const slopeDeg = (Math.atan((ridgeY - eaveY) / roofOuterX) * 180) / Math.PI;
    const laneW = QUEUE_CONFIG.lanes[0]?.clearWidth ?? 0.92;
    const railH = QUEUE_CONFIG.railing.height;

    return [
      // OVERALL
      {
        id: 'overall-wall-span',
        group: 'overall',
        a: [-wallOuterX, 0.08, 1.88],
        b: [wallOuterX, 0.08, 1.88],
        extA: [-wallOuterX, 0.08, 1.25],
        extB: [wallOuterX, 0.08, 1.25],
        label: `Wall span: ${formatLength(wallOuterX * 2, unit)}`,
        color: '#f2b84b',
      },
      {
        id: 'overall-room-ext-w',
        group: 'overall',
        a: [-halfW, 0.08, -1.62],
        b: [halfW, 0.08, -1.62],
        extA: [-halfW, 0.08, -1.25],
        extB: [halfW, 0.08, -1.25],
        label: `Ext room: ${formatLength(d.extWidth, unit)}`,
        color: '#f2b84b',
      },
      {
        id: 'overall-depth',
        group: 'overall',
        a: [2.28, 0.08, -d.extDepth / 2],
        b: [2.28, 0.08, d.extDepth / 2],
        extA: [1.25, 0.08, -d.extDepth / 2],
        extB: [1.25, 0.08, d.extDepth / 2],
        label: `Depth: ${formatLength(d.extDepth, unit)}`,
        color: '#f2b84b',
      },

      // OPENINGS (Doors & Windows — unambiguous W / H labels)
      {
        id: 'wall-proj-left',
        group: 'openings',
        a: [-wallOuterX, 0.55, -1.62],
        b: [-halfW, 0.55, -1.62],
        extA: [-wallOuterX, 0.55, -1.25],
        extB: [-halfW, 0.55, -1.25],
        label: `L Wall proj: ${formatLength(d.wallProjection, unit)}`,
        color: '#38bdf8',
      },
      {
        id: 'wall-proj-right',
        group: 'openings',
        a: [halfW, 0.55, -1.62],
        b: [wallOuterX, 0.55, -1.62],
        extA: [halfW, 0.55, -1.25],
        extB: [wallOuterX, 0.55, -1.25],
        label: `R Wall proj: ${formatLength(d.wallProjection, unit)}`,
        color: '#38bdf8',
      },
      {
        id: 'wall-thick',
        group: 'openings',
        a: [-halfW, 1.48, 1.56],
        b: [-d.internalWidth / 2, 1.48, 1.56],
        label: `Wall T: ${formatLength(d.wallThickness, unit)}`,
        color: '#38bdf8',
      },
      {
        id: 'win-width',
        group: 'openings',
        a: [-0.48 - d.windowWidth / 2, 1.02, -1.42],
        b: [-0.48 + d.windowWidth / 2, 1.02, -1.42],
        label: `Win W: ${formatLength(d.windowWidth, unit)}`,
        color: '#38bdf8',
      },
      {
        id: 'win-height',
        group: 'openings',
        a: [0.96, d.plinthHeight + d.windowSillAboveFFL, -1.42],
        b: [0.96, d.plinthHeight + d.windowCrownAboveFFL, -1.42],
        label: `Win H: ${formatLength(d.windowCrownAboveFFL - d.windowSillAboveFFL, unit)}`,
        color: '#38bdf8',
      },
      {
        id: 'door-height',
        group: 'openings',
        a: [0.64, d.plinthHeight, 1.42],
        b: [0.64, d.plinthHeight + d.doorHeightAboveFFL, 1.42],
        label: `Door H: ${formatLength(d.doorHeightAboveFFL, unit)}`,
        color: '#38bdf8',
      },
      {
        id: 'door-width',
        group: 'openings',
        a: [-d.doorWidth / 2, 0.38, 1.42],
        b: [d.doorWidth / 2, 0.38, 1.42],
        label: `Door W: ${formatLength(d.doorWidth, unit)}`,
        color: '#38bdf8',
      },

      // STAIRS (unambiguous Stair W, Tread, Riser labels)
      {
        id: 'step-riser',
        group: 'stairs',
        a: [0.76, 0.0, 1.77],
        b: [0.76, d.stepRiser, 1.77],
        label: `Riser: ${formatLength(d.stepRiser, unit)} (×2)`,
        color: '#2dd4bf',
      },
      {
        id: 'step-tread',
        group: 'stairs',
        a: [-0.74, 0.16, 1.6],
        b: [-0.74, 0.16, 1.6 + d.stepTread],
        label: `Tread: ${formatLength(d.stepTread, unit)}`,
        color: '#2dd4bf',
      },
      {
        id: 'step-width',
        group: 'stairs',
        a: [-d.stepWidth / 2, 0.05, 2.18],
        b: [d.stepWidth / 2, 0.05, 2.18],
        label: `Stair W: ${formatLength(d.stepWidth, unit)}`,
        color: '#2dd4bf',
      },

      // INTERIOR
      {
        id: 'int-width',
        group: 'interior',
        a: [-d.internalWidth / 2, 0.42, 0.0],
        b: [d.internalWidth / 2, 0.42, 0.0],
        label: `Inner W: ${formatLength(d.internalWidth, unit)}`,
        color: '#34d399',
      },
      {
        id: 'int-depth',
        group: 'interior',
        a: [0.0, 0.42, -d.internalDepth / 2],
        b: [0.0, 0.42, d.internalDepth / 2],
        label: `Inner L: ${formatLength(d.internalDepth, unit)} (${(d.internalWidth * d.internalDepth).toFixed(2)} m²)`,
        color: '#34d399',
      },
      {
        id: 'int-ceil',
        group: 'interior',
        a: [-0.88, d.plinthHeight, 0.25],
        b: [-0.88, d.plinthHeight + d.interiorCeilingAboveFFL, 0.25],
        label: `Ceiling: ${formatLength(d.interiorCeilingAboveFFL, unit)} FFL`,
        color: '#34d399',
      },

      // ROOF
      {
        id: 'roof-front-proj',
        group: 'roof',
        a: [-2.12, eaveY + 0.05, -d.extDepth / 2],
        b: [-2.12, eaveY + 0.05, roofFrontZ],
        extA: [-roofOuterX, eaveY + 0.05, -d.extDepth / 2],
        extB: [-roofOuterX, eaveY + 0.05, roofFrontZ],
        label: `Front roof: ${formatLength(d.frontRoofProjZ, unit)}`,
        color: '#fb923c',
      },
      {
        id: 'roof-rear-proj',
        group: 'roof',
        a: [-2.12, eaveY + 0.05, d.extDepth / 2],
        b: [-2.12, eaveY + 0.05, roofRearZ],
        extA: [-roofOuterX, eaveY + 0.05, d.extDepth / 2],
        extB: [-roofOuterX, eaveY + 0.05, roofRearZ],
        label: `Rear roof: ${formatLength(d.rearRoofProjZ, unit)}`,
        color: '#fb923c',
      },
      {
        id: 'roof-eave-h',
        group: 'roof',
        a: [2.22, d.plinthHeight, -0.35],
        b: [2.22, eaveY, -0.35],
        label: `Eave: ${formatLength(d.eaveAboveFFL, unit)} FFL`,
        color: '#fb923c',
      },
      {
        id: 'roof-rise',
        group: 'roof',
        a: [2.52, eaveY, -0.35],
        b: [2.52, ridgeY, -0.35],
        label: `Rise: ${formatLength(d.ridgeAboveFFL - d.eaveAboveFFL, unit)} (${slopeDeg.toFixed(1)}°)`,
        color: '#fb923c',
      },
      {
        id: 'roof-ridge',
        group: 'roof',
        a: [-2.42, d.plinthHeight, -0.35],
        b: [-2.42, ridgeY, -0.35],
        label: `Ridge: ${formatLength(d.ridgeAboveFFL, unit)} FFL`,
        color: '#fb923c',
      },
      {
        id: 'roof-thick',
        group: 'roof',
        a: [roofOuterX + 0.14, eaveY, roofFrontZ],
        b: [roofOuterX + 0.14, eaveY + d.roofThickness, roofFrontZ],
        label: `Roof: ${formatLength(d.roofThickness, unit)}`,
        color: '#fb923c',
      },
      {
        id: 'roof-overall-len',
        group: 'roof',
        a: [0.0, ridgeY + 0.42, roofFrontZ],
        b: [0.0, ridgeY + 0.42, roofRearZ],
        extA: [0.0, ridgeY + 0.09, roofFrontZ],
        extB: [0.0, ridgeY + 0.09, roofRearZ],
        label: `Roof L: ${formatLength(roofRearZ - roofFrontZ, unit)}`,
        color: '#fb923c',
      },

      // QUEUE
      {
        id: 'queue-lane-left',
        group: 'queue',
        a: [-0.92, 0.98, -2.15],
        b: [0.0, 0.98, -2.15],
        label: `Lane: ${formatLength(laneW, unit)}`,
        color: '#a78bfa',
      },
      {
        id: 'queue-rail-h',
        group: 'queue',
        a: [1.08, 0.0, -2.2],
        b: [1.08, railH, -2.2],
        label: `Rail H: ${formatLength(railH, unit)}`,
        color: '#a78bfa',
      },
    ];
  }, [unit]);

  const visibleDims = filters.enabled
    ? dims.filter((d) => filters[d.group])
    : [];

  return (
    <group name="ticket-counter-dimensions">
      {visibleDims.map((dim) => (
        <DimLineItem key={dim.id} dim={dim} unit={unit} />
      ))}

      {/* User Point-to-Point Measurement Segments */}
      {segments.map((seg) => {
        const dist = Math.hypot(seg.b[0] - seg.a[0], seg.b[1] - seg.a[1], seg.b[2] - seg.a[2]);
        const mid: [number, number, number] = [
          (seg.a[0] + seg.b[0]) / 2,
          (seg.a[1] + seg.b[1]) / 2 + 0.08,
          (seg.a[2] + seg.b[2]) / 2,
        ];
        return (
          <group key={seg.id}>
            <Line points={[seg.a, seg.b]} color="#facc15" lineWidth={2.5} />
            <mesh position={seg.a}>
              <sphereGeometry args={[0.045, 12, 10]} />
              <meshBasicMaterial color="#facc15" />
            </mesh>
            <mesh position={seg.b}>
              <sphereGeometry args={[0.045, 12, 10]} />
              <meshBasicMaterial color="#facc15" />
            </mesh>
            <Html position={mid} center style={{ pointerEvents: 'none' }}>
              <div className="px-2 py-0.5 rounded bg-[#facc15] text-[#0d1117] font-mono text-[11px] font-bold shadow-lg whitespace-nowrap">
                {formatLength(dist, unit)}
              </div>
            </Html>
          </group>
        );
      })}

      {/* Pending first picked point */}
      {pendingPoint && (
        <mesh position={pendingPoint}>
          <sphereGeometry args={[0.055, 12, 10]} />
          <meshBasicMaterial color="#fb923c" />
        </mesh>
      )}
    </group>
  );
};
