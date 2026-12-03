import React, { useEffect, useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { useViewerStore } from '../store/viewerStore';
import { buildCollisionBoxes, resolvePlayerMovement } from '../engine/collision/collisionEngine';

const EYE_HEIGHT = 5.3;
const PLAYER_RADIUS = 0.65;
const PLAYER_HEIGHT = 5.5;
const WALK_SPEED = 6.5;
const RUN_SPEED = 10.0;

export const WalkthroughController: React.FC = () => {
  const { camera, gl } = useThree();
  const config = useViewerStore((s) => s.config);
  const viewMode = useViewerStore((s) => s.viewMode);
  const activeLevelId = useViewerStore((s) => s.activeLevelId);
  const showFurniture = useViewerStore((s) => s.showFurniture);
  const setActiveLevelId = useViewerStore((s) => s.setActiveLevelId);
  const setWalkthroughPose = useViewerStore((s) => s.setWalkthroughPose);

  const colliders = useMemo(() => buildCollisionBoxes(config, showFurniture), [config, showFurniture]);
  const keysRef = useRef<Record<string, boolean>>({});
  const dragRef = useRef<{ active: boolean; lastX: number; lastY: number }>({
    active: false,
    lastX: 0,
    lastY: 0,
  });

  // Sync camera pose when entering walkthrough
  useEffect(() => {
    if (viewMode !== 'walkthrough') return;
    const { position, yaw, pitch } = useViewerStore.getState().walkthrough;
    camera.position.set(position[0], position[1] + EYE_HEIGHT, position[2]);
    camera.rotation.order = 'YXZ';
    camera.rotation.y = yaw;
    camera.rotation.x = pitch;
    camera.rotation.z = 0;
  }, [viewMode, camera]);

  // Keyboard & pointer look listeners
  useEffect(() => {
    if (viewMode !== 'walkthrough') return;

    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA') return;
      keysRef.current[e.code] = true;
    };
    const onKeyUp = (e: KeyboardEvent) => {
      keysRef.current[e.code] = false;
    };
    const onBlur = () => {
      keysRef.current = {};
    };

    const dom = gl.domElement;
    const onPointerDown = (e: PointerEvent) => {
      dragRef.current = { active: true, lastX: e.clientX, lastY: e.clientY };
    };
    const onPointerMove = (e: PointerEvent) => {
      if (!dragRef.current.active) return;
      const dx = e.clientX - dragRef.current.lastX;
      const dy = e.clientY - dragRef.current.lastY;
      dragRef.current.lastX = e.clientX;
      dragRef.current.lastY = e.clientY;

      const wt = useViewerStore.getState().walkthrough;
      const nextYaw = wt.yaw - dx * 0.0045;
      const nextPitch = Math.max(-1.35, Math.min(1.35, wt.pitch - dy * 0.0045));
      setWalkthroughPose(wt.position, nextYaw, nextPitch);
    };
    const onPointerUp = () => {
      dragRef.current.active = false;
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', onBlur);
    dom.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);
    window.addEventListener('pointercancel', onPointerUp);

    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onBlur);
      dom.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      window.removeEventListener('pointercancel', onPointerUp);
    };
  }, [viewMode, gl, setWalkthroughPose]);

  useFrame((_, delta) => {
    if (viewMode !== 'walkthrough') return;
    const dt = Math.min(delta, 0.05);
    const keys = keysRef.current;
    const wt = useViewerStore.getState().walkthrough;

    let fwd = wt.moveForward;
    let right = wt.moveRight;

    if (keys['KeyW'] || keys['ArrowUp']) fwd += 1;
    if (keys['KeyS'] || keys['ArrowDown']) fwd -= 1;
    if (keys['KeyD'] || keys['ArrowRight']) right += 1;
    if (keys['KeyA'] || keys['ArrowLeft']) right -= 1;

    const isSprinting = wt.sprint || Boolean(keys['ShiftLeft'] || keys['ShiftRight']);
    const speed = isSprinting ? RUN_SPEED : WALK_SPEED;

    let [px, py, pz] = wt.position;

    if (Math.abs(fwd) > 0.01 || Math.abs(right) > 0.01) {
      const len = Math.hypot(fwd, right);
      const nf = fwd / Math.max(1, len);
      const nr = right / Math.max(1, len);

      const sinY = Math.sin(wt.yaw);
      const cosY = Math.cos(wt.yaw);
      // Forward vector in Three.js when yaw=0 is (0, 0, -1)
      const dirX = -sinY * nf + cosY * nr;
      const dirZ = -cosY * nf - sinY * nr;

      const targetX = px + dirX * speed * dt;
      const targetZ = pz + dirZ * speed * dt;

      [px, py, pz] = resolvePlayerMovement(
        px,
        py,
        pz,
        targetX,
        targetZ,
        PLAYER_RADIUS,
        PLAYER_HEIGHT,
        colliders,
        config.stairs
      );

      setWalkthroughPose([px, py, pz]);

      // Sync active level automatically when climbing/descending stairs
      const inferredLevel = py >= 21.0 ? 'roof' : py >= 11.0 ? 'first' : 'ground';
      if (inferredLevel !== activeLevelId) {
        setActiveLevelId(inferredLevel);
      }
    }

    camera.position.set(px, py + EYE_HEIGHT, pz);
    camera.rotation.order = 'YXZ';
    camera.rotation.y = wt.yaw;
    camera.rotation.x = wt.pitch;
    camera.rotation.z = 0;

    // Keep Three.js Vector3 lint-clean
    void THREE.MathUtils.clamp;
  });

  return null;
};
