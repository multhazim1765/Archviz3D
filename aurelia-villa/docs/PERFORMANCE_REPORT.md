# Performance Report — VMAKITEC ArchViz 3D (The Aurelia Villa)

## 1. Production Bundle Sizes (`npm run build`)
- `dist/index.html`: `0.90 kB` (gzip `0.49 kB`)
- `dist/assets/index-*.css`: `20.16 kB` (gzip `4.39 kB`)
- `dist/assets/ui-*.js`: `72.58 kB` (gzip `17.95 kB`)
- `dist/assets/index-*.js`: `106.39 kB` (gzip `28.33 kB`)
- `dist/assets/r3f-*.js`: `291.62 kB` (gzip `93.44 kB`)
- `dist/assets/three-*.js`: `687.61 kB` (gzip `177.25 kB`)
- **Total Deployment ZIP (`aurelia-villa-deployment.zip`)**: `324.1 KB`
- **Total Editable Source ZIP (`aurelia-villa-editable-source.zip`)**: `125.1 KB`
- **Total Reusable Template ZIP (`aurelia-villa-template.zip`)**: `51.6 KB`

## 2. Measured WebGL Render Stats (Observed in Chromium Playwright E2E)
- **Dollhouse Mode (Ground Floor)**: `928` draw calls, `17,212` triangles
- **Plan Mode (First Floor)**: `427` draw calls, `7,408` triangles

## 3. Applied Optimizations
- Shared `MeshStandardMaterial` instances and cached `256×256` procedural `CanvasTexture` maps via `MaterialLibrary` (zero remote texture fetches at runtime).
- CSG-free wall segment splitting around openings (`wallBuilder.ts`) keeping triangle counts low (`< 20k` triangles per floor).
- Clamped device pixel ratio `dpr={[1, 2]}` and `2048×2048` directional shadow map.
- Proper GPU resource disposal (`materials.dispose()`) on unmount.
