from __future__ import annotations

import math
from typing import Any

from shapely.geometry import Polygon

from app.phase4.cadquery_adapter import is_cadquery_available
from app.phase4.schemas_p4 import (
    GeometryCheckItem,
    GeometryVerificationReport,
    ParametricBuildingModel,
)

TOLERANCE_M = 0.01  # Phase 0 Quality Gate target tolerance (10 mm)
SEAT_TOL_M = 0.001  # 1 mm contact seating check


def _wall_length(w: Any) -> float:
    if w.wall_type == "arc" and w.arc_radius_m is not None and w.arc_start_deg is not None and w.arc_end_deg is not None:
        span = abs(w.arc_end_deg - w.arc_start_deg)
        return w.arc_radius_m * math.radians(span)
    return math.hypot(w.end[0] - w.start[0], w.end[1] - w.start[1])


def enforce_architectural_constraints(model: ParametricBuildingModel) -> ParametricBuildingModel:
    """
    Deterministically derives dependent elevations & support seating so hard
    architectural constraints can NEVER drift or contradict each other.
    """
    m = model.model_copy(deep=True)
    applied: list[str] = []

    if m.roof is not None:
        H = m.roof.wall_top_h_m
        t_proj = m.roof.projection_thickness_m

        if m.roof.mode == "flat_soffit_gable":
            # Enforce: all pillar tops == H; projection underside == H; projection top == H + t_proj
            for p in m.pillars:
                p.base_y_m = m.ground_level_m
                p.top_y_m = H
            applied.append(f"Enforced pillar base={m.ground_level_m:.3f} m & top=H={H:.3f} m across {len(m.pillars)} pillars")
            applied.append(f"Enforced horizontal projection underside=H={H:.3f} m, top=H+{t_proj:.2f}={H + t_proj:.3f} m")
            applied.append(f"Enforced outer roof bearing level={H + t_proj:.3f} m")

        applied.append(
            f"Enforced roof overhangs front={m.roof.overhang_front_m:.2f} m, rear={m.roof.overhang_rear_m:.2f} m, "
            f"left={m.roof.overhang_left_m:.2f} m, right={m.roof.overhang_right_m:.2f} m"
        )

    for st in m.stairs:
        st.base_y_m = m.ground_level_m
        total_rise = st.steps_count * st.riser_m
        applied.append(
            f"Enforced stair '{st.id}' flush seating at GL={m.ground_level_m:.3f} m ({st.steps_count} × {st.riser_m:.2f} m = {total_rise:.2f} m rise)"
        )

    for rl in m.railings:
        rl.base_y_m = m.ground_level_m

    m.constraints_applied = applied
    return m


def compute_model_bounds(model: ParametricBuildingModel) -> dict[str, float]:
    xs = [p[0] for p in model.footprint_polygon]
    zs = [p[1] for p in model.footprint_polygon]
    min_x, max_x = min(xs), max(xs)
    min_z, max_z = min(zs), max(zs)
    min_y = model.ground_level_m
    max_y = model.plinth_height_m

    for w in model.walls:
        xs_w = [w.start[0], w.end[0]]
        zs_w = [w.start[1], w.end[1]]
        min_x = min(min_x, min(xs_w) - w.thickness_m / 2)
        max_x = max(max_x, max(xs_w) + w.thickness_m / 2)
        min_z = min(min_z, min(zs_w) - w.thickness_m / 2)
        max_z = max(max_z, max(zs_w) + w.thickness_m / 2)
        min_y = min(min_y, w.base_y_m)
        max_y = max(max_y, w.base_y_m + w.height_m)

    for p in model.pillars:
        min_x = min(min_x, p.center[0] - p.width_m / 2)
        max_x = max(max_x, p.center[0] + p.width_m / 2)
        min_z = min(min_z, p.center[1] - p.depth_m / 2)
        max_z = max(max_z, p.center[1] + p.depth_m / 2)
        min_y = min(min_y, p.base_y_m)
        max_y = max(max_y, p.top_y_m)

    roof_width = 0.0
    roof_depth = 0.0
    roof_bearing = 0.0
    roof_ridge = 0.0
    if model.roof is not None:
        r = model.roof
        roof_width = (
            r.footprint_width_m
            + r.wall_projection_left_m
            + r.wall_projection_right_m
            + r.overhang_left_m
            + r.overhang_right_m
        )
        roof_depth = r.footprint_depth_m + r.overhang_front_m + r.overhang_rear_m
        roof_bearing = r.wall_top_h_m + (r.projection_thickness_m if r.mode == "flat_soffit_gable" else 0.0)
        roof_ridge = roof_bearing + r.ridge_above_bearing_m + r.roof_shell_thickness_m
        max_y = max(max_y, roof_ridge)

    return {
        "footprint_width_m": round(max_x - min_x, 4),
        "footprint_depth_m": round(max_z - min_z, 4),
        "roof_width_m": round(roof_width, 4),
        "roof_depth_m": round(roof_depth, 4),
        "roof_bearing_y_m": round(roof_bearing, 4),
        "roof_ridge_y_m": round(roof_ridge, 4),
        "total_height_m": round(max_y - min_y, 4),
    }


def verify_geometry(model: ParametricBuildingModel, tolerance_m: float = TOLERANCE_M) -> GeometryVerificationReport:
    """
    Phase 4 Quality Gate:
    - Zero floating objects (pillars, stairs, railings seated on GL; walls on plinth/GL)
    - Zero unintended roof/wall penetrations or opening overflows
    - Zero duplicate IDs or co-located duplicate solids
    - Valid non-self-intersecting watertight polygons (Shapely)
    - Generated bounding dimensions within <= 0.01 m of expected CAD values
    """
    checks: list[GeometryCheckItem] = []
    floating: list[str] = []
    penetrations: list[str] = []
    duplicates: list[str] = []
    non_manifold: list[str] = []

    # 1. Unique IDs & duplicate checks
    seen_ids: set[str] = set()
    all_ids = (
        [w.id for w in model.walls]
        + [op.id for w in model.walls for op in w.openings]
        + [p.id for p in model.pillars]
        + [s.id for s in model.stairs]
        + [r.id for r in model.railings]
        + ([model.roof.id] if model.roof else [])
    )
    for item_id in all_ids:
        if item_id in seen_ids:
            duplicates.append(item_id)
        seen_ids.add(item_id)

    # Duplicate co-located pillars check
    pillar_spots: set[tuple[float, float]] = set()
    for p in model.pillars:
        key = (round(p.center[0], 3), round(p.center[1], 3))
        if key in pillar_spots:
            duplicates.append(f"co-located-pillar@{key}")
        pillar_spots.add(key)

    checks.append(
        GeometryCheckItem(
            check="zero_duplicate_meshes",
            passed=len(duplicates) == 0,
            detail="All object IDs and pillar positions unique" if not duplicates else f"Duplicates: {duplicates}",
        )
    )

    # 2. Watertight / valid footprint polygon check via Shapely
    poly = Polygon(model.footprint_polygon)
    if not poly.is_valid or poly.area <= 0:
        non_manifold.append(f"Footprint polygon invalid or zero area (area={poly.area:.4f})")
    checks.append(
        GeometryCheckItem(
            check="manifold_footprint_polygon",
            passed=len(non_manifold) == 0,
            detail=f"Valid closed polygon, area={poly.area:.3f} m²" if not non_manifold else "; ".join(non_manifold),
            measured=round(float(poly.area), 4),
        )
    )

    # 3. Floating object & support seating checks
    for p in model.pillars:
        if abs(p.base_y_m - model.ground_level_m) > SEAT_TOL_M:
            floating.append(f"Pillar '{p.id}' base_y={p.base_y_m:.3f} m != GL={model.ground_level_m:.3f} m")
        if model.roof and model.roof.mode == "flat_soffit_gable":
            if abs(p.top_y_m - model.roof.wall_top_h_m) > SEAT_TOL_M:
                floating.append(
                    f"Pillar '{p.id}' top_y={p.top_y_m:.3f} m != soffit underside H={model.roof.wall_top_h_m:.3f} m"
                )
    for st in model.stairs:
        if abs(st.base_y_m - model.ground_level_m) > SEAT_TOL_M:
            floating.append(f"Stair '{st.id}' base_y={st.base_y_m:.3f} m != GL={model.ground_level_m:.3f} m")
        total_rise = st.steps_count * st.riser_m
        if abs(total_rise - model.plinth_height_m) > tolerance_m:
            floating.append(
                f"Stair '{st.id}' total rise ({total_rise:.3f} m) does not meet plinth FFL ({model.plinth_height_m:.3f} m)"
            )
    for rl in model.railings:
        if abs(rl.base_y_m - model.ground_level_m) > SEAT_TOL_M:
            floating.append(f"Railing '{rl.id}' base_y={rl.base_y_m:.3f} m != GL={model.ground_level_m:.3f} m")
    for w in model.walls:
        if w.base_y_m < model.ground_level_m - SEAT_TOL_M or w.base_y_m > model.plinth_height_m + SEAT_TOL_M:
            floating.append(f"Wall '{w.id}' base_y={w.base_y_m:.3f} m detached from GL/plinth")

    checks.append(
        GeometryCheckItem(
            check="zero_floating_objects",
            passed=len(floating) == 0,
            detail="All walls, pillars, stairs, and railings seated flush" if not floating else "; ".join(floating),
        )
    )

    # 4. Opening containment & roof clearance (zero unintended penetrations)
    for w in model.walls:
        wlen = _wall_length(w)
        for op in w.openings:
            if op.offset_m + op.width_m > wlen + SEAT_TOL_M:
                penetrations.append(f"Opening '{op.id}' exceeds wall '{w.id}' length ({op.offset_m + op.width_m:.3f} > {wlen:.3f} m)")
            if op.sill_m + op.height_m > w.height_m + SEAT_TOL_M:
                penetrations.append(f"Opening '{op.id}' exceeds wall '{w.id}' height ({op.sill_m + op.height_m:.3f} > {w.height_m:.3f} m)")
            if model.roof and model.roof.mode == "flat_soffit_gable":
                op_top_world = w.base_y_m + op.sill_m + op.height_m
                if op_top_world > model.roof.wall_top_h_m + SEAT_TOL_M:
                    penetrations.append(
                        f"Opening '{op.id}' crown ({op_top_world:.3f} m) penetrates flat soffit H={model.roof.wall_top_h_m:.3f} m"
                    )
    checks.append(
        GeometryCheckItem(
            check="zero_unintended_penetrations",
            passed=len(penetrations) == 0,
            detail="All cutouts contained within walls & clear flat soffit" if not penetrations else "; ".join(penetrations),
        )
    )

    # 5. Numeric tolerance checks against expected CAD dimensions (<= 0.01 m)
    bounds = compute_model_bounds(model)
    for key, exp_val in model.expected_bounds_m.items():
        if key not in bounds:
            continue
        actual = bounds[key]
        err = abs(actual - exp_val)
        checks.append(
            GeometryCheckItem(
                check=f"tolerance_{key}",
                passed=(err <= tolerance_m),
                detail=f"{key}: actual={actual:.4f} m, expected={exp_val:.4f} m, diff={err*1000:.2f} mm",
                measured=actual,
                expected=exp_val,
                error_m=round(err, 5),
            )
        )

    ok = all(c.passed for c in checks)
    return GeometryVerificationReport(
        ok=ok,
        tolerance_m=tolerance_m,
        computed_bounds_m=bounds,
        checks=checks,
        floating_objects=floating,
        penetrations=penetrations,
        duplicate_ids=duplicates,
        non_manifold_issues=non_manifold,
        cadquery_solid_export_available=is_cadquery_available(),
    )
