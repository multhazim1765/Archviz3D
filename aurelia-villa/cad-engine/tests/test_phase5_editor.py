from __future__ import annotations

import pytest
from fastapi.testclient import TestClient

from app.main import app
from app.phase4.builder import build_ticket_counter_parametric
from app.phase5.ai_chat_editor import apply_parametric_diff, propose_parametric_diff

client = TestClient(app)


def test_ai_diff_preview_never_mutates_input_or_unrelated_objects() -> None:
    model = build_ticket_counter_parametric(roof_mode="flat_soffit_gable", wall_projection_right_m=0.60)
    snapshot = model.model_dump()

    prop = propose_parametric_diff(model, "Extend the front and rear roofs by 1.25 metres")
    assert prop.safe is True
    assert prop.mutated_input is False
    assert len(prop.operations) == 2
    assert {op.field for op in prop.operations} == {"overhang_front_m", "overhang_rear_m"}
    assert model.model_dump() == snapshot  # ZERO mutation during preview!
    assert "wall-front" in prop.untouched_component_ids
    assert "staff-steps" in prop.untouched_component_ids
    assert "queue-inner" in prop.untouched_component_ids

    applied = apply_parametric_diff(model, prop.operations)
    assert applied.applied_count == 2
    assert applied.model.roof is not None
    assert applied.model.roof.overhang_front_m == pytest.approx(1.25)
    assert applied.model.roof.overhang_rear_m == pytest.approx(1.25)
    # Untouched walls, stairs, railings identical
    assert applied.model.walls == model.walls
    assert applied.model.stairs == model.stairs
    assert applied.model.railings == model.railings


def test_ai_height_change_syncs_pillars_and_walls_cleanly() -> None:
    model = build_ticket_counter_parametric(roof_mode="flat_soffit_gable", wall_projection_right_m=0.60)
    prop = propose_parametric_diff(model, "Set wall height to 2.60 m")
    assert len(prop.operations) == 1
    res = apply_parametric_diff(model, prop.operations)
    assert res.model.roof is not None
    assert res.model.roof.wall_top_h_m == pytest.approx(2.60)
    assert all(p.top_y_m == pytest.approx(2.60) for p in res.model.pillars)
    assert all(w.base_y_m + w.height_m == pytest.approx(2.60) for w in res.model.walls)
    assert res.report.floating_objects == []


def test_phase5_http_endpoints() -> None:
    model = build_ticket_counter_parametric(roof_mode="flat_soffit_gable", wall_projection_right_m=0.60).model_dump()
    r = client.post("/phase5/ai/propose", json={"model": model, "instruction": "Set roof thickness to 0.12 m"})
    assert r.status_code == 200
    ops = r.json()["operations"]
    assert ops[0]["new_value"] == pytest.approx(0.12)

    ra = client.post("/phase5/ai/apply", json={"model": model, "operations": ops})
    assert ra.status_code == 200
    assert ra.json()["model"]["roof"]["projection_thickness_m"] == pytest.approx(0.12)

