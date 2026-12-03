import React, { Suspense, useMemo } from 'react';
import * as THREE from 'three';
import { Canvas } from '@react-three/fiber';
import { OrthographicCamera, PerspectiveCamera } from '@react-three/drei';
import { useViewerStore } from '../store/viewerStore';
import { getQualityProfile } from '../engine/assets/quality/QualityManager';
import { SunLighting } from './SunLighting';
import { VillaModel } from './VillaModel';
import { CameraRig } from './CameraRig';
import { WalkthroughController } from './WalkthroughController';

function checkWebGLSupport(): boolean {
  if (typeof document === 'undefined') return true;
  try {
    const canvas = document.createElement('canvas');
    return Boolean(window.WebGLRenderingContext && (canvas.getContext('webgl2') || canvas.getContext('webgl')));
  } catch {
    return false;
  }
}

export const Viewport3D: React.FC = () => {
  const viewMode = useViewerStore((s) => s.viewMode);
  const qualityPreset = useViewerStore((s) => s.qualityPreset);
  const quality = useMemo(() => getQualityProfile(qualityPreset), [qualityPreset]);
  const webglSupported = useMemo(() => checkWebGLSupport(), []);

  if (!webglSupported) {
    return (
      <div className="w-full h-full flex items-center justify-center bg-[#0d1117] text-slate-200 p-6">
        <div className="max-w-md text-center space-y-3 border border-slate-700 rounded-xl p-6 bg-[#171e28]">
          <h2 className="text-lg font-semibold text-[#f2b84b]">WebGL Unavailable</h2>
          <p className="text-sm text-slate-300">
            Your browser or device does not currently support hardware-accelerated WebGL, which is required for the 3D Aurelia Villa viewer.
          </p>
        </div>
      </div>
    );
  }

  const isPlan = viewMode === 'plan';

  return (
    <div className="relative w-full h-full bg-[#10161e]">
      <Canvas
        shadows
        dpr={quality.dpr}
        gl={{
          antialias: true,
          preserveDrawingBuffer: true,
          powerPreference: 'high-performance',
          toneMapping: THREE.ACESFilmicToneMapping,
          toneMappingExposure: 1.05,
        }}
        onCreated={({ gl }) => {
          gl.localClippingEnabled = true;
        }}
      >
        {isPlan ? (
          <OrthographicCamera makeDefault position={[20, 85, 22.501]} zoom={13} near={0.1} far={250} />
        ) : (
          <PerspectiveCamera makeDefault position={[58, 35, -36]} fov={48} near={0.2} far={350} />
        )}

        <Suspense fallback={null}>
          <SunLighting />
          <VillaModel />
          <CameraRig />
          <WalkthroughController />
        </Suspense>
      </Canvas>
    </div>
  );
};
