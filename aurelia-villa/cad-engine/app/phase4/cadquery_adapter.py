from __future__ import annotations

import importlib.util
from typing import Any


def is_cadquery_available() -> bool:
    return importlib.util.find_spec("cadquery") is not None


def is_ocp_available() -> bool:
    return importlib.util.find_spec("OCP") is not None


def cadquery_status() -> dict[str, Any]:
    return {
        "cadquery_available": is_cadquery_available(),
        "ocp_opencascade_available": is_ocp_available(),
        "license": "CadQuery Apache-2.0 / OCCT LGPL-2.1 + Open CASCADE Exception 1.0",
        "step_export_ready": is_cadquery_available(),
        "note": (
            "CadQuery/OpenCascade native STEP BREP kernel is optional on Python 3.13; "
            "deterministic analytical solid checks (Shapely) + Three.js ExtrudeGeometry run locally. "
            "Enable CadQuery inside a Python 3.11/3.12 Docker worker for native STEP solids."
        ),
    }
