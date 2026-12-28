from __future__ import annotations

from app.config import ENGINE_ROOT
from app.license_check import scan_engine_root, scan_text_for_banned


def test_engine_passes_commercial_license_check() -> None:
    report = scan_engine_root(ENGINE_ROOT)
    assert report["ok"] is True, f"Unexpected license violations: {report['violations']}"
    assert report["violations"] == []


def test_scanner_flags_banned_requirements() -> None:
    sample = "\n".join([
        "fastapi>=0.115.0",
        "text2cad==1.0.0",
        "PyMuPDF>=1.24",
        "cubicasa5k",
        "FloorplanToBlender3d",
    ])
    found = scan_text_for_banned(sample, "test-requirements.txt", mode="requirements")
    names = {f["package"].lower() for f in found}
    assert {"text2cad", "pymupdf", "cubicasa5k", "floorplantoblender3d"} <= names


def test_scanner_flags_banned_python_imports() -> None:
    code = "import fitz\nfrom text2cad import pipeline\nimport ezdxf\n"
    found = scan_text_for_banned(code, "bad.py", mode="python")
    mods = {f["package"].lower() for f in found}
    assert {"fitz", "text2cad"} <= mods
    assert "ezdxf" not in mods


def test_scanner_flags_banned_dockerfile_references() -> None:
    df = "FROM python:3.12\nRUN pip install pymupdf text2cad\n"
    found = scan_text_for_banned(df, "Dockerfile.bad", mode="docker")
    names = {f["package"].lower() for f in found}
    assert {"pymupdf", "text2cad"} <= names
