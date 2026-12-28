export type OpeningKind = 'door' | 'window' | 'arch_window' | 'arch_door';
export type WallKind = 'straight' | 'arc';
export type RoofMode = 'flat_soffit_gable' | 'sloped_gable' | 'flat_slab';

export interface WallOpening {
  id: string;
  kind: OpeningKind;
  offset_m: number;
  width_m: number;
  sill_m: number;
  height_m: number;
  arch_radius_m?: number | null;
}

export interface ParametricWall {
  id: string;
  wall_type: WallKind;
  start: [number, number];
  end: [number, number];
  arc_center?: [number, number] | null;
  arc_radius_m?: number | null;
  arc_start_deg?: number | null;
  arc_end_deg?: number | null;
  thickness_m: number;
  base_y_m: number;
  height_m: number;
  material: string;
  openings: WallOpening[];
}

export interface ParametricPillar {
  id: string;
  center: [number, number];
  width_m: number;
  depth_m: number;
  base_y_m: number;
  top_y_m: number;
  material: string;
}

export interface ParametricRoof {
  id: string;
  mode: RoofMode;
  footprint_width_m: number;
  footprint_depth_m: number;
  wall_projection_left_m: number;
  wall_projection_right_m: number;
  overhang_front_m: number;
  overhang_rear_m: number;
  overhang_left_m: number;
  overhang_right_m: number;
  wall_top_h_m: number;
  projection_thickness_m: number;
  ridge_above_bearing_m: number;
  roof_shell_thickness_m: number;
  material: string;
}

export interface ParametricStairFlight {
  id: string;
  anchor: [number, number];
  width_m: number;
  tread_m: number;
  riser_m: number;
  steps_count: number;
  base_y_m: number;
  direction_z: 1 | -1;
}

export interface ParametricRailing {
  id: string;
  points: [number, number][];
  base_y_m: number;
  height_m: number;
  mid_rail_height_m: number;
  tube_radius_m: number;
  post_spacing_m: number;
}

export interface ParametricBuildingModel {
  schema_version: string;
  project_id: string;
  name: string;
  units: 'meters';
  ground_level_m: number;
  plinth_height_m: number;
  footprint_polygon: [number, number][];
  walls: ParametricWall[];
  pillars: ParametricPillar[];
  roof: ParametricRoof | null;
  stairs: ParametricStairFlight[];
  railings: ParametricRailing[];
  expected_bounds_m: Record<string, number>;
  constraints_applied: string[];
}

export interface GeometryCheckItem {
  check: string;
  passed: boolean;
  detail: string;
  measured?: number | null;
  expected?: number | null;
  error_m?: number | null;
}

export interface GeometryVerificationReport {
  ok: boolean;
  tolerance_m: number;
  computed_bounds_m: Record<string, number>;
  checks: GeometryCheckItem[];
  floating_objects: string[];
  penetrations: string[];
  duplicate_ids: string[];
  non_manifold_issues: string[];
  cadquery_solid_export_available: boolean;
}
