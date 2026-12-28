from __future__ import annotations

import pytest
from fastapi.testclient import TestClient

from app.main import app
from app.phase4.builder import (
    build_irregular_curved_pavilion,
    build_ticket_counter_parametric,
)
from app.phase4.geometry_verifier import verify_geometry
from app.phase4.schemas_p4 import ParametricPillar, WallOpening

client = TestClient(app)


def test_flat_soffit_constraints_and_001m_tolerance() -> None:
    model = build_ticket_counter_parametric(roof_mode="flat_soffit_gable", wall_projection_right_m=0.60)
    report = verify_geometry(model, tolerance_m=0.01)
    assert report.ok is True, f"Failed checks: {[c for c in report.checks if not c.passed]}"
    assert report.floating_objects == []
    assert report.penetrations == []
    assert report.duplicate_ids == []
    assert report.non_manifold_issues == []

    # Exact constraint checks: H = 2.34, projection = 0.09 -> bearing = 2.43 m
    assert report.computed_bounds_m["roof_width_m"] == pytest.approx(3.70, abs=0.01)
    assert report.computed_bounds_m["roof_depth_m"] == pytest.approx(4.30, abs=0.01)
    assert report.computed_bounds_m["roof_bearing_y_m"] == pytest.approx(2.43, abs=0.001)
    for p in model.pillars:
        assert p.top_y_m == pytest.approx(2.34, abs=0.001)
        assert p.base_y_m == pytest.approx(0.0, abs=0.001)
    # Staff steps = 2 x 0.15 m = 0.30 m
    assert model.stairs[0].steps_count == 2
    assert model.stairs[0].riser_m == pytest.approx(0.15)


def test_left_only_wall_projection_option() -> None:
    model = build_ticket_counter_parametric(roof_mode="flat_soffit_gable", wall_projection_right_m=0.0)
    report = verify_geometry(model, tolerance_m=0.01)
    assert report.ok is True
    assert report.computed_bounds_m["roof_width_m"] == pytest.approx(3.10, abs=0.01)
    assert report.computed_bounds_m["roof_depth_m"] == pytest.approx(4.30, abs=0.01)


def test_irregular_curved_pavilion_passes_quality_gate() -> None:
    pav = build_irregular_curved_pavilion()
    report = verify_geometry(pav, tolerance_m=0.01)
    assert report.ok is True, f"Failed: {report.checks}"
    assert any(w.wall_type == "arc" for w in pav.walls)
    assert report.computed_bounds_m["roof_width_m"] == pytest.approx(6.8, abs=0.01)


def test_quality_gate_catches_floating_penetration_and_duplicate() -> None:
    m = build_ticket_counter_parametric(roof_mode="flat_soffit_gable", wall_projection_right_m=0.60)
    # Introduce floating pillar + co-located duplicate + overflowing opening
    m.pillars[0].base_y_m = 0.25
    m.pillars.append(ParametricPillar(id="dup-pillar", center=m.pillars[1].center, width_m=0.2, depth_m=0.2, base_y_m=0.0, top_y_m=1.90))
    m.walls[0].openings.append(WallOpening(id="bad-win", kind="window", offset_m=2.1, width_m=0.8, sill_m=1.5, height_m=1.2))
    report = verify_geometry(m, tolerance_m=0.01)
    assert report.ok is False
    assert len(report.floating_objects) >= 2
    assert len(report.duplicate_ids) >= 1
    assert len(report.penetrations) >= 1


def test_phase4_api_endpoints() -> None:
    rs = client.get("/phase4/cadquery-status")
    assert rs.status_code == 200
    assert "Apache-2.0" in rs.json()["license"]

    rb = client.post("/phase4/build", json={"preset": "ticket-flat-soffit-both"})
    assert rb.status_code == 200
    body = rb.json()
    assert body["report"]["ok"] is True
    assert body["model"]["roof"]["projection_thickness_m"] == pytest.approx(0.09)
    assert body["model"]["roof"]["overhang_front_m"] == pytest.approx(0.90)
    assert body["model"]["roof"]["overhang_rear_m"] == pytest.approx(0.90)

    rp = client.post("/phase4/build", json={"preset": "irregular-curved-pavilion"})
    assert rp.status_code == 200
    assert rp.json()["report"]["ok"] is True
