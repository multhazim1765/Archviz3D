from __future__ import annotations

import uuid
from pathlib import Path
from typing import Any

from fastapi import FastAPI, File, HTTPException, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import Response
from pydantic import BaseModel

from app.adapters.dwg_converter import DWGConversionError, converter_status
from app.adapters.storage import get_storage_adapter
from app.config import (
    ALLOWED_ORIGINS,
    ENGINE_ROOT,
    MAX_UPLOAD_BYTES,
    SAMPLE_DRAWINGS,
    SUPPORTED_EXTENSIONS,
)
from app.importers.dwg_importer import import_dwg
from app.importers.dxf_importer import CADParseError, import_dxf
from app.importers.ifc_importer import IFCImportError, import_ifc, is_ifcopenshell_available
from app.importers.pdf_importer import PDFImportError, import_pdf
from app.importers.raster_importer import RasterImportError, import_raster
from app.importers.svg_importer import SVGImportError, import_svg
from app.license_check import scan_engine_root
from app.phase3.ai_adapters import (
    ExternalAIPermissionError,
    enforce_privacy_consent,
    get_ai_providers_status,
)
from app.phase3.job_runner import JOB_STORE
from app.phase3.schemas_p3 import (
    ConfirmJobRequest,
    ReconciliationJobRequest,
    ReconciliationJobState,
)
from app.phase4.builder import (
    build_irregular_curved_pavilion,
    build_ticket_counter_parametric,
)
from app.phase4.cadquery_adapter import cadquery_status
from app.phase4.geometry_verifier import (
    enforce_architectural_constraints,
    verify_geometry,
)
from app.phase4.schemas_p4 import (
    GeometryVerificationReport,
    ParametricBuildingModel,
)
from app.phase5.ai_chat_editor import (
    AIApplyResponse,
    AIProposeResponse,
    DiffOperation,
    apply_parametric_diff,
    propose_parametric_diff,
)
from app.phase6.exporters import (
    export_format_matrix,
    export_parametric_dxf,
    export_parametric_json_bundle,
)
from app.schemas import CADDocument

app = FastAPI(
    title="VMAKITEC ArchViz CAD Intelligence Engine",
    version="1.0.0-phase1",
    description="Real unit-preserving CAD/BIM/vector/raster ingestion service (zero template fallback).",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=ALLOWED_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


def _dispatch_import(path: Path, ext: str, doc_id: str, filename: str) -> CADDocument:
    if ext == ".dxf":
        return import_dxf(path, document_id=doc_id, original_filename=filename)
    if ext == ".dwg":
        return import_dwg(path, document_id=doc_id, original_filename=filename)
    if ext == ".ifc":
        return import_ifc(path, document_id=doc_id, original_filename=filename)
    if ext == ".pdf":
        return import_pdf(path, document_id=doc_id, original_filename=filename)
    if ext == ".svg":
        return import_svg(path, document_id=doc_id, original_filename=filename)
    if ext in {".png", ".jpg", ".jpeg"}:
        return import_raster(path, document_id=doc_id, original_filename=filename)
    raise HTTPException(
        status_code=400,
        detail={
            "error": "UNSUPPORTED_FORMAT",
            "message": f"Unsupported file extension '{ext}'. Supported: {', '.join(sorted(SUPPORTED_EXTENSIONS))}.",
            "template_fallback_used": False,
        },
    )


@app.get("/health")
def health() -> dict[str, Any]:
    return {
        "ok": True,
        "phase": "PHASE_1_CAD_IMPORT_ENGINE",
        "service": "VMAKITEC ArchViz CAD Intelligence Engine",
        "supported_formats": sorted(SUPPORTED_EXTENSIONS),
        "converters": converter_status(),
        "ifcopenshell_available": is_ifcopenshell_available(),
        "pdf_backend": "pdfplumber+pypdfium2 (commercial-safe; pymupdf/fitz excluded)",
        "storage_backend": get_storage_adapter().backend,
        "template_fallback_enabled": False,
    }


@app.get("/cad/converters")
def get_converters() -> dict[str, Any]:
    return converter_status()


@app.get("/license/status")
def license_status() -> dict[str, Any]:
    return scan_engine_root(ENGINE_ROOT)


@app.get("/cad/sample/{sample_name}", response_model=CADDocument)
def load_sample_drawing(sample_name: str) -> CADDocument:
    path = SAMPLE_DRAWINGS.get(sample_name)
    if not path or not path.exists():
        raise HTTPException(
            status_code=404,
            detail={
                "error": "SAMPLE_NOT_FOUND",
                "available": sorted(SAMPLE_DRAWINGS.keys()),
                "template_fallback_used": False,
            },
        )
    ext = path.suffix.lower()
    doc_id = f"sample-{sample_name}"
    try:
        return _dispatch_import(path, ext, doc_id, path.name)
    except DWGConversionError as exc:
        raise HTTPException(
            status_code=422,
            detail={
                "error": exc.code,
                "message": exc.message,
                "dwg_header": exc.dwg_header,
                "suggestion": "Export as ASCII .DXF (R2018 or R2010) or enable the isolated LibreDWG Docker worker.",
                "template_fallback_used": False,
            },
        ) from exc
    except (CADParseError, IFCImportError, PDFImportError, SVGImportError, RasterImportError) as exc:
        raise HTTPException(
            status_code=422,
            detail={
                "error": "CAD_PARSE_FAILED",
                "message": str(exc),
                "template_fallback_used": False,
            },
        ) from exc


@app.post("/cad/import", response_model=CADDocument)
async def import_cad_file(file: UploadFile = File(...)) -> CADDocument:
    raw_name = Path(file.filename or "drawing.bin").name
    ext = Path(raw_name).suffix.lower()
    if ext not in SUPPORTED_EXTENSIONS:
        raise HTTPException(
            status_code=400,
            detail={
                "error": "UNSUPPORTED_FORMAT",
                "message": f"Unsupported file format '{ext}'. Allowed: {', '.join(sorted(SUPPORTED_EXTENSIONS))}.",
                "template_fallback_used": False,
            },
        )

    data = await file.read()
    if len(data) == 0:
        raise HTTPException(
            status_code=400,
            detail={
                "error": "EMPTY_FILE",
                "message": f"Uploaded file '{raw_name}' is empty (0 bytes).",
                "template_fallback_used": False,
            },
        )
    if len(data) > MAX_UPLOAD_BYTES:
        raise HTTPException(
            status_code=413,
            detail={
                "error": "FILE_TOO_LARGE",
                "message": f"File exceeds {MAX_UPLOAD_BYTES // (1024 * 1024)} MB limit.",
                "template_fallback_used": False,
            },
        )

    doc_id = str(uuid.uuid4())
    storage = get_storage_adapter()
    stored = storage.put_bytes(f"uploads/{doc_id}{ext}", data)
    local_path = stored.path if stored.path is not None else storage.resolve_local_path(stored.key)

    try:
        return _dispatch_import(local_path, ext, doc_id, raw_name)
    except DWGConversionError as exc:
        raise HTTPException(
            status_code=422,
            detail={
                "error": exc.code,
                "message": exc.message,
                "dwg_header": exc.dwg_header,
                "suggestion": "Export this DWG to ASCII .DXF (R2018 or R2010) and re-upload, or configure DWG_CONVERTER=libredwg.",
                "template_fallback_used": False,
            },
        ) from exc
    except IFCImportError as exc:
        raise HTTPException(
            status_code=422,
            detail={
                "error": "IFC_IMPORTER_UNAVAILABLE_OR_INVALID",
                "message": str(exc),
                "template_fallback_used": False,
            },
        ) from exc
    except (CADParseError, PDFImportError, SVGImportError, RasterImportError) as exc:
        raise HTTPException(
            status_code=422,
            detail={
                "error": "CAD_PARSE_FAILED",
                "message": str(exc),
                "suggestion": "Verify the uploaded file is not corrupted, or export it as ASCII .DXF.",
                "template_fallback_used": False,
            },
        ) from exc


# ===================== PHASE 3 — HYBRID AI & RECONCILIATION =====================


@app.get("/ai/providers")
def list_ai_providers() -> dict[str, Any]:
    return get_ai_providers_status()


@app.post("/ai/reconcile", response_model=ReconciliationJobState, status_code=202)
def start_reconciliation_job(req: ReconciliationJobRequest) -> ReconciliationJobState:
    try:
        enforce_privacy_consent(req.consent)
    except ExternalAIPermissionError as exc:
        raise HTTPException(
            status_code=403,
            detail={
                "error": "PRIVACY_OR_LICENSE_GATE_BLOCKED",
                "message": str(exc),
                "drawing_left_server": False,
            },
        ) from exc

    entities = req.isolated_export.get("entities")
    if not isinstance(entities, list) or len(entities) == 0:
        raise HTTPException(
            status_code=400,
            detail={
                "error": "EMPTY_ISOLATED_REGION",
                "message": "Select and isolate at least one entity in the 2D CAD Viewer before running Phase 3.",
            },
        )
    return JOB_STORE.create_and_start(req.isolated_export, req.consent)


@app.get("/ai/jobs/{job_id}", response_model=ReconciliationJobState)
def get_reconciliation_job(job_id: str) -> ReconciliationJobState:
    job = JOB_STORE.get(job_id)
    if not job:
        raise HTTPException(status_code=404, detail={"error": "JOB_NOT_FOUND", "job_id": job_id})
    return job


@app.post("/ai/jobs/{job_id}/confirm", response_model=ReconciliationJobState)
def confirm_reconciliation_job(job_id: str, req: ConfirmJobRequest) -> ReconciliationJobState:
    job = JOB_STORE.confirm(job_id, req.confirmations)
    if not job:
        raise HTTPException(status_code=404, detail={"error": "JOB_NOT_FOUND", "job_id": job_id})
    return job


# ===================== PHASE 4 — PARAMETRIC MODEL & QUALITY GATE =====================


class Phase4BuildRequest(BaseModel):
    preset: str | None = None
    model: ParametricBuildingModel | None = None
    tolerance_m: float = 0.01


@app.get("/phase4/cadquery-status")
def get_cadquery_status() -> dict[str, Any]:
    return cadquery_status()


@app.post("/phase4/build")
def phase4_build(req: Phase4BuildRequest) -> dict[str, Any]:
    if req.model is not None:
        built = enforce_architectural_constraints(req.model)
    elif req.preset == "ticket-flat-soffit-both":
        built = build_ticket_counter_parametric(roof_mode="flat_soffit_gable", wall_projection_right_m=0.60)
    elif req.preset == "ticket-flat-soffit-left-only":
        built = build_ticket_counter_parametric(roof_mode="flat_soffit_gable", wall_projection_right_m=0.0)
    elif req.preset == "ticket-sloped-gable":
        built = build_ticket_counter_parametric(roof_mode="sloped_gable", wall_projection_right_m=0.60)
    elif req.preset == "irregular-curved-pavilion":
        built = build_irregular_curved_pavilion()
    else:
        raise HTTPException(
            status_code=400,
            detail={
                "error": "INVALID_BUILD_REQUEST",
                "message": "Provide a valid `model` JSON or one of presets: ticket-flat-soffit-both, ticket-flat-soffit-left-only, ticket-sloped-gable, irregular-curved-pavilion.",
            },
        )
    report = verify_geometry(built, tolerance_m=req.tolerance_m)
    return {"model": built.model_dump(), "report": report.model_dump()}


@app.post("/phase4/verify", response_model=GeometryVerificationReport)
def phase4_verify(model: ParametricBuildingModel) -> GeometryVerificationReport:
    return verify_geometry(model, tolerance_m=0.01)


# ===================== PHASE 5 — AI ARCHITECTURAL CHAT DIFF EDITOR =====================


class Phase5ProposeRequest(BaseModel):
    model: ParametricBuildingModel
    instruction: str


class Phase5ApplyRequest(BaseModel):
    model: ParametricBuildingModel
    operations: list[DiffOperation]


@app.post("/phase5/ai/propose", response_model=AIProposeResponse)
def phase5_ai_propose(req: Phase5ProposeRequest) -> AIProposeResponse:
    return propose_parametric_diff(req.model, req.instruction)


@app.post("/phase5/ai/apply", response_model=AIApplyResponse)
def phase5_ai_apply(req: Phase5ApplyRequest) -> AIApplyResponse:
    return apply_parametric_diff(req.model, req.operations)


# ===================== PHASE 6 — VERIFIED CAD/BIM EXPORTS =====================


@app.get("/phase6/export-formats")
def phase6_export_formats() -> dict[str, Any]:
    return export_format_matrix()


@app.post("/phase6/export/dxf")
def phase6_export_dxf(model: ParametricBuildingModel) -> Response:
    payload, meta = export_parametric_dxf(model)
    safe_name = "".join(c if c.isalnum() or c in "-_" else "_" for c in model.project_id)
    return Response(
        content=payload,
        media_type="application/dxf",
        headers={
            "Content-Disposition": f'attachment; filename="{safe_name}.dxf"',
            "X-Export-SHA256": meta["sha256"],
            "X-Export-Units": "meters",
        },
    )


@app.post("/phase6/export/json")
def phase6_export_json(model: ParametricBuildingModel) -> dict[str, Any]:
    return export_parametric_json_bundle(model)
