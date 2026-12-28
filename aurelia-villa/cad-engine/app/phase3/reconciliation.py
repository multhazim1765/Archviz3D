from __future__ import annotations

import re
from typing import Any

from app.phase3.schemas_p3 import (
    ReconciliationRow,
    TaggedEntity,
    UserConfirmationPatch,
)

TOLERANCE_M = 0.01  # Phase 0 Quality Gate target tolerance for verified vector CAD dimensions

_PAIR_DIM_RE = re.compile(r"(\d+(?:\.\d+)?)\s*[x×]\s*(\d+(?:\.\d+)?)\s*(mm|cm|m|ft|in)?", re.IGNORECASE)
_KEYED_DIM_RE = re.compile(
    r"(wall\s*span|ridge|eave|roof\s*l(?:ength)?|roof\s*w(?:idth)?|overhang|thickness|height|door|window|step)"
    r"[^0-9]{0,16}(\d+(?:\.\d+)?)\s*(mm|cm|m|ft|in)?",
    re.IGNORECASE,
)


def _to_metres(val: float, unit: str | None, fallback_scale: float) -> float:
    if not unit:
        return val * fallback_scale
    u = unit.lower()
    if u == "mm":
        return val * 0.001
    if u == "cm":
        return val * 0.01
    if u == "ft":
        return val * 0.3048
    if u == "in":
        return val * 0.0254
    return val


def _bbox_span(entities: list[dict[str, Any]], scale: float) -> tuple[float, float] | None:
    min_x = min_y = float("inf")
    max_x = max_y = float("-inf")
    for e in entities:
        b = e.get("bounds")
        if b and len(b) == 4:
            min_x = min(min_x, float(b[0]))
            min_y = min(min_y, float(b[1]))
            max_x = max(max_x, float(b[2]))
            max_y = max(max_y, float(b[3]))
    if min_x == float("inf"):
        return None
    return ((max_x - min_x) * scale, (max_y - min_y) * scale)


def _extract_annotations(entities: list[dict[str, Any]], scale: float) -> dict[str, list[tuple[float, str, str]]]:
    """Parse dimension annotations keyed by normalized architectural concept."""
    found: dict[str, list[tuple[float, str, str]]] = {}

    def push(key: str, val_m: float, raw: str, eid: str) -> None:
        found.setdefault(key, []).append((val_m, raw, eid))

    for ent in entities:
        if ent.get("kind") not in {"TEXT", "MTEXT", "DIMENSION"}:
            continue
        txt = str(ent.get("text") or "").strip()
        eid = str(ent.get("id", ""))
        if not txt:
            continue

        tl = txt.lower()
        # Room size pair: e.g. "2.10 x 2.10 m (4.41 m2)"
        if "roof" in tl:
            m_pair = _PAIR_DIM_RE.search(txt)
            if m_pair:
                w = _to_metres(float(m_pair.group(1)), m_pair.group(3), scale)
                d = _to_metres(float(m_pair.group(2)), m_pair.group(3), scale)
                push("roof_width", w, txt, eid)
                push("roof_length", d, txt, eid)
        else:
            m_pair = _PAIR_DIM_RE.search(txt)
            if m_pair:
                w = _to_metres(float(m_pair.group(1)), m_pair.group(3), scale)
                d = _to_metres(float(m_pair.group(2)), m_pair.group(3), scale)
                push("room_width", w, txt, eid)
                push("room_depth", d, txt, eid)

        for m in _KEYED_DIM_RE.finditer(txt):
            label = re.sub(r"\s+", " ", m.group(1).lower()).strip()
            val = _to_metres(float(m.group(2)), m.group(3), scale)
            if "wall span" in label:
                push("wall_span", val, txt, eid)
            elif "ridge" in label:
                push("ridge_height", val, txt, eid)
            elif "eave" in label:
                push("eave_height", val, txt, eid)
            elif "roof l" in label:
                push("roof_length", val, txt, eid)
            elif "roof w" in label:
                push("roof_width", val, txt, eid)
            elif "thickness" in label:
                push("roof_thickness", val, txt, eid)
            elif "overhang" in label:
                push("overhang", val, txt, eid)
    return found


def _entity_in_region_py(ent: dict[str, Any], region: dict[str, Any]) -> bool:
    b = ent.get("bounds")
    if not b or len(b) != 4:
        return False
    min_x, min_y, max_x, max_y = float(b[0]), float(b[1]), float(b[2]), float(b[3])
    if region.get("shape") == "rect":
        rx1, rx2 = sorted([float(region["x1"]), float(region["x2"])])
        ry1, ry2 = sorted([float(region["y1"]), float(region["y2"])])
        return min_x >= rx1 and max_x <= rx2 and min_y >= ry1 and max_y <= ry2
    pts = region.get("points") or []
    if len(pts) < 3:
        return False
    # Ray-casting check on entity bbox corners
    corners = [(min_x, min_y), (max_x, min_y), (max_x, max_y), (min_x, max_y)]
    for cx, cy in corners:
        inside = False
        j = len(pts) - 1
        for i in range(len(pts)):
            xi, yi = float(pts[i][0]), float(pts[i][1])
            xj, yj = float(pts[j][0]), float(pts[j][1])
            if ((yi > cy) != (yj > cy)) and (cx < (xj - xi) * (cy - yi) / (yj - yi + 1e-18) + xi):
                inside = not inside
            j = i
        if not inside:
            return False
    return True


def _local_origin_span(entities: list[dict[str, Any]], scale: float) -> tuple[float, float] | None:
    """Compute span in the region's own local coordinate frame (origin shifted to min_x, min_y)."""
    return _bbox_span(entities, scale)


def build_reconciliation_table(
    isolated_export: dict[str, Any],
    tagged_entities: list[TaggedEntity],
) -> tuple[list[ReconciliationRow], list[str]]:
    """
    Cross-reference actual isolated vector geometry against extracted annotations/OCR.
    When multiple regions are supplied (e.g. floor-plan #1 at X=-2..+2 and front-elevation #2
    at X=+5..+9), computes spans per-region in each view's OWN local coordinate frame so
    sheet layout offsets NEVER produce false 10.7 m cross-sheet conflicts!
    NEVER silently applies arbitrary defaults. Flags conflicts (>0.01 m) and missing
    critical dimensions so the pipeline pauses for explicit user confirmation.
    """
    source = isolated_export.get("source_document") or {}
    filename = str(source.get("filename") or "uploaded-drawing")
    units = source.get("units") or {}
    scale = float(units.get("scale_to_metres", 1.0))
    entities: list[dict[str, Any]] = isolated_export.get("entities") or []
    regions: list[dict[str, Any]] = isolated_export.get("regions") or []
    by_id = {str(e.get("id")): e for e in entities}

    # Partition entities by region tag for local-frame comparison
    plan_ents: list[dict[str, Any]] = []
    plan_label: str | None = None
    elev_ents: list[dict[str, Any]] = []
    elev_label: str | None = None
    side_ents: list[dict[str, Any]] = []
    side_label: str | None = None

    if regions:
        for reg in regions:
            tag = str(reg.get("tag") or "custom")
            rname = str(reg.get("name") or tag)
            members = [e for e in entities if _entity_in_region_py(e, reg)]
            if not members:
                continue
            if tag in {"floor-plan", "roof-plan"} and not plan_ents:
                plan_ents, plan_label = members, rname
            elif tag in {"front-elevation", "rear-elevation"} and not elev_ents:
                elev_ents, elev_label = members, rname
            elif tag in {"side-elevation", "section"} and not side_ents:
                side_ents, side_label = members, rname
            elif not plan_ents:
                plan_ents, plan_label = members, rname

    # Scope vector span extraction to the matching local view (NEVER merge offset sheet views!)
    plan_ids = {str(e.get("id")) for e in plan_ents} if plan_ents else {str(e.get("id")) for e in entities}
    elev_ids = {str(e.get("id")) for e in elev_ents} if elev_ents else plan_ids
    side_ids = {str(e.get("id")) for e in side_ents} if side_ents else plan_ids

    plan_view_name = plan_label or "combined"
    elev_view_name = elev_label or plan_view_name
    side_view_name = side_label or plan_view_name

    ann = _extract_annotations(entities, scale)
    rows: list[ReconciliationRow] = []
    paused_reasons: list[str] = []

    def compare_row(
        row_id: str,
        component: str,
        ctype: str,
        vec_val: float | None,
        vec_ids: list[str],
        ann_key: str,
        required: bool = False,
        region_name: str | None = None,
        region_tag: str | None = None,
    ) -> None:
        ann_list = ann.get(ann_key, [])
        ann_val = ann_list[0][0] if ann_list else None
        ann_txt = " | ".join(a[1] for a in ann_list) if ann_list else None
        ann_ids = [a[2] for a in ann_list]
        all_ids = list(dict.fromkeys(vec_ids + ann_ids))

        # Check internal conflict between multiple annotations for the same dimension
        if len(ann_list) > 1:
            vals = [a[0] for a in ann_list]
            if max(vals) - min(vals) > TOLERANCE_M:
                reason = (
                    f"Conflicting annotations found for {component}: "
                    + ", ".join(f"{v:.3f} m" for v in vals)
                    + f" (diff {(max(vals)-min(vals))*1000:.0f} mm > {TOLERANCE_M*1000:.0f} mm tolerance)."
                )
                paused_reasons.append(reason)
                rows.append(
                    ReconciliationRow(
                        id=row_id,
                        component=component,
                        component_type=ctype,  # type: ignore[arg-type]
                        region_name=region_name,
                        region_tag=region_tag,
                        extracted_value_m=round(vec_val, 4) if vec_val is not None else None,
                        extracted_display=f"{vec_val:.3f} m" if vec_val is not None else "Not in vector geometry",
                        annotation_value_m=round(ann_val, 4) if ann_val is not None else None,
                        annotation_text=ann_txt,
                        source_drawing=filename,
                        entity_ids=all_ids[:40],
                        confidence=0.45,
                        status="conflict",
                        conflict_flag=True,
                        conflict_reason=reason,
                    )
                )
                return

        if vec_val is not None and ann_val is not None:
            diff = abs(vec_val - ann_val)
            if diff <= TOLERANCE_M:
                rows.append(
                    ReconciliationRow(
                        id=row_id,
                        component=component,
                        component_type=ctype,  # type: ignore[arg-type]
                        region_name=region_name,
                        region_tag=region_tag,
                        extracted_value_m=round(vec_val, 4),
                        extracted_display=f"{vec_val:.3f} m",
                        annotation_value_m=round(ann_val, 4),
                        annotation_text=ann_txt,
                        source_drawing=filename,
                        entity_ids=all_ids[:40],
                        confidence=0.98,
                        status="verified",
                        conflict_flag=False,
                    )
                )
            else:
                reason = (
                    f"Vector geometry ({vec_val:.3f} m) conflicts with annotation ({ann_val:.3f} m) "
                    f"by {diff*1000:.0f} mm (exceeds {TOLERANCE_M*1000:.0f} mm tolerance)."
                )
                paused_reasons.append(reason)
                rows.append(
                    ReconciliationRow(
                        id=row_id,
                        component=component,
                        component_type=ctype,  # type: ignore[arg-type]
                        region_name=region_name,
                        region_tag=region_tag,
                        extracted_value_m=round(vec_val, 4),
                        extracted_display=f"{vec_val:.3f} m",
                        annotation_value_m=round(ann_val, 4),
                        annotation_text=ann_txt,
                        source_drawing=filename,
                        entity_ids=all_ids[:40],
                        confidence=0.50,
                        status="conflict",
                        conflict_flag=True,
                        conflict_reason=reason,
                    )
                )
        elif vec_val is not None or ann_val is not None:
            val = vec_val if vec_val is not None else ann_val
            rows.append(
                ReconciliationRow(
                    id=row_id,
                    component=component,
                    component_type=ctype,  # type: ignore[arg-type]
                    region_name=region_name,
                    region_tag=region_tag,
                    extracted_value_m=round(vec_val, 4) if vec_val is not None else None,
                    extracted_display=f"{vec_val:.3f} m" if vec_val is not None else f"{val:.3f} m (annotation only)",
                    annotation_value_m=round(ann_val, 4) if ann_val is not None else None,
                    annotation_text=ann_txt,
                    source_drawing=filename,
                    entity_ids=all_ids[:40],
                    confidence=0.80 if vec_val is not None else 0.72,
                    status="unverified",
                    conflict_flag=False,
                )
            )
        elif required:
            reason = f"Missing required dimension '{component}' in the isolated region (select corresponding elevation/section or enter confirmed value)."
            paused_reasons.append(reason)
            rows.append(
                ReconciliationRow(
                    id=row_id,
                    component=component,
                    component_type=ctype,  # type: ignore[arg-type]
                    region_name=region_name,
                    region_tag=region_tag,
                    extracted_value_m=None,
                    extracted_display="Missing",
                    annotation_value_m=None,
                    annotation_text=None,
                    source_drawing=filename,
                    entity_ids=[],
                    confidence=0.0,
                    status="missing",
                    conflict_flag=True,
                    conflict_reason=reason,
                )
            )

    # Local-frame vector spans per view (zero cross-sheet offset inflation!)
    wall_tags = [t for t in tagged_entities if t.component_type == "wall" and t.entity_id in plan_ids]
    wall_ents = [by_id[t.entity_id] for t in wall_tags if t.entity_id in by_id]
    wall_span = _local_origin_span(wall_ents, scale)

    roof_tags = [t for t in tagged_entities if t.component_type == "roof" and t.entity_id in plan_ids]
    roof_ents = [by_id[t.entity_id] for t in roof_tags if t.entity_id in by_id]
    roof_span = _local_origin_span(roof_ents, scale)

    elev_roof_tags = [t for t in tagged_entities if t.component_type == "roof" and t.entity_id in elev_ids]
    elev_roof_ents = [by_id[t.entity_id] for t in elev_roof_tags if t.entity_id in by_id]
    elev_roof_span = _local_origin_span(elev_roof_ents, scale)

    side_roof_tags = [t for t in tagged_entities if t.component_type == "roof" and t.entity_id in side_ids]
    side_roof_ents = [by_id[t.entity_id] for t in side_roof_tags if t.entity_id in by_id]
    side_roof_span = _local_origin_span(side_roof_ents, scale)

    stair_tags = [t for t in tagged_entities if t.component_type == "stair" and t.entity_id in plan_ids]
    stair_ents = [by_id[t.entity_id] for t in stair_tags if t.entity_id in by_id]
    stair_span = _local_origin_span(stair_ents, scale)

    queue_tags = [t for t in tagged_entities if t.component_type == "curved_barrier" and t.entity_id in plan_ids]
    queue_ents = [by_id[t.entity_id] for t in queue_tags if t.entity_id in by_id]
    queue_span = _local_origin_span(queue_ents, scale)

    # Populate reconciliation table (each dimension evaluated strictly in its own view frame!)
    compare_row(
        "wall-span-x",
        "Overall Wall Span (X)",
        "wall",
        wall_span[0] if wall_span else None,
        [t.entity_id for t in wall_tags],
        "wall_span",
        required=True,
        region_name=plan_view_name,
        region_tag="floor-plan",
    )
    compare_row(
        "roof-width-x",
        "Roof Overall Width (X)",
        "roof",
        roof_span[0] if roof_span else (elev_roof_span[0] if elev_roof_span else None),
        [t.entity_id for t in (roof_tags or elev_roof_tags)],
        "roof_width",
        required=False,
        region_name=plan_view_name if roof_tags else elev_view_name,
        region_tag="floor-plan" if roof_tags else "front-elevation",
    )
    compare_row(
        "roof-length-y",
        "Roof Overall Length (Y/Z)",
        "roof",
        roof_span[1] if roof_span else (side_roof_span[0] if side_roof_span else None),
        [t.entity_id for t in (roof_tags or side_roof_tags)],
        "roof_length",
        required=False,
        region_name=plan_view_name if roof_tags else side_view_name,
        region_tag="floor-plan" if roof_tags else "side-elevation",
    )
    compare_row("room-width", "Internal Room Width", "room_label", None, [], "room_width", required=True, region_name=plan_view_name, region_tag="floor-plan")
    compare_row("room-depth", "Internal Room Depth", "room_label", None, [], "room_depth", required=True, region_name=plan_view_name, region_tag="floor-plan")
    compare_row("eave-height", "Eave / Wall-Top Elevation (H)", "wall", None, [], "eave_height", required=True, region_name=elev_view_name, region_tag="front-elevation")
    compare_row("ridge-height", "Roof Ridge Elevation", "roof", None, [], "ridge_height", required=True, region_name=elev_view_name, region_tag="front-elevation")
    compare_row("roof-thickness", "Concrete Roof Projection Thickness", "roof", None, [], "roof_thickness", required=True, region_name=elev_view_name, region_tag="front-elevation")

    if stair_tags:
        rows.append(
            ReconciliationRow(
                id="stair-span",
                component="Staff Entrance Steps Footprint",
                component_type="stair",
                extracted_value_m=round(stair_span[0], 4) if stair_span else None,
                extracted_display=(
                    f"{stair_span[0]:.3f} m × {stair_span[1]:.3f} m ({len(stair_tags)} segs)"
                    if stair_span
                    else f"{len(stair_tags)} segs"
                ),
                source_drawing=filename,
                entity_ids=[t.entity_id for t in stair_tags][:40],
                confidence=0.88,
                status="unverified",
                conflict_flag=False,
            )
        )

    if queue_tags:
        rows.append(
            ReconciliationRow(
                id="queue-barriers",
                component="Curved Queue Barriers (Not Steps)",
                component_type="curved_barrier",
                extracted_value_m=round(queue_span[0], 4) if queue_span else None,
                extracted_display=(
                    f"{queue_span[0]:.3f} m × {queue_span[1]:.3f} m ({len(queue_tags)} segs)"
                    if queue_span
                    else f"{len(queue_tags)} segs"
                ),
                source_drawing=filename,
                entity_ids=[t.entity_id for t in queue_tags][:40],
                confidence=0.92,
                status="unverified",
                conflict_flag=False,
            )
        )

    return rows, paused_reasons


def apply_user_confirmations(
    rows: list[ReconciliationRow],
    patches: list[UserConfirmationPatch],
) -> tuple[list[ReconciliationRow], list[str]]:
    patch_map = {p.row_id: p for p in patches}
    updated: list[ReconciliationRow] = []
    remaining_blocks: list[str] = []

    for row in rows:
        p = patch_map.get(row.id)
        r = row.model_copy(deep=True)
        if p is not None:
            if p.user_override_m is not None:
                r.user_override_m = p.user_override_m
            r.user_confirmed = p.user_confirmed
            r.user_note = p.user_note
            if r.user_confirmed and (r.user_override_m is not None or r.extracted_value_m is not None or r.annotation_value_m is not None):
                r.status = "verified"
                r.conflict_flag = False
                r.conflict_reason = None
        if r.status in {"conflict", "missing"} and not r.user_confirmed:
            remaining_blocks.append(r.conflict_reason or f"Unresolved item: {r.component}")
        elif r.status == "missing" and r.user_override_m is None:
            remaining_blocks.append(f"Missing dimension '{r.component}' requires an explicit numeric value.")
        updated.append(r)

    return updated, remaining_blocks
