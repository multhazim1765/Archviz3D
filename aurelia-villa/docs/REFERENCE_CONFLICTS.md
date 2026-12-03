# Reference Conflicts & Resolutions — The Aurelia Villa

Per Section 04 (Single Source of Truth), conflicts between the conceptual AI-generated reference images and the Master Villa Configuration are resolved using the priority hierarchy:
1. Master architectural parameters in prompt
2. Validated `house-config.json`
3. Reconciled dimensioned floor layouts
4. Architectural section and elevations
5. Exterior appearance & derived material references

| ID | Conflict Area | Reference Image(s) | Master Spec / Authoritative Value | Resolution |
|---|---|---|---|---|
| C-01 | **Orientation / Cardinal Facing** | REF 01–02 show North up, Front = South. REF 05 says Front (South), Rear (North), Left (West), Right (East). | Section 05 & 06: Main road faces **East** (`Z = 0`), Rear is **West** (`Z = 45`), `X` runs South (`0`) to North (`40`). | Adopt Master Spec coordinate system (`X: 0..40` South-to-North, `Z: 0..45` East-to-West, Front = East at `Z=0`). |
| C-02 | **Front & Rear Setbacks** | REF 01 shows Front 5'-0", Rear 20'-0". REF 02 shows Front 10'-0", Rear 15'-0". | Section 05 & REF 03: Front setback **15'-0"**, Rear setback **10'-0"**, Side setbacks **5'-0"**. | Use Front 15' (`Z = -15..0`), Rear 10' (`Z = 45..55`), Left 5' (`X = -5..0`), Right 5' (`X = 40..45`). |
| C-03 | **Double-Height Living Side** | REF 01 places Living on right; REF 04 places Double-height glass on right. | Section 07, 08 & REF 05 place Double-height living / Open-to-below at `[0, 0, 15, 18]` (Left/Front). | Place Double-height living & Open-to-below void at `X=0..15, Z=0..18` to align with REF 05 and Master Spec. |
| C-04 | **Ground Floor Room Program** | REF 01 has Study/Office, Store, Powder Toilet, single Living. | Section 07 specifies 4BHK layout with Double-height living, Formal lounge, Entrance foyer, Family lounge, Dining, Guest bedroom, Utility, Guest bath, Kitchen, and central Staircase. | Use Section 07 room zoning so all interior walls align vertically with Section 08 First Floor. |
| C-05 | **Staircase Position & Risers** | REF 01–02 place stair on left; REF 06 shows 24 risers @ 6.5". | Section 07–10: Central dog-legged stair in `[15, 12, 10, 18]` bay. G→FF: 11.5' rise, 20 risers (`0.575'`); FF→Roof: 10.5' rise, 18 risers (`0.5833'`). | Use central `[15, 12, 10, 18]` bay with 20 risers (G→FF) and 18 risers (FF→Roof), width `3.75'`, tread `0.9'`, landing `4.0'`. |
| C-06 | **Vertical Level Elevations** | REF 04 shows 0' / +12' / +24' / +27'. REF 05–06 show -1.5' / 0' / +13' / +26' / +29.5'. | Section 05: Site ground `0'`, Ground FFL `+1.5'`, Ground ceiling `+12.5'`, First FFL `+13.0'`, First ceiling `+23.0'`, Roof `+23.5'`, Parapet `+27.0'`, Stair headroom `~+32.0'`. | Use Section 05 exact vertical elevations in feet. |
| C-07 | **Car Parking Fit in 15' Front Setback** | REF 01 shows perpendicular 18'×16' car porch. | Section 05 & 12: Front setback is `15'` (`Z = -15..0`), which is tight for perpendicular parking of full-size sedans (~15–16' long) without blocking footpath/gate. | Place 2-car parallel/angled parking bay in the right front driveway (`X = 24..43, Z = -13..-2`) with clear pedestrian walkway (`X = 15..23`) to the front porch, ensuring zero overlap with walls or road. |
| C-08 | **First Floor Balcony Alignment** | REF 02 shows 28'×6' balcony spanning both void and master bedroom. | Section 08: Front balcony `[15, 0, 25, 6]` spans `X=15..40, Z=0..6` (over Entrance Foyer and Formal Lounge, in front of Upper Passage and Master Bedroom). | Place Front Balcony at `[15, 0, 25, 6]` with accessible sliding door from Upper Passage/Master Bedroom and glass balustrade. |
