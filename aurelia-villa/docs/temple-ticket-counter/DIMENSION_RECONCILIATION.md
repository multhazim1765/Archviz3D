# Dimension Reconciliation Report — Temple Ticket Counter (`VMK-ARCH-002`)

## 1. Source Inventory & Tooling Status
| Reference File | Format / Size | Readability |
|---|---|---|
| `references/temple-ticket-counter/latest/01_Original_TEMPLE_and_TICKET_COUNTER.dwg` | AutoCAD `AC1032` (2018+), `6.97 MB` | **Binary unreadable** — `dwg2dxf`, `dwgread`, and `ODAFileConverter` are not installed in this environment. No CAD coordinates were fabricated. |
| `references/temple-ticket-counter/latest/02_Original_CAD_Plan_and_Elevations.webp` | Cropped CAD screenshot | Shows `2.10 × 2.10` internal room, 2 arched ticket windows, 1 rear staff door, 3 blue curved queue barriers, and dashed roof outline. Numeric elevation text is unreadable. |
| `references/temple-ticket-counter/latest/03_Latest_Handwritten_Measurements.webp` | Handwritten sketch | Readable: `2.1m × 2.1m` interior, `0.2m` wall/pillar, `1.8m` arch height, `1m` eave + `2m` rise = `3m` ridge, `3.6m` overall label, `0.6m + 0.2m + 2.1m + 0.2m + 0.6m` chain, and `0.9m` side projection labels in plan. |
| `references/temple-ticket-counter/latest/04_Corrected_Ticket_Booth_Continuous_Soffit.png` | Architectural preview | Shows 4 full-height outer corner pillars aligned to a `COMMON TOP LEVEL` with a continuous flat horizontal concrete ceiling/soffit, pitched concrete gable roof, closed gable triangles, twin flush arched windows, and 3 curved queue barriers. |

## 2. Dimension Reconciliation Table

| Parameter | Handwritten Elevation | Handwritten Plan | Arithmetic / Conflict Check | Active Local Preview Value | Status |
|---|---|---|---|---|---|
| **Internal Room Width × Depth** | `2.10 m` | `2.10 m × 2.10 m` | Area = `4.41 m²`. Matches `02_Original_CAD_Plan_and_Elevations.webp`. | **`2.10 m × 2.10 m` (`4.41 m²`)** | Verified readable from CAD + sketch |
| **Wall / Pillar Thickness** | `0.20 m` | `0.20 m` | `0.20 + 2.10 + 0.20 = 2.50 m` external room width | **`0.20 m`** (`2.50 × 2.50 m` outer room) | Updated from sketch (was `0.15 m`) |
| **Side Overhang / Projection** | `0.60 m` each side | `0.90 m` each side | **CONFLICT (`0.30 m`/side difference):** Elevation chain shows `0.60 m` outside each `0.20 m` wall; plan shows `0.90 m` outside the room. | **`0.60 m` each side** (`roofOverhang = 0.60 m` — configurable) | Awaiting DXF / user confirmation |
| **Overall Roof Width** | `3.60 m` label vs `3.70 m` chain | `2.50 + 2×0.90 = 4.30 m` | **CONFLICT:** `0.60 + 0.20 + 2.10 + 0.20 + 0.60 =` **`3.70 m`** (NOT `3.60 m` — `0.10 m` arithmetic mismatch in sketch label). | **`3.70 m`** (exact sum of elevation chain) | Awaiting DXF / user confirmation |
| **Arched Opening Height** | `1.80 m` | — | Exceeds the sketch's `1.00 m` vertical wall top, rising into the gable triangle. | **`1.80 m` above FFL** (`Y = 0.30 .. 2.10 m`) | Consistent with sketch & CAD shape |
| **Eave / Ridge / Rise** | `1.00 m` + `2.00 m` = `3.00 m` | — | If a flat horizontal ceiling is required (per `04_Corrected_Ticket_Booth_Continuous_Soffit.png`), a ceiling at `1.00 m` above FFL would slice through the `1.80 m` door and windows. | **`H = 2.34 m`** common top level (`2.04 m` clear interior height), roof bearing `2.43 m`, ridge `3.84 m` (matching `04_Corrected...png` preview) | Baseline & ceiling conflict flagged |
| **Baseline Reference** | Unspecified (likely FFL) | — | With 2 × `0.15 m` staff entrance steps (`0.30 m` plinth), FFL = `+0.30 m` above exterior ground (`Y = 0.00 m`). | Plinth `0.00 .. 0.30 m`; queue ground flat at `0.00 m` | Confirmed |
| **Corner Pillar Placement** | Aligned with wall line (`±1.15 m` center) | 4 dark dots at room corners | **CONFLICT:** Sketch puts pillars at room corners; `04_Corrected_Ticket_Booth_Continuous_Soffit.png` puts 4 full-height pillars at the outer roof corners. | Outer roof corners (`0.20 × 0.20 × 2.34 m`) matching `04_Corrected...png` | Awaiting user confirmation |
| **Concrete Projection Thickness** | Not annotated | Not annotated | Previous prompt specified `0.09 m` (`90 mm`). | **`0.09 m` (`90 mm`)** | Preserved |

## 3. Exact DXF Export Recommendation
Because `01_Original_TEMPLE_and_TICKET_COUNTER.dwg` is AutoCAD `AC1032` binary and no DWG decoder is installed in this environment, please export the selected **Ticket Counter** sheet from AutoCAD as **DXF (R2010 or R2018)** or a **high-resolution dimensioned PDF** to resolve:
1. Side overhang (`0.60 m` vs `0.90 m`) and exact overall roof width (`3.70 m` vs `3.60 m` vs `4.30 m`).
2. Whether pillars belong at the outer roof corners (as in `04_Corrected_Ticket_Booth_Continuous_Soffit.png`) or embedded at the `2.50 × 2.50 m` room corners (as in the sketch).
3. Final ceiling/eave height (`H = 2.34 m` continuous flat ceiling vs `1.00 m` sloped-only gable without flat ceiling).
