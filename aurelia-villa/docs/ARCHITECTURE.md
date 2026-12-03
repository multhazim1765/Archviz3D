# System Architecture — VMAKITEC ArchViz 3D

## 1. Technology Stack
- **UI & Framework**: React 18, TypeScript 5.6, Vite 5.4, Tailwind CSS, Lucide React
- **3D Rendering**: Three.js, React Three Fiber (`@react-three/fiber`), `@react-three/drei`
- **State & Validation**: Zustand, Zod
- **Testing**: Vitest (unit), Playwright (browser E2E)

## 2. Geometry & Material Pipeline
1. **Configuration (`src/config/aureliaConfig.ts` & `public/projects/aurelia-villa/house-config.json`)**: Single source of truth in feet (`1 unit = 1 ft`), validated with `validateHouseConfig` (Zod + opening/wall containment + room spawn checks) and stamped with an FNV-1a checksum.
2. **Material Library (`src/engine/materials/materialLibrary.ts`)**: Generates tileable procedural `CanvasTexture` maps (plaster, teak, oak, marble, stone, ceramic tile, grass, pavers, asphalt, fabric, solar) with shared `MeshStandardMaterial` instances and a unified `THREE.Plane` clipping plane for Dollhouse & Plan modes.
3. **Procedural Builders (`src/engine/geometry/`)**:
   - `wallBuilder.ts`: Splits walls around door/window/archway openings without CSG and constructs frames, mullions, glass panes, and ajar door leaves.
   - `slabBuilder.ts`: Extrudes polygonal slabs with true physical cutouts for the Double-Height Living Void and Stairwells.
   - `stairBuilder.ts`: Generates dog-legged risers, oak treads, mid-landings, and glass/teak balustrades.
   - `facadeBuilder.ts`: Builds the wrap-around white plaster frame, teak vertical slats, charcoal piers, glass railings, rooftop pergola, and exterior sconces.
   - `landscapeBuilder.ts`: Builds the 50×70 ft plot, boundary walls, gates, driveway, 2-car parallel parking, gardens, trees, and East road.
4. **Furniture (`src/engine/furniture/furnitureBuilder.ts`)**: Procedural 3D models for 30+ interior, bathroom, kitchen, lighting, and rooftop items.

## 3. Camera & Navigation
- **Perspective & Orthographic Rig (`src/viewer/CameraRig.tsx`)**: Smooth exponential damping transitions between presets (`home`, `front`, `left`, `back`, `right`, `top`), room focus, and true top-down orthographic Plan mode.
- **Walkthrough & Collision (`src/engine/collision/collisionEngine.ts`, `src/viewer/WalkthroughController.tsx`)**: Axis-separated sliding against wall segments (split at doors/archways), furniture AABBs, guardrails, and void edges, paired with continuous stair elevation interpolation from Ground (`+1.5 ft`) → First (`+13.0 ft`) → Roof (`+23.5 ft`).
