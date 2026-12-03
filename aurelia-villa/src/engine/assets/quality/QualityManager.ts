export type QualityPreset = 'low' | 'medium' | 'high';

export interface QualityProfile {
  preset: QualityPreset;
  label: string;
  dpr: [number, number];
  shadowMapSize: number;
  roundedSegments: number;
  curveSegments: number;
  foliageClusters: number;
  enableEnvironment: boolean;
}

const PROFILES: Record<QualityPreset, QualityProfile> = {
  low: {
    preset: 'low',
    label: 'Low (Mobile)',
    dpr: [1, 1],
    shadowMapSize: 1024,
    roundedSegments: 1,
    curveSegments: 10,
    foliageClusters: 3,
    enableEnvironment: false,
  },
  medium: {
    preset: 'medium',
    label: 'Medium (Balanced)',
    dpr: [1, 1.5],
    shadowMapSize: 2048,
    roundedSegments: 2,
    curveSegments: 16,
    foliageClusters: 5,
    enableEnvironment: true,
  },
  high: {
    preset: 'high',
    label: 'High (Studio)',
    dpr: [1, 2],
    shadowMapSize: 2048,
    roundedSegments: 3,
    curveSegments: 24,
    foliageClusters: 7,
    enableEnvironment: true,
  },
};

export function getQualityProfile(preset: QualityPreset): QualityProfile {
  return PROFILES[preset];
}
