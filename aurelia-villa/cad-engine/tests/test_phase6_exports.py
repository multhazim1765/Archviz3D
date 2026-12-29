from __future__ import annotations

import pytest
from fastapi.testclient import TestClient

from app.importers.dxf_importer import import_dxf
from app.main import app
from app.phase4.builder import build_ticket_counter_parametric

client = TestClient(app)


def test_export_formats_honestly_distinguish_cad_vs_mesh_and_no_fake_skp() -> None:
    r = client.get("/phase6/export-formats")
    assert r.status_code == 200
    body = r.json()
    mesh_exts = {f["ext"] for f in body["mesh_formats"]}
    cad_exts = {f["ext"] for f in body["cad_bim_formats"]}
    assert {".glb", ".obj", ".stl", ".dae"} <= mesh_exts
    assert {".dxf", ".json", ".ifc", ".step", ".blend", ".fcstd", ".skp"} <= cad_exts
    skp = next(f for f in body["cad_bim_formats"] if f["ext"] == ".skp")
    assert skp["available"] is False
    assert "NEVER renames" in skp["note"]


def test_dxf_export_round_trip_preserves_units_layers_and_edited_bounds(tmp_path) -> None:
    model = build_ticket_counter_parametric(roof_mode="flat_soffit_gable", wall_projection_right_m=0.60)
    # Simulate a Phase 5 edit: extend front & rear overhangs to 1.20 m -> total depth 4.90 m!
    assert model.roof is not None
    model.roof.overhang_front_m = 1.20
    model.roof.overhang_rear_m = 1.20

    r = client.post("/phase6/export/dxf", json=model.model_dump())
    assert r.status_code == 200
    assert r.headers["content-type"].startswith("application/dxf")
    out_file = tmp_path / "roundtrip.dxf"
    out_file.write_bytes(r.content)

    # RE-IMPORT using Phase 1 ezdxf + Shapely importer!
    reimported = import_dxf(out_file, document_id="rt-1")
    assert reimported.units.canonical == "m"
    assert reimported.units.verified is True
    layer_names = {l.name for l in reimported.layers}
    assert {"WALLS", "OPENINGS", "PILLARS", "ROOF", "STAIRS", "RAILINGS", "DIMENSIONS"} <= layer_names

    # Verify ROOF layer bounds match edited 3.70 m x 4.90 m within <= 0.01 m!
    roof_ent = next(e for e in reimported.entities if e.layer == "ROOF" and e.kind == "LWPOLYLINE")
    assert roof_ent.bounds is not None
    roof_w = roof_ent.bounds[2] - roof_ent.bounds[0]
    roof_d = roof_ent.bounds[3] - roof_ent.bounds[1]
    assert roof_w == pytest.approx(3.70, abs=0.01)
    assert roof_d == pytest.approx(4.90, abs=0.01)


def test_parametric_json_export_includes_verification() -> None:
    model = build_ticket_counter_parametric(roof_mode="flat_soffit_gable", wall_projection_right_m=0.60)
    r = client.post("/phase6/export/json", json=model.model_dump())
    assert r.status_code == 200
    body = r.json()
    assert body["units"] == "meters"
    assert body["verification"]["ok"] is True
    assert body["verification"]["computed_bounds_m"]["roof_depth_m"] == pytest.approx(4.30, abs=0.01)
