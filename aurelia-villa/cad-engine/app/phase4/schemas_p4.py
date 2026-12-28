from __future__ import annotations

from typing import Any, Literal

from pydantic import BaseModel, Field


OpeningKind = Literal["door", "window", "arch_window", "arch_door"]
WallKind = Literal["straight", "arc"]
RoofMode = Literal["flat_soffit_gable", "sloped_gable", "flat_slab"]


class WallOpening(BaseModel):
    id: str
    kind: OpeningKind
    offset_m: float = Field(ge=0.0, description="Horizontal offset from wall start along wall length (m)")
    width_m: float = Field(gt=0.0)
    sill_m: float = Field(ge=0.0, description="Sill height above parent wall base / FFL (m)")
    height_m: float = Field(gt=0.0, description="Clear height to top crown (m)")
    arch_radius_m: float | None = Field(default=None, ge=0.0)
    source_entity_ids: list[str] = Field(default_factory=list)


class ParametricWall(BaseModel):
    id: str
    wall_type: WallKind = "straight"
    start: tuple[float, float]
    end: tuple[float, float]
    # Used when wall_type == "arc"
    arc_center: tuple[float, float] | None = None
    arc_radius_m: float | None = Field(default=None, gt=0.0)
    arc_start_deg: float | None = None
    arc_end_deg: float | None = None
    thickness_m: float = Field(gt=0.0)
    base_y_m: float = Field(default=0.0, description="Elevation in metres (GL = 0.0)")
    height_m: float = Field(gt=0.0)
    material: str = "plaster-warm"
    openings: list[WallOpening] = Field(default_factory=list)
    source_entity_ids: list[str] = Field(default_factory=list)


class ParametricPillar(BaseModel):
    id: str
    center: tuple[float, float]
    width_m: float = Field(gt=0.0)
    depth_m: float = Field(gt=0.0)
    base_y_m: float = 0.0
    top_y_m: float = Field(gt=0.0)
    material: str = "smooth-concrete"
    source_entity_ids: list[str] = Field(default_factory=list)


class ParametricRoof(BaseModel):
    id: str = "roof-main"
    mode: RoofMode = "flat_soffit_gable"
    footprint_width_m: float = Field(gt=0.0)
    footprint_depth_m: float = Field(gt=0.0)
    wall_projection_left_m: float = Field(default=0.0, ge=0.0)
    wall_projection_right_m: float = Field(default=0.0, ge=0.0)
    overhang_front_m: float = Field(default=0.0, ge=0.0)
    overhang_rear_m: float = Field(default=0.0, ge=0.0)
    overhang_left_m: float = Field(default=0.0, ge=0.0)
    overhang_right_m: float = Field(default=0.0, ge=0.0)
    wall_top_h_m: float = Field(gt=0.0, description="Common wall/pillar top elevation H (world Y, m)")
    projection_thickness_m: float = Field(default=0.09, gt=0.0, description="Horizontal concrete slab thickness (m)")
    ridge_above_bearing_m: float = Field(default=1.41, ge=0.0, description="Vertical gable rise above bearing level (m)")
    roof_shell_thickness_m: float = Field(default=0.09, gt=0.0)
    material: str = "smooth-concrete"


class ParametricStairFlight(BaseModel):
    id: str
    anchor: tuple[float, float] = Field(description="Outer edge center (x, z) in metres")
    width_m: float = Field(gt=0.0)
    tread_m: float = Field(gt=0.0)
    riser_m: float = Field(gt=0.0)
    steps_count: int = Field(ge=1)
    base_y_m: float = 0.0
    direction_z: Literal[1, -1] = 1
    material: str = "granite-steps"


class ParametricRailing(BaseModel):
    id: str
    points: list[tuple[float, float]] = Field(min_length=2)
    base_y_m: float = 0.0
    height_m: float = Field(default=0.92, gt=0.0)
    mid_rail_height_m: float = Field(default=0.48, gt=0.0)
    tube_radius_m: float = Field(default=0.025, gt=0.0)
    post_spacing_m: float = Field(default=0.65, gt=0.1)
    material: str = "queue-steel"


class ParametricBuildingModel(BaseModel):
    schema_version: str = "4.0.0-parametric"
    project_id: str
    name: str
    units: Literal["meters"] = "meters"
    ground_level_m: float = 0.0
    plinth_height_m: float = Field(default=0.30, ge=0.0)
    footprint_polygon: list[tuple[float, float]] = Field(min_length=3)
    walls: list[ParametricWall] = Field(default_factory=list)
    pillars: list[ParametricPillar] = Field(default_factory=list)
    roof: ParametricRoof | None = None
    stairs: list[ParametricStairFlight] = Field(default_factory=list)
    railings: list[ParametricRailing] = Field(default_factory=list)
    expected_bounds_m: dict[str, float] = Field(default_factory=dict)
    constraints_applied: list[str] = Field(default_factory=list)


class GeometryCheckItem(BaseModel):
    check: str
    passed: bool
    detail: str
    measured: float | None = None
    expected: float | None = None
    error_m: float | None = None


class GeometryVerificationReport(BaseModel):
    ok: bool
    tolerance_m: float = 0.01
    computed_bounds_m: dict[str, float]
    checks: list[GeometryCheckItem]
    floating_objects: list[str] = Field(default_factory=list)
    penetrations: list[str] = Field(default_factory=list)
    duplicate_ids: list[str] = Field(default_factory=list)
    non_manifold_issues: list[str] = Field(default_factory=list)
    cadquery_solid_export_available: bool = False
