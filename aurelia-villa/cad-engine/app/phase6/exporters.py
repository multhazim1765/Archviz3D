from __future__ import annotations

import hashlib
import io
import shutil
from typing import Any

import ezdxf

from app.importers.ifc_importer import is_ifcopenshell_available
from app.phase4.cadquery_adapter import is_cadquery_available
from app.phase4.geometry_verifier import compute_model_bounds, verify_geometry
from app.phase4.schemas_p4 import ParametricBuildingModel


def export_format_matrix() -> dict[str, Any]:
    """
    Clearly distinguishes Editable CAD/BIM formats from Mesh formats.
    Never fakes or renames another format to .skp, .step, .ifc, .blend, or .fcstd.
    """
    return {
        "mesh_formats": [
            {"ext": ".glb", "name": "glTF Binary (GLB)", "available": True, "engine": "Three.js GLTFExporter (browser)", "editable_cad": False},
            {"ext": ".obj", "name": "Wavefront OBJ", "available": True, "engine": "Three.js OBJExporter (browser)", "editable_cad": False},
            {"ext": ".stl", "name": "Stereolithography (STL)", "available": True, "engine": "Three.js STLExporter (browser)", "editable_cad": False},
            {"ext": ".dae", "name": "COLLADA 1.4.1 (DAE)", "available": True, "engine": "VMAKITEC DAE Exporter (browser, metres)", "editable_cad": False},
        ],
        "cad_bim_formats": [
            {"ext": ".dxf", "name": "AutoCAD ASCII DXF (R2018)", "available": True, "engine": "ezdxf (MIT, exact metres)", "editable_cad": True},
            {"ext": ".json", "name": "Parametric Architecture JSON", "available": True, "engine": "Pydantic v2 schema v4.0.0", "editable_cad": True},
            {
                "ext": ".ifc",
                "name": "IFC 4 BIM",
                "available": is_ifcopenshell_available(),
                "engine": "IfcOpenShell (LGPL-3.0 core)",
                "editable_cad": True,
                "note": "Available in Python 3.11/3.12 BIM worker when IfcOpenShell is installed." if not is_ifcopenshell_available() else "Ready",
            },
            {
                "ext": ".step",
                "name": "STEP AP214 Solid",
                "available": is_cadquery_available(),
                "engine": "CadQuery / OpenCascade (Apache-2.0 / LGPL-2.1)",
                "editable_cad": True,
                "note": "Available in Python 3.11/3.12 CAD worker when CadQuery/OCCT is installed." if not is_cadquery_available() else "Ready",
            },
            {
                "ext": ".blend",
                "name": "Blender Scene (.blend)",
                "available": shutil.which("blender") is not None,
                "engine": "Isolated headless Blender CLI worker",
                "editable_cad": True,
                "note": "Install Blender CLI worker to export native .blend from GLB.",
            },
            {
                "ext": ".fcstd",
                "name": "FreeCAD Document (.FCStd)",
                "available": shutil.which("freecadcmd") is not None,
                "engine": "Isolated headless FreeCAD CLI worker",
                "editable_cad": True,
                "note": "Install FreeCAD CLI worker to export native .FCStd from STEP/DXF.",
            },
            {
                "ext": ".skp",
                "name": "SketchUp Native (.skp)",
                "available": False,
                "engine": "Official SketchUp Desktop Ruby conversion script (.rb + .dae)",
                "editable_cad": True,
                "note": "NEVER renames another format to .skp. Downloads verified metre-scaled .dae + authorized convert_to_skp.rb script.",
            },
        ],
    }


def export_parametric_dxf(model: ParametricBuildingModel) -> tuple[bytes, dict[str, Any]]:
    """
    Exports the latest edited ParametricBuildingModel to a real AutoCAD R2018 ASCII DXF
    in true metres ($INSUNITS = 6) with clean named architectural layers.
    """
    doc = ezdxf.new("R2018")
    doc.header["$INSUNITS"] = 6  # metres
    msp = doc.modelspace()

    for lname, color in (
        ("WALLS", 7),
        ("OPENINGS", 4),
        ("PILLARS", 3),
        ("ROOF", 2),
        ("STAIRS", 6),
        ("RAILINGS", 5),
        ("DIMENSIONS", 1),
    ):
        if lname not in doc.layers:
            doc.layers.add(lname, color=color)

    # Footprint / walls
    for w in model.walls:
        msp.add_line(
            (w.start[0], w.start[1], w.base_y_m),
            (w.end[0], w.end[1], w.base_y_m),
            dxfattribs={"layer": "WALLS"},
        )
        for op in w.openings:
            dx = w.end[0] - w.start[0]
            dz = w.end[1] - w.start[1]
            length = (dx * dx + dz * dz) ** 0.5 or 1.0
            ux, uz = dx / length, dz / length
            sx = w.start[0] + ux * op.offset_m
            sz = w.start[1] + uz * op.offset_m
            ex = w.start[0] + ux * (op.offset_m + op.width_m)
            ez = w.start[1] + uz * (op.offset_m + op.width_m)
            msp.add_line((sx, sz, w.base_y_m), (ex, ez, w.base_y_m), dxfattribs={"layer": "OPENINGS"})

    # Pillars (closed rectangles)
    for p in model.pillars:
        hw, hd = p.width_m / 2, p.depth_m / 2
        cx, cz = p.center
        msp.add_lwpolyline(
            [(cx - hw, cz - hd), (cx + hw, cz - hd), (cx + hw, cz + hd), (cx - hw, cz + hd)],
            close=True,
            dxfattribs={"layer": "PILLARS"},
        )

    # Roof outer boundary derived strictly from footprint_polygon + overhangs/projections
    bounds = compute_model_bounds(model)
    if model.roof is not None:
        r = model.roof
        fxs = [p[0] for p in model.footprint_polygon]
        fzs = [p[1] for p in model.footprint_polygon]
        min_x = min(fxs) - r.wall_projection_left_m - r.overhang_left_m
        max_x = max(fxs) + r.wall_projection_right_m + r.overhang_right_m
        min_z = min(fzs) - r.overhang_front_m
        max_z = max(fzs) + r.overhang_rear_m
        msp.add_lwpolyline(
            [(min_x, min_z), (max_x, min_z), (max_x, max_z), (min_x, max_z)],
            close=True,
            dxfattribs={"layer": "ROOF"},
        )
        msp.add_text(
            f"Roof: {bounds['roof_width_m']:.3f} x {bounds['roof_depth_m']:.3f} m | H: {r.wall_top_h_m:.3f} m | t: {r.projection_thickness_m:.3f} m",
            dxfattribs={"insert": (min_x, max_z + 0.35), "height": 0.16, "layer": "DIMENSIONS"},
        )

    # Stairs
    for st in model.stairs:
        for i in range(st.steps_count):
            z0 = st.anchor[1] + st.direction_z * (i * st.tread_m)
            z1 = st.anchor[1] + st.direction_z * ((i + 1) * st.tread_m)
            hw = st.width_m / 2
            msp.add_lwpolyline(
                [(st.anchor[0] - hw, z0), (st.anchor[0] + hw, z0), (st.anchor[0] + hw, z1), (st.anchor[0] - hw, z1)],
                close=True,
                dxfattribs={"layer": "STAIRS"},
            )

    # Curved railings
    for rl in model.railings:
        msp.add_lwpolyline(
            [(px, pz) for px, pz in rl.points],
            close=False,
            dxfattribs={"layer": "RAILINGS"},
        )

    stream = io.StringIO()
    doc.write(stream)
    payload = stream.getvalue().encode("utf-8")
    meta = {
        "format": "dxf",
        "units": "meters",
        "insunits": 6,
        "bytes": len(payload),
        "sha256": hashlib.sha256(payload).hexdigest(),
        "bounds_m": bounds,
    }
    return payload, meta


def export_parametric_json_bundle(model: ParametricBuildingModel) -> dict[str, Any]:
    report = verify_geometry(model, tolerance_m=0.01)
    return {
        "format": "parametric-json",
        "schema_version": model.schema_version,
        "units": "meters",
        "model": model.model_dump(),
        "verification": report.model_dump(),
    }
