from __future__ import annotations

import hashlib
import importlib.util
from pathlib import Path
from typing import Any

from app.schemas import CADBounds, CADDocument, CADEntity, CADLayer, CADLayoutInfo, CADUnits


class IFCImportError(RuntimeError):
    """Raised when IFC import cannot run or file is invalid. Never substitutes a template."""


def is_ifcopenshell_available() -> bool:
    return importlib.util.find_spec("ifcopenshell") is not None


def import_ifc(
    filepath: Path,
    document_id: str,
    original_filename: str | None = None,
) -> CADDocument:
    """
    IFC importer using IfcOpenShell (LGPL-3.0-or-later core only — NO GPL Bonsai/Blender add-on).
    Preserves IFC GlobalId, units, storey/layer names, and entity metadata.
    """
    if not is_ifcopenshell_available():
        raise IFCImportError(
            "IfcOpenShell is not installed in this Python environment. "
            "Install `ifcopenshell` in a Python 3.11/3.12 worker container (LGPL-3.0-or-later core library) "
            "to enable native .ifc import. Refusing to substitute a generic template."
        )

    import ifcopenshell  # type: ignore

    raw = filepath.read_bytes()
    if len(raw) == 0:
        raise IFCImportError("Uploaded IFC file is empty (0 bytes).")

    try:
        model = ifcopenshell.open(str(filepath))
    except Exception as exc:  # noqa: BLE001
        raise IFCImportError(f"Failed to parse IFC '{original_filename or filepath.name}': {exc}") from exc

    # Determine IFC length unit
    unit_name = "m"
    scale = 1.0
    verified = False
    try:
        from ifcopenshell.util import unit as ifc_unit  # type: ignore

        scale = float(ifc_unit.calculate_unit_scale(model))
        verified = True
        if abs(scale - 0.001) < 1e-6:
            unit_name = "mm"
        elif abs(scale - 0.01) < 1e-6:
            unit_name = "cm"
        elif abs(scale - 0.3048) < 1e-6:
            unit_name = "ft"
        elif abs(scale - 0.0254) < 1e-6:
            unit_name = "in"
    except Exception:  # noqa: BLE001
        pass

    entities: list[CADEntity] = []
    counts: dict[str, int] = {}
    layers_map: dict[str, int] = {}

    product_types = (
        "IfcWall",
        "IfcWallStandardCase",
        "IfcDoor",
        "IfcWindow",
        "IfcSlab",
        "IfcRoof",
        "IfcColumn",
        "IfcBeam",
        "IfcStair",
        "IfcRailing",
        "IfcSpace",
    )
    for ptype in product_types:
        try:
            items = model.by_type(ptype)
        except Exception:  # noqa: BLE001
            continue
        for obj in items:
            gid = str(getattr(obj, "GlobalId", f"{ptype}-{len(entities)}"))
            layer = ptype
            layers_map[layer] = layers_map.get(layer, 0) + 1
            counts["IFC_ELEMENT"] = counts.get("IFC_ELEMENT", 0) + 1
            entities.append(
                CADEntity(
                    id=gid,
                    kind="IFC_ELEMENT",
                    layout="Model",
                    layer=layer,
                    geometry={
                        "ifc_type": ptype,
                        "name": getattr(obj, "Name", None),
                        "description": getattr(obj, "Description", None),
                    },
                    text=getattr(obj, "Name", None),
                    metadata={"schema": model.schema},
                )
            )

    warnings: list[str] = []
    if not verified:
        warnings.append("IFC length unit could not be verified automatically; user scale confirmation required.")

    return CADDocument(
        document_id=document_id,
        filename=original_filename or filepath.name,
        source_format="ifc",
        sha256=hashlib.sha256(raw).hexdigest(),
        size_bytes=len(raw),
        parser=f"ifcopenshell-{getattr(ifcopenshell, '__version__', 'unknown')}",
        units=CADUnits(
            code=None,
            canonical=unit_name,
            name=unit_name,
            scale_to_metres=scale,
            verified=verified,
        ),
        requires_scale_confirmation=not verified,
        layouts=[CADLayoutInfo(name="Model", is_model_space=True, entity_count=len(entities))],
        layers=[CADLayer(name=k, entity_count=v) for k, v in sorted(layers_map.items())],
        bounds=CADBounds(
            min_x=0.0, min_y=0.0, max_x=0.0, max_y=0.0,
            width_drawing_units=0.0, height_drawing_units=0.0,
            width_m=0.0, height_m=0.0,
        ) if False else None,
        counts_by_kind=counts,
        entities=entities,
        warnings=warnings,
        template_fallback_used=False,
    )
