from __future__ import annotations

import re
import uuid
from typing import Any

from pydantic import BaseModel, Field

from app.phase4.geometry_verifier import enforce_architectural_constraints, verify_geometry
from app.phase4.schemas_p4 import GeometryVerificationReport, ParametricBuildingModel

_NUM_RE = r"(\d+(?:\.\d+)?)"
_UNIT_OPT = r"\s*(m|metres|meters|mm|cm)?"


def _to_m(val: str, unit: str | None) -> float:
    n = float(val)
    if not unit:
        return n
    u = unit.lower()
    if u == "mm":
        return n * 0.001
    if u == "cm":
        return n * 0.01
    return n


class DiffOperation(BaseModel):
    op_id: str
    op: str
    target_id: str
    field: str
    old_value: Any
    new_value: Any
    summary: str


class AIProposeResponse(BaseModel):
    instruction: str
    safe: bool
    operations: list[DiffOperation] = Field(default_factory=list)
    untouched_component_ids: list[str] = Field(default_factory=list)
    warnings: list[str] = Field(default_factory=list)
    mutated_input: bool = False


class AIApplyResponse(BaseModel):
    model: ParametricBuildingModel
    report: GeometryVerificationReport
    applied_count: int


def _all_component_ids(model: ParametricBuildingModel) -> list[str]:
    return (
        [w.id for w in model.walls]
        + [op.id for w in model.walls for op in w.openings]
        + [p.id for p in model.pillars]
        + [s.id for s in model.stairs]
        + [r.id for r in model.railings]
        + ([model.roof.id] if model.roof else [])
    )


def propose_parametric_diff(model: ParametricBuildingModel, instruction: str) -> AIProposeResponse:
    """
    Deterministic natural-language -> structured JSON diff operations.
    NEVER mutates `model` and NEVER touches unrelated components.
    """
    text = (instruction or "").strip()
    tl = text.lower()
    ops: list[DiffOperation] = []
    warnings: list[str] = []

    def add(op: str, target_id: str, field: str, old: Any, new: Any, summary: str) -> None:
        ops.append(
            DiffOperation(
                op_id=f"op-{uuid.uuid4().hex[:8]}",
                op=op,
                target_id=target_id,
                field=field,
                old_value=old,
                new_value=new,
                summary=summary,
            )
        )

    # 1. Roof front & rear overhang edits
    if model.roof is not None:
        r = model.roof
        m_both = re.search(rf"front\s+and\s+rear\s+roofs?\s*(?:by|to)?\s*{_NUM_RE}{_UNIT_OPT}", tl)
        if m_both:
            v = round(_to_m(m_both.group(1), m_both.group(2)), 4)
            add("set_roof_field", r.id, "overhang_front_m", r.overhang_front_m, v, f"Set front roof overhang {r.overhang_front_m:.2f} -> {v:.2f} m")
            add("set_roof_field", r.id, "overhang_rear_m", r.overhang_rear_m, v, f"Set rear roof overhang {r.overhang_rear_m:.2f} -> {v:.2f} m")
        else:
            m_front = re.search(rf"front\s+roof(?:\s+overhang|\s+projection)?\s*(?:by|to)?\s*{_NUM_RE}{_UNIT_OPT}", tl)
            if m_front:
                v = round(_to_m(m_front.group(1), m_front.group(2)), 4)
                add("set_roof_field", r.id, "overhang_front_m", r.overhang_front_m, v, f"Set front roof overhang {r.overhang_front_m:.2f} -> {v:.2f} m")
            m_rear = re.search(rf"rear\s+roof(?:\s+overhang|\s+projection)?\s*(?:by|to)?\s*{_NUM_RE}{_UNIT_OPT}", tl)
            if m_rear:
                v = round(_to_m(m_rear.group(1), m_rear.group(2)), 4)
                add("set_roof_field", r.id, "overhang_rear_m", r.overhang_rear_m, v, f"Set rear roof overhang {r.overhang_rear_m:.2f} -> {v:.2f} m")

        # Roof/projection thickness
        m_thick = re.search(rf"(?:roof|projection|slab)\s+thickness\s*(?:to|of)?\s*{_NUM_RE}{_UNIT_OPT}", tl)
        if m_thick:
            v = round(_to_m(m_thick.group(1), m_thick.group(2)), 4)
            if 0.04 <= v <= 0.50:
                add("set_roof_field", r.id, "projection_thickness_m", r.projection_thickness_m, v, f"Set projection thickness {r.projection_thickness_m:.2f} -> {v:.2f} m")
            else:
                warnings.append(f"Refused thickness {v:.3f} m outside safe architectural range (0.04–0.50 m).")

        # Roof material
        m_rmat = re.search(r"roof\s+material\s+to\s+([a-z0-9\s_-]{3,28})", tl)
        if m_rmat:
            mat = m_rmat.group(1).strip().replace(" ", "-")
            add("set_roof_field", r.id, "material", r.material, mat, f"Set roof material '{r.material}' -> '{mat}'")

        # Wall-top common elevation H
        m_wh = re.search(rf"(?:wall\s*top|wall\s*height|soffit\s*height|elevation\s*h)\s*(?:to|at)?\s*{_NUM_RE}{_UNIT_OPT}", tl)
        if m_wh:
            v = round(_to_m(m_wh.group(1), m_wh.group(2)), 4)
            if 1.80 <= v <= 6.00:
                add("set_roof_field", r.id, "wall_top_h_m", r.wall_top_h_m, v, f"Set common wall/pillar top H {r.wall_top_h_m:.2f} -> {v:.2f} m")
            else:
                warnings.append(f"Refused wall top height {v:.2f} m outside safe range (1.80–6.00 m).")

        # Left/right wall projection
        if "remove right wall projection" in tl:
            add("set_roof_field", r.id, "wall_projection_right_m", r.wall_projection_right_m, 0.0, f"Remove right wall projection ({r.wall_projection_right_m:.2f} -> 0.00 m)")
        else:
            m_rp = re.search(rf"right\s+wall\s+projection\s*(?:to|by)?\s*{_NUM_RE}{_UNIT_OPT}", tl)
            if m_rp:
                v = round(_to_m(m_rp.group(1), m_rp.group(2)), 4)
                add("set_roof_field", r.id, "wall_projection_right_m", r.wall_projection_right_m, v, f"Set right wall projection {r.wall_projection_right_m:.2f} -> {v:.2f} m")
            m_lp = re.search(rf"left\s+wall\s+projection\s*(?:to|by)?\s*{_NUM_RE}{_UNIT_OPT}", tl)
            if m_lp:
                v = round(_to_m(m_lp.group(1), m_lp.group(2)), 4)
                add("set_roof_field", r.id, "wall_projection_left_m", r.wall_projection_left_m, v, f"Set left wall projection {r.wall_projection_left_m:.2f} -> {v:.2f} m")

    # 2. Change window into arched opening
    if "arched" in tl and "window" in tl:
        for w in model.walls:
            for op in w.openings:
                if op.kind == "window":
                    add("set_opening_field", op.id, "kind", op.kind, "arch_window", f"Convert window '{op.id}' into an arched opening")
                    add("set_opening_field", op.id, "arch_radius_m", op.arch_radius_m, round(op.width_m / 2, 3), f"Set arch radius on '{op.id}' to {op.width_m / 2:.3f} m")

    # 3. Wall material change
    m_wmat = re.search(r"wall\s+material\s+to\s+([a-z0-9\s_-]{3,28})", tl)
    if m_wmat:
        mat = m_wmat.group(1).strip().replace(" ", "-")
        for w in model.walls:
            add("set_wall_field", w.id, "material", w.material, mat, f"Set wall '{w.id}' material '{w.material}' -> '{mat}'")

    if not ops and not warnings:
        warnings.append(
            "No supported deterministic edit matched. Try: 'Extend the front and rear roofs by 1.20 metres', "
            "'Set roof thickness to 0.12 m', 'Set wall height to 2.60 m', 'Change window into an arched opening', "
            "or 'Set wall material to warm sandstone'."
        )

    affected = {op.target_id for op in ops}
    untouched = [cid for cid in _all_component_ids(model) if cid not in affected]

    return AIProposeResponse(
        instruction=text,
        safe=True,
        operations=ops,
        untouched_component_ids=untouched,
        warnings=warnings,
        mutated_input=False,
    )


def apply_parametric_diff(
    model: ParametricBuildingModel,
    operations: list[DiffOperation],
) -> AIApplyResponse:
    """Applies validated JSON diff operations on a deep copy and re-runs the Quality Gate."""
    m = model.model_copy(deep=True)
    applied = 0

    for op in operations:
        if op.op == "set_roof_field" and m.roof is not None and op.target_id == m.roof.id:
            if hasattr(m.roof, op.field):
                setattr(m.roof, op.field, op.new_value)
                applied += 1
        elif op.op == "set_wall_field":
            for w in m.walls:
                if w.id == op.target_id and hasattr(w, op.field):
                    setattr(w, op.field, op.new_value)
                    applied += 1
        elif op.op == "set_opening_field":
            for w in m.walls:
                for opening in w.openings:
                    if opening.id == op.target_id and hasattr(opening, op.field):
                        setattr(opening, op.field, op.new_value)
                        applied += 1

    # Sync wall heights to wall_top_h_m if flat_soffit_gable changed H
    if m.roof is not None and m.roof.mode == "flat_soffit_gable":
        for w in m.walls:
            w.height_m = round(m.roof.wall_top_h_m - w.base_y_m, 4)

    m = enforce_architectural_constraints(m)
    report = verify_geometry(m, tolerance_m=0.01)
    return AIApplyResponse(model=m, report=report, applied_count=applied)

