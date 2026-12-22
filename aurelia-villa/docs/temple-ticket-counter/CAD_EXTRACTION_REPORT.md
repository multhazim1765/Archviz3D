# CAD Extraction Report — Temple Ticket Counter (`VMK-ARCH-002`)

## 1. DWG File Inspection
- **File**: `references/temple-ticket-counter/TEMPLE & TICKET COUNTER .dwg`
- **File Size**: `6,971,928` bytes
- **Binary Header**: `AC1032` (AutoCAD 2018 / 2019 / 2020 / 2021+ DWG format)

## 2. Tooling & Decoding Status
- Checked environment for CAD conversion/parsing tools (`ezdxf`, `LibreCAD`, `ODA File Converter`): **none available**.
- **Result**: Direct binary decoding of `AC1032` DWG entities (layers, polylines, arcs, dimension text, and exact coordinates) could not be performed in this environment.
- **Recommendation**: For exact millimeter-accurate construction geometry, export the selected Ticket Counter sheet from AutoCAD as **DXF (R2018 or R2010)** or a **high-resolution dimensioned PDF**.

## 3. Data Derived from Cropped CAD References (`image.webp`, `image(1).webp`)
- **Verified Readable Dimension**: `2.10` × `2.10` internal room width and depth (interpreted provisionally as `2.10 m × 2.10 m` = `4.41 m²`).
- **Unreadable Dimension Strings**: Elevation ridge height, eave/side wall height, sill height, window width/height, door width/height, wall thickness, and step arc radii are visually indicated by dimension lines in `image.webp` but cannot be read numerically from the `7.1 KB` cropped image.
- **Queue Barriers (Corrected)**: Confirmed by user as **three curved passenger queue division barriers** extending outward from the service side and curving 90° left on flat ground (`Y = 0.00 m`). Modeled as editable tubular railings (`THREE.TubeGeometry` + vertical posts) driven by `public/projects/temple-ticket-counter/queue-config.json`. Exact railing dimensions and radii await DXF export verification.
