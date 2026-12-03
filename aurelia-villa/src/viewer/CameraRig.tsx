import React, { useEffect, useRef } from 'react';
import { OrbitControls } from '@react-three/drei';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib';
import { useViewerStore } from '../store/viewerStore';

const CENTER = new THREE.Vector3(20, 10, 22.5);

export const CameraRig: React.FC = () => {
  const { camera, gl, scene } = useThree();
  const controlsRef = useRef<OrbitControlsImpl | null>(null);

  const viewMode = useViewerStore((s) => s.viewMode);
  const activeLevelId = useViewerStore((s) => s.activeLevelId);
  const selectedRoomId = useViewerStore((s) => s.selectedRoomId);
  const cameraPreset = useViewerStore((s) => s.cameraPreset);
  const cameraRequestNonce = useViewerStore((s) => s.cameraRequestNonce);
  const autoRotate = useViewerStore((s) => s.autoRotate);
  const config = useViewerStore((s) => s.config);
  const screenshotRequested = useViewerStore((s) => s.screenshotRequested);
  const setPerformanceStats = useViewerStore((s) => s.setPerformanceStats);

  const animRef = useRef<{
    active: boolean;
    targetPos: THREE.Vector3;
    targetLook: THREE.Vector3;
  }>({
    active: false,
    targetPos: new THREE.Vector3(62, 34, -36),
    targetLook: CENTER.clone(),
  });

  // Compute camera target whenever preset, mode, level, or selected room changes
  useEffect(() => {
    if (viewMode === 'walkthrough') {
      animRef.current.active = false;
      return;
    }

    const level = config.levels.find((l) => l.id === activeLevelId) ?? config.levels[0];
    const room = selectedRoomId ? config.rooms.find((r) => r.id === selectedRoomId) : null;

    if (room) {
      const [rx, rz, rw, rd] = room.zone;
      const roomCenter = new THREE.Vector3(rx + rw / 2, level.elevation + 2.5, rz + rd / 2);
      if (viewMode === 'plan') {
        animRef.current.targetPos.set(roomCenter.x, level.elevation + 55, roomCenter.z + 0.01);
        animRef.current.targetLook.copy(roomCenter);
      } else {
        animRef.current.targetPos.set(roomCenter.x + 18, level.elevation + 20, roomCenter.z - 18);
        animRef.current.targetLook.copy(roomCenter);
      }
      animRef.current.active = true;
      return;
    }

    if (viewMode === 'plan') {
      animRef.current.targetPos.set(20, level.elevation + 72, 22.501);
      animRef.current.targetLook.set(20, level.elevation, 22.5);
      animRef.current.active = true;
      return;
    }

    const lookY = viewMode === 'dollhouse' ? level.elevation + 3.0 : 11.0;
    const look = new THREE.Vector3(20, lookY, 22.5);

    switch (cameraPreset) {
      case 'front':
        animRef.current.targetPos.set(20, lookY + 8, -44);
        break;
      case 'back':
        animRef.current.targetPos.set(20, lookY + 10, 92);
        break;
      case 'left':
        animRef.current.targetPos.set(-48, lookY + 10, 22.5);
        break;
      case 'right':
        animRef.current.targetPos.set(88, lookY + 10, 22.5);
        break;
      case 'top':
        animRef.current.targetPos.set(20, 95, 22.51);
        break;
      case 'home':
      default:
        animRef.current.targetPos.set(58, lookY + 24, -36);
        break;
    }
    animRef.current.targetLook.copy(look);
    animRef.current.active = true;
  }, [viewMode, activeLevelId, selectedRoomId, cameraPreset, cameraRequestNonce, config]);

  // Screenshot PNG export
  useEffect(() => {
    if (screenshotRequested === 0) return;
    gl.render(scene, camera);
    const dataUrl = gl.domElement.toDataURL('image/png');
    const a = document.createElement('a');
    const ts = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19);
    a.href = dataUrl;
    a.download = `aurelia-villa-${activeLevelId}-${viewMode}-${ts}.png`;
    a.click();
  }, [screenshotRequested, gl, scene, camera, activeLevelId, viewMode]);

  // Smooth camera transition + periodic performance metrics
  const frameCountRef = useRef(0);
  useFrame((_, delta) => {
    if (animRef.current.active && viewMode !== 'walkthrough') {
      const alpha = 1 - Math.exp(-6.5 * Math.min(delta, 0.05));
      camera.position.lerp(animRef.current.targetPos, alpha);
      if (controlsRef.current) {
        controlsRef.current.target.lerp(animRef.current.targetLook, alpha);
        controlsRef.current.update();
      }
      if (camera.position.distanceTo(animRef.current.targetPos) < 0.15) {
        animRef.current.active = false;
      }
    }

    frameCountRef.current += 1;
    if (frameCountRef.current % 45 === 0) {
      setPerformanceStats(gl.info.render.calls, gl.info.render.triangles);
    }
  });

  if (viewMode === 'walkthrough') return null;

  return (
    <OrbitControls
      ref={controlsRef}
      makeDefault
      enableDamping
      dampingFactor={0.07}
      autoRotate={autoRotate}
      autoRotateSpeed={0.9}
      enableRotate={viewMode !== 'plan'}
      minDistance={10}
      maxDistance={150}
      maxPolarAngle={viewMode === 'plan' ? 0.01 : Math.PI * 0.485}
      onStart={() => {
        animRef.current.active = false;
      }}
    />
  );
};
