from __future__ import annotations

from typing import Any, Literal

from pydantic import BaseModel, Field


EntityKind = Literal[
    "LINE",
    "LWPOLYLINE",
    "POLYLINE",
    "ARC",
    "CIRCLE",
    "ELLIPSE",
    "SPLINE",
    "HATCH",
    "TEXT",
    "MTEXT",
    "DIMENSION",
    "INSERT",
    "SOLID",
    "3DFACE",
    "POINT",
    "RECT",
    "PATH",
    "IFC_ELEMENT",
]


class CADUnits(BaseModel):
    code: int | None = None
    canonical: str = "unitless"
    name: str = "unitless"
    scale_to_metres: float = 1.0
    verified: bool = False


class CADBounds(BaseModel):
    min_x: float
    min_y: float
    min_z: float = 0.0
    max_x: float
    max_y: float
    max_z: float = 0.0
    width_drawing_units: float
    height_drawing_units: float
    width_m: float
    height_m: float


class CADLayer(BaseModel):
    name: str
    color: int | str | None = None
    is_on: bool = True
    is_frozen: bool = False
    is_locked: bool = False
    entity_count: int = 0


class CADEntity(BaseModel):
    id: str = Field(description="Stable source entity ID (DXF handle, IFC GlobalId, SVG id, etc.)")
    kind: EntityKind
    layout: str = "Model"
    layer: str = "0"
    source_block_path: list[str] = Field(
        default_factory=list,
        description="Nested INSERT block chain if expanded from block definition(s)",
    )
    # Raw coordinates preserved EXACTLY in source drawing units (never mutated or rounded destructively)
    geometry: dict[str, Any]
    # Optional Shapely-validated bounding box in source drawing units
    bounds: tuple[float, float, float, float] | None = None
    text: str | None = None
    measurement: float | None = None
    color: int | str | None = None
    metadata: dict[str, Any] = Field(default_factory=dict)


class CADLayoutInfo(BaseModel):
    name: str
    is_model_space: bool
    entity_count: int


class CADDocument(BaseModel):
    schema_version: str = "1.0.0"
    document_id: str
    filename: str
    source_format: Literal["dwg", "dxf", "ifc", "pdf", "svg", "png", "jpg"]
    sha256: str
    size_bytes: int
    parser: str
    units: CADUnits
    requires_scale_confirmation: bool = False
    converted_via: str | None = None
    dwg_header: dict[str, Any] | None = None
    layouts: list[CADLayoutInfo] = Field(default_factory=list)
    layers: list[CADLayer] = Field(default_factory=list)
    blocks: list[str] = Field(default_factory=list)
    bounds: CADBounds | None = None
    counts_by_kind: dict[str, int] = Field(default_factory=dict)
    entities: list[CADEntity] = Field(default_factory=list)
    warnings: list[str] = Field(default_factory=list)
    raster_preview: dict[str, Any] | None = None
    # Explicit contract: NEVER substitute a template building on failure
    template_fallback_used: bool = False
