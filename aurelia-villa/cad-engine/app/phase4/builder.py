from __future__ import annotations

import math

from app.phase4.geometry_verifier import enforce_architectural_constraints
from app.phase4.schemas_p4 import (
    ParametricBuildingModel,
    ParametricPillar,
    ParametricRailing,
    ParametricRoof,
    ParametricStairFlight,
    ParametricWall,
    WallOpening,
)


def build_ticket_counter_parametric(
    roof_mode: str = "flat_soffit_gable",
    wall_projection_right_m: float = 0.0,
) -> ParametricBuildingModel:
    """
    Constraint-driven parametric benchmark configuration (NOT hardcoded into viewer logic).
    Supports switching explicitly between:
    - `flat_soffit_gable`: H=2.34 m corner pillars + 0.09 m horizontal concrete soffit + 0.90 m front/rear overhangs
    - `sloped_gable`: 1.00 m FFL eave -> 3.00 m FFL ridge continuous gable
    - `wall_projection_right_m`: 0.0 m (left-only) OR 0.60 m (both sides)
    """
    int_w = 2.10
    int_d = 2.10
    wt = 0.20
    ext_w = int_w + 2 * wt  # 2.50 m
    ext_d = int_d + 2 * wt  # 2.50 m
    hw, hd = ext_w / 2, ext_d / 2
    plinth = 0.30
    left_proj = 0.60
    right_proj = wall_projection_right_m
    front_oh = 0.90
    rear_oh = 0.90
    proj_t = 0.09

    is_soffit = roof_mode == "flat_soffit_gable"
    h_world = 2.34 if is_soffit else 1.30
    ridge_rise = 1.41 if is_soffit else 2.00
    # In sloped_gable mode, gable wall peaks cleanly under the 3.00 m FFL ridge while clearing 1.80 m openings
    wall_h = (h_world - plinth) if is_soffit else 1.85

    side_wall_h = (h_world - plinth) if is_soffit else 1.65  # clears sloping roof underside at X=±1.15 m (2.056 m GL)
    walls = [
        ParametricWall(
            id="wall-front",
            start=(-hw, -hd + wt / 2),
            end=(hw, -hd + wt / 2),
            thickness_m=wt,
            base_y_m=plinth,
            height_m=wall_h,
            openings=[
                WallOpening(id="win-arch-left", kind="arch_window", offset_m=0.43, width_m=0.68, sill_m=0.85, height_m=0.95, arch_radius_m=0.34),
                WallOpening(id="win-arch-right", kind="arch_window", offset_m=1.39, width_m=0.68, sill_m=0.85, height_m=0.95, arch_radius_m=0.34),
            ],
        ),
        ParametricWall(
            id="wall-rear",
            start=(-hw, hd - wt / 2),
            end=(hw, hd - wt / 2),
            thickness_m=wt,
            base_y_m=plinth,
            height_m=wall_h,
            openings=[
                WallOpening(id="door-staff", kind="arch_door", offset_m=0.825, width_m=0.85, sill_m=0.0, height_m=1.80, arch_radius_m=0.425),
            ],
        ),
        ParametricWall(id="wall-left", start=(-hw + wt / 2, -hd), end=(-hw + wt / 2, hd), thickness_m=wt, base_y_m=plinth, height_m=side_wall_h),
        ParametricWall(id="wall-right", start=(hw - wt / 2, -hd), end=(hw - wt / 2, hd), thickness_m=wt, base_y_m=plinth, height_m=side_wall_h),
    ]

    px_left = -hw - left_proj + 0.10
    px_right = hw + right_proj - 0.10
    pz_front = -hd - front_oh + 0.10
    pz_rear = hd + rear_oh - 0.10
    pillars = [
        ParametricPillar(id="pillar-fl", center=(px_left, pz_front), width_m=0.20, depth_m=0.20, base_y_m=0.0, top_y_m=h_world),
        ParametricPillar(id="pillar-fr", center=(px_right, pz_front), width_m=0.20, depth_m=0.20, base_y_m=0.0, top_y_m=h_world),
        ParametricPillar(id="pillar-rl", center=(px_left, pz_rear), width_m=0.20, depth_m=0.20, base_y_m=0.0, top_y_m=h_world),
        ParametricPillar(id="pillar-rr", center=(px_right, pz_rear), width_m=0.20, depth_m=0.20, base_y_m=0.0, top_y_m=h_world),
    ] if is_soffit else []

    # 3 curved passenger queue barriers (flat ground Y = 0.0)
    railings: list[ParametricRailing] = []
    for bid, x_start, radius in (("queue-inner", -0.92, 0.50), ("queue-mid", 0.0, 1.42), ("queue-outer", 0.92, 2.34)):
        pts: list[tuple[float, float]] = [(x_start, -1.35), (x_start, -2.75)]
        cx, cz = -1.42, -2.75
        for i in range(1, 17):
            ang = -(i / 16.0) * (math.pi / 2.0)
            pts.append((round(cx + radius * math.cos(ang), 4), round(cz + radius * math.sin(ang), 4)))
        pts.append((-2.20, round(cz - radius, 4)))
        railings.append(ParametricRailing(id=bid, points=pts, base_y_m=0.0, height_m=0.92))

    expected_roof_w = ext_w + left_proj + right_proj
    expected_roof_d = ext_d + front_oh + rear_oh

    model = ParametricBuildingModel(
        project_id="parametric-ticket-benchmark",
        name=f"Parametric Ticket Booth ({roof_mode})",
        plinth_height_m=plinth,
        footprint_polygon=[(-hw, -hd), (hw, -hd), (hw, hd), (-hw, hd)],
        walls=walls,
        pillars=pillars,
        roof=ParametricRoof(
            id="roof-main",
            mode="flat_soffit_gable" if is_soffit else "sloped_gable",
            footprint_width_m=ext_w,
            footprint_depth_m=ext_d,
            wall_projection_left_m=left_proj,
            wall_projection_right_m=right_proj,
            overhang_front_m=front_oh,
            overhang_rear_m=rear_oh,
            overhang_left_m=0.0,
            overhang_right_m=0.0,
            wall_top_h_m=h_world,
            projection_thickness_m=proj_t,
            ridge_above_bearing_m=ridge_rise,
            roof_shell_thickness_m=0.09,
        ),
        stairs=[
            ParametricStairFlight(
                id="staff-steps",
                anchor=(0.0, hd),
                width_m=1.16,
                tread_m=0.35,
                riser_m=0.15,
                steps_count=2,
                base_y_m=0.0,
                direction_z=1,
            )
        ],
        railings=railings,
        expected_bounds_m={
            "roof_width_m": expected_roof_w,
            "roof_depth_m": expected_roof_d,
            "roof_bearing_y_m": h_world + (proj_t if is_soffit else 0.0),
        },
    )
    return enforce_architectural_constraints(model)


def build_irregular_curved_pavilion() -> ParametricBuildingModel:
    """
    Unrelated irregular L-shaped pavilion with a CURVED wall and flat roof slab.
    Proves the Phase 4 parametric engine is NOT hardcoded to rectangular ticket booths!
    """
    return enforce_architectural_constraints(
        ParametricBuildingModel(
            project_id="parametric-curved-pavilion",
            name="Irregular L-Shaped Pavilion (Curved Wall)",
            plinth_height_m=0.15,
            footprint_polygon=[(0.0, 0.0), (6.0, 0.0), (6.0, 2.5), (3.0, 2.5), (3.0, 5.0), (0.0, 5.0)],
            walls=[
                ParametricWall(id="p-w1", start=(0.0, 0.0), end=(6.0, 0.0), thickness_m=0.20, base_y_m=0.15, height_m=2.85,
                               openings=[WallOpening(id="p-d1", kind="door", offset_m=1.2, width_m=1.0, sill_m=0.0, height_m=2.10)]),
                ParametricWall(id="p-w2", start=(0.0, 0.0), end=(0.0, 5.0), thickness_m=0.20, base_y_m=0.15, height_m=2.85),
                ParametricWall(
                    id="p-curved",
                    wall_type="arc",
                    start=(6.0, 0.0),
                    end=(3.5, 2.5),
                    arc_center=(3.5, 0.0),
                    arc_radius_m=2.5,
                    arc_start_deg=0.0,
                    arc_end_deg=90.0,
                    thickness_m=0.18,
                    base_y_m=0.15,
                    height_m=2.85,
                ),
            ],
            roof=ParametricRoof(
                id="p-roof",
                mode="flat_slab",
                footprint_width_m=6.0,
                footprint_depth_m=5.0,
                overhang_front_m=0.4,
                overhang_rear_m=0.4,
                overhang_left_m=0.4,
                overhang_right_m=0.4,
                wall_top_h_m=3.00,
                projection_thickness_m=0.18,
                ridge_above_bearing_m=0.0,
                roof_shell_thickness_m=0.18,
            ),
            stairs=[
                ParametricStairFlight(id="p-step", anchor=(1.7, 0.0), width_m=1.2, tread_m=0.35, riser_m=0.15, steps_count=1, base_y_m=0.0, direction_z=-1)
            ],
            expected_bounds_m={"roof_width_m": 6.8, "roof_depth_m": 5.8},
        )
    )
