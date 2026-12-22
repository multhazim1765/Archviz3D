import * as THREE from 'three';
import { GLTFExporter } from 'three/examples/jsm/exporters/GLTFExporter.js';
import { OBJExporter } from 'three/examples/jsm/exporters/OBJExporter.js';
import { STLExporter } from 'three/examples/jsm/exporters/STLExporter.js';

export interface ExportOptions {
  /** Scale factor to convert scene units to metres (1.0 for Ticket Counter, 0.3048 for Aurelia Villa) */
  scaleToMeters: number;
  includeFurniture: boolean;
  includeGround: boolean;
  /** Group/object names to exclude (ground, helpers, labels, colliders, etc.) */
  excludeNames?: string[];
  projectName: string;
  projectId: string;
}

export interface ExportStats {
  meshes: number;
  groups: number;
  triangles: number;
  bytes: number;
}

export interface DxfLine {
  layer: string;
  x1: number;
  y1: number;
  x2: number;
  y2: number;
}

export interface DxfText {
  layer: string;
  x: number;
  y: number;
  height: number;
  text: string;
}

export interface DxfDrawingSpec {
  projectName: string;
  units: 'meters';
  lines: DxfLine[];
  texts: DxfText[];
}

const DEFAULT_EXCLUDE_SUBSTRINGS = [
  'collision',
  'collider',
  'nav-helper',
  'walk-helper',
  'dimension',
  'dim-',
  'highlight',
  'room-pick',
  'label',
];

const GROUND_SUBSTRINGS = ['courtyard', 'ground-plane', 'site-ground', 'plot-base', 'landscape-ground'];

function shouldExcludeObject(obj: THREE.Object3D, opts: ExportOptions): boolean {
  if (obj instanceof THREE.Light || obj instanceof THREE.Camera) return true;
  const n = (obj.name || '').toLowerCase();
  for (const sub of DEFAULT_EXCLUDE_SUBSTRINGS) {
    if (n.includes(sub)) return true;
  }
  if (!opts.includeFurniture && (n.includes('furniture') || n.includes('chair') || n.includes('table') || n.includes('sofa') || n.includes('bed'))) {
    return true;
  }
  if (!opts.includeGround) {
    for (const sub of GROUND_SUBSTRINGS) {
      if (n.includes(sub)) return true;
    }
  }
  if (opts.excludeNames?.some((ex) => n === ex.toLowerCase())) return true;
  return false;
}

function cloneMaterialNoClip(mat: THREE.Material): THREE.Material {
  const c = mat.clone();
  c.clippingPlanes = [];
  c.clipShadows = false;
  c.needsUpdate = true;
  return c;
}

/**
 * Clones a Three.js hierarchy into a clean metre-scaled architectural export root.
 * Removes clipping planes, lights, cameras, helpers, labels, and (by default) ground meshes.
 */
export function buildCleanExportRoot(source: THREE.Object3D, opts: ExportOptions): {
  root: THREE.Group;
  meshes: number;
  groups: number;
  triangles: number;
  dispose: () => void;
} {
  const clonedMaterials: THREE.Material[] = [];
  let meshes = 0;
  let groups = 0;
  let triangles = 0;

  const root = new THREE.Group();
  root.name = opts.projectName.replace(/[^a-zA-Z0-9_-]/g, '_');

  const cloneBranch = (src: THREE.Object3D, targetParent: THREE.Object3D) => {
    for (const child of src.children) {
      if (shouldExcludeObject(child, opts)) continue;

      if (child instanceof THREE.Mesh) {
        if (!child.geometry) continue;
        const geom = child.geometry.clone();
        const mat = Array.isArray(child.material)
          ? child.material.map((m) => {
              const cm = cloneMaterialNoClip(m);
              clonedMaterials.push(cm);
              return cm;
            })
          : (() => {
              const cm = cloneMaterialNoClip(child.material);
              clonedMaterials.push(cm);
              return cm;
            })();

        const mesh = new THREE.Mesh(geom, mat);
        mesh.name = child.name || `Mesh_${meshes + 1}`;
        mesh.position.copy(child.position);
        mesh.rotation.copy(child.rotation);
        mesh.scale.copy(child.scale);
        targetParent.add(mesh);

        meshes += 1;
        const index = geom.getIndex();
        const pos = geom.getAttribute('position');
        if (index) triangles += Math.floor(index.count / 3);
        else if (pos) triangles += Math.floor(pos.count / 3);
      } else if (child instanceof THREE.Group || child.type === 'Object3D') {
        const g = new THREE.Group();
        g.name = child.name || `Group_${groups + 1}`;
        g.position.copy(child.position);
        g.rotation.copy(child.rotation);
        g.scale.copy(child.scale);
        groups += 1;
        cloneBranch(child, g);
        if (g.children.length > 0) {
          targetParent.add(g);
        }
      }
    }
  };

  cloneBranch(source, root);

  if (Math.abs(opts.scaleToMeters - 1.0) > 1e-6) {
    root.scale.setScalar(opts.scaleToMeters);
  }
  root.updateMatrixWorld(true);

  const dispose = () => {
    root.traverse((o) => {
      if (o instanceof THREE.Mesh && o.geometry) o.geometry.dispose();
    });
    for (const m of clonedMaterials) m.dispose();
  };

  return { root, meshes, groups, triangles, dispose };
}

export function triggerDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1500);
}

/** Export GLB (binary glTF 2.0) in metres */
export async function exportGLB(root: THREE.Object3D, filename: string): Promise<number> {
  const exporter = new GLTFExporter();
  const buffer = await new Promise<ArrayBuffer>((resolve, reject) => {
    exporter.parse(
      root,
      (res) => {
        if (res instanceof ArrayBuffer) resolve(res);
        else {
          const text = JSON.stringify(res);
          resolve(new TextEncoder().encode(text).buffer);
        }
      },
      (err) => reject(err),
      { binary: true, onlyVisible: false }
    );
  });
  const blob = new Blob([buffer], { type: 'model/gltf-binary' });
  triggerDownload(blob, filename);
  return blob.size;
}

/** Export Wavefront OBJ */
export function exportOBJ(root: THREE.Object3D, filename: string): number {
  const exporter = new OBJExporter();
  const objText = exporter.parse(root);
  const header = `# VMAKITEC ArchViz 3D OBJ Export\n# Units: meters (1 unit = 1.00 m)\n\n`;
  const blob = new Blob([header + objText], { type: 'text/plain;charset=utf-8' });
  triggerDownload(blob, filename);
  return blob.size;
}

/** Export Binary STL */
export function exportSTL(root: THREE.Object3D, filename: string): number {
  const exporter = new STLExporter();
  const result = exporter.parse(root, { binary: true });
  const bytes = result instanceof DataView ? new Uint8Array(result.buffer, result.byteOffset, result.byteLength) : new Uint8Array(0);
  const copy = new Uint8Array(bytes.byteLength);
  copy.set(bytes);
  const blob = new Blob([copy], { type: 'application/octet-stream' });
  triggerDownload(blob, filename);
  return blob.size;
}

function xmlEsc(s: string): string {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

/**
 * Standards-compliant COLLADA 1.4.1 (.dae) exporter with meter units,
 * named architectural nodes, vertex normals, and PBR-derived Lambert materials.
 * Imports directly into SketchUp (File -> Import -> COLLADA).
 */
export function exportColladaDAE(root: THREE.Object3D, filename: string, projectName: string): number {
  root.updateMatrixWorld(true);

  const geometriesXml: string[] = [];
  const effectsXml: string[] = [];
  const materialsXml: string[] = [];
  const nodesXml: string[] = [];
  const matIdMap = new Map<string, string>();
  let geomIdx = 0;

  const ensureMat = (mat: THREE.Material): string => {
    const key = mat.uuid;
    const existing = matIdMap.get(key);
    if (existing) return existing;

    const id = `mat_${matIdMap.size}`;
    const effId = `eff_${matIdMap.size}`;
    matIdMap.set(key, id);

    let r = 0.8;
    let g = 0.78;
    let b = 0.74;
    let alpha = 1.0;

    if (mat instanceof THREE.MeshStandardMaterial || mat instanceof THREE.MeshPhysicalMaterial || mat instanceof THREE.MeshLambertMaterial || mat instanceof THREE.MeshBasicMaterial) {
      if (mat.color) {
        r = mat.color.r;
        g = mat.color.g;
        b = mat.color.b;
      }
      if (mat.transparent) alpha = mat.opacity;
    }

    effectsXml.push(`    <effect id="${effId}">
      <profile_COMMON>
        <technique sid="common">
          <lambert>
            <diffuse><color>${r.toFixed(4)} ${g.toFixed(4)} ${b.toFixed(4)} ${alpha.toFixed(3)}</color></diffuse>
            <transparency><float>${(1 - alpha).toFixed(3)}</float></transparency>
          </lambert>
        </technique>
      </profile_COMMON>
    </effect>`);

    materialsXml.push(`    <material id="${id}" name="${xmlEsc(mat.name || id)}">
      <instance_effect url="#${effId}"/>
    </material>`);

    return id;
  };

  root.traverse((obj) => {
    if (!(obj instanceof THREE.Mesh) || !obj.geometry) return;
    const srcGeom = obj.geometry;
    const posAttr = srcGeom.getAttribute('position');
    if (!posAttr) return;

    const geom = srcGeom.clone();
    geom.applyMatrix4(obj.matrixWorld);
    if (!geom.getAttribute('normal')) geom.computeVertexNormals();

    const p = geom.getAttribute('position');
    const n = geom.getAttribute('normal');
    const idx = geom.getIndex();

    const posArr: string[] = [];
    for (let i = 0; i < p.count; i++) {
      posArr.push(`${p.getX(i).toFixed(4)} ${p.getY(i).toFixed(4)} ${p.getZ(i).toFixed(4)}`);
    }
    const normArr: string[] = [];
    for (let i = 0; i < n.count; i++) {
      normArr.push(`${n.getX(i).toFixed(4)} ${n.getY(i).toFixed(4)} ${n.getZ(i).toFixed(4)}`);
    }

    const triIndices: string[] = [];
    let triCount = 0;
    if (idx) {
      triCount = Math.floor(idx.count / 3);
      for (let i = 0; i < triCount * 3; i++) {
        const v = idx.getX(i);
        triIndices.push(`${v} ${v}`);
      }
    } else {
      triCount = Math.floor(p.count / 3);
      for (let i = 0; i < triCount * 3; i++) {
        triIndices.push(`${i} ${i}`);
      }
    }

    const gid = `geom_${geomIdx++}`;
    const matObj = Array.isArray(obj.material) ? obj.material[0] : obj.material;
    const matId = matObj ? ensureMat(matObj) : '';
    const parentName = obj.parent?.name ? `${obj.parent.name}_` : '';
    const safeName = xmlEsc(`${parentName}${obj.name || gid}`);

    geometriesXml.push(`    <geometry id="${gid}" name="${safeName}">
      <mesh>
        <source id="${gid}-pos">
          <float_array id="${gid}-pos-arr" count="${p.count * 3}">${posArr.join(' ')}</float_array>
          <technique_common>
            <accessor source="#${gid}-pos-arr" count="${p.count}" stride="3">
              <param name="X" type="float"/><param name="Y" type="float"/><param name="Z" type="float"/>
            </accessor>
          </technique_common>
        </source>
        <source id="${gid}-nrm">
          <float_array id="${gid}-nrm-arr" count="${n.count * 3}">${normArr.join(' ')}</float_array>
          <technique_common>
            <accessor source="#${gid}-nrm-arr" count="${n.count}" stride="3">
              <param name="X" type="float"/><param name="Y" type="float"/><param name="Z" type="float"/>
            </accessor>
          </technique_common>
        </source>
        <vertices id="${gid}-vtx">
          <input semantic="POSITION" source="#${gid}-pos"/>
        </vertices>
        <triangles count="${triCount}"${matId ? ` material="${matId}"` : ''}>
          <input semantic="VERTEX" source="#${gid}-vtx" offset="0"/>
          <input semantic="NORMAL" source="#${gid}-nrm" offset="1"/>
          <p>${triIndices.join(' ')}</p>
        </triangles>
      </mesh>
    </geometry>`);

    nodesXml.push(`      <node id="node_${gid}" name="${safeName}" type="NODE">
        <instance_geometry url="#${gid}">
          ${matId ? `<bind_material><technique_common><instance_material symbol="${matId}" target="#${matId}"/></technique_common></bind_material>` : ''}
        </instance_geometry>
      </node>`);

    geom.dispose();
  });

  const iso = new Date().toISOString();
  const dae = `<?xml version="1.0" encoding="utf-8"?>
<COLLADA xmlns="http://www.collada.org/2005/11/COLLADASchema" version="1.4.1">
  <asset>
    <contributor>
      <authoring_tool>VMAKITEC ArchViz 3D Exporter — ${xmlEsc(projectName)}</authoring_tool>
    </contributor>
    <created>${iso}</created>
    <modified>${iso}</modified>
    <unit name="meter" meter="1"/>
    <up_axis>Y_UP</up_axis>
  </asset>
  <library_effects>
${effectsXml.join('\n')}
  </library_effects>
  <library_materials>
${materialsXml.join('\n')}
  </library_materials>
  <library_geometries>
${geometriesXml.join('\n')}
  </library_geometries>
  <library_visual_scenes>
    <visual_scene id="Scene" name="${xmlEsc(projectName)}">
${nodesXml.join('\n')}
    </visual_scene>
  </library_visual_scenes>
  <scene>
    <instance_visual_scene url="#Scene"/>
  </scene>
</COLLADA>
`;

  const blob = new Blob([dae], { type: 'model/vnd.collada+xml;charset=utf-8' });
  triggerDownload(blob, filename);
  return blob.size;
}

/** Standards-compliant ASCII DXF (AC1015 / R2000) exporter with layers, plan & elevations */
export function exportDXF(spec: DxfDrawingSpec, filename: string): number {
  const parts: string[] = [
    '0', 'SECTION',
    '2', 'HEADER',
    '9', '$INSUNITS',
    '70', '6', // 6 = Meters
    '0', 'ENDSEC',
    '0', 'SECTION',
    '2', 'ENTITIES',
  ];

  for (const l of spec.lines) {
    parts.push(
      '0', 'LINE',
      '8', l.layer,
      '10', l.x1.toFixed(4),
      '20', l.y1.toFixed(4),
      '30', '0.0',
      '11', l.x2.toFixed(4),
      '21', l.y2.toFixed(4),
      '31', '0.0'
    );
  }

  for (const t of spec.texts) {
    parts.push(
      '0', 'TEXT',
      '8', t.layer,
      '10', t.x.toFixed(4),
      '20', t.y.toFixed(4),
      '30', '0.0',
      '40', t.height.toFixed(3),
      '1', t.text
    );
  }

  parts.push('0', 'ENDSEC', '0', 'EOF');
  const blob = new Blob([parts.join('\r\n')], { type: 'application/dxf;charset=utf-8' });
  triggerDownload(blob, filename);
  return blob.size;
}

/** Export JSON architectural configuration & dimension metadata */
export function exportConfigJSON(payload: unknown, filename: string): number {
  const json = JSON.stringify(payload, null, 2);
  const blob = new Blob([json], { type: 'application/json;charset=utf-8' });
  triggerDownload(blob, filename);
  return blob.size;
}

/** Generates an authorized SketchUp Desktop Ruby API script (.rb) to create a genuine .skp with native dimensions */
export function downloadSketchUpRubyScript(projectSlug: string, isTicketCounter: boolean): number {
  const script = `# ============================================================================
# VMAKITEC ArchViz 3D — Official SketchUp Desktop Conversion Script (.dae -> .skp)
# Project: ${projectSlug}
# Units: Meters (1.00 m = 1.00 m)
#
# HOW TO RUN IN SKETCHUP DESKTOP:
# 1. Export the COLLADA (.dae) file from VMAKITEC ArchViz 3D.
# 2. Place this .rb script and the .dae file in the same folder.
# 3. Open SketchUp Desktop -> Window -> Ruby Console.
# 4. Run: load "/full/path/to/convert_${projectSlug}_to_skp.rb"
# 5. A genuine native SketchUp .skp file with native linear dimensions is saved!
# ============================================================================

require 'sketchup.rb'

model = Sketchup.active_model
model.start_operation('Import VMAKITEC ${projectSlug}', true)

# Force metric units (Meters)
opts = model.options['UnitsOptions']
opts['LengthUnit'] = 4 # 4 = Meters
opts['LengthFormat'] = 0 # Decimal

script_dir = File.dirname(__FILE__)
dae_path = File.join(script_dir, '${projectSlug}.dae')

unless File.exist?(dae_path)
  UI.messagebox("Missing file: #{dae_path}\\nExport the COLLADA (.dae) file into the same folder first.")
  model.abort_operation
  raise "DAE not found"
end

status = model.import(dae_path, false)
puts "VMAKITEC DAE Import status: #{status}"

${
  isTicketCounter
    ? `# Add native SketchUp linear dimensions for Temple Ticket Counter verification
ents = model.entities
dim_layer = model.layers.add('VMAKITEC_Dimensions')
def add_dim(ents, layer, p1, p2, offset_vec)
  d = ents.add_dimension_linear(p1, p2, offset_vec)
  d.layer = layer if d
end

# Internal room: 2.10 x 2.10 m (at FFL +0.30 m)
add_dim(ents, dim_layer, Geom::Point3d.new(-1.05.m, -1.05.m, 0.35.m), Geom::Point3d.new(1.05.m, -1.05.m, 0.35.m), Geom::Vector3d.new(0, 0.4.m, 0))
# Front & rear 0.90 m roof projections
add_dim(ents, dim_layer, Geom::Point3d.new(-1.85.m, 1.25.m, 1.30.m), Geom::Point3d.new(-1.85.m, 2.15.m, 1.30.m), Geom::Vector3d.new(-0.5.m, 0, 0))
add_dim(ents, dim_layer, Geom::Point3d.new(-1.85.m, -1.25.m, 1.30.m), Geom::Point3d.new(-1.85.m, -2.15.m, 1.30.m), Geom::Vector3d.new(-0.5.m, 0, 0))
# Overall roof length: 4.30 m
add_dim(ents, dim_layer, Geom::Point3d.new(0, -2.15.m, 3.30.m), Geom::Point3d.new(0, 2.15.m, 3.30.m), Geom::Vector3d.new(0, 0, 0.5.m))
`
    : `# Add native SketchUp overall bounding box dimension for Aurelia Villa verification
bb = model.bounds
dim_layer = model.layers.add('VMAKITEC_Dimensions')
d_w = model.entities.add_dimension_linear(
  Geom::Point3d.new(bb.min.x, bb.min.y, bb.min.z),
  Geom::Point3d.new(bb.max.x, bb.min.y, bb.min.z),
  Geom::Vector3d.new(0, -1.0.m, 0)
)
d_w.layer = dim_layer if d_w
`
}

model.commit_operation

skp_out = File.join(script_dir, '${projectSlug}.skp')
model.save(skp_out)
puts "Saved native SketchUp file: #{skp_out}"
UI.messagebox("Native SketchUp file saved:\\n#{skp_out}")
`;

  const blob = new Blob([script], { type: 'text/plain;charset=utf-8' });
  triggerDownload(blob, `convert_${projectSlug}_to_skp.rb`);
  return blob.size;
}
