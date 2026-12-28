"""
Commercial License Guardrail Scanner (Phase 1 CI Gate).

Blocks banned/non-commercial/AGPL packages from requirements files,
Dockerfiles, and runtime Python imports.

Usage:
    python -m app.license_check
"""
from __future__ import annotations

import re
import sys
from pathlib import Path

BANNED_PACKAGES: dict[str, str] = {
    "text2cad": "CC BY-NC-SA 4.0 dataset/weights — excluded from commercial SaaS",
    "pymupdf": "AGPL-3.0 / Commercial — use pypdfium2 (Apache-2.0/BSD) + pdfplumber (MIT)",
    "fitz": "PyMuPDF (AGPL-3.0 / Commercial) import alias — banned",
    "pymupdf4llm": "AGPL-3.0 / Commercial — banned",
    "cubicasa": "CubiCasa5K dataset is CC BY-NC 4.0 — commercial license required",
    "cubicasa5k": "CubiCasa5K dataset is CC BY-NC 4.0 — commercial license required",
    "floorplantoblender3d": "GPL-3.0 copyleft — reference only, never bundle/link",
    "bonsai": "GPL-3.0 Blender add-on — excluded (IfcOpenShell core LGPL-3.0 only)",
}

RESTRICTED_ADVISORY: dict[str, str] = {
    "libredwg": "GPL-3.0 — permitted ONLY inside isolated standalone CLI subprocess / Docker worker",
    "odafc": "Proprietary ODA File Converter — never redistribute in SaaS without ODA license",
    "cadtransformer": "MIT code, FloorPlanCAD dataset is CC BY-NC 4.0 — legal review required before shipping weights",
    "floorplan-to-3d": "MIT model card trained on CubiCasa5K (CC BY-NC 4.0) — legal review required",
}

_IMPORT_RE = re.compile(r"^\s*(?:import|from)\s+([A-Za-z0-9_]+)", re.MULTILINE)
_REQ_RE = re.compile(r"^\s*([A-Za-z0-9_.-]+)", re.MULTILINE)


def scan_text_for_banned(text: str, source_name: str, mode: str = "requirements") -> list[dict[str, str]]:
    """Return list of banned package violations found in a file text."""
    findings: list[dict[str, str]] = []
    if mode == "requirements":
        for raw_line in text.splitlines():
            line = raw_line.split("#", 1)[0].strip()
            if not line:
                continue
            m = _REQ_RE.match(line)
            if not m:
                continue
            pkg = m.group(1).lower().replace("_", "")
            for banned, reason in BANNED_PACKAGES.items():
                if pkg == banned.replace("_", "").replace("-", ""):
                    findings.append({
                        "source": source_name,
                        "package": m.group(1),
                        "severity": "BANNED",
                        "reason": reason,
                    })
    elif mode == "python":
        for m in _IMPORT_RE.finditer(text):
            mod = m.group(1).lower().replace("_", "")
            for banned, reason in BANNED_PACKAGES.items():
                if mod == banned.replace("_", "").replace("-", ""):
                    findings.append({
                        "source": source_name,
                        "package": m.group(1),
                        "severity": "BANNED",
                        "reason": reason,
                    })
    elif mode == "docker":
        lower = text.lower()
        for banned, reason in BANNED_PACKAGES.items():
            if re.search(rf"\b{re.escape(banned)}\b", lower):
                findings.append({
                    "source": source_name,
                    "package": banned,
                    "severity": "BANNED",
                    "reason": reason,
                })
    return findings


def scan_engine_root(engine_root: Path) -> dict[str, object]:
    violations: list[dict[str, str]] = []

    for req_file in engine_root.glob("requirements*.txt"):
        violations.extend(scan_text_for_banned(req_file.read_text(encoding="utf-8"), req_file.name, "requirements"))

    for df in engine_root.glob("Dockerfile*"):
        violations.extend(scan_text_for_banned(df.read_text(encoding="utf-8"), df.name, "docker"))

    app_dir = engine_root / "app"
    if app_dir.exists():
        for py in app_dir.rglob("*.py"):
            if py.name == "license_check.py":
                continue
            violations.extend(
                scan_text_for_banned(py.read_text(encoding="utf-8"), str(py.relative_to(engine_root)), "python")
            )

    return {
        "ok": len(violations) == 0,
        "violations": violations,
        "banned_rules": BANNED_PACKAGES,
        "restricted_advisory": RESTRICTED_ADVISORY,
    }


def main() -> int:
    root = Path(__file__).resolve().parent.parent
    report = scan_engine_root(root)
    if report["ok"]:
        print("LICENSE CHECK PASSED: zero banned packages or imports detected.")
        return 0
    print("LICENSE CHECK FAILED:")
    for v in report["violations"]:  # type: ignore[index]
        print(f"  [BANNED] {v['source']} -> {v['package']}: {v['reason']}")
    return 1


if __name__ == "__main__":
    sys.exit(main())
