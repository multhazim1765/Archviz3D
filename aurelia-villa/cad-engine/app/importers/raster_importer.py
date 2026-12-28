from __future__ import annotations

import hashlib
from pathlib import Path

from PIL import Image

from app.schemas import CADBounds, CADDocument, CADLayoutInfo, CADUnits


class RasterImportError(RuntimeError):
    """Raised when a raster drawing cannot be decoded. Never substitutes a template."""


def import_raster(
    filepath: Path,
    document_id: str,
    original_filename: str | None = None,
) -> CADDocument:
    """
    PNG/JPG calibrated raster reference importer.
    Extracts pixel dimensions, mode, and DPI only — requires explicit scale calibration
    and Phase 3 OCR/segmentation before any metric 3D geometry is constructed.
    """
    raw = filepath.read_bytes()
    if len(raw) == 0:
        raise RasterImportError("Uploaded image file is empty (0 bytes).")

    ext = filepath.suffix.lower()
    fmt = "png" if ext == ".png" else "jpg"

    try:
        with Image.open(filepath) as img:
            width_px, height_px = img.size
            mode = img.mode
            img_format = img.format or fmt.upper()
            dpi = img.info.get("dpi")
    except Exception as exc:  # noqa: BLE001
        raise RasterImportError(
            f"Failed to decode raster image '{original_filename or filepath.name}': {exc}"
        ) from exc

    return CADDocument(
        document_id=document_id,
        filename=original_filename or filepath.name,
        source_format="png" if fmt == "png" else "jpg",
        sha256=hashlib.sha256(raw).hexdigest(),
        size_bytes=len(raw),
        parser=f"pillow-{img_format.lower()}-calibrator",
        units=CADUnits(
            code=None,
            canonical="px",
            name="pixels (explicit scale calibration required)",
            scale_to_metres=1.0,
            verified=False,
        ),
        requires_scale_confirmation=True,
        layouts=[CADLayoutInfo(name="RasterSheet", is_model_space=True, entity_count=0)],
        layers=[],
        bounds=CADBounds(
            min_x=0.0,
            min_y=0.0,
            max_x=float(width_px),
            max_y=float(height_px),
            width_drawing_units=float(width_px),
            height_drawing_units=float(height_px),
            width_m=float(width_px),
            height_m=float(height_px),
        ),
        counts_by_kind={},
        entities=[],
        raster_preview={
            "width_px": width_px,
            "height_px": height_px,
            "mode": mode,
            "format": img_format,
            "dpi": [float(d) for d in dpi] if isinstance(dpi, tuple) and len(dpi) == 2 else None,
        },
        warnings=[
            "Raster images (PNG/JPG) have no vector CAD coordinates. "
            "Explicit two-point scale calibration is required before extracting metric dimensions. "
            "OCR (PaddleOCR) and vision interpretation (Qwen3-VL) are scheduled for Phase 3."
        ],
        template_fallback_used=False,
    )
