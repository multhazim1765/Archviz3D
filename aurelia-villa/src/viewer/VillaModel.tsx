import React, { useEffect, useMemo } from 'react';
import { Html } from '@react-three/drei';
import { ThreeEvent } from '@react-three/fiber';
import * as THREE from 'three';
import { useViewerStore } from '../store/viewerStore';
import { MaterialLibrary } from '../engine/materials/materialLibrary';
import { AssetMaterialBank } from '../engine/assets/materials/MaterialFactory';
import { getQualityProfile } from '../engine/assets/quality/QualityManager';
import { buildWallGroup } from '../engine/geometry/wallBuilder';
import { buildSlabGroup } from '../engine/geometry/slabBuilder';
import { buildStaircaseGroup } from '../engine/geometry/stairBuilder';
import { buildFacadeDetailsGroup } from '../engine/geometry/facadeBuilder';
import { buildLandscapeGroup } from '../engine/geometry/landscapeBuilder';
import { buildFurnitureItem } from '../engine/furniture/furnitureBuilder';
import { registerVillaExportGetter } from '../engine/export/villaExportRef';

export const VillaModel: React.FC = () => {
  const config = useViewerStore((s) => s.config);
  const viewMode = useViewerStore((s) => s.viewMode);
  const activeLevelId = useViewerStore((s) => s.activeLevelId);
  const selectedRoomId = useViewerStore((s) => s.selectedRoomId);
  const dollhouseCutOffset = useViewerStore((s) => s.dollhouseCutOffset);
  const showFurniture = useViewerStore((s) => s.showFurniture);
  const showLabels = useViewerStore((s) => s.showLabels);
  const qualityPreset = useViewerStore((s) => s.qualityPreset);
  const selectRoom = useViewerStore((s) => s.selectRoom);
  const setWalkthroughPose = useViewerStore((s) => s.setWalkthroughPose);

  const quality = useMemo(() => getQualityProfile(qualityPreset), [qualityPreset]);
  const materials = useMemo(() => new MaterialLibrary(config.materials), [config.materials]);
  const assetMats = useMemo(() => new AssetMaterialBank(), []);

  useEffect(() => {
    return () => {
      materials.dispose();
      assetMats.dispose();
    };
  }, [materials, assetMats]);

  // Build procedural architectural groups once from configuration
  const built = useMemo(() => {
    const levelMap = new Map(config.levels.map((l) => [l.id, l]));
    const openingsByWall = new Map<string, typeof config.openings>();
    for (const op of config.openings) {
      const list = openingsByWall.get(op.wallId) ?? [];
      list.push(op);
      openingsByWall.set(op.wallId, list);
    }

    const wallsByLevel: Record<string, THREE.Group> = {};
    const slabsByLevel: Record<string, THREE.Group> = {};
    const furnitureByLevel: Record<string, THREE.Group> = {};

    for (const lvl of config.levels) {
      wallsByLevel[lvl.id] = new THREE.Group();
      slabsByLevel[lvl.id] = new THREE.Group();
      furnitureByLevel[lvl.id] = new THREE.Group();
    }

    for (const wall of config.walls) {
      const lvl = levelMap.get(wall.levelId);
      if (!lvl) continue;
      wallsByLevel[lvl.id].add(buildWallGroup(wall, openingsByWall.get(wall.id) ?? [], lvl, materials, assetMats));
    }

    for (const slab of config.slabs) {
      if (slabsByLevel[slab.levelId]) {
        slabsByLevel[slab.levelId].add(buildSlabGroup(slab, materials));
      }
    }

    const stairsByFromLevel: Record<string, THREE.Group> = {};
    for (const stair of config.stairs) {
      if (!stairsByFromLevel[stair.fromLevelId]) {
        stairsByFromLevel[stair.fromLevelId] = new THREE.Group();
      }
      stairsByFromLevel[stair.fromLevelId].add(buildStaircaseGroup(stair, materials));
    }

    for (const item of config.furniture) {
      const lvl = levelMap.get(item.levelId);
      if (!lvl || !furnitureByLevel[lvl.id]) continue;
      furnitureByLevel[lvl.id].add(buildFurnitureItem(item, lvl.elevation, materials, assetMats, quality));
    }

    const facade = buildFacadeDetailsGroup(materials);
    const landscape = buildLandscapeGroup(materials, assetMats, quality);

    return {
      wallsByLevel,
      slabsByLevel,
      stairsByFromLevel,
      furnitureByLevel,
      facade,
      landscape,
    };
  }, [config, materials, assetMats, quality]);

  // Register unclipped full-building export handle (all levels, regardless of dollhouse/plan view)
  useEffect(() => {
    registerVillaExportGetter(() => {
      const full = new THREE.Group();
      full.name = 'aurelia-villa-full';
      for (const lvl of config.levels) {
        const lg = new THREE.Group();
        lg.name = `level-${lvl.id}`;
        if (built.slabsByLevel[lvl.id]) lg.add(built.slabsByLevel[lvl.id].clone(true));
        if (built.wallsByLevel[lvl.id]) lg.add(built.wallsByLevel[lvl.id].clone(true));
        if (built.stairsByFromLevel[lvl.id]) lg.add(built.stairsByFromLevel[lvl.id].clone(true));
        if (built.furnitureByLevel[lvl.id]) lg.add(built.furnitureByLevel[lvl.id].clone(true));
        full.add(lg);
      }
      full.add(built.facade.groundFacade.clone(true));
      full.add(built.facade.firstFacade.clone(true));
      full.add(built.facade.roofFacade.clone(true));
      return full;
    });
    return () => registerVillaExportGetter(null);
  }, [built, config.levels]);

  // Apply Dollhouse horizontal clipping plane to both architectural and asset materials
  useEffect(() => {
    const activeLevel = config.levels.find((l) => l.id === activeLevelId);
    if (viewMode === 'dollhouse' && activeLevel) {
      materials.setClipElevation(activeLevel.elevation + dollhouseCutOffset);
      assetMats.setClipPlane(materials.clipPlane);
    } else if (viewMode === 'plan' && activeLevel) {
      materials.setClipElevation(activeLevel.elevation + activeLevel.clearHeight - 0.5);
      assetMats.setClipPlane(materials.clipPlane);
    } else {
      materials.setClipElevation(null);
      assetMats.setClipPlane(null);
    }
  }, [viewMode, activeLevelId, dollhouseCutOffset, config.levels, materials, assetMats]);

  const activeLevelIdx = config.levels.findIndex((l) => l.id === activeLevelId);
  const isLevelVisible = (lvlId: string) => {
    if (viewMode === 'exterior' || viewMode === 'walkthrough') return true;
    const idx = config.levels.findIndex((l) => l.id === lvlId);
    if (viewMode === 'plan') return idx === activeLevelIdx;
    // Dollhouse shows active level and below
    return idx <= activeLevelIdx;
  };

  const showLandscape = viewMode === 'exterior' || viewMode === 'walkthrough';
  const activeRooms = config.rooms.filter((r) => r.levelId === activeLevelId);
  const selectedRoom = config.rooms.find((r) => r.id === selectedRoomId);

  const handleRoomClick = (roomId: string) => (e: ThreeEvent<MouseEvent>) => {
    if (viewMode === 'walkthrough') return;
    e.stopPropagation();
    selectRoom(roomId, true);
  };

  const handleFloorDoubleClick = (isVoid: boolean | undefined, levelElevation: number) => (e: ThreeEvent<MouseEvent>) => {
    if (viewMode !== 'walkthrough' || isVoid) return;
    e.stopPropagation();
    setWalkthroughPose([e.point.x, levelElevation, e.point.z]);
  };

  return (
    <group name="aurelia-villa-root">
      {showLandscape && <primitive object={built.landscape} />}

      {config.levels.map((lvl) => {
        if (!isLevelVisible(lvl.id)) return null;
        return (
          <group key={lvl.id} name={`level-${lvl.id}`}>
            <primitive object={built.slabsByLevel[lvl.id]} />
            <primitive object={built.wallsByLevel[lvl.id]} />
            {built.stairsByFromLevel[lvl.id] && <primitive object={built.stairsByFromLevel[lvl.id]} />}
            {showFurniture && <primitive object={built.furnitureByLevel[lvl.id]} />}
          </group>
        );
      })}

      {/* Facade architectural detailing per level */}
      {isLevelVisible('ground') && <primitive object={built.facade.groundFacade} />}
      {isLevelVisible('first') && <primitive object={built.facade.firstFacade} />}
      {isLevelVisible('roof') && <primitive object={built.facade.roofFacade} />}

      {/* Interactive floor picking, double-click walk-to-point & selected room highlight */}
      {activeRooms.map((room) => {
        const [rx, rz, rw, rd] = room.zone;
        const lvl = config.levels.find((l) => l.id === room.levelId);
        const y = (lvl?.elevation ?? 1.5) + 0.08;
        const isSelected = viewMode !== 'walkthrough' && room.id === selectedRoomId;
        return (
          <mesh
            key={`pick-${room.id}`}
            position={[rx + rw / 2, y, rz + rd / 2]}
            rotation={[-Math.PI / 2, 0, 0]}
            onClick={handleRoomClick(room.id)}
            onDoubleClick={handleFloorDoubleClick(room.isVoid, lvl?.elevation ?? 1.5)}
          >
            <planeGeometry args={[rw - 0.4, rd - 0.4]} />
            <meshBasicMaterial
              color={isSelected ? '#f2b84b' : '#ffffff'}
              transparent
              opacity={isSelected ? 0.24 : 0.0}
              depthWrite={false}
            />
          </mesh>
        );
      })}

      {/* 3D Room Labels for Active Level */}
      {showLabels &&
        viewMode !== 'walkthrough' &&
        activeRooms.map((room) => {
          const [rx, rz, rw, rd] = room.zone;
          const lvl = config.levels.find((l) => l.id === room.levelId);
          const labelY = (lvl?.elevation ?? 1.5) + (viewMode === 'plan' ? 1.5 : 4.2);
          const isSelected = selectedRoom?.id === room.id;

          return (
            <Html
              key={`lbl-${room.id}`}
              position={[rx + rw / 2, labelY, rz + rd / 2]}
              center
              distanceFactor={viewMode === 'plan' ? undefined : 48}
              zIndexRange={[10, 0]}
            >
              <button
                type="button"
                onClick={() => selectRoom(room.id, true)}
                className={`px-2 py-0.5 rounded-full text-[11px] font-medium whitespace-nowrap transition-all shadow-md border ${
                  isSelected
                    ? 'bg-[#f2b84b] text-[#0d1117] border-[#f2b84b] scale-105'
                    : 'bg-[#0d1117]/85 text-slate-100 border-slate-600/70 hover:border-[#f2b84b]'
                }`}
              >
                {room.name}
              </button>
            </Html>
          );
        })}
    </group>
  );
};
