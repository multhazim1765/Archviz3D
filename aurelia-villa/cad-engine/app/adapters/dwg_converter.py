from __future__ import annotations

import shutil
import subprocess
import tempfile
from abc import ABC, abstractmethod
from dataclasses import dataclass
from pathlib import Path

from app.config import DWG_CONVERTER_MODE, LIBREDWG_BIN, ODA_CONVERTER_PATH


DWG_VERSION_MAP: dict[str, str] = {
    "AC1009": "AutoCAD R11/R12",
    "AC1012": "AutoCAD R13",
    "AC1014": "AutoCAD R14",
    "AC1015": "AutoCAD 2000/2000i/2002",
    "AC1018": "AutoCAD 2004/2005/2006",
    "AC1021": "AutoCAD 2007/2008/2009",
    "AC1024": "AutoCAD 2010/2011/2012",
    "AC1027": "AutoCAD 2013/2014/2015/2016/2017",
    "AC1032": "AutoCAD 2018-2024",
}


def inspect_dwg_header(path: Path) -> dict[str, object]:
    """Read DWG binary magic bytes and file size without modifying the file."""
    with path.open("rb") as f:
        header = f.read(32)
    magic = header[:6].decode("ascii", errors="ignore")
    is_valid_dwg = magic in DWG_VERSION_MAP or magic.startswith("AC10")
    return {
        "magic": magic,
        "version": DWG_VERSION_MAP.get(magic, "Unknown / Non-standard DWG header"),
        "is_valid_dwg_signature": is_valid_dwg,
        "size_bytes": path.stat().st_size,
    }


@dataclass(frozen=True)
class DWGConversionResult:
    dxf_path: Path
    converter_name: str
    license_note: str
    stdout: str = ""
    stderr: str = ""


class DWGConversionError(RuntimeError):
    def __init__(self, code: str, message: str, dwg_header: dict[str, object] | None = None):
        super().__init__(message)
        self.code = code
        self.message = message
        self.dwg_header = dwg_header or {}


class DWGConverterAdapter(ABC):
    """Interchangeable adapter keeping proprietary/GPL DWG converters strictly isolated."""

    name: str
    license_note: str

    @abstractmethod
    def is_available(self) -> bool: ...

    @abstractmethod
    def convert_to_dxf(self, dwg_path: Path, output_dir: Path) -> DWGConversionResult: ...


class LibreDWGAdapter(DWGConverterAdapter):
    """
    Invokes GNU LibreDWG `dwg2dxf` strictly as an isolated standalone CLI subprocess.
    License: GPL-3.0 (never linked statically or dynamically into proprietary Python code).
    """

    name = "libredwg"
    license_note = "GPL-3.0 (isolated standalone CLI subprocess; never linked)"

    def __init__(self, binary: str = LIBREDWG_BIN):
        self.binary = binary

    def _resolved(self) -> str | None:
        if Path(self.binary).is_file():
            return self.binary
        return shutil.which(self.binary)

    def is_available(self) -> bool:
        return self._resolved() is not None

    def convert_to_dxf(self, dwg_path: Path, output_dir: Path) -> DWGConversionResult:
        exe = self._resolved()
        if not exe:
            raise DWGConversionError(
                "LIBREDWG_NOT_INSTALLED",
                f"LibreDWG binary '{self.binary}' is not installed on this host.",
                inspect_dwg_header(dwg_path),
            )
        output_dir.mkdir(parents=True, exist_ok=True)
        out_dxf = output_dir / f"{dwg_path.stem}.dxf"
        proc = subprocess.run(
            [exe, "-o", str(out_dxf), str(dwg_path)],
            capture_output=True,
            text=True,
            timeout=120,
            check=False,
        )
        if proc.returncode != 0 or not out_dxf.exists() or out_dxf.stat().st_size == 0:
            raise DWGConversionError(
                "LIBREDWG_CONVERSION_FAILED",
                f"LibreDWG conversion failed (exit {proc.returncode}): {proc.stderr.strip() or proc.stdout.strip() or 'no DXF produced'}. "
                "Please export the drawing directly as ASCII .DXF (R2018 or R2010) and re-upload.",
                inspect_dwg_header(dwg_path),
            )
        return DWGConversionResult(
            dxf_path=out_dxf,
            converter_name=self.name,
            license_note=self.license_note,
            stdout=proc.stdout,
            stderr=proc.stderr,
        )


class ODAFileConverterAdapter(DWGConverterAdapter):
    """
    Invokes a user-installed ODA File Converter CLI binary.
    License: Proprietary — NEVER bundle or redistribute inside SaaS containers without an ODA license.
    """

    name = "oda-file-converter"
    license_note = "Proprietary (user/enterprise-installed only; never bundled or redistributed)"

    def __init__(self, binary: str = ODA_CONVERTER_PATH):
        self.binary = binary

    def _resolved(self) -> str | None:
        if self.binary and Path(self.binary).is_file():
            return self.binary
        return shutil.which("ODAFileConverter")

    def is_available(self) -> bool:
        return self._resolved() is not None

    def convert_to_dxf(self, dwg_path: Path, output_dir: Path) -> DWGConversionResult:
        exe = self._resolved()
        if not exe:
            raise DWGConversionError(
                "ODA_NOT_INSTALLED",
                "ODA File Converter is not installed on this host.",
                inspect_dwg_header(dwg_path),
            )
        output_dir.mkdir(parents=True, exist_ok=True)
        with tempfile.TemporaryDirectory() as tmp:
            in_dir = Path(tmp) / "in"
            in_dir.mkdir()
            shutil.copy2(dwg_path, in_dir / dwg_path.name)
            proc = subprocess.run(
                [exe, str(in_dir), str(output_dir), "ACAD2018", "DXF", "0", "1"],
                capture_output=True,
                text=True,
                timeout=180,
                check=False,
            )
            candidates = list(output_dir.glob("*.dxf"))
            if proc.returncode != 0 or not candidates:
                raise DWGConversionError(
                    "ODA_CONVERSION_FAILED",
                    f"ODA File Converter failed (exit {proc.returncode}): {proc.stderr.strip() or 'no DXF output'}. "
                    "Please export the drawing directly as ASCII .DXF and re-upload.",
                    inspect_dwg_header(dwg_path),
                )
            return DWGConversionResult(
                dxf_path=candidates[0],
                converter_name=self.name,
                license_note=self.license_note,
                stdout=proc.stdout,
                stderr=proc.stderr,
            )


class NullDWGConverterAdapter(DWGConverterAdapter):
    """Explicit failure adapter when no licensed/isolated DWG converter is present."""

    name = "none"
    license_note = "N/A — no converter installed"

    def is_available(self) -> bool:
        return False

    def convert_to_dxf(self, dwg_path: Path, output_dir: Path) -> DWGConversionResult:
        header = inspect_dwg_header(dwg_path)
        raise DWGConversionError(
            "DWG_CONVERTER_NOT_INSTALLED",
            (
                f"Detected binary DWG ({header['magic']} / {header['version']}, {header['size_bytes']:,} bytes). "
                "No DWG-to-DXF converter (LibreDWG dwg2dxf or ODAFileConverter) is installed on this host. "
                "Refusing to substitute a generic template building. "
                "Option A: Run the isolated LibreDWG Docker worker (`Dockerfile.libredwg-worker`). "
                "Option B: Export this DWG as ASCII .DXF (R2018/R2010) from AutoCAD/BricsCAD/LibreCAD and upload the .DXF."
            ),
            header,
        )


def get_dwg_converter(mode: str | None = None) -> DWGConverterAdapter:
    selected = (mode or DWG_CONVERTER_MODE or "auto").lower()
    if selected == "none":
        return NullDWGConverterAdapter()
    if selected == "libredwg":
        adapter = LibreDWGAdapter()
        return adapter if adapter.is_available() else NullDWGConverterAdapter()
    if selected == "oda":
        adapter = ODAFileConverterAdapter()
        return adapter if adapter.is_available() else NullDWGConverterAdapter()
    # auto: prefer isolated LibreDWG subprocess (GPL-3.0 aggregate), then user-installed ODA
    for candidate in (LibreDWGAdapter(), ODAFileConverterAdapter()):
        if candidate.is_available():
            return candidate
    return NullDWGConverterAdapter()


def converter_status() -> dict[str, object]:
    libre = LibreDWGAdapter()
    oda = ODAFileConverterAdapter()
    active = get_dwg_converter()
    return {
        "mode": DWG_CONVERTER_MODE,
        "active": active.name,
        "libredwg": {"available": libre.is_available(), "license": libre.license_note},
        "oda": {"available": oda.is_available(), "license": oda.license_note},
    }
