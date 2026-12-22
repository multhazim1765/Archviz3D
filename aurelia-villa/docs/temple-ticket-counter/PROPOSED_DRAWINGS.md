# Dimensioned Drawings — Separate 600 mm Wall Projection & 900 mm Roof Projection (`VMK-ARCH-002`)

Baseline reference: **`FFL = +0.00 m`** (World `Y = +0.30 m` above exterior ground `Y = 0.00 m`).

> **DWG note:** `01_Original_TEMPLE_and_TICKET_COUNTER.dwg` (`AC1032`) cannot be binary-decoded without `dwg2dxf` / `ODAFileConverter`. Wall projection return shape (`0.20 m` thick wing walls matching `02_Original_CAD_Plan_and_Elevations.webp`) is clearly shown in the cropped CAD plan and kept editable in `TICKET_COUNTER_DIMS`.

## 1. Key Separate Dimensions
- **Internal room:** `2.10 × 2.10 m` (`4.41 m²`)
- **Wall thickness:** `0.20 m` → external room = **`2.50 × 2.50 m`** (`X, Z = ±1.25 m`)
- **Wall projection (left & right):** **`0.60 m` (`600 mm`)** beyond `X = ±1.25 m` → outer wall projection at **`X = ±1.85 m`** (total wall span = `0.60 + 0.20 + 2.10 + 0.20 + 0.60 =` **`3.70 m`**)
- **Roof projection (left & right, SEPARATE):** **`0.90 m` (`900 mm`)** beyond `X = ±1.25 m` → outer roof edge at **`X = ±2.15 m`** (total roof width = `2.50 + 2 × 0.90 =` **`4.30 m`**)
- **Roof eave projection past wall projection:** `0.90 - 0.60 =` **`0.30 m` (`300 mm`)** each side
- **Outer roof edge elevation:** **`1.00 m` above FFL** (`1.30 m` world) at `X = ±2.15 m`
- **Roof ridge elevation:** **`3.00 m` above FFL** (`3.30 m` world) at `X = 0.00 m`
- **Vertical roof rise:** **`2.00 m`** (`slope = 2.00 / 2.15 = 0.9302`, **`42.93°`**), **`0.09 m` (`90 mm`)** smooth concrete thickness

---

## 2. Front (Service) Elevation
```text
                        ▲  Ridge: +3.00 m FFL (+3.30 m World)
                       / \
                      /   \      0.09 m smooth concrete roof (slope 42.93°)
           2.00 m    /  │  \
            rise    /   │   \
                   / ┌──┴──┐ \
                  /  │╭─╮╭─╮│ \  ← Twin flush arched windows (+1.80 m FFL crown)
                 /───┴│ ││ │┴──\ ← Top of 0.60 m wall projections (+1.28 m FFL outer)
  Eave +1.00m ──┴─┐   │ ││ │ ┌─┴── Eave +1.00 m FFL (+1.30 m World)
                  │   │ ││ │ │
  Ground 0.00m ───┴───┴─┴┴─┴─┴───
  ◄0.30►◄─ 0.60 ─►◄0.20►◄2.10►◄0.20►◄─ 0.60 ─►◄0.30►
        ◄─────── 3.70 m wall span ──────────►
  ◄────────────── 4.30 m roof width ────────────────►
```

## 3. Roof Cross-Section (A–A)
```text
                        ▲ +3.00 m FFL (+3.30 m World)
                       / \
                      /───\  ← Flat internal collar ceiling (+2.18 m FFL / +2.48 m World)
                     /     \
                    / │   │ \   +1.80 m FFL door/window crown (+2.10 m World)
                   /──┤   ├──\
  +1.00 m FFL ────┴─┐ │   │ ┌─┴── +1.00 m FFL (+1.30 m World)
                    │ │   │ │
   0.00 m Ground ───┴─┴───┴─┴───
  ◄0.30►◄─0.60 wall─►│2.10│◄─0.60 wall─►◄0.30►
  ◄─────── 0.90 m roof projection each side ────────►
```

## 4. Floor Plan
```text
              │ │   │ │   │ │    ← 3 curved queue barriers (flat ground 0.00 m)
   - - - - - -┼─┼───┼─┼───┼─┼- - ← 0.90 m roof overhang (4.30 m wide)
   ┌───┐ ┌────┴─┴───┴─┴───┴─┴────┐ ┌───┐
   │   │ │      2.10 m room      │ │   │
   │0.6│ │    (4.41 m² inner)    │ │0.6│  ← 0.60 m side wall projections
   │   │ │                       │ │   │     (0.20 m walls, outer at X = ±1.85 m)
   └───┘ └─────────[door]────────┘ └───┘
                   │███│         ← 2 staff entrance steps (0.15 m riser each)
   - - - - - - - - - - - - - - -
   ◄0.30►◄─────── 3.70 m ───────►◄0.30►
   ◄────────── 4.30 m roof ───────────►
```
