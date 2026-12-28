from __future__ import annotations

import hashlib
import math
from pathlib import Path
from typing import Any

import ezdxf
from ezdxf.entities import DXFEntity
from shapely.geometry import LineString, Point, Polygon

from app.schemas import CADBounds, CADDocument, CADEntity, CADLayer, CADLayoutInfo, CADUnits
from app.units import unit_from_insunits

MAX_BLOCK_DEPTH = 12


class CADParseError(RuntimeError):
    """Raised when a CAD/vector file cannot be parsed faithfully. Never triggers template fallback."""


def _pt3(v: Any) -> list[float]:
    return [float(v.x), float(v.y), float(getattr(v, "z", 0.0))]


def _pt2(v: Any) -> list[float]:
    return [float(v[0]), float(v[1])]


def _line_bounds(pts: list[list[float]]) -> tuple[float, float, float, float] | None:
    if not pts:
        return None
    if len(pts) == 1:
        x, y = pts[0][0], pts[0][1]
        return Point(x, y).bounds
    ls = LineString([(p[0], p[1]) for p in pts])
    return ls.bounds


def _arc_bounds(cx: float, cy: float, r: float, start_deg: float, end_deg: float) -> tuple[float, float, float, float]:
    """Compute exact 2D bounding box of circular arc including cardinal extrema."""
    if r <= 0:
        return (cx, cy, cx, cy)
    s = start_deg % 360.0
    e = end_deg % 360.0
    span = (e - s) % 360.0
    if math.isclose(span, 0.0, abs_tol=1e-9):
        return (cx - r, cy - r, cx + r, cy + r)
    angles = [s, e]
    for card in (0.0, 90.0, 180.0, 270.0):
        offset = (card - s) % 360.0
        if 0.0 < offset < span:
            angles.append(card)
    xs = [cx + r * math.cos(math.radians(a)) for a in angles]
    ys = [cy + r * math.sin(math.radians(a)) for a in angles]
    return (min(xs), min(ys), max(xs), max(ys))


def _update_extents(
    extents: list[float] | None,
    bounds: tuple[float, float, float, float] | None,
    z_min: float = 0.0,
    z_max: float = 0.0,
) -> list[float] | None:
    if bounds is None:
        return extents
    bx0, by0, bx1, by1 = bounds
    if not all(math.isfinite(val) for val in (bx0, by0, bx1, by1, z_min, z_max)):
        return extents
    if extents is None:
        return [bx0, by0, z_min, bx1, by1, z_max]
    return [
        min(extents[0], bx0),
        min(extents[1], by0),
        min(extents[2], z_min),
        max(extents[3], bx1),
        max(extents[4], by1),
        max(extents[5], z_max),
    ]


def _extract_entity(
    ent: DXFEntity,
    layout_name: str,
    block_path: list[str],
    out_entities: list[CADEntity],
    warnings: list[str],
    depth: int = 0,
    parent_handle_chain: str = "",
) -> None:
    dxftype = ent.dxftype()
    raw_handle = getattr(ent.dxf, "handle", None) or f"{dxftype}-{len(out_entities)}"
    # Preserve exact DXF handle for top-level entities; deterministic composite ID for expanded nested block children
    entity_id = raw_handle if not parent_handle_chain else f"{parent_handle_chain}::{raw_handle}"
    layer = str(getattr(ent.dxf, "layer", "0") or "0")
    color = getattr(ent.dxf, "color", None)

    if dxftype == "INSERT":
        bname = str(getattr(ent.dxf, "name", "") or "")
        pos = _pt3(ent.dxf.insert)
        insert_meta = {
            "block": bname,
            "insert": pos,
            "xscale": float(getattr(ent.dxf, "xscale", 1.0)),
            "yscale": float(getattr(ent.dxf, "yscale", 1.0)),
            "zscale": float(getattr(ent.dxf, "zscale", 1.0)),
            "rotation_deg": float(getattr(ent.dxf, "rotation", 0.0)),
        }
        out_entities.append(
            CADEntity(
                id=entity_id,
                kind="INSERT",
                layout=layout_name,
                layer=layer,
                source_block_path=list(block_path),
                geometry=insert_meta,
                bounds=(pos[0], pos[1], pos[0], pos[1]),
                color=color,
            )
        )
        if depth >= MAX_BLOCK_DEPTH:
            warnings.append(f"Skipped nested block '{bname}' beyond max depth {MAX_BLOCK_DEPTH}.")
            return
        try:
            # ezdxf virtual_entities() applies the FULL nested translation, rotation, and scale matrix!
            for child in ent.virtual_entities():
                _extract_entity(
                    child,
                    layout_name,
                    [*block_path, bname],
                    out_entities,
                    warnings,
                    depth=depth + 1,
                    parent_handle_chain=entity_id,
                )
        except Exception as exc:  # noqa: BLE001
            warnings.append(f"Failed expanding INSERT '{bname}' ({entity_id}): {exc}")
        return

    if dxftype == "LINE":
        p1 = _pt3(ent.dxf.start)
        p2 = _pt3(ent.dxf.end)
        length = math.dist(p1, p2)
        b = _line_bounds([p1, p2])
        out_entities.append(
            CADEntity(
                id=entity_id,
                kind="LINE",
                layout=layout_name,
                layer=layer,
                source_block_path=list(block_path),
                geometry={"start": p1, "end": p2, "length": length},
                bounds=b,
                color=color,
                metadata={"z_range": [min(p1[2], p2[2]), max(p1[2], p2[2])]},
            )
        )
        return

    if dxftype == "LWPOLYLINE":
        pts = [[float(x), float(y), float(bulge)] for x, y, bulge in ent.get_points("xyb")]
        elev = float(getattr(ent.dxf, "elevation", 0.0))
        closed = bool(ent.closed)
        xy = [[p[0], p[1]] for p in pts]
        b = _line_bounds(xy + ([xy[0]] if closed and xy else []))
        out_entities.append(
            CADEntity(
                id=entity_id,
                kind="LWPOLYLINE",
                layout=layout_name,
                layer=layer,
                source_block_path=list(block_path),
                geometry={
                    "points": xy,
                    "bulges": [p[2] for p in pts],
                    "elevation": elev,
                    "closed": closed,
                },
                bounds=b,
                color=color,
                metadata={"z_range": [elev, elev]},
            )
        )
        return

    if dxftype == "POLYLINE":
        pts = [_pt3(v.dxf.location) for v in ent.vertices]
        closed = bool(ent.is_closed)
        b = _line_bounds(pts + ([pts[0]] if closed and pts else []))
        zs = [p[2] for p in pts] or [0.0]
        out_entities.append(
            CADEntity(
                id=entity_id,
                kind="POLYLINE",
                layout=layout_name,
                layer=layer,
                source_block_path=list(block_path),
                geometry={"points": pts, "closed": closed, "is_3d": bool(ent.is_3d_polyline)},
                bounds=b,
                color=color,
                metadata={"z_range": [min(zs), max(zs)]},
            )
        )
        return

    if dxftype == "CIRCLE":
        c = _pt3(ent.dxf.center)
        r = float(ent.dxf.radius)
        b = (c[0] - r, c[1] - r, c[0] + r, c[1] + r)
        out_entities.append(
            CADEntity(
                id=entity_id,
                kind="CIRCLE",
                layout=layout_name,
                layer=layer,
                source_block_path=list(block_path),
                geometry={"center": c, "radius": r},
                bounds=b,
                color=color,
                metadata={"z_range": [c[2], c[2]]},
            )
        )
        return

    if dxftype == "ARC":
        c = _pt3(ent.dxf.center)
        r = float(ent.dxf.radius)
        sa = float(ent.dxf.start_angle)
        ea = float(ent.dxf.end_angle)
        b = _arc_bounds(c[0], c[1], r, sa, ea)
        out_entities.append(
            CADEntity(
                id=entity_id,
                kind="ARC",
                layout=layout_name,
                layer=layer,
                source_block_path=list(block_path),
                geometry={"center": c, "radius": r, "start_angle_deg": sa, "end_angle_deg": ea},
                bounds=b,
                color=color,
                metadata={"z_range": [c[2], c[2]]},
            )
        )
        return

    if dxftype == "ELLIPSE":
        c = _pt3(ent.dxf.center)
        major = _pt3(ent.dxf.major_axis)
        ratio = float(ent.dxf.ratio)
        sp = float(getattr(ent.dxf, "start_param", 0.0))
        ep = float(getattr(ent.dxf, "end_param", math.tau))
        maj_len = math.hypot(major[0], major[1])
        b = (c[0] - maj_len, c[1] - maj_len, c[0] + maj_len, c[1] + maj_len)
        out_entities.append(
            CADEntity(
                id=entity_id,
                kind="ELLIPSE",
                layout=layout_name,
                layer=layer,
                source_block_path=list(block_path),
                geometry={
                    "center": c,
                    "major_axis": major,
                    "ratio": ratio,
                    "start_param": sp,
                    "end_param": ep,
                },
                bounds=b,
                color=color,
                metadata={"z_range": [c[2], c[2]]},
            )
        )
        return

    if dxftype == "SPLINE":
        ctrl = [[float(p[0]), float(p[1]), float(p[2]) if len(p) > 2 else 0.0] for p in ent.control_points]
        try:
            sampled = [_pt3(p) for p in ent.flattening(distance=0.02)]
        except Exception:  # noqa: BLE001
            sampled = ctrl
        pts_for_bounds = sampled if sampled else ctrl
        b = _line_bounds(pts_for_bounds)
        zs = [p[2] for p in pts_for_bounds] or [0.0]
        out_entities.append(
            CADEntity(
                id=entity_id,
                kind="SPLINE",
                layout=layout_name,
                layer=layer,
                source_block_path=list(block_path),
                geometry={
                    "control_points": ctrl,
                    "sampled_points": sampled,
                    "degree": int(getattr(ent.dxf, "degree", 3)),
                    "closed": bool(getattr(ent, "closed", False)),
                },
                bounds=b,
                color=color,
                metadata={"z_range": [min(zs), max(zs)]},
            )
        )
        return

    if dxftype == "HATCH":
        loops: list[list[list[float]]] = []
        area_total = 0.0
        try:
            for pth in ent.paths:
                if hasattr(pth, "vertices") and pth.vertices:
                    loop_xy = [[float(v[0]), float(v[1])] for v in pth.vertices]
                    loops.append(loop_xy)
                    if len(loop_xy) >= 3:
                        poly = Polygon(loop_xy)
                        if poly.is_valid:
                            area_total += float(poly.area)
        except Exception as exc:  # noqa: BLE001
            warnings.append(f"Partial hatch boundary extraction for {entity_id}: {exc}")
        flat_pts = [p for lp in loops for p in lp]
        b = _line_bounds(flat_pts)
        out_entities.append(
            CADEntity(
                id=entity_id,
                kind="HATCH",
                layout=layout_name,
                layer=layer,
                source_block_path=list(block_path),
                geometry={
                    "pattern_name": str(getattr(ent.dxf, "pattern_name", "")),
                    "loops": loops,
                    "area_sq_units": area_total,
                },
                bounds=b,
                color=color,
            )
        )
        return

    if dxftype in {"TEXT", "MTEXT"}:
        if dxftype == "TEXT":
            txt = str(getattr(ent.dxf, "text", "") or "")
            pos = _pt3(ent.dxf.insert)
            height = float(getattr(ent.dxf, "height", 0.15))
            rot = float(getattr(ent.dxf, "rotation", 0.0))
        else:
            txt = str(ent.plain_text() if hasattr(ent, "plain_text") else getattr(ent, "text", ""))
            pos = _pt3(ent.dxf.insert)
            height = float(getattr(ent.dxf, "char_height", 0.15))
            rot = float(getattr(ent.dxf, "rotation", 0.0))
        out_entities.append(
            CADEntity(
                id=entity_id,
                kind=dxftype,
                layout=layout_name,
                layer=layer,
                source_block_path=list(block_path),
                geometry={"insert": pos, "height": height, "rotation_deg": rot},
                bounds=(pos[0], pos[1], pos[0], pos[1]),
                text=txt,
                color=color,
                metadata={"z_range": [pos[2], pos[2]]},
            )
        )
        return

    if dxftype == "DIMENSION":
        raw_text = str(getattr(ent.dxf, "text", "") or "")
        measured: float | None = None
        try:
            m = ent.get_measurement()
            if isinstance(m, (int, float)):
                measured = float(m)
            elif hasattr(m, "magnitude"):
                measured = float(m.magnitude)
        except Exception:  # noqa: BLE001
            act = getattr(ent.dxf, "actual_measurement", None)
            if isinstance(act, (int, float)):
                measured = float(act)
        defpoints: dict[str, list[float]] = {}
        for attr in ("defpoint", "defpoint2", "defpoint3", "text_midpoint"):
            if ent.dxf.hasattr(attr):
                defpoints[attr] = _pt3(getattr(ent.dxf, attr))
        pts = list(defpoints.values())
        b = _line_bounds(pts)
        label = raw_text if raw_text and raw_text != "<>" else (f"{measured:.4f}" if measured is not None else "")
        out_entities.append(
            CADEntity(
                id=entity_id,
                kind="DIMENSION",
                layout=layout_name,
                layer=layer,
                source_block_path=list(block_path),
                geometry={
                    "dimtype": int(getattr(ent.dxf, "dimtype", 0)),
                    "defpoints": defpoints,
                    "raw_text": raw_text,
                },
                bounds=b,
                text=label,
                measurement=measured,
                color=color,
            )
        )
        return

    if dxftype in {"SOLID", "3DFACE"}:
        corners = []
        for attr in ("vtx0", "vtx1", "vtx2", "vtx3"):
            if ent.dxf.hasattr(attr):
                corners.append(_pt3(getattr(ent.dxf, attr)))
        b = _line_bounds(corners)
        zs = [p[2] for p in corners] or [0.0]
        out_entities.append(
            CADEntity(
                id=entity_id,
                kind=dxftype,
                layout=layout_name,
                layer=layer,
                source_block_path=list(block_path),
                geometry={"vertices": corners},
                bounds=b,
                color=color,
                metadata={"z_range": [min(zs), max(zs)]},
            )
        )
        return

    if dxftype == "POINT":
        p = _pt3(ent.dxf.location)
        out_entities.append(
            CADEntity(
                id=entity_id,
                kind="POINT",
                layout=layout_name,
                layer=layer,
                source_block_path=list(block_path),
                geometry={"location": p},
                bounds=(p[0], p[1], p[0], p[1]),
                color=color,
                metadata={"z_range": [p[2], p[2]]},
            )
        )


def import_dxf(
    filepath: Path,
    document_id: str,
    original_filename: str | None = None,
    converted_via: str | None = None,
    dwg_header: dict[str, Any] | None = None,
    source_format: str = "dxf",
) -> CADDocument:
    """
    Real DXF parser using ezdxf + Shapely.
    Preserves exact source drawing coordinates, entity handles, layers, layouts,
    units, and nested block transformations. Never substitutes template geometry.
    """
    if not filepath.exists():
        raise CADParseError(f"DXF file not found: {filepath}")
    raw_bytes = filepath.read_bytes()
    if len(raw_bytes) == 0:
        raise CADParseError("Uploaded DXF file is empty (0 bytes).")

    try:
        doc = ezdxf.readfile(str(filepath))
    except Exception as exc:  # noqa: BLE001
        raise CADParseError(
            f"Failed to parse DXF '{original_filename or filepath.name}': {exc}. "
            "Ensure the file is a valid ASCII DXF (R2000–R2018) rather than a renamed binary or corrupted file."
        ) from exc

    insunits_raw = doc.header.get("$INSUNITS", 0)
    try:
        insunits_code = int(insunits_raw)
    except (ValueError, TypeError):
        insunits_code = 0
    uinfo = unit_from_insunits(insunits_code)

    warnings: list[str] = []
    if not uinfo.verified:
        warnings.append(
            "Drawing $INSUNITS is unset/unitless (code 0). User scale confirmation is required before metric 3D reconstruction."
        )

    entities: list[CADEntity] = []
    layouts_info: list[CADLayoutInfo] = []
    extents: list[float] | None = None

    for layout in doc.layouts:
        before = len(entities)
        for ent in layout:
            _extract_entity(ent, layout.name, [], entities, warnings)
        layouts_info.append(
            CADLayoutInfo(
                name=layout.name,
                is_model_space=bool(layout.is_modelspace),
                entity_count=len(entities) - before,
            )
        )

    layer_counts: dict[str, int] = {}
    counts_by_kind: dict[str, int] = {}
    for e in entities:
        layer_counts[e.layer] = layer_counts.get(e.layer, 0) + 1
        counts_by_kind[e.kind] = counts_by_kind.get(e.kind, 0) + 1
        if e.bounds is not None and e.kind not in {"TEXT", "MTEXT", "DIMENSION"}:
            zr = e.metadata.get("z_range", [0.0, 0.0])
            extents = _update_extents(extents, e.bounds, float(zr[0]), float(zr[1]))

    layers: list[CADLayer] = []
    seen_layers: set[str] = set()
    for lyr in doc.layers:
        lname = str(lyr.dxf.name)
        seen_layers.add(lname)
        layers.append(
            CADLayer(
                name=lname,
                color=int(getattr(lyr.dxf, "color", 7)),
                is_on=bool(lyr.is_on()),
                is_frozen=bool(lyr.is_frozen()),
                is_locked=bool(lyr.is_locked()),
                entity_count=layer_counts.get(lname, 0),
            )
        )
    for lname in sorted(set(layer_counts) - seen_layers):
        layers.append(CADLayer(name=lname, entity_count=layer_counts[lname]))

    blocks = sorted(b.name for b in doc.blocks if not b.name.startswith("*"))

    bounds: CADBounds | None = None
    if extents is not None:
        w = extents[3] - extents[0]
        h = extents[4] - extents[1]
        bounds = CADBounds(
            min_x=extents[0],
            min_y=extents[1],
            min_z=extents[2],
            max_x=extents[3],
            max_y=extents[4],
            max_z=extents[5],
            width_drawing_units=w,
            height_drawing_units=h,
            width_m=w * uinfo.scale_to_metres,
            height_m=h * uinfo.scale_to_metres,
        )

    return CADDocument(
        document_id=document_id,
        filename=original_filename or filepath.name,
        source_format="dwg" if source_format == "dwg" else "dxf",
        sha256=hashlib.sha256(raw_bytes).hexdigest(),
        size_bytes=len(raw_bytes),
        parser=f"ezdxf-{ezdxf.__version__}+shapely",
        units=CADUnits(
            code=uinfo.code,
            canonical=uinfo.canonical,
            name=uinfo.name,
            scale_to_metres=uinfo.scale_to_metres,
            verified=uinfo.verified,
        ),
        requires_scale_confirmation=not uinfo.verified,
        converted_via=converted_via,
        dwg_header=dwg_header,
        layouts=layouts_info,
        layers=layers,
        blocks=blocks,
        bounds=bounds,
        counts_by_kind=counts_by_kind,
        entities=entities,
        warnings=warnings,
        template_fallback_used=False,
    )
