from __future__ import annotations

import hashlib
from pathlib import Path
from typing import Any

import pdfplumber
import pypdfium2 as pdfium

from app.schemas import CADBounds, CADDocument, CADEntity, CADLayer, CADLayoutInfo, CADUnits


class PDFImportError(RuntimeError):
    """Raised when a PDF drawing cannot be parsed. Never substitutes a template."""


def import_pdf(
    filepath: Path,
    document_id: str,
    original_filename: str | None = None,
    max_pages: int = 10,
) -> CADDocument:
    """
    Commercial-safe PDF vector & text importer.
    Uses pdfplumber (MIT) for vector lines/rects/curves/text and pypdfium2 (Apache-2.0/BSD-3-Clause)
    for page metadata/raster sizing. Explicitly avoids AGPL-3.0 PyMuPDF/fitz!
    Note: PDF drawing scale (e.g., 1:50, 1:100) MUST be confirmed by the user before metric 3D reconstruction.
    """
    raw = filepath.read_bytes()
    if len(raw) == 0:
        raise PDFImportError("Uploaded PDF file is empty (0 bytes).")
    if not raw.startswith(b"%PDF"):
        raise PDFImportError(
            f"File '{original_filename or filepath.name}' does not have a valid %PDF signature."
        )

    entities: list[CADEntity] = []
    layouts: list[CADLayoutInfo] = []
    layer_counts: dict[str, int] = {}
    counts: dict[str, int] = {}
    warnings: list[str] = [
        "PDF drawings store sheet points (1 pt = 1/72 in), not verified architectural scale. "
        "Explicit user scale confirmation (e.g., 1:50 or calibrated reference distance) is required before 3D generation."
    ]

    page_dims: list[dict[str, Any]] = []
    try:
        pdf_doc = pdfium.PdfDocument(str(filepath))
        total_pages = len(pdf_doc)
        for idx in range(min(total_pages, max_pages)):
            page = pdf_doc[idx]
            pw, ph = page.get_size()
            page_dims.append({"page": idx + 1, "width_pt": float(pw), "height_pt": float(ph)})
            page.close()
        pdf_doc.close()
        if total_pages > max_pages:
            warnings.append(f"PDF has {total_pages} pages; analyzed first {max_pages} pages.")
    except Exception as exc:  # noqa: BLE001
        raise PDFImportError(f"Failed to read PDF with pypdfium2: {exc}") from exc

    min_x = min_y = float("inf")
    max_x = max_y = float("-inf")

    try:
        with pdfplumber.open(str(filepath)) as pdf:
            for p_idx, page in enumerate(pdf.pages[:max_pages]):
                layout_name = f"Page-{p_idx + 1}"
                before = len(entities)
                ph = float(page.height)

                for li, ln in enumerate(page.lines or []):
                    x0, x1 = float(ln["x0"]), float(ln["x1"])
                    # Flip PDF top-down Y into standard Cartesian bottom-up Y
                    y0, y1 = ph - float(ln["bottom"]), ph - float(ln["top"])
                    if ln.get("top") != ln.get("bottom") and ln.get("x0") != ln.get("x1"):
                        y0, y1 = ph - float(ln["y0"]), ph - float(ln["y1"])
                    entities.append(
                        CADEntity(
                            id=f"p{p_idx+1}-line-{li}",
                            kind="LINE",
                            layout=layout_name,
                            layer="PDF_LINES",
                            geometry={"start": [x0, y0, 0.0], "end": [x1, y1, 0.0]},
                            bounds=(min(x0, x1), min(y0, y1), max(x0, x1), max(y0, y1)),
                        )
                    )
                    min_x, max_x = min(min_x, x0, x1), max(max_x, x0, x1)
                    min_y, max_y = min(min_y, y0, y1), max(max_y, y0, y1)

                for ri, rc in enumerate(page.rects or []):
                    x0, x1 = float(rc["x0"]), float(rc["x1"])
                    y0, y1 = ph - float(rc["bottom"]), ph - float(rc["top"])
                    pts = [[x0, y0], [x1, y0], [x1, y1], [x0, y1]]
                    entities.append(
                        CADEntity(
                            id=f"p{p_idx+1}-rect-{ri}",
                            kind="RECT",
                            layout=layout_name,
                            layer="PDF_RECTS",
                            geometry={"points": pts, "closed": True},
                            bounds=(min(x0, x1), min(y0, y1), max(x0, x1), max(y0, y1)),
                        )
                    )
                    min_x, max_x = min(min_x, x0, x1), max(max_x, x0, x1)
                    min_y, max_y = min(min_y, y0, y1), max(max_y, y0, y1)

                for wi, word in enumerate(page.extract_words() or []):
                    x0, x1 = float(word["x0"]), float(word["x1"])
                    y0, y1 = ph - float(word["bottom"]), ph - float(word["top"])
                    entities.append(
                        CADEntity(
                            id=f"p{p_idx+1}-txt-{wi}",
                            kind="TEXT",
                            layout=layout_name,
                            layer="PDF_TEXT",
                            geometry={"insert": [x0, y0, 0.0], "height": max(y1 - y0, 1.0)},
                            bounds=(x0, y0, x1, y1),
                            text=str(word["text"]),
                        )
                    )

                layouts.append(
                    CADLayoutInfo(
                        name=layout_name,
                        is_model_space=(p_idx == 0),
                        entity_count=len(entities) - before,
                    )
                )
    except Exception as exc:  # noqa: BLE001
        raise PDFImportError(f"Failed extracting PDF vectors/text with pdfplumber: {exc}") from exc

    for e in entities:
        layer_counts[e.layer] = layer_counts.get(e.layer, 0) + 1
        counts[e.kind] = counts.get(e.kind, 0) + 1

    bounds = None
    if min_x < float("inf"):
        pt_to_m = 0.0254 / 72.0  # physical sheet size in metres (NOT architectural scale!)
        bounds = CADBounds(
            min_x=min_x,
            min_y=min_y,
            max_x=max_x,
            max_y=max_y,
            width_drawing_units=max_x - min_x,
            height_drawing_units=max_y - min_y,
            width_m=(max_x - min_x) * pt_to_m,
            height_m=(max_y - min_y) * pt_to_m,
        )

    if len(entities) == 0:
        warnings.append(
            "No vector primitives or embedded text found (likely a scanned raster PDF). "
            "Raster OCR (PaddleOCR in Phase 3) and explicit scale calibration are required."
        )

    return CADDocument(
        document_id=document_id,
        filename=original_filename or filepath.name,
        source_format="pdf",
        sha256=hashlib.sha256(raw).hexdigest(),
        size_bytes=len(raw),
        parser="pdfplumber+pypdfium2 (commercial-safe, no pymupdf)",
        units=CADUnits(
            code=None,
            canonical="pt",
            name="PDF sheet points (scale confirmation required)",
            scale_to_metres=0.0254 / 72.0,
            verified=False,
        ),
        requires_scale_confirmation=True,
        layouts=layouts,
        layers=[CADLayer(name=k, entity_count=v) for k, v in sorted(layer_counts.items())],
        bounds=bounds,
        counts_by_kind=counts,
        entities=entities,
        warnings=warnings,
        raster_preview={"pages": page_dims},
        template_fallback_used=False,
    )
