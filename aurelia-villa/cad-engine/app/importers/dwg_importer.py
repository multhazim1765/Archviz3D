from __future__ import annotations

import hashlib
import tempfile
from pathlib import Path

from app.adapters.dwg_converter import (
    DWGConversionError,
    DWGConverterAdapter,
    get_dwg_converter,
    inspect_dwg_header,
)
from app.importers.dxf_importer import import_dxf
from app.schemas import CADDocument


def import_dwg(
    filepath: Path,
    document_id: str,
    original_filename: str | None = None,
    converter: DWGConverterAdapter | None = None,
) -> CADDocument:
    """
    Imports binary DWG through an interchangeable DWGConverterAdapter (LibreDWG isolated CLI
    or user-installed ODAFileConverter) and parses the resulting DXF via ezdxf + Shapely.
    NEVER falls back to a generic building template on conversion failure.
    """
    header = inspect_dwg_header(filepath)
    if not header["is_valid_dwg_signature"]:
        raise DWGConversionError(
            "INVALID_DWG_SIGNATURE",
            f"File '{original_filename or filepath.name}' does not have a valid AutoCAD DWG signature "
            f"(read magic bytes '{header['magic']}'). Upload a genuine .dwg or ASCII .dxf file.",
            header,
        )

    adapter = converter or get_dwg_converter()
    with tempfile.TemporaryDirectory() as tmp:
        conv = adapter.convert_to_dxf(filepath, Path(tmp))
        doc = import_dxf(
            conv.dxf_path,
            document_id=document_id,
            original_filename=original_filename or filepath.name,
            converted_via=f"{conv.converter_name} ({conv.license_note})",
            dwg_header=header,
            source_format="dwg",
        )
        # Keep the ORIGINAL uploaded DWG hash/size for provenance
        raw_dwg = filepath.read_bytes()
        doc.sha256 = hashlib.sha256(raw_dwg).hexdigest()
        doc.size_bytes = len(raw_dwg)
        return doc
