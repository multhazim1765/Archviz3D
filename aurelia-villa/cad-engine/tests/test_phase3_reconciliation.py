from __future__ import annotations

import time
from typing import Any

import pytest
from fastapi.testclient import TestClient

from app.main import app
from app.phase3.ai_adapters import ExternalAIPermissionError, enforce_privacy_consent
from app.phase3.reconciliation import build_reconciliation_table
from app.phase3.schemas_p3 import AIProviderConsent
from app.phase3.semantic_tagger import tag_isolated_entities

client = TestClient(app)


def _line(eid: str, layer: str, x1: float, y1: float, x2: float, y2: float) -> dict[str, Any]:
    return {
        "id": eid,
        "kind": "LINE",
        "layer": layer,
        "layout": "Model",
        "geometry": {"start": [x1, y1, 0], "end": [x2, y2, 0]},
        "bounds": [min(x1, x2), min(y1, y2), max(x1, x2), max(y1, y2)],
    }


def _arc(eid: str, layer: str, cx: float, cy: float, r: float) -> dict[str, Any]:
    return {
        "id": eid,
        "kind": "ARC",
        "layer": layer,
        "layout": "Model",
        "geometry": {"center": [cx, cy, 0], "radius": r, "start_angle_deg": 0, "end_angle_deg": 180},
        "bounds": [cx - r, cy, cx + r, cy + r],
    }


def _text(eid: str, layer: str, text: str, x: float = 0, y: float = 0) -> dict[str, Any]:
    return {
        "id": eid,
        "kind": "TEXT",
        "layer": layer,
        "layout": "Model",
        "text": text,
        "geometry": {"insert": [x, y, 0]},
        "bounds": [x, y, x, y],
    }


def _sample_isolated_region(conflicting: bool = False) -> dict[str, Any]:
    wall_span_txt = "Wall span: 3.60 m" if conflicting else "Wall span: 3.70 m"
    return {
        "source_document": {
            "filename": "test-ticket-counter.dxf",
            "units": {"canonical": "m", "scale_to_metres": 1.0, "verified": True},
        },
        "entities": [
            _line("W-1", "WALLS", -1.85, -1.25, 1.85, -1.25),
            _line("W-2", "WALLS", -1.85, 1.25, 1.85, 1.25),
            _line("D-1", "DOOR", -0.425, 1.25, 0.425, 1.25),
            _arc("WIN-ARCH-1", "OPENINGS", -0.48, 1.46, 0.34),
            _line("WIN-SILL-1", "WINDOWS", -0.82, 0.85, -0.14, 0.85),
            _line("R-1", "ROOF", -1.85, -2.15, 1.85, 2.15),
            _line("S-1", "STAIRS", -0.58, 1.25, 0.58, 1.60),
            _line("Q-1", "QUEUE", -0.92, -1.35, -0.92, -2.75),
            _line("P-1", "PILLARS", -1.25, -1.25, -1.05, -1.25),
            _text("T-1", "DIMENSIONS", "2.10 x 2.10 m (4.41 m2)"),
            _text("T-2", "DIMENSIONS", wall_span_txt),
            _text("T-3", "DIMENSIONS", "Ridge: 3.00 m | Eave: 1.00 m | Thickness: 0.09 m"),
        ],
    }


def _wait_for_job(job_id: str, timeout: float = 5.0) -> dict[str, Any]:
    deadline = time.time() + timeout
    while time.time() < deadline:
        r = client.get(f"/ai/jobs/{job_id}")
        assert r.status_code == 200
        body = r.json()
        if body["status"] in {"paused_confirmation_required", "completed", "failed"}:
            return body
        time.sleep(0.05)
    raise AssertionError("Reconciliation job did not finish in time.")


def test_semantic_tagger_tags_all_required_types_with_entity_ids() -> None:
    tagged, counts = tag_isolated_entities(_sample_isolated_region(conflicting=False))
    by_id = {t.entity_id: t for t in tagged}

    assert by_id["W-1"].component_type == "wall"
    assert by_id["D-1"].component_type == "door"
    assert by_id["WIN-ARCH-1"].component_type == "arched_window"
    assert by_id["WIN-SILL-1"].component_type == "window"
    assert by_id["R-1"].component_type == "roof"
    assert by_id["S-1"].component_type == "stair"
    assert by_id["Q-1"].component_type == "curved_barrier"
    assert by_id["P-1"].component_type == "pillar"
    assert counts["wall"] == 2
    assert counts["arched_window"] == 1
    assert counts["curved_barrier"] == 1


def test_conflicting_dimensions_trigger_pause_and_no_silent_default() -> None:
    iso = _sample_isolated_region(conflicting=True)
    tagged, _ = tag_isolated_entities(iso)
    rows, paused = build_reconciliation_table(iso, tagged)
    wall_row = next(r for r in rows if r.id == "wall-span-x")
    assert wall_row.status == "conflict"
    assert wall_row.conflict_flag is True
    assert wall_row.extracted_value_m == pytest.approx(3.70, abs=1e-3)
    assert wall_row.annotation_value_m == pytest.approx(3.60, abs=1e-3)
    assert len(paused) >= 1
    assert any("100 mm" in p for p in paused)


def test_privacy_and_license_gates_block_unauthorized_providers(monkeypatch: pytest.MonkeyPatch) -> None:
    # External Qwen3-VL endpoint must be refused when allow_external_ai=False
    monkeypatch.setenv("QWEN3_VL_ENDPOINT", "https://api.example-external-ai.com/v1")
    with pytest.raises(ExternalAIPermissionError, match="allow_external_ai"):
        enforce_privacy_consent(AIProviderConsent(enable_qwen3_vl=True, allow_external_ai=False))

    # Held NC-lineage models must stay blocked by default
    with pytest.raises(ExternalAIPermissionError, match="CADTransformer"):
        enforce_privacy_consent(AIProviderConsent(enable_cadtransformer_licensed=True))
    with pytest.raises(ExternalAIPermissionError, match="ResNet U-Net"):
        enforce_privacy_consent(AIProviderConsent(enable_resnet_unet_licensed=True))

    # Via HTTP API: must return 403 and drawing_left_server=False
    r = client.post(
        "/ai/reconcile",
        json={
            "isolated_export": _sample_isolated_region(),
            "consent": {"enable_qwen3_vl": True, "allow_external_ai": False},
        },
    )
    assert r.status_code == 403
    assert r.json()["detail"]["drawing_left_server"] is False


def test_background_job_pauses_on_conflict_and_unlocks_on_user_confirmation() -> None:
    r = client.post(
        "/ai/reconcile",
        json={
            "isolated_export": _sample_isolated_region(conflicting=True),
            "consent": {"allow_external_ai": False},
        },
    )
    assert r.status_code == 202
    job_id = r.json()["job_id"]

    state = _wait_for_job(job_id)
    assert state["status"] == "paused_confirmation_required"
    assert state["can_proceed_to_phase4"] is False
    assert state["privacy_report"]["drawing_left_server"] is False
    assert state["privacy_report"]["external_calls_made"] == 0

    # Confirm the conflicting wall-span row with explicit override = 3.70 m
    rc = client.post(
        f"/ai/jobs/{job_id}/confirm",
        json={
            "confirmations": [
                {"row_id": "wall-span-x", "user_override_m": 3.70, "user_confirmed": True, "user_note": "Chain total verified"}
            ]
        },
    )
    assert rc.status_code == 200
    done = rc.json()
    assert done["status"] == "completed"
    assert done["can_proceed_to_phase4"] is True
    wall_row = next(row for row in done["reconciliation_table"] if row["id"] == "wall-span-x")
    assert wall_row["status"] == "verified"
    assert wall_row["user_override_m"] == pytest.approx(3.70)


def test_real_ticket_counter_dxf_isolated_reconciliation() -> None:
    full = client.get("/cad/sample/ticket-counter-dxf").json()
    # Keep only left-side floor plan entities (X < 4.0)
    left_ents = [e for e in full["entities"] if e.get("bounds") and e["bounds"][2] < 4.0]
    iso = {
        "source_document": {
            "filename": full["filename"],
            "units": full["units"],
        },
        "entities": left_ents,
    }
    r = client.post("/ai/reconcile", json={"isolated_export": iso, "consent": {"allow_external_ai": False}})
    assert r.status_code == 202
    state = _wait_for_job(r.json()["job_id"])
    # Floor plan alone is missing vertical ridge/eave/thickness -> MUST pause!
    assert state["status"] == "paused_confirmation_required"
    assert state["can_proceed_to_phase4"] is False
    assert state["summary_counts"]["wall"] >= 1
    assert state["summary_counts"]["roof"] >= 1
    assert state["summary_counts"]["stair"] >= 1
    assert state["summary_counts"]["curved_barrier"] >= 1


def test_per_region_local_frame_prevents_cross_sheet_span_inflation() -> None:
    """Selecting floor-plan #1 (-1.85..1.85) AND front-elevation #2 (+5.15..+8.85)
    must compare each region in its own local frame -> 3.70 m (verified), NOT 10.70 m!"""
    full = client.get("/cad/sample/ticket-counter-dxf").json()
    iso = {
        "source_document": {"filename": full["filename"], "units": full["units"]},
        "regions": [
            {"id": "r-plan", "name": "floor-plan #1", "tag": "floor-plan", "shape": "rect", "x1": -2.5, "y1": -6.0, "x2": 2.5, "y2": 3.0},
            {"id": "r-elev", "name": "front-elevation #2", "tag": "front-elevation", "shape": "rect", "x1": 4.5, "y1": -1.0, "x2": 9.5, "y2": 4.0},
        ],
        "entities": [e for e in full["entities"] if e.get("bounds") and e["bounds"][2] < 9.5],
    }
    r = client.post("/ai/reconcile", json={"isolated_export": iso, "consent": {"allow_external_ai": False}})
    assert r.status_code == 202
    state = _wait_for_job(r.json()["job_id"])
    table = {row["id"]: row for row in state["reconciliation_table"]}

    assert table["wall-span-x"]["extracted_value_m"] == pytest.approx(3.70, abs=0.01)
    assert table["wall-span-x"]["status"] == "verified"
    assert table["wall-span-x"]["region_name"] == "floor-plan #1"
    assert table["roof-width-x"]["extracted_value_m"] == pytest.approx(3.70, abs=0.01)
    assert table["roof-width-x"]["status"] == "verified"
    assert table["roof-length-y"]["extracted_value_m"] == pytest.approx(4.30, abs=0.01)
    assert table["roof-length-y"]["status"] == "verified"
