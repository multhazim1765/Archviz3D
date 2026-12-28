from __future__ import annotations

from pathlib import Path

import ezdxf
import pytest
from PIL import Image

from app.adapters.dwg_converter import (
    DWGConversionError,
    DWGConversionResult,
    DWGConverterAdapter,
    NullDWGConverterAdapter,
    inspect_dwg_header,
)
from app.config import SAMPLE_DRAWINGS
from app.importers.dwg_importer import import_dwg
from app.importers.ifc_importer import IFCImportError, import_ifc, is_ifcopenshell_available
from app.importers.pdf_importer import PDFImportError, import_pdf
from app.importers.raster_importer import import_raster
from app.importers.svg_importer import SVGImportError, import_svg


class _MockDWGConverter(DWGConverterAdapter):
    name = "mock-adapter"
    license_note = "test-only"

    def is_available(self) -> bool:
        return True

    def convert_to_dxf(self, dwg_path: Path, output_dir: Path) -> DWGConversionResult:
        out = output_dir / "converted.dxf"
        d = ezdxf.new("R2018")
        d.header["$INSUNITS"] = 6
        d.modelspace().add_line((0, 0), (2.1, 0), dxfattribs={"layer": "WALLS"})
        d.saveas(out)
        return DWGConversionResult(dxf_path=out, converter_name=self.name, license_note=self.license_note)


def test_real_temple_dwg_header_and_no_fallback() -> None:
    dwg = SAMPLE_DRAWINGS["ticket-counter-dwg"]
    assert dwg.exists()
    header = inspect_dwg_header(dwg)
    assert header["magic"] == "AC1032"
    assert header["is_valid_dwg_signature"] is True

    with pytest.raises(DWGConversionError) as exc_info:
        import_dwg(dwg, document_id="dwg-null", converter=NullDWGConverterAdapter())
    assert exc_info.value.code == "DWG_CONVERTER_NOT_INSTALLED"
    assert "Refusing to substitute" in exc_info.value.message


def test_swappable_dwg_converter_adapter(tmp_path: Path) -> None:
    fake_dwg = tmp_path / "sample.dwg"
    fake_dwg.write_bytes(b"AC1032" + b"\x00" * 64)
    doc = import_dwg(fake_dwg, document_id="dwg-mock", converter=_MockDWGConverter())
    assert doc.source_format == "dwg"
    assert doc.converted_via is not None and "mock-adapter" in doc.converted_via
    assert doc.dwg_header is not None and doc.dwg_header["magic"] == "AC1032"
    assert doc.bounds is not None and doc.bounds.width_m == pytest.approx(2.1)
    assert doc.template_fallback_used is False


def test_invalid_dwg_signature_rejected(tmp_path: Path) -> None:
    fake = tmp_path / "fake.dwg"
    fake.write_bytes(b"NOT_DWG_BYTES_1234")
    with pytest.raises(DWGConversionError) as exc_info:
        import_dwg(fake, document_id="bad-dwg")
    assert exc_info.value.code == "INVALID_DWG_SIGNATURE"


def test_svg_importer_transforms_and_ignores_scripts(tmp_path: Path) -> None:
    svg_text = """<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">
      <script>alert('xss')</script>
      <g id="WALLS" transform="translate(10, 20) scale(2)">
        <line id="wall-1" x1="0" y1="0" x2="5" y2="0" />
        <rect id="room-1" x="0" y="0" width="2" height="3" />
      </g>
      <circle id="col-1" cx="4" cy="4" r="1" />
      <path id="rail-1" d="M 0 0 L 10 0 L 10 5" />
    </svg>"""
    p = tmp_path / "plan.svg"
    p.write_text(svg_text, encoding="utf-8")
    doc = import_svg(p, document_id="svg-1")
    assert doc.requires_scale_confirmation is True
    assert doc.template_fallback_used is False
    ids = {e.id for e in doc.entities}
    assert {"wall-1", "room-1", "col-1", "rail-1"} <= ids
    w1 = next(e for e in doc.entities if e.id == "wall-1")
    assert w1.geometry["start"] == [10.0, 20.0, 0.0]
    assert w1.geometry["end"] == [20.0, 20.0, 0.0]

    bad_svg = tmp_path / "bad.svg"
    bad_svg.write_text("<svg><unclosed>", encoding="utf-8")
    with pytest.raises(SVGImportError):
        import_svg(bad_svg, document_id="bad-svg")


def test_raster_importer_requires_scale_confirmation(tmp_path: Path) -> None:
    img_path = tmp_path / "plan.png"
    Image.new("RGB", (640, 480), (255, 255, 255)).save(img_path, dpi=(150, 150))
    doc = import_raster(img_path, document_id="img-1")
    assert doc.source_format == "png"
    assert doc.requires_scale_confirmation is True
    assert doc.raster_preview is not None
    assert doc.raster_preview["width_px"] == 640
    assert doc.raster_preview["height_px"] == 480
    assert doc.template_fallback_used is False


def test_pdf_importer_uses_commercial_safe_backend(tmp_path: Path) -> None:
    # Build a minimal valid 1-page vector PDF via stdlib (no pymupdf!)
    pdf_bytes = (
        b"%PDF-1.4\n"
        b"1 0 obj << /Type /Catalog /Pages 2 0 R >> endobj\n"
        b"2 0 obj << /Type /Pages /Kids [3 0 R] /Count 1 >> endobj\n"
        b"3 0 obj << /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Contents 4 0 R >> endobj\n"
        b"4 0 obj << /Length 44 >> stream\n"
        b"1 w 50 50 m 250 50 l 250 150 l S\n"
        b"endstream endobj\n"
        b"xref\n0 5\n"
        b"0000000000 65535 f \n0000000009 00000 n \n0000000058 00000 n \n0000000115 00000 n \n0000000202 00000 n \n"
        b"trailer << /Size 5 /Root 1 0 R >>\nstartxref\n296\n%%EOF\n"
    )
    p = tmp_path / "sheet.pdf"
    p.write_bytes(pdf_bytes)
    doc = import_pdf(p, document_id="pdf-1")
    assert doc.source_format == "pdf"
    assert "pymupdf" in doc.parser.lower() and "no pymupdf" in doc.parser.lower()
    assert doc.requires_scale_confirmation is True
    assert doc.template_fallback_used is False
    assert doc.raster_preview["pages"][0]["width_pt"] == pytest.approx(612.0)

    bad_pdf = tmp_path / "notpdf.pdf"
    bad_pdf.write_bytes(b"HELLO WORLD")
    with pytest.raises(PDFImportError):
        import_pdf(bad_pdf, document_id="bad-pdf")


def test_ifc_graceful_handling_without_ifcopenshell(tmp_path: Path) -> None:
    ifc_path = tmp_path / "model.ifc"
    ifc_path.write_text("ISO-10303-21;", encoding="utf-8")
    if not is_ifcopenshell_available():
        with pytest.raises(IFCImportError, match="IfcOpenShell is not installed"):
            import_ifc(ifc_path, document_id="ifc-1")
