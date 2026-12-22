# Architectural Configuration — Temple Ticket Counter (`VMK-ARCH-002`)

## 1. Coordinate System (Metres, `1 unit = 1 m`)
- **X**: Width (left `-1.20 m` to right `+1.20 m`, centered at `X = 0`)
- **Y**: Vertical height (`Y = 0` site ground)
- **Z**: Depth (Service Elevation at `Z = -1.20 m`, Staff Entrance Elevation at `Z = +1.20 m`)

## 2. Provisional Building Dimensions
- **Internal Room**: `2.10 m × 2.10 m` (`4.41 m²`)
- **External Wall Thickness**: `0.15 m` (`150 mm`)
- **External Footprint**: `2.40 m × 2.40 m` (`5.76 m²`)
- **Plinth Height**: `0.30 m` (Site ground `Y = 0.00 m` → Finished floor `Y = 0.30 m`)
- **Side Wall Height**: `1.35 m` above plinth (`Y = 0.30 m` → Eave `Y = 1.65 m`)
- **Roof Ridge Height**: `2.85 m` above plinth (`Y = 0.30 m` → Ridge `Y = 3.15 m`)
- **Roof Overhang**: `0.18 m` (`180 mm`) beyond exterior walls on all sides

## 3. Openings
- **Twin Arched Ticket Windows** (Service Gable Wall, `Z = -1.20 m`):
  - Two symmetrical arched openings at `X = -0.48 m` and `X = +0.48 m`
  - Width: `0.68 m`, Sill height: `0.85 m` above FFL, Springing height: `1.55 m`, Arch crown: `1.89 m`
  - Teak frame sits **flush** with the exterior wall (`depth = 0.15 m`); **no projecting exterior ledges or shelves**
  - Inner arched glass pane with semi-circular transaction pass-through cutout (`R = 0.14 m`)
  - Preserved **internal** staff service counter (`1.94 m × 0.48 m` teak base + `1.98 m × 0.52 m` dark granite worktop inside at `Z = -0.82 m`)
- **Staff Entrance Door** (Rear Gable Wall, `Z = +1.20 m`):
  - Centered at `X = 0.00 m`, Width: `0.85 m`, Height: `1.95 m` above FFL (segmental arch head matching `image.webp`)
  - Ajar inward for unobstructed walkthrough entry, with rectangular staff entrance platform (`1.16 m × 0.65 m`) outside

## 4. Passenger Queue Division Barriers (Flat Ground `Y = 0.00 m`)
- **Corrected per user clarification**: The three blue curved lines on the Service side (`Z < -1.20 m`) represent **passenger queue division barriers**, NOT steps.
- Public queue ground surface is **flat and continuous at `Y = 0.00 m`** (no raised curved concrete platforms).
- Three concentric curved tubular barriers (configurable in `public/projects/temple-ticket-counter/queue-config.json`):
  - **Inner (Left) Barrier**: `X = -0.92 m`, straight from `Z = -1.35 m` to `-2.75 m`, 90° curve (`R = 0.50 m` around `(-1.42, -2.75)`) to `X = -2.20 m`
  - **Center Divider**: `X = 0.00 m`, straight from `Z = -1.35 m` to `-2.75 m`, 90° curve (`R = 1.42 m`) to `X = -2.20 m`
  - **Outer (Right) Barrier**: `X = +0.92 m`, straight from `Z = -1.35 m` to `-2.75 m`, 90° curve (`R = 2.34 m`) to `X = -2.20 m`
- Forms two **`0.92 m` clear walkable queue lanes** directed squarely at the left and right arched ticket windows.
- Provisional railing specs (editable): height `0.92 m`, mid rail `0.48 m`, top rail radius `0.025 m`, mid rail radius `0.018 m`, vertical posts spaced `0.65 m`, brushed steel (`#7C8794`).
