# Architectural Specification — The Aurelia Villa (VMK-VILLA-001)

## 1. Site & Massing
- **Plot**: `50 ft` (X: `-5` to `45`) × `70 ft` (Z: `-15` to `55`) = `3,500 sq ft`
- **Building Footprint**: `40 ft` (X: `0` to `40`) × `45 ft` (Z: `0` to `45`) = `1,800 sq ft`
- **Setbacks**: Front (East, `Z < 0`) `15 ft`; Rear (West, `Z > 45`) `10 ft`; Left (South, `X < 0`) `5 ft`; Right (North, `X > 40`) `5 ft`
- **Wall Thicknesses**: Exterior `0.75 ft` (9"), Interior `0.375 ft` (4.5")
- **Slab Thickness**: `0.5 ft` (6")

## 2. Vertical Levels (Feet from Site Ground `Y = 0`)
- Site Ground: `0.0 ft`
- Ground Finished Floor (FFL): `+1.5 ft`
- Ground Ceiling: `+12.5 ft` (Clear height: `11.0 ft`)
- First Finished Floor (FFL): `+13.0 ft`
- First Ceiling: `+23.0 ft` (Clear height: `10.0 ft`)
- Roof Finished Surface: `+23.5 ft`
- Parapet Top: `+27.0 ft` (Parapet height: `3.5 ft`)
- Stair Headroom Enclosure Top: `+32.0 ft`

## 3. Room Zoning & Vertical Alignment
### Ground Floor (`Y = 1.5 ft`)
- `gf-living`: Double-Height Living `[0, 0, 15, 18]`
- `gf-foyer`: Entrance Foyer `[15, 0, 10, 12]`
- `gf-formal-lounge`: Formal Lounge `[25, 0, 15, 18]`
- `gf-family-lounge`: Family Lounge `[0, 18, 15, 12]`
- `gf-stair`: Stair & Circulation `[15, 12, 10, 18]`
- `gf-dining`: Dining `[25, 18, 15, 12]`
- `gf-guest-bed`: Guest Bedroom `[0, 30, 15, 15]`
- `gf-utility`: Utility `[15, 30, 10, 7]`
- `gf-guest-bath`: Guest Bathroom `[15, 37, 10, 8]`
- `gf-kitchen`: Kitchen `[25, 30, 15, 15]`

### First Floor (`Y = 13.0 ft`)
- `ff-void`: Open-to-Below Void `[0, 0, 15, 18]` (slab cutout above `gf-living`)
- `ff-balcony`: Front Balcony `[15, 0, 25, 6]`
- `ff-passage`: Upper Passage `[15, 6, 10, 6]`
- `ff-master-bed`: Master Bedroom `[25, 6, 15, 12]`
- `ff-stair`: Stair & Landing `[15, 12, 10, 18]`
- `ff-family-lounge`: Upper Family Lounge `[0, 18, 15, 12]`
- `ff-dressing`: Walk-in Dressing `[25, 18, 15, 6]`
- `ff-master-bath`: Master Bathroom `[25, 24, 15, 6]`
- `ff-bed-3`: Bedroom 3 `[0, 30, 15, 15]`
- `ff-rear-passage`: Rear Passage `[15, 30, 10, 7]`
- `ff-common-bath`: Common Bathroom `[15, 37, 10, 8]`
- `ff-bed-4`: Bedroom 4 `[25, 30, 15, 15]`

### Roof Terrace (`Y = 23.5 ft`)
- `rf-open-terrace`: Open Terrace `[0, 0, 15, 18]`
- `rf-pergola`: Pergola Lounge `[25, 0, 15, 15]`
- `rf-stair-enclosure`: Stair Enclosure `[15, 12, 10, 18]`
- `rf-garden`: Rooftop Garden `[0, 30, 15, 12]`
- `rf-service`: Water Tank & Service Zone `[15, 37, 10, 8]`
- `rf-solar`: Solar Zone `[25, 35, 15, 10]`

## 4. Dog-Legged Staircase (`X=15..25, Z=12..30`)
- Flight width: `3.75 ft`, Tread depth: `0.9 ft`, Landing depth: `4.0 ft`, Guardrail height: `3.5 ft`
- Ground → First Floor: `11.5 ft` rise, `20` risers (`0.575 ft` each), 2 flights of 10 risers with mid-landing at `Y = 7.25 ft`
- First Floor → Roof: `10.5 ft` rise, `18` risers (`0.5833 ft` each), 2 flights of 9 risers with mid-landing at `Y = 18.25 ft`
