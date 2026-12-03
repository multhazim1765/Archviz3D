import * as THREE from 'three';
import { MaterialDef } from '../../types/house';

function createCanvasTexture(
  type: NonNullable<MaterialDef['textureType']>,
  baseColor: string,
  repeat: [number, number] = [2, 2]
): THREE.CanvasTexture | null {
  if (type === 'none' || typeof document === 'undefined') return null;

  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  ctx.fillStyle = baseColor;
  ctx.fillRect(0, 0, size, size);

  if (type === 'plaster') {
    for (let i = 0; i < 1800; i++) {
      const x = (i * 73) % size;
      const y = (i * 137) % size;
      ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.03)' : 'rgba(0,0,0,0.03)';
      ctx.fillRect(x, y, 2, 2);
    }
  } else if (type === 'wood-teak' || type === 'wood-oak') {
    const slatCount = type === 'wood-teak' ? 16 : 8;
    const slatW = size / slatCount;
    for (let s = 0; s < slatCount; s++) {
      ctx.fillStyle = s % 2 === 0 ? 'rgba(0,0,0,0.06)' : 'rgba(255,255,255,0.04)';
      ctx.fillRect(s * slatW, 0, slatW - 1, size);
      ctx.fillStyle = 'rgba(0,0,0,0.22)';
      ctx.fillRect((s + 1) * slatW - 1.5, 0, 1.5, size);
    }
  } else if (type === 'marble') {
    ctx.strokeStyle = 'rgba(180, 165, 145, 0.25)';
    ctx.lineWidth = 1.5;
    for (let v = 0; v < 6; v++) {
      ctx.beginPath();
      ctx.moveTo(0, (v * 47) % size);
      ctx.bezierCurveTo(size * 0.3, ((v * 83) % size), size * 0.7, ((v * 29) % size), size, ((v * 61) % size));
      ctx.stroke();
    }
  } else if (type === 'tile' || type === 'pavers') {
    const grid = type === 'tile' ? 4 : 6;
    const step = size / grid;
    ctx.strokeStyle = 'rgba(0,0,0,0.14)';
    ctx.lineWidth = 2;
    for (let i = 0; i <= grid; i++) {
      ctx.beginPath();
      ctx.moveTo(i * step, 0);
      ctx.lineTo(i * step, size);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(0, i * step);
      ctx.lineTo(size, i * step);
      ctx.stroke();
    }
  } else if (type === 'stone' || type === 'asphalt') {
    for (let i = 0; i < 2400; i++) {
      const x = (i * 53) % size;
      const y = (i * 97) % size;
      ctx.fillStyle = i % 3 === 0 ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.08)';
      ctx.fillRect(x, y, 3, 2);
    }
  } else if (type === 'grass') {
    for (let i = 0; i < 2600; i++) {
      const x = (i * 61) % size;
      const y = (i * 113) % size;
      ctx.fillStyle = i % 2 === 0 ? 'rgba(145, 180, 110, 0.16)' : 'rgba(45, 75, 35, 0.16)';
      ctx.fillRect(x, y, 2, 4);
    }
  } else if (type === 'fabric') {
    ctx.strokeStyle = 'rgba(0,0,0,0.04)';
    ctx.lineWidth = 1;
    for (let i = 0; i < size; i += 4) {
      ctx.beginPath();
      ctx.moveTo(i, 0);
      ctx.lineTo(i, size);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(0, i);
      ctx.lineTo(size, i);
      ctx.stroke();
    }
  } else if (type === 'solar') {
    const cols = 6;
    const rows = 10;
    ctx.strokeStyle = 'rgba(180, 210, 255, 0.35)';
    ctx.lineWidth = 1.5;
    for (let c = 0; c <= cols; c++) {
      ctx.beginPath();
      ctx.moveTo((c * size) / cols, 0);
      ctx.lineTo((c * size) / cols, size);
      ctx.stroke();
    }
    for (let r = 0; r <= rows; r++) {
      ctx.beginPath();
      ctx.moveTo(0, (r * size) / rows);
      ctx.lineTo(size, (r * size) / rows);
      ctx.stroke();
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeat[0], repeat[1]);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tex;
}

export class MaterialLibrary {
  private materials = new Map<string, THREE.MeshStandardMaterial>();
  private textures: THREE.Texture[] = [];
  public readonly clipPlane = new THREE.Plane(new THREE.Vector3(0, -1, 0), 100);
  private clippingActive = false;

  constructor(defs: MaterialDef[]) {
    for (const def of defs) {
      const map = def.textureType ? createCanvasTexture(def.textureType, def.color, def.textureRepeat) : null;
      if (map) this.textures.push(map);

      const mat = new THREE.MeshStandardMaterial({
        color: new THREE.Color(def.color),
        roughness: def.roughness,
        metalness: def.metalness,
        ...(map ? { map } : {}),
        transparent: def.transparent ?? false,
        opacity: def.opacity ?? 1,
        side: def.transparent ? THREE.DoubleSide : THREE.FrontSide,
        clippingPlanes: [],
        clipShadows: true,
      });

      if (def.id === 'warm-light') {
        mat.emissive = new THREE.Color('#FFCF87');
        mat.emissiveIntensity = 1.6;
      }

      this.materials.set(def.id, mat);
    }
  }

  public get(id: string): THREE.MeshStandardMaterial {
    return this.materials.get(id) ?? this.materials.get('warm-white-plaster')!;
  }

  public setClipElevation(elevationY: number | null) {
    if (elevationY === null) {
      if (this.clippingActive) {
        this.clippingActive = false;
        for (const mat of this.materials.values()) {
          mat.clippingPlanes = [];
          mat.needsUpdate = true;
        }
      }
      return;
    }

    this.clipPlane.constant = elevationY;
    if (!this.clippingActive) {
      this.clippingActive = true;
      for (const mat of this.materials.values()) {
        mat.clippingPlanes = [this.clipPlane];
        mat.needsUpdate = true;
      }
    }
  }

  public dispose() {
    for (const mat of this.materials.values()) mat.dispose();
    for (const tex of this.textures) tex.dispose();
    this.materials.clear();
    this.textures = [];
  }
}
