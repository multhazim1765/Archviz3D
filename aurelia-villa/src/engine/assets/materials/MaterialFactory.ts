import * as THREE from 'three';

/**
 * Shared PBR & Physical material palette for upgraded vehicles, furniture,
 * kitchen, bathroom, lighting, and landscaping assets.
 */
export class AssetMaterialBank {
  public readonly mats = new Map<string, THREE.Material>();

  constructor(clipPlane?: THREE.Plane) {
    const planes = clipPlane ? [clipPlane] : [];

    const std = (
      id: string,
      color: string,
      roughness: number,
      metalness = 0,
      extra: Partial<THREE.MeshStandardMaterialParameters> = {}
    ) => {
      const m = new THREE.MeshStandardMaterial({
        color: new THREE.Color(color),
        roughness,
        metalness,
        clippingPlanes: planes,
        clipShadows: true,
        ...extra,
      });
      this.mats.set(id, m);
      return m;
    };

    const phys = (
      id: string,
      color: string,
      roughness: number,
      metalness = 0,
      extra: Partial<THREE.MeshPhysicalMaterialParameters> = {}
    ) => {
      const m = new THREE.MeshPhysicalMaterial({
        color: new THREE.Color(color),
        roughness,
        metalness,
        clippingPlanes: planes,
        clipShadows: true,
        ...extra,
      });
      this.mats.set(id, m);
      return m;
    };

    // Automotive
    phys('car-paint-graphite', '#333942', 0.24, 0.55, { clearcoat: 0.9, clearcoatRoughness: 0.1 });
    phys('car-paint-pearl', '#EAECEF', 0.2, 0.35, { clearcoat: 0.95, clearcoatRoughness: 0.08 });
    phys('car-glass', '#18242E', 0.06, 0.15, { transparent: true, opacity: 0.72, clearcoat: 1.0 });
    std('car-tyre', '#1C1E22', 0.88, 0.02);
    std('car-rim', '#C8CFD8', 0.2, 0.9);
    std('car-black-trim', '#17191D', 0.68, 0.08);
    std('car-chrome', '#E2E7EE', 0.12, 0.95);
    std('car-headlight', '#FFF6E0', 0.1, 0.1, { emissive: new THREE.Color('#FFF2CC'), emissiveIntensity: 1.8 });
    std('car-taillight', '#D92626', 0.18, 0.1, { emissive: new THREE.Color('#FF2A2A'), emissiveIntensity: 1.4 });
    std('plate-white', '#F3F4F6', 0.45, 0.02);

    // Furniture & Upholstery
    std('upholstery-sand', '#DDD1C0', 0.9, 0.0);
    std('upholstery-slate', '#3E4C5E', 0.86, 0.0);
    std('upholstery-teal', '#2C5E6B', 0.86, 0.0);
    std('pillow-mustard', '#D69E2E', 0.88, 0.0);
    std('pillow-charcoal', '#2D3748', 0.88, 0.0);
    std('leather-cognac', '#8B5A3C', 0.48, 0.05);
    std('wood-walnut', '#6E472B', 0.52, 0.04);
    std('wood-teak', '#A67C52', 0.55, 0.04);
    std('wood-oak', '#C4A484', 0.55, 0.03);
    std('laminate-sage', '#7A8C7D', 0.45, 0.05);
    std('laminate-cream', '#EDE8DF', 0.4, 0.04);
    std('linen-white', '#F5F2EB', 0.9, 0.0);
    std('duvet-navy', '#263B59', 0.88, 0.0);
    std('duvet-beige', '#C8B8A2', 0.88, 0.0);
    std('curtain-sheer', '#EFECE6', 0.85, 0.0, { transparent: true, opacity: 0.88, side: THREE.DoubleSide });
    std('brass', '#C9A24D', 0.25, 0.88);
    std('metal-black', '#1D2229', 0.42, 0.78);
    std('steel-brushed', '#B9C0C8', 0.28, 0.88);
    std('chrome', '#E6EBF2', 0.1, 0.96);

    // Kitchen & Bath
    std('quartz-white', '#F4F1EA', 0.18, 0.04);
    std('granite-black', '#202328', 0.2, 0.1);
    phys('ceramic-sanitary', '#F7F8FA', 0.14, 0.04, { clearcoat: 0.65, clearcoatRoughness: 0.12 });
    std('basin-inner', '#DFE4EA', 0.25, 0.05);
    std('mirror', '#DCE4EE', 0.03, 0.96);
    phys('glass-clear', '#B6D5E3', 0.05, 0.08, { transparent: true, opacity: 0.34, side: THREE.DoubleSide });
    std('tv-bezel', '#14171C', 0.32, 0.5);
    std('tv-screen', '#1E293B', 0.15, 0.2, { emissive: new THREE.Color('#0F172A'), emissiveIntensity: 0.6 });

    // Lighting & Foliage
    std('lamp-shade', '#F5EFE2', 0.72, 0.0, { emissive: new THREE.Color('#FFD9A0'), emissiveIntensity: 0.55 });
    std('bulb-glow', '#FFE6B8', 0.15, 0.05, { emissive: new THREE.Color('#FFD584'), emissiveIntensity: 1.7 });
    std('pot-terracotta', '#A65E46', 0.78, 0.02);
    std('soil', '#3F3124', 0.95, 0.0);
    std('foliage-dark', '#3A6332', 0.82, 0.0);
    std('foliage-mid', '#4F7F42', 0.8, 0.0);
    std('foliage-light', '#6C9A55', 0.78, 0.0);
    std('bark', '#5E4534', 0.9, 0.0);
  }

  public get(id: string): THREE.Material {
    return this.mats.get(id) ?? this.mats.get('wood-oak')!;
  }

  public setClipPlane(clipPlane: THREE.Plane | null) {
    const planes = clipPlane ? [clipPlane] : [];
    for (const mat of this.mats.values()) {
      mat.clippingPlanes = planes;
      mat.needsUpdate = true;
    }
  }

  public dispose() {
    for (const mat of this.mats.values()) {
      mat.dispose();
    }
    this.mats.clear();
  }
}
