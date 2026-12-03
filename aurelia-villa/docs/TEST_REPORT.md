# Test Report — VMAKITEC ArchViz 3D (The Aurelia Villa)

## 1. Test Environment
- **OS**: Windows
- **Node.js**: v24.16.0 / npm 11.13.0
- **Unit Test Runner**: Vitest v2.1.9
- **Browser E2E Runner**: Playwright v1.49.0 (Chromium Headless Shell 159.0.8154.6 with ANGLE/SwiftShader WebGL)

## 2. Automated Unit Tests (`npm test`) — 10 / 10 Passed
- `tests/unit/villaConfig.test.ts` (5 tests):
  - Unit conversion utilities (`feetToMeters`, `metersToFeet`, `inchesToFeet`, `sqFeetToSqMeters`, `formatFeetInches`) — **PASS**
  - Zod + structural containment validation (`validateHouseConfig`) — **PASS**
  - Authoritative site (`50×70 ft`, `40×45 ft`) & level elevations (`1.5, 13.0, 23.5 ft`) — **PASS**
  - Net finished room area <= gross zoning for all 28 rooms/zones — **PASS**
  - Dog-legged stair riser counts (`20` risers GF→FF `11.5 ft`, `18` risers FF→Roof `10.5 ft`) — **PASS**
- `tests/unit/collisionAndGeometry.test.ts` (5 tests):
  - Physical wall opening & slab cutout generation — **PASS**
  - Walking through Entrance Foyer → Living Room archway — **PASS**
  - Blocking movement through solid exterior walls — **PASS**
  - Stair flight elevation interpolation & First-Floor Open-to-Below Void protection — **PASS**
  - Roof Terrace walkable elevation (`23.5 ft`) — **PASS**

## 3. Automated Browser E2E Tests (`npx playwright test`) — 1 / 1 Passed (42.8s)
- Document title (`tiiny host`) & top banners (`made with tiiny host`, `See the prompt`) — **PASS**
- WebGL `<canvas>` rendering with zero console/page errors — **PASS**
- Exterior camera presets (`Front`, `Left`, `Back`, `Right`, `Home`) — **PASS**
- Dollhouse mode + `Wall section cut height` slider + Floor switching (`Ground`, `First`) — **PASS**
- Plan mode across all 3 levels (`Ground`, `First`, `Roof`) — **PASS**
- Sunlight time-of-day slider — **PASS**
- Room selection (`Double-Height Living`) + `Walk inside` + `Exit Walkthrough` — **PASS**
- Labels & Furniture visibility toggles — **PASS**
- PNG Screenshot export (`aurelia-villa-*.png` download verified) — **PASS**
- `See the prompt` dialog open, readonly textarea, Copy prompt, Close, and focus restoration — **PASS**
- Mobile responsive layout (`390×844` bottom sheet) — **PASS**

## 4. Known Limitations
- Headless Playwright ran with SwiftShader software WebGL; hardware GPU frame rates vary by user device.
- Tiiny Host live URL verification is pending user sign-in/upload (no Tiiny Host API token or authenticated browser session is present in this environment).
