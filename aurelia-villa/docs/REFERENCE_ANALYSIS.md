# Reference Analysis — The Aurelia Villa (VMK-VILLA-001)

## 1. Uploaded Reference Inventory

Six conceptual architectural reference images were provided for **The Aurelia Villa**. References 07–10 (Exterior 3D visualization, Furnished dollhouse, Interior design references, and Material palette) were not uploaded; their appearance is derived from References 04–06 and the Master Villa Configuration material specification.

| Ref # | Filename | Category | Status |
|---|---|---|---|
| REF 01 | `media_1796277413024_a2ba0c43.jpg` | Ground-Floor Architectural Plan | Uploaded |
| REF 02 | `media_1796277425407_3160b38f.jpg` | First-Floor Architectural Plan | Uploaded |
| REF 03 | `media_1796277438705_fe6ec4d5.jpg` | Roof Terrace Plan | Uploaded |
| REF 04 | `media_1796277451438_0f1fb207.jpg` | Front Elevation | Uploaded |
| REF 05 | `media_1796277472606_550ced5c.jpg` | Four-Side Elevation Sheet | Uploaded |
| REF 06 | `media_1796277483950_071b9611.jpg` | Building Cross-Section (Section A-A) | Uploaded |
| REF 07 | — | Exterior 3D Visualization | Missing (derived from REF 04–05) |
| REF 08 | — | Furnished Dollhouse Visualization | Missing (derived from REF 01–02, 06) |
| REF 09 | — | Interior Design References | Missing (derived from REF 06 & palette) |
| REF 10 | — | Material Palette | Missing (derived from REF 04–05 & Master Spec) |

---

## 2. Detailed Image-by-Image Analysis

### REFERENCE 01 — Ground-Floor Architectural Plan (`media_1796277413024_a2ba0c43.jpg`)
- **Relevant Measurements**: Plot 50'-0" (W) × 70'-0" (L) = 3,500 sq ft; Building footprint 40'-0" × 45'-0" = 1,800 sq ft; External wall 9", Internal wall 4.5".
- **Architectural Features**: Entry porch (10'×5'), Foyer (8'×12'), Living (16'×16'), Dining (14'×12'), Kitchen (14'×13'), Guest Bedroom (14'×13') with attached Toilet (6'×9'), Study/Office (12'×12'), Powder Toilet (6'×5'), Store (6'×5'), Dog-legged Staircase (14'×10'), Car Porch (18'×16') for 2 cars, Front & Rear gardens.
- **Visual Design Details**: Black-and-white CAD-style 2D plan with furniture blocks, garden trees, and 12'-0" wide main gate.
- **Conflicts**: Setbacks labeled 5' front / 20' rear (conflicts with Master Spec 15' front / 10' rear). Living room is placed on the right instead of left; Study/Office instead of Formal Lounge & Family Lounge.
- **Final Implementation**: Superseded by Master Spec Section 07 room zoning (`Double-height living` at `[0,0,15,18]`, `Entrance foyer` at `[15,0,10,12]`, `Formal lounge` at `[25,0,15,18]`, `Family lounge` at `[0,18,15,12]`, `Stair` at `[15,12,10,18]`, `Dining` at `[25,18,15,12]`, `Guest bedroom` at `[0,30,15,15]`, `Utility` at `[15,30,10,7]`, `Guest bathroom` at `[15,37,10,8]`, `Kitchen` at `[25,30,15,15]`), while retaining the 2-car parking, front porch, and landscaped gardens.

### REFERENCE 02 — First-Floor Architectural Plan (`media_1796277425407_3160b38f.jpg`)
- **Relevant Measurements**: Building 40'-0" × 45'-0"; Open-to-Below void 16'×15'; Balcony 28'×6'; Master Bedroom 16'×14' + Walk-in 8'×6' + Master Bath 8'×8'; Bedroom 2 & 3 14'×13' each; Family Lounge 16'×12'.
- **Architectural Features**: Double-height void overlooking ground living, 3 bedrooms (completing 4BHK with ground guest bedroom), front balcony with sliding doors (SD1) and planters, dog-legged stair on the left.
- **Visual Design Details**: Colored 2D architectural plan with metric equivalents and door/window schedule (D1, D2, D3, SD1, W1, W2, W3, V1).
- **Conflicts**: Staircase is on the far left instead of central bay `[15,12,10,18]`; room widths slightly differ from Master Spec grid.
- **Final Implementation**: Master Spec Section 08 grid is used so Ground and First floors share exact structural wall lines (`X=15`, `X=25`, `Z=18`, `Z=30`) and central stair bay `[15,12,10,18]`.

### REFERENCE 03 — Roof Terrace Plan (`media_1796277438705_fe6ec4d5.jpg`)
- **Relevant Measurements**: Plot 50'×70', Front setback 15'-0", Rear setback 10'-0", Side setbacks 5'-0". Parapet wall height 3'-6" (1.05 m), RCC slab 6".
- **Architectural Features**: Staircase enclosure (12'×10', headroom 7'-6"), Pergola dining/lounge (16'×12'), Roof garden (16'×12'), Viewing deck (20'×8'), Solar panel zone (15'×10', ~6.0 kW), Service zone (10'×8' for AC/utilities), Open terrace (18'×16').
- **Final Implementation**: Master Spec Section 09 zoning is used with Stair Enclosure at `[15,12,10,18]`, Pergola Lounge at `[25,0,15,15]`, Open Terrace at `[0,0,15,18]`, Rooftop Garden at `[0,30,15,12]`, Solar Zone at `[25,35,15,10]`, and Water Tank & Service Zone at `[15,37,10,8]`, ensuring unobstructed pedestrian circulation from the stair enclosure door.

### REFERENCE 04 — Front Elevation (`media_1796277451438_0f1fb207.jpg`)
- **Architectural Features**: Warm-white plaster rectangular framing, vertical teak wood cladding, textured charcoal architectural panels, double-height Low-E glass facade with black mullions, 12 mm toughened glass balcony railing, recessed wooden main entrance door with illuminated steps, charcoal metal parapet coping, natural grey stone cladding on boundary wall with warm LED wall sconces.
- **Conflicts**: Double-height glass is shown on the right side in REF 04, whereas REF 05 and Master Spec place it on the left (`X=0..15`). Heights show ±0'-0" / +12'-0" / +24'-0".
- **Final Implementation**: Adopt REF 04's exact material language, lighting, mullions, and massing details, mapped onto the Master Spec orientation (double-height glazing at `X=0..15`, entrance at `X=15..25`, balcony at `X=15..40`).

### REFERENCE 05 — Four-Side Elevation Sheet (`media_1796277472606_550ced5c.jpg`)
- **Architectural Features**: Shows Front, Rear, Left, and Right elevations. Consistent wrap-around white plaster bands, charcoal accent blocks, vertical teak slats, black-framed windows, rear balcony/terrace glazing, and rooftop pergola.
- **Final Implementation**: Used to ensure all four sides (`Z=0` Front/East, `Z=45` Rear/West, `X=0` Left/South, `X=40` Right/North) have authentic 3D architectural articulation, windows matching interior rooms, and exterior wall sconces.

### REFERENCE 06 — Building Cross-Section (`media_1796277483950_071b9611.jpg`)
- **Architectural Features**: Shows Double-height living room with suspended ring chandelier, central dog-legged staircase with mid-landing, Dining and Kitchen on ground floor, Master Bedroom on first floor, and Roof Terrace with pergola and 3'-6" parapet.
- **Conflicts**: Shows 13'-0" floor-to-floor for both levels and 24 risers; Master Spec defines Ground FFL +1.5', Ground Ceiling +12.5' (11' clear), First FFL +13.0' (11.5' rise, 20 risers), First Ceiling +23.0' (10' clear), Roof +23.5' (10.5' rise, 18 risers), Parapet +27.0'.
- **Final Implementation**: Master Spec vertical levels and stair riser counts are authoritative.

---

## 3. Reference Project Architecture Analysis (`pspk001/home`)
Based on the architectural pattern of modular procedural Three.js viewers (`config`, `plan`, `geometry`, `materials`, `textures`, `build/*`, `viewer/*`):
- **Separation of Data & Engine**: Architectural dimensions, rooms, walls, openings, stairs, and furniture live in validated JSON/TS configuration, completely decoupled from reusable Three.js builders.
- **Procedural Geometry & Batching**: Walls with physical rectangular openings (CSG-free sub-segment/lintel/sill extrusion), slabs with polygonal cutouts (stairwell & double-height void), shared `MeshStandardMaterial`/`MeshPhysicalMaterial` instances, and procedural Canvas textures for zero external asset dependency.
- **Interactive Modes**: Shared horizontal clipping planes (`renderer.localClippingEnabled = true`) for Dollhouse mode, orthographic top-down camera for Plan mode, orbit controls with smooth damping/tweening for Exterior, and collision-aware first-person controller with stair elevation tracking for Walkthrough.
