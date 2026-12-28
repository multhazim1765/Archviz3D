from __future__ import annotations

import pytest
from fastapi.testclient import TestClient

from app.config import SAMPLE_DRAWINGS
from app.main import app

client = TestClient(app)


def test_health_and_license_endpoints() -> None:
    r = client.get("/health")
    assert r.status_code == 200
    body = r.json()
    assert body["ok"] is True
    assert body["template_fallback_enabled"] is False
    assert "dxf" in [f.lstrip(".") for f in body["supported_formats"]]

    lr = client.get("/license/status")
    assert lr.status_code == 200
    assert lr.json()["ok"] is True


def test_sample_ticket_counter_dxf_preserves_geometry_and_bounds() -> None:
    r = client.get("/cad/sample/ticket-counter-dxf")
    assert r.status_code == 200
    doc = r.json()
    assert doc["source_format"] == "dxf"
    assert doc["units"]["canonical"] == "m"
    assert doc["units"]["verified"] is True
    assert doc["template_fallback_used"] is False
    assert doc["counts_by_kind"]["LINE"] == 118
    assert doc["counts_by_kind"]["TEXT"] == 7
    assert doc["bounds"]["width_m"] == pytest.approx(18.35, abs=0.02)
    assert doc["bounds"]["height_m"] == pytest.approx(8.48, abs=0.02)
    # Every entity must have a unique, non-empty source ID
    ids = [e["id"] for e in doc["entities"]]
    assert all(ids)
    assert len(ids) == len(set(ids))


def test_upload_real_dxf_round_trip_matches_sample_exactly() -> None:
    dxf_path = SAMPLE_DRAWINGS["aurelia-villa-dxf"]
    r_sample = client.get("/cad/sample/aurelia-villa-dxf").json()
    with dxf_path.open("rb") as f:
        r_up = client.post("/cad/import", files={"file": (dxf_path.name, f, "application/dxf")})
    assert r_up.status_code == 200
    uploaded = r_up.json()
    assert uploaded["sha256"] == r_sample["sha256"]
    assert uploaded["bounds"] == r_sample["bounds"]
    assert [e["id"] for e in uploaded["entities"]] == [e["id"] for e in r_sample["entities"]]
    assert [e["geometry"] for e in uploaded["entities"]] == [e["geometry"] for e in r_sample["entities"]]


def test_upload_real_dwg_returns_honest_422_without_fallback() -> None:
    dwg_path = SAMPLE_DRAWINGS["ticket-counter-dwg"]
    with dwg_path.open("rb") as f:
        r = client.post("/cad/import", files={"file": (dwg_path.name, f, "application/acad")})
    assert r.status_code == 422
    detail = r.json()["detail"]
    assert detail["error"] == "DWG_CONVERTER_NOT_INSTALLED"
    assert detail["dwg_header"]["magic"] == "AC1032"
    assert detail["template_fallback_used"] is False


def test_unsupported_and_empty_uploads_fail_explicitly() -> None:
    r_bad = client.post("/cad/import", files={"file": ("notes.exe", b"MZ", "application/octet-stream")})
    assert r_bad.status_code == 400
    assert r_bad.json()["detail"]["template_fallback_used"] is False

    r_empty = client.post("/cad/import", files={"file": ("empty.dxf", b"", "application/dxf")})
    assert r_empty.status_code == 400
    assert r_empty.json()["detail"]["error"] == "EMPTY_FILE"
