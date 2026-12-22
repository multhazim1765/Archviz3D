# SketchUp & 3D Architectural Export Guide

Both **Temple Ticket Counter (`VMK-ARCH-002`)** and **The Aurelia Villa (`VMK-VILLA-001`)** include a built-in **Export 3D Model** button (amber download icon in the top-right corner of the viewer).

## Supported Formats
| Format | Extension | Scale | Notes |
|---|---|---|---|
| **GLB (glTF 2.0)** | `.glb` | `1 unit = 1.00 m` | Binary 3D model with materials & named groups (Blender, Three.js, SketchUp GLTF extensions) |
| **COLLADA** | `.dae` | `1 unit = 1.00 m` | Direct native import in SketchUp Desktop (`File → Import → COLLADA (*.dae)`) |
| **Wavefront OBJ** | `.obj` | `1 unit = 1.00 m` | Universal 3D mesh geometry |
| **Binary STL** | `.stl` | `1 unit = 1.00 m` | Solid triangle mesh for 3D printing |
| **AutoCAD DXF** | `.dxf` | Meters (`$INSUNITS = 6`) | 2D Plan & Elevation drawings with layers (`WALLS`, `OPENINGS`, `ROOF`, `STAIRS`, `QUEUE`, `DIMENSIONS`, `TEXT`) |
| **JSON Config** | `.json` | Meters | Complete dimensions, openings, stairs, rooms & metadata |

## Native SketchUp (`.skp`) Conversion Workflow
Browser applications cannot generate proprietary binary `.skp` files directly without the official SketchUp SDK or SketchUp Desktop. We **never** rename a `.glb`, `.dae`, or `.obj` file to `.skp`.

To create a **genuine native `.skp` file** with native SketchUp linear dimensions:
1. Click the amber **Export** button in the viewer.
2. Click **Download DAE + .rb Script** (downloads `<project>.dae` and `convert_<project>_to_skp.rb`).
3. Place both files in the same folder.
4. Open **SketchUp Desktop** → **Window → Ruby Console**.
5. Run: `load "C:/path/to/convert_temple-ticket-counter_to_skp.rb"`
6. SketchUp imports the `.dae` at exact metre scale, adds native `VMAKITEC_Dimensions` linear dimensions, and saves a genuine `<project>.skp`.

*(A reusable template script is also stored at `scripts/convert_to_skp.rb`.)*

## Tape Measure Verification Checklist (Temple Ticket Counter)
- Internal room width × length: **`2.10 × 2.10 m`** (`4.41 m²`)
- Wall thickness: **`0.20 m`**
- Left & right wall projections: **`0.60 m`** each (`3.70 m` total wall span)
- Front & rear roof projections: **`0.90 m`** each (`4.30 m` overall roof length)
- Roof slab thickness: **`0.09 m`**
- Staff entrance steps: **`2 × 0.15 m`** riser (`0.30 m` total)
- Default export excludes lights, cameras, measurement labels, collision helpers, and the flat courtyard ground mesh.
