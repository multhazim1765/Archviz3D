import * as THREE from 'three';

function makeCanvasTex(
  kind: 'plaster' | 'wood' | 'granite' | 'stone' | 'terracotta',
  baseHex: string,
  repeat: [number, number]
): THREE.CanvasTexture | null {
  if (typeof document === 'undefined') return null;
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, size, size);

  if (kind === 'plaster') {
    for (let i = 0; i < 2000; i++) {
      const x = (i * 73) % size;
      const y = (i * 137) % size;
      ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.035)' : 'rgba(90,70,50,0.035)';
      ctx.fillRect(x, y, 2, 2);
    }
  } else if (kind === 'wood') {
    const slats = 12;
    const sw = size / slats;
    for (let s = 0; s < slats; s++) {
      ctx.fillStyle = s % 2 === 0 ? 'rgba(0,0,0,0.07)' : 'rgba(255,255,255,0.04)';
      ctx.fillRect(s * sw, 0, sw - 1, size);
      ctx.fillStyle = 'rgba(0,0,0,0.22)';
      ctx.fillRect((s + 1) * sw - 1, 0, 1, size);
    }
  } else if (kind === 'granite') {
    for (let i = 0; i < 2400; i++) {
      const x = (i * 59) % size;
      const y = (i * 101) % size;
      ctx.fillStyle = i % 3 === 0 ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.14)';
      ctx.fillRect(x, y, 2, 2);
    }
  } else if (kind === 'stone') {
    const grid = 4;
    const step = size / grid;
    ctx.strokeStyle = 'rgba(60,55,48,0.18)';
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
  } else if (kind === 'terracotta') {
    for (let i = 0; i < 1400; i++) {
      const x = (i * 67) % size;
      const y = (i * 113) % size;
      ctx.fillStyle = i % 2 === 0 ? 'rgba(255,220,190,0.05)' : 'rgba(60,20,10,0.06)';
      ctx.fillRect(x, y, 3, 2);
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeat[0], repeat[1]);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

export class TicketCounterMaterialBank {
  public readonly clipPlane = new THREE.Plane(new THREE.Vector3(0, -1, 0), 20);
  private textures: THREE.Texture[] = [];
  private mats = new Map<string, THREE.Material>();

  constructor() {
    const reg = (
      id: string,
      color: string,
      roughness: number,
      metalness: number,
      texKind?: 'plaster' | 'wood' | 'granite' | 'stone' | 'terracotta',
      repeat: [number, number] = [2, 2],
      extra: Partial<THREE.MeshStandardMaterialParameters> = {}
    ) => {
      const map = texKind ? makeCanvasTex(texKind, color, repeat) : null;
      if (map) this.textures.push(map);
      const m = new THREE.MeshStandardMaterial({
        color: new THREE.Color(color),
        roughness,
        metalness,
        ...(map ? { map } : {}),
        clippingPlanes: [],
        clipShadows: true,
        ...extra,
      });
      this.mats.set(id, m);
    };

    reg('terracotta', '#B85B37', 0.72, 0.04, 'terracotta', [2, 2]);
    reg('smooth-concrete', '#C7C2B8', 0.78, 0.02, 'plaster', [4, 4]);
    reg('ivory-plaster', '#EADDC6', 0.86, 0.02, 'plaster', [3, 3]);
    reg('teak-wood', '#765237', 0.56, 0.04, 'wood', [2, 2]);
    reg('dark-granite', '#454343', 0.24, 0.12, 'granite', [2, 2]);
    reg('stone-floor', '#B4AA9B', 0.62, 0.03, 'stone', [4, 4]);
    reg('dark-plinth', '#4F4F4C', 0.78, 0.05, 'granite', [3, 3]);
    reg('black-metal', '#292929', 0.35, 0.82);
    reg('queue-steel', '#7C8794', 0.32, 0.78);
    reg('step-stone', '#9E978B', 0.74, 0.03, 'granite', [3, 3]);
    reg('courtyard', '#827E75', 0.9, 0.02, 'granite', [10, 10]);
    reg('glass-window', '#B6D5E3', 0.06, 0.08, undefined, [1, 1], {
      transparent: true,
      opacity: 0.34,
      side: THREE.DoubleSide,
    });
    reg('monitor-screen', '#1E293B', 0.15, 0.2, undefined, [1, 1], {
      emissive: new THREE.Color('#0F172A'),
      emissiveIntensity: 0.65,
    });
    reg('warm-led', '#FFE5B4', 0.2, 0.05, undefined, [1, 1], {
      emissive: new THREE.Color('#FFD27D'),
      emissiveIntensity: 1.6,
    });
    reg('chair-fabric', '#3B4252', 0.85, 0.0);
    reg('printer-body', '#E5E7EB', 0.45, 0.05);
  }

  public get(id: string): THREE.Material {
    return this.mats.get(id) ?? this.mats.get('ivory-plaster')!;
  }

  public setClipElevation(y: number | null) {
    if (y === null) {
      for (const m of this.mats.values()) {
        m.clippingPlanes = [];
        m.needsUpdate = true;
      }
      return;
    }
    this.clipPlane.constant = y;
    for (const m of this.mats.values()) {
      m.clippingPlanes = [this.clipPlane];
      m.needsUpdate = true;
    }
  }

  public dispose() {
    for (const m of this.mats.values()) m.dispose();
    for (const t of this.textures) t.dispose();
    this.mats.clear();
    this.textures = [];
  }
}
