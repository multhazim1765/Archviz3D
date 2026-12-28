from __future__ import annotations

import math
from typing import Any

from app.phase3.schemas_p3 import SemanticComponentType, TaggedEntity


def _line_length_m(ent: dict[str, Any], scale: float) -> float | None:
    g = ent.get("geometry") or {}
    if ent.get("kind") == "LINE":
        s = g.get("start") or [0, 0, 0]
        e = g.get("end") or [0, 0, 0]
        return math.hypot(float(e[0]) - float(s[0]), float(e[1]) - float(s[1])) * scale
    if ent.get("kind") in {"ARC", "CIRCLE"} and g.get("radius") is not None:
        r = float(g["radius"]) * scale
        if ent["kind"] == "CIRCLE":
            return math.tau * r
        span = (float(g.get("end_angle_deg", 360)) - float(g.get("start_angle_deg", 0))) % 360.0
        if span == 0:
            span = 360.0
        return r * math.radians(span)
    return None


def classify_entity(ent: dict[str, Any], source_drawing: str, scale: float) -> TaggedEntity:
    """
    Deterministic vector-first architectural classifier preserving exact source entity_id.
    Recognizes walls, doors, windows (including arched openings), roofs, stairs,
    curved queue barriers, pillars, room labels, and dimension annotations.
    """
    eid = str(ent.get("id", "unknown"))
    kind = str(ent.get("kind", ""))
    layer = str(ent.get("layer", "0") or "0")
    layout = str(ent.get("layout", "Model") or "Model")
    text = str(ent.get("text") or "").strip()
    ll = layer.upper()
    tl = text.upper()
    length_m = _line_length_m(ent, scale)
    bounds = ent.get("bounds")

    def make(ctype: SemanticComponentType, conf: float, method: str = "vector-layer-rule", note: str | None = None) -> TaggedEntity:
        return TaggedEntity(
            entity_id=eid,
            component_type=ctype,
            source_layer=layer,
            source_drawing=source_drawing,
            layout=layout,
            measured_length_m=round(length_m, 4) if length_m is not None else None,
            confidence=conf,
            method=method,  # type: ignore[arg-type]
            note=note,
        )

    # 1. Text / Dimension annotations first
    if kind in {"TEXT", "MTEXT", "DIMENSION"}:
        if kind == "DIMENSION" or any(k in tl for k in ("M", "MM", "CM", "FT", "SPAN", "RIDGE", "EAVE", "ROOF L", "X ")):
            if any(ch.isdigit() for ch in tl):
                return make("dimension_note", 0.92, note=text[:120])
        return make("room_label", 0.85, note=text[:120] if text else None)

    # 2. Layer-driven semantic rules (highest precision on CAD exports)
    if any(k in ll for k in ("QUEUE", "RAIL", "BARRIER")):
        return make(
            "curved_barrier",
            0.94,
            note="Queue division barrier (NOT staircase steps)",
        )
    if any(k in ll for k in ("STAIR", "STEP")):
        return make("stair", 0.93, note="Step / staircase tread geometry")
    if "ROOF" in ll:
        return make("roof", 0.94, note="Roof plane / overhang boundary")
    if any(k in ll for k in ("PILLAR", "COL", "COLUMN")):
        return make("pillar", 0.93, note="Structural pillar / column")
    if "DOOR" in ll:
        return make("door", 0.92, note="Door frame / leaf geometry")
    if "ARCH" in ll:
        return make("arched_window", 0.93, note="Arched opening geometry")
    if "WIN" in ll:
        if kind == "ARC":
            return make("arched_window", 0.94, method="vector-geometry", note="Arc crown detected on window layer")
        return make("window", 0.90)
    if "OPENING" in ll:
        if kind == "ARC":
            return make("arched_window", 0.91, method="vector-geometry", note="Arc crown inside OPENINGS layer")
        if kind == "SPLINE":
            return make("arched_window", 0.84, method="vector-geometry", note="Curved arch profile inside OPENINGS layer")
        # Distinguish door vs window by bounds/width on OPENINGS layer when available
        if bounds and len(bounds) == 4:
            bw = (float(bounds[2]) - float(bounds[0])) * scale
            bh = (float(bounds[3]) - float(bounds[1])) * scale
            if 0.78 <= bw <= 1.05 and bh >= 1.7:
                return make("door", 0.78, method="vector-geometry", note="Opening width/height matches doorway profile")
            if 0.55 <= bw <= 0.80 and 0.75 <= bh <= 1.25:
                return make("window", 0.80, method="vector-geometry", note="Opening matches ticket service window profile")
        return make("window", 0.72, method="vector-geometry", note="Unclassified opening (confirm window vs door)")
    if "WALL" in ll:
        # Small closed square on WALL layer (~0.15-0.35 m) can indicate embedded pillar/column
        if bounds and len(bounds) == 4 and kind in {"LWPOLYLINE", "RECT", "POLYLINE"}:
            bw = (float(bounds[2]) - float(bounds[0])) * scale
            bh = (float(bounds[3]) - float(bounds[1])) * scale
            if 0.14 <= bw <= 0.36 and 0.14 <= bh <= 0.36 and abs(bw - bh) <= 0.05:
                return make("pillar", 0.76, method="vector-geometry", note="Square wall-section column candidate")
        return make("wall", 0.92)

    # 3. Geometry-only fallback hints (never silently assumes a building template!)
    if kind == "ARC":
        return make("arched_window", 0.55, method="vector-geometry", note="Unlayered arc — confirm arch/door swing/barrier")
    if kind == "DIMENSION":
        return make("dimension_note", 0.88, method="vector-geometry")
    return make("unclassified", 0.30, method="vector-geometry", note=f"Layer '{layer}' requires semantic confirmation")


def tag_isolated_entities(isolated_export: dict[str, Any]) -> tuple[list[TaggedEntity], dict[str, int]]:
    source = isolated_export.get("source_document") or {}
    filename = str(source.get("filename") or "uploaded-drawing")
    units = source.get("units") or {}
    scale = float(units.get("scale_to_metres", 1.0))
    entities = isolated_export.get("entities") or []

    tagged: list[TaggedEntity] = []
    counts: dict[str, int] = {}
    for ent in entities:
        item = classify_entity(ent, source_drawing=filename, scale=scale)
        tagged.append(item)
        counts[item.component_type] = counts.get(item.component_type, 0) + 1
    return tagged, counts
