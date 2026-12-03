# Graphics Audit — VMAKITEC ArchViz 3D (The Aurelia Villa)

## 1. Benchmark Comparison (`reference/home-main` vs Current Aurelia Villa)

| Asset Category | Current Quality (Baseline) | Target / Reference Benchmark | Required Upgrade | Status |
|---|---|---|---|---|
| **Vehicles (2 Cars)** | 2 box-based chassis + cabin + cylinder wheels | Sculpted `THREE.Shape` side profile with wheel arches, beveled bonnet/roof, window pillar cutouts, tinted glasshouse, `LatheGeometry` tyres, 6-spoke alloy rims, LED headlamps, grille, side mirrors, door handles, roof rails, number plates | Build `VehicleBuilder` (`SUVBuilder` & `SedanBuilder`) with Graphite-Grey SUV & Pearl-White Compact Sedan/SUV fitting `15 ft` driveway | Completed |
| **Sofas & Armchairs** | Rectangular `BoxGeometry` blocks | `RoundedBoxGeometry` frame, rounded armrests, individual seat & back cushions, angled mustard/slate throw pillows, tapered cylindrical legs | Build `SofaBuilder` (3-seater, 2-seater, L-sectional, armchair) | Completed |
| **Coffee & Dining Tables** | Plain boxes | Beveled `RoundedBoxGeometry` wood/marble tabletop, inset glass or stone top, framed legs, lower shelf, ceramic/book centerpieces, plates | Build `TableBuilder` & `DiningTableBuilder` | Completed |
| **Dining & Office Chairs** | 2 boxes + 4 sticks | Rounded seat cushion, curved/upholstered backrest, tapered legs, wheeled 5-star office chair with armrests | Build `ChairBuilder` | Completed |
| **TV Units & Consoles** | Thick box + flat dark box | Slim beveled bezel, dark emissive screen, fluted/paneled wood console with drawer fronts, brass/black handles & legs | Upgrade in `FurnitureBuilder` | Completed |
| **Beds & Bedside Tables** | Flat box mattress & headboard | Rounded mattress, upholstered + wood-framed headboard, curved pillows, folded duvet + overhang, drawer-fronted bedside tables with brass/shade lamps | Build `BedBuilder` | Completed |
| **Wardrobes & Study** | Box with thin divider lines | Paneled doors, metallic handles, toe kick, study desk with monitor/laptop, keyboard, desk lamp | Build `WardrobeBuilder` & Study Desk | Completed |
| **Curtains** | Missing | Sinusoidal wavy `PlaneGeometry` sheer/linen curtains with brass rods & finials on major windows | Add `CurtainBuilder` | Completed |
| **Modular Kitchen** | Simple boxes for counter/stove/fridge | Base/upper cabinets with toe kicks, handles, quartz counter, recessed dual sink + curved chrome faucet, hob with burners & grates, chimney hood, double-door fridge with dispenser, island + bar stools, microwave/oven | Build `KitchenBuilder` | Completed |
| **Bathroom Fixtures** | Box WC, box vanity, plain shower | `RoundedBoxGeometry` curved ceramic WC + cistern + flush button, recessed wash basin + chrome faucet + mirror + drawer vanity, glass shower with chrome showerhead/mixer/drain & towel rack | Build `BathroomBuilder` | Completed |
| **Lighting & Fans** | Simple torus rings & 3-blade box fan | Multi-globe brass/glass chandelier, canopy + downrod + contoured 3-blade ceiling fan (optional rotation), pendant lights | Build `LightingBuilder` | Completed |
| **Landscaping & Plants** | Dodecahedron green spheres | Tapered ceramic pots with soil, layered angled foliage clusters, branching trees with multiple canopy clusters, garden bench | Build `PlantBuilder` & `LandscapeBuilder` upgrade | Completed |
| **Materials & Quality** | Basic `MeshStandardMaterial` | `MeshPhysicalMaterial` (clearcoat automotive paint, glass, ceramic), procedural bump/roughness maps, `LOW`/`MEDIUM`/`HIGH` quality presets | Build `MaterialFactory`, `TextureFactory`, `QualityManager` | Completed |
