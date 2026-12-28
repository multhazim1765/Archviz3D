from __future__ import annotations

import os
from pathlib import Path

ENGINE_ROOT = Path(__file__).resolve().parent.parent
REPO_ROOT = ENGINE_ROOT.parent

MAX_UPLOAD_MB = int(os.getenv("MAX_UPLOAD_MB", "50"))
MAX_UPLOAD_BYTES = MAX_UPLOAD_MB * 1024 * 1024

ALLOWED_ORIGINS = [
    o.strip()
    for o in os.getenv(
        "ALLOWED_ORIGINS", "http://localhost:5173,http://127.0.0.1:5173"
    ).split(",")
    if o.strip()
]

SUPPORTED_EXTENSIONS = {".dwg", ".dxf", ".ifc", ".pdf", ".svg", ".png", ".jpg", ".jpeg"}

LOCAL_STORAGE_DIR = Path(
    os.getenv("LOCAL_STORAGE_DIR", str(ENGINE_ROOT / "private-uploads"))
)

SAMPLE_DRAWINGS: dict[str, Path] = {
    "ticket-counter-dxf": REPO_ROOT / "docs" / "exports-sample" / "temple-ticket-counter-drawings.dxf",
    "aurelia-villa-dxf": REPO_ROOT / "docs" / "exports-sample" / "aurelia-villa-drawings.dxf",
    "ticket-counter-dwg": REPO_ROOT / "references" / "temple-ticket-counter" / "latest" / "01_Original_TEMPLE_and_TICKET_COUNTER.dwg",
}

DWG_CONVERTER_MODE = os.getenv("DWG_CONVERTER", "auto").strip().lower()
LIBREDWG_BIN = os.getenv("LIBREDWG_BIN", "dwg2dxf").strip()
ODA_CONVERTER_PATH = os.getenv("ODA_CONVERTER_PATH", "").strip()
