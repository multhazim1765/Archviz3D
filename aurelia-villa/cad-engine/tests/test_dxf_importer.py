from __future__ import annotations

from pathlib import Path

import ezdxf
import pytest

from app.importers.dxf_importer import CADParseError, import_dxf


def test_dxf_preserves_coordinates_handles_units_and_layouts(tmp_path: Path) -> None:
    doc = ezdxf.new("R2018")
    doc.header["$INSUNITS"] = 4  # mm
    doc.layers.add("WALLS", color=2)
    doc.layers.add("OPENINGS", color=4)
    msp = doc.modelspace()

    ln = msp.add_line((100.0, 200.0, 0.0), (2200.0, 200.0, 0.0), dxfattribs={"layer": "WALLS"})
    msp.add_lwpolyline([(0.0, 0.0), (2500.0, 0.0), (2500.0, 2500.0), (0.0, 2500.0)], close=True, dxfattribs={"layer": "WALLS"})
    msp.add_arc(center=(1250.0, 1460.0), radius=340.0, start_angle=0.0, end_angle=180.0, dxfattribs={"layer": "OPENINGS"})
    msp.add_circle(center=(500.0, 500.0), radius=100.0, dxfattribs={"layer": "WALLS"})
    msp.add_ellipse(center=(800.0, 800.0), major_axis=(200.0, 0.0), ratio=0.5, dxfattribs={"layer": "OPENINGS"})
    msp.add_spline([(0.0, 0.0), (500.0, 400.0), (1000.0, 0.0)], dxfattribs={"layer": "OPENINGS"})
    hatch = msp.add_hatch(color=1, dxfattribs={"layer": "WALLS"})
    hatch.paths.add_polyline_path([(0, 0), (1000, 0), (1000, 500), (0, 500)], is_closed=True)
    msp.add_text("TICKET COUNTER", dxfattribs={"insert": (250.0, 250.0), "height": 150.0, "layer": "WALLS"})
    msp.add_mtext("2.10 x 2.10 m", dxfattribs={"insert": (250.0, 600.0), "char_height": 120.0})
    dim = msp.add_linear_dim(base=(0, -300), p1=(0, 0), p2=(2500, 0))
    dim.render()
    msp.add_point((1250.0, 1250.0, 0.0))

    # Add paper-space entity
    psp = doc.layouts.get("Layout1")
    psp.add_line((10.0, 10.0), (50.0, 10.0))

    path = tmp_path / "full_test.dxf"
    doc.saveas(path)

    parsed = import_dxf(path, document_id="doc-1")
    assert parsed.units.canonical == "mm"
    assert parsed.units.scale_to_metres == pytest.approx(0.001)
    assert parsed.units.verified is True
    assert parsed.requires_scale_confirmation is False
    assert parsed.template_fallback_used is False

    # Verify original coordinates & handle preserved EXACTLY
    found_line = next(e for e in parsed.entities if e.id == ln.dxf.handle)
    assert found_line.kind == "LINE"
    assert found_line.layer == "WALLS"
    assert found_line.geometry["start"] == [100.0, 200.0, 0.0]
    assert found_line.geometry["end"] == [2200.0, 200.0, 0.0]
    assert found_line.geometry["length"] == pytest.approx(2100.0)

    # All entity kinds extracted
    for required_kind in ("LINE", "LWPOLYLINE", "ARC", "CIRCLE", "ELLIPSE", "SPLINE", "HATCH", "TEXT", "MTEXT", "DIMENSION", "POINT"):
        assert parsed.counts_by_kind.get(required_kind, 0) >= 1, f"Missing {required_kind}"

    # Bounds match 2500 mm x 2500 mm (2.5 m x 2.5 m)
    assert parsed.bounds is not None
    assert parsed.bounds.min_x == pytest.approx(0.0, abs=1e-6)
    assert parsed.bounds.max_x == pytest.approx(2500.0, abs=1e-6)
    assert parsed.bounds.width_m == pytest.approx(2.5, abs=1e-6)
    assert parsed.bounds.height_m == pytest.approx(2.5, abs=1e-6)

    # Both Model and Layout1 present
    layout_names = {l.name for l in parsed.layouts}
    assert "Model" in layout_names
    assert "Layout1" in layout_names


def test_nested_block_transforms_applied_accurately(tmp_path: Path) -> None:
    doc = ezdxf.new("R2018")
    doc.header["$INSUNITS"] = 6  # metres

    # Inner block: unit line from (0, 0) to (1, 0)
    inner = doc.blocks.new(name="INNER_UNIT")
    inner_line = inner.add_line((0.0, 0.0), (1.0, 0.0))

    # Outer block: inserts INNER_UNIT scaled by 2.0 and shifted to (1, 0)
    outer = doc.blocks.new(name="OUTER_ASM")
    outer.add_blockref("INNER_UNIT", insert=(1.0, 0.0), dxfattribs={"xscale": 2.0, "yscale": 2.0})

    # Model space: inserts OUTER_ASM at (10, 5) rotated 90 degrees CCW
    msp = doc.modelspace()
    msp.add_blockref("OUTER_ASM", insert=(10.0, 5.0), dxfattribs={"rotation": 90.0})

    path = tmp_path / "nested_blocks.dxf"
    doc.saveas(path)

    parsed = import_dxf(path, document_id="doc-nested")
    expanded = [
        e for e in parsed.entities
        if e.kind == "LINE" and e.source_block_path == ["OUTER_ASM", "INNER_UNIT"]
    ]
    assert len(expanded) == 1
    seg = expanded[0]
    # Expected transform:
    # Inner (0,0)->(1,0) *2 + (1,0) => (1,0)->(3,0)
    # Rotate 90° CCW => (0,1)->(0,3)
    # Translate +(10,5) => (10,6)->(10,8)
    assert seg.geometry["start"][0] == pytest.approx(10.0, abs=1e-6)
    assert seg.geometry["start"][1] == pytest.approx(6.0, abs=1e-6)
    assert seg.geometry["end"][0] == pytest.approx(10.0, abs=1e-6)
    assert seg.geometry["end"][1] == pytest.approx(8.0, abs=1e-6)
    assert "::" in seg.id
    assert inner_line.dxf.handle in seg.id or seg.id.count("::") >= 2


def test_malformed_and_empty_dxf_raise_explicit_error(tmp_path: Path) -> None:
    bad = tmp_path / "corrupt.dxf"
    bad.write_text("NOT A VALID DXF FILE @@@ ###", encoding="utf-8")
    with pytest.raises(CADParseError):
        import_dxf(bad, document_id="bad-1")

    empty = tmp_path / "empty.dxf"
    empty.write_bytes(b"")
    with pytest.raises(CADParseError, match="empty"):
        import_dxf(empty, document_id="empty-1")
