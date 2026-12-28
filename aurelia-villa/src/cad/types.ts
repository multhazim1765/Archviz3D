export type EntityKind =
  | 'LINE'
  | 'LWPOLYLINE'
  | 'POLYLINE'
  | 'ARC'
  | 'CIRCLE'
  | 'ELLIPSE'
  | 'SPLINE'
  | 'HATCH'
  | 'TEXT'
  | 'MTEXT'
  | 'DIMENSION'
  | 'INSERT'
  | 'SOLID'
  | '3DFACE'
  | 'POINT'
  | 'RECT'
  | 'PATH'
  | 'IFC_ELEMENT';

export interface CADUnits {
  code: number | null;
  canonical: string;
  name: string;
  scale_to_metres: number;
  verified: boolean;
}

export interface CADBounds {
  min_x: number;
  min_y: number;
  min_z: number;
  max_x: number;
  max_y: number;
  max_z: number;
  width_drawing_units: number;
  height_drawing_units: number;
  width_m: number;
  height_m: number;
}

export interface CADLayer {
  name: string;
  color?: number | string | null;
  is_on: boolean;
  is_frozen: boolean;
  is_locked: boolean;
  entity_count: number;
}

export interface CADLayoutInfo {
  name: string;
  is_model_space: boolean;
  entity_count: number;
}

export interface CADEntity {
  id: string;
  kind: EntityKind;
  layout: string;
  layer: string;
  source_block_path: string[];
  geometry: Record<string, any>;
  bounds: [number, number, number, number] | null;
  text?: string | null;
  measurement?: number | null;
  color?: number | string | null;
  metadata?: Record<string, any>;
}

export interface CADDocument {
  schema_version: string;
  document_id: string;
  filename: string;
  source_format: 'dwg' | 'dxf' | 'ifc' | 'pdf' | 'svg' | 'png' | 'jpg';
  sha256: string;
  size_bytes: number;
  parser: string;
  units: CADUnits;
  requires_scale_confirmation: boolean;
  converted_via?: string | null;
  dwg_header?: Record<string, any> | null;
  layouts: CADLayoutInfo[];
  layers: CADLayer[];
  blocks: string[];
  bounds: CADBounds | null;
  counts_by_kind: Record<string, number>;
  entities: CADEntity[];
  warnings: string[];
  raster_preview?: Record<string, any> | null;
  template_fallback_used: boolean;
}

export type RegionTag =
  | 'floor-plan'
  | 'front-elevation'
  | 'rear-elevation'
  | 'side-elevation'
  | 'section'
  | 'roof-plan'
  | 'custom';

export type SelectionRegion =
  | {
      id: string;
      name: string;
      tag: RegionTag;
      shape: 'rect';
      x1: number;
      y1: number;
      x2: number;
      y2: number;
    }
  | {
      id: string;
      name: string;
      tag: RegionTag;
      shape: 'polygon';
      points: [number, number][];
    };

export interface IsolatedRegionExport {
  schema_version: '2.0.0-isolated-region';
  exported_at: string;
  source_document: {
    document_id: string;
    filename: string;
    sha256: string;
    source_format: string;
    parser: string;
    units: CADUnits;
    requires_scale_confirmation: boolean;
  };
  layout: string;
  visible_layers: string[];
  regions: SelectionRegion[];
  total_source_entities: number;
  isolated_entity_count: number;
  excluded_entity_count: number;
  bounds_drawing_units: [number, number, number, number] | null;
  bounds_metres: { width_m: number; height_m: number } | null;
  entity_ids: string[];
  entities: CADEntity[];
  template_fallback_used: false;
}

export type DisplayUnit = 'm' | 'cm' | 'mm' | 'ft' | 'in';
export type CadTool = 'pan' | 'select' | 'rect' | 'polygon' | 'measure';
