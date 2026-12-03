import React from 'react';
import { useViewerStore } from '../store/viewerStore';

export const Minimap: React.FC = () => {
  const config = useViewerStore((s) => s.config);
  const activeLevelId = useViewerStore((s) => s.activeLevelId);
  const selectedRoomId = useViewerStore((s) => s.selectedRoomId);
  const selectRoom = useViewerStore((s) => s.selectRoom);
  const viewMode = useViewerStore((s) => s.viewMode);
  const walkthrough = useViewerStore((s) => s.walkthrough);

  const levelRooms = config.rooms.filter((r) => r.levelId === activeLevelId);
  const levelWalls = config.walls.filter((w) => w.levelId === activeLevelId);

  const pad = 3;
  const vbW = config.site.buildingWidth + pad * 2;
  const vbH = config.site.buildingDepth + pad * 2;

  const [px, , pz] = walkthrough.position;
  const yawDeg = (-walkthrough.yaw * 180) / Math.PI;

  return (
    <div className="bg-[#131922]/95 border border-slate-700/80 rounded-xl p-2.5 shadow-xl backdrop-blur-md">
      <div className="flex items-center justify-between mb-1.5 px-1">
        <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-300">
          Minimap — {config.levels.find((l) => l.id === activeLevelId)?.shortName}
        </span>
        <span className="text-[10px] text-[#f2b84b] font-medium">E ↑</span>
      </div>
      <svg
        viewBox={`${-pad} ${-pad} ${vbW} ${vbH}`}
        className="w-40 h-44 bg-[#0d1117] rounded-lg border border-slate-800 cursor-pointer"
        aria-label="Floor plan minimap"
      >
        {/* Rooms */}
        {levelRooms.map((room) => {
          const [rx, rz, rw, rd] = room.zone;
          const isSelected = room.id === selectedRoomId;
          const fill = room.isVoid
            ? '#16202e'
            : room.isOutdoor
            ? '#1c2b24'
            : isSelected
            ? 'rgba(242, 184, 75, 0.32)'
            : '#1a2230';

          return (
            <g key={room.id} onClick={() => selectRoom(room.id, true)}>
              <rect
                x={rx}
                y={rz}
                width={rw}
                height={rd}
                fill={fill}
                stroke={isSelected ? '#f2b84b' : '#2d3748'}
                strokeWidth={isSelected ? 0.6 : 0.25}
              />
              {room.isVoid && (
                <line
                  x1={rx}
                  y1={rz}
                  x2={rx + rw}
                  y2={rz + rd}
                  stroke="#3b4c66"
                  strokeWidth={0.25}
                  strokeDasharray="1 1"
                />
              )}
              <text
                x={rx + rw / 2}
                y={rz + rd / 2}
                textAnchor="middle"
                dominantBaseline="middle"
                fill={isSelected ? '#f2b84b' : '#94a3b8'}
                fontSize={2.1}
                fontWeight={isSelected ? 700 : 500}
                className="pointer-events-none select-none"
              >
                {room.name.split(' ')[0]}
              </text>
            </g>
          );
        })}

        {/* Walls */}
        {levelWalls.map((w) => (
          <line
            key={w.id}
            x1={w.start[0]}
            y1={w.start[1]}
            x2={w.end[0]}
            y2={w.end[1]}
            stroke={w.isExterior ? '#cbd5e1' : '#64748b'}
            strokeWidth={w.isExterior ? 0.65 : 0.35}
            strokeLinecap="square"
            className="pointer-events-none"
          />
        ))}

        {/* Staircase indicator */}
        {activeLevelId !== 'roof' && (
          <g className="pointer-events-none" opacity={0.7}>
            <rect x={15.5} y={15} width={3.75} height={9} fill="none" stroke="#f2b84b" strokeWidth={0.3} />
            <rect x={20.75} y={15} width={3.75} height={9} fill="none" stroke="#f2b84b" strokeWidth={0.3} />
          </g>
        )}

        {/* Walkthrough Player Marker */}
        {viewMode === 'walkthrough' && (
          <g transform={`translate(${px}, ${pz}) rotate(${yawDeg})`} className="pointer-events-none">
            <circle cx={0} cy={0} r={1.2} fill="#f2b84b" stroke="#0d1117" strokeWidth={0.35} />
            <polygon points="0,-2.6 -0.9,-0.8 0.9,-0.8" fill="#f2b84b" />
          </g>
        )}
      </svg>
    </div>
  );
};
