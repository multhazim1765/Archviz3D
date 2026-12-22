# Complete Dimensional Audit Report — Temple Ticket Counter (`VMK-ARCH-002`)

Internal unit system: **`1 Three.js world unit = 1.00 m`**.
Datums:
- **Exterior Ground Level (`GL`):** `Y = 0.000 m`
- **Finished Floor Level (`FFL`):** `Y = +0.300 m` (reached via 2 × `0.150 m` staff entrance steps)

> **DWG Decoding Note:** `01_Original_TEMPLE_and_TICKET_COUNTER.dwg` (`AC1032`, 6.97 MB) cannot be binary-decoded without `dwg2dxf` / `ODAFileConverter`. No unverified CAD values are marked as Verified.

## 1. Master Dimensional Audit Table

| Component | Reference Dimension | Current Model | Corrected Model | Diff (mm) | Reference Source | Status |
|---|---|---|---|---:|---|---|
| **Internal Room Width** | `2.10 m` | `2.10 m` | `2.10 m` | `0` | CAD crop + sketch | **Verified** |
| **Internal Room Length** | `2.10 m` | `2.10 m` | `2.10 m` | `0` | CAD crop + sketch | **Verified** |
| **Internal Floor Area** | `4.41 m²` | `4.41 m²` | `4.41 m²` | `0` | Calculated (`2.10 × 2.10`) | **Verified** |
| **Wall Thickness** | `0.20 m` | `0.20 m` | `0.20 m` | `0` | Handwritten sketch | **Requires Lead Confirmation** (verify in DXF) |
| **External Room Width × Length** | `2.50 × 2.50 m` | `2.50 × 2.50 m` | `2.50 × 2.50 m` | `0` | `2.10 + 2×0.20` | **Calculated** |
| **Left Wall Projection** | `0.60 m` | `0.60 m` | `0.60 m` | `0` | Project lead clarification | **Verified** |
| **Right Wall Projection** | `0.60 m` | `0.60 m` | `0.60 m` | `0` | Project lead clarification | **Verified** |
| **Total Wall Span** | `3.60 m` label vs `3.70 m` chain | `3.70 m` | `3.70 m` | `100` vs label | `0.60+0.20+2.10+0.20+0.60` | **Requires Lead Confirmation** |
| **Front Roof Extension (Z = −)** | `0.90 m` | `0.90 m` | `0.90 m` | `0` | Explicit user instruction | **Verified** |
| **Rear Roof Extension (Z = +)** | `0.90 m` | `0.90 m` | `0.90 m` | `0` | Explicit user instruction | **Verified** |
| **Total Roof Length (Z)** | `4.30 m` (`2.50 + 1.80`) | `4.30 m` | `4.30 m` | `0` | Calculated | **Verified** |
| **Lateral Roof Overhang (X)** | `0.00 m` (flush) vs `0.90 m` plan | `0.00 m` | `0.00 m` | — | Parameterized (`sideRoofOverhangX`) | **Requires Lead Confirmation** |
| **Outer Roof Edge Elevation** | `1.00 m` (FFL) | `1.00 m` FFL (`1.30 m` GL) | `1.00 m` FFL | `0` | Sketch (datum assumed FFL) | **Requires Lead Confirmation** |
| **Roof Rise** | `2.00 m` | `2.00 m` | `2.00 m` | `0` | Sketch | **Calculated** |
| **Ridge Elevation** | `3.00 m` (FFL) | `3.00 m` FFL (`3.30 m` GL) | `3.00 m` FFL | `0` | Sketch | **Calculated** |
| **Roof Pitch** | `~47.2°` (`3.70 m` span, `2.00 m` rise) | `47.23°` | `47.23°` | `0` | `atan(2.00 / 1.85)` | **Calculated** |
| **Roof Slab Thickness** | `0.09 m` | `0.09 m` | `0.09 m` | `0` | Explicit user instruction | **Verified** |
| **Internal Ceiling Height** | Full-width max `1.805 m` FFL vs collar `2.18 m` FFL | `2.18 m` FFL (collar, `1.48 m` wide) | `2.18 m` FFL (flagged) | — | Derived from roof underside | **Requires Lead Confirmation** |
| **Door Height** | `1.80 m` | `1.80 m` FFL | `1.80 m` FFL | `0` | Sketch | **Verified** |
| **Door Width** | Missing in readable crop | `0.85 m` | `0.85 m` | — | Editable config | **Provisional** |
| **Ticket Window Width** | Missing in readable crop | `0.68 m` | `0.68 m` | — | Labeled `Win W: 0.68 m` | **Provisional** |
| **Ticket Window Height** | `0.95 m` (`0.85` sill → `1.80` crown) | `0.95 m` | `0.95 m` | `0` | Labeled `Win H: 0.95 m` | **Calculated** |
| **Stair Risers (2 steps)** | `2 × 0.15 m = 0.30 m` | `2 × 0.15 m` | `2 × 0.15 m` | `0` | Explicit user instruction | **Verified** |
| **Stair Tread Depth** | Missing in readable crop | `0.35 m` | `0.35 m` | — | Labeled `Tread: 0.35 m` | **Provisional** |
| **Stair Width** | Missing in readable crop | `1.16 m` | `1.16 m` | — | Renamed to `Stair W: 1.16 m` | **Provisional** |
| **Queue Lane Clear Width** | Missing in readable crop | `0.92 m` | `0.92 m` | — | `queue-config.json` | **Provisional** |
| **Queue Railing Height** | Missing in readable crop | `0.92 m` | `0.92 m` | — | `queue-config.json` | **Provisional** |

## 2. Internal Ceiling Geometry Conflict (Phase 4)
- Across the **entire** `2.10 m` internal room width (`X = -1.05 .. +1.05 m`), the sloping roof underside (`slope = 1.0811`) drops to **`+1.865 m FFL`** at the inner wall edge (`X = ±1.05 m`).
- A flat `0.06 m` horizontal ceiling spanning the entire `2.10 m` width without poking through the roof would have a **maximum underside height of `1.805 m FFL`** — leaving only **`5 mm`** clearance above the `1.80 m` door & windows.
- Currently retained: **`2.18 m FFL` flat central collar ceiling (`1.48 m` wide)** so the ceiling neither intersects the sloping roof nor crowds the `1.80 m` doorway. Please confirm whether you want to keep this collar ceiling or lower to a full-width `1.805 m FFL` ceiling.
