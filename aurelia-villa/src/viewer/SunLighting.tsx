import React, { useMemo } from 'react';
import * as THREE from 'three';
import { useViewerStore } from '../store/viewerStore';
import { getQualityProfile } from '../engine/assets/quality/QualityManager';

export const SunLighting: React.FC = () => {
  const sunTimeHours = useViewerStore((s) => s.sunTimeHours);
  const qualityPreset = useViewerStore((s) => s.qualityPreset);
  const quality = useMemo(() => getQualityProfile(qualityPreset), [qualityPreset]);

  const sunState = useMemo(() => {
    // 7.0 (7:00 AM) -> t = 0 (East, -Z), 12.75 (12:45 PM) -> t = 0.5 (Overhead), 18.5 (6:30 PM) -> t = 1 (West, +Z)
    const t = (sunTimeHours - 7.0) / 11.5;
    const angle = t * Math.PI; // 0 to PI

    const radius = 95;
    const z = -Math.cos(angle) * radius; // -Z (East/Front) in morning, +Z (West/Rear) in evening
    const y = Math.max(12, Math.sin(angle) * radius);
    const x = 20 + Math.sin(angle * 0.7) * 28; // Slight southern arc

    // Warmth & intensity curve
    const elevationFactor = Math.sin(angle);
    const dirIntensity = 1.1 + elevationFactor * 1.4;
    const ambIntensity = 0.45 + elevationFactor * 0.35;

    const morningEveningColor = new THREE.Color('#ffb978');
    const middayColor = new THREE.Color('#fff9ef');
    const sunColor = morningEveningColor.clone().lerp(middayColor, Math.min(1, elevationFactor * 1.35));

    const skyHorizon = new THREE.Color('#273447');
    const skyDay = new THREE.Color('#b8d4ea');
    const skyColor = skyHorizon.clone().lerp(skyDay, Math.min(1, elevationFactor * 1.2 + 0.25));

    return {
      position: [x, y, 22.5 + z] as [number, number, number],
      dirIntensity,
      ambIntensity,
      sunColor,
      skyColor,
    };
  }, [sunTimeHours]);

  return (
    <>
      <color attach="background" args={[sunState.skyColor.getStyle()]} />
      <hemisphereLight args={['#dcebff', '#4a453b', sunState.ambIntensity]} />
      <directionalLight
        position={sunState.position}
        intensity={sunState.dirIntensity}
        color={sunState.sunColor}
        castShadow
        shadow-mapSize={[quality.shadowMapSize, quality.shadowMapSize]}
        shadow-camera-near={5}
        shadow-camera-far={240}
        shadow-camera-left={-55}
        shadow-camera-right={55}
        shadow-camera-top={55}
        shadow-camera-bottom={-55}
        shadow-bias={-0.0005}
      />
      {/* Interior fill lights across Ground & First floors */}
      <pointLight position={[7.5, 11.0, 9.0]} intensity={22} distance={32} color="#ffe7c2" />
      <pointLight position={[32.5, 10.5, 9.0]} intensity={16} distance={28} color="#ffe7c2" />
      <pointLight position={[20.0, 10.5, 24.0]} intensity={14} distance={28} color="#ffe7c2" />
      <pointLight position={[32.5, 10.5, 36.0]} intensity={16} distance={28} color="#ffe7c2" />
      <pointLight position={[7.5, 10.5, 37.0]} intensity={14} distance={28} color="#ffe7c2" />
      <pointLight position={[32.5, 21.0, 12.0]} intensity={18} distance={30} color="#ffe7c2" />
      <pointLight position={[7.5, 21.0, 24.0]} intensity={18} distance={30} color="#ffe7c2" />
      <pointLight position={[20.0, 21.0, 33.5]} intensity={16} distance={28} color="#ffe7c2" />
      <pointLight position={[7.5, 21.0, 37.5]} intensity={16} distance={28} color="#ffe7c2" />
      <pointLight position={[32.5, 21.0, 37.5]} intensity={16} distance={28} color="#ffe7c2" />
    </>
  );
};
