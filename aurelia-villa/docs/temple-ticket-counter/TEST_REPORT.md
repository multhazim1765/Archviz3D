# Test Report — Temple Ticket Counter (`VMK-ARCH-002`) & Multi-Project Platform

## 1. Automated Browser E2E Tests (`npx playwright test tests/e2e/templeTicketCounter.spec.ts`)
- **Result**: **1 / 1 Passed** (28.8s, Chromium Headless Shell with ANGLE/SwiftShader WebGL, 0 console/page errors)
- **Verified Criteria**:
  - Project Gallery (`/`) displays both **The Aurelia Villa (`VMK-VILLA-001`)** and **Temple Ticket Counter (`VMK-ARCH-002`)** with thumbnails, categories, descriptions, **Explore 3D Project**, and **Contact VMAKITEC** — **PASS**
  - Temple Ticket Counter (`/projects/temple-ticket-counter`) loads WebGL `<canvas>` cleanly — **PASS**
  - Exterior camera presets (`front`, `back`, `left`, `right`, `home`) — **PASS**
  - Steep pitched gable roof with instanced terracotta tiles (`#B85B37`) and ridge caps — **PASS**
  - Twin arched ticket service windows with teak frames, transaction glass cutout & dark granite ledges — **PASS**
  - Three concentric curved passenger queue division barriers (`THREE.TubeGeometry` + vertical posts, flat ground `Y = 0.00 m`) matching the 3 blue curved lines in `image.webp` — **PASS**
  - Projecting exterior window ledges completely removed; flush teak arched window frames & preserved internal service counter — **PASS**
  - Synced minimap with 3 curved blue queue divider paths and live walkthrough player marker — **PASS**
  - Rear staff entrance doorway (ajar inward) + entrance platform — **PASS**
  - Dollhouse mode with horizontal clipping (`1.45 m`) & roof hiding — **PASS**
  - Orthographic Plan mode showing room, counter, chairs, curved steps & staff platform — **PASS**
  - Walkthrough mode (`Walk` / `Exit walk`) — **PASS**
  - Guided Cinematic Tour (`Tour` / `Exit tour`) — **PASS**
  - Mobile responsive layout (`390 × 844`) — **PASS**
  - Regression: Existing **The Aurelia Villa (`/projects/aurelia-villa`)** loads cleanly — **PASS**

## 2. TypeScript Check & Unit Tests
- `npx tsc -b`: **PASS** (0 errors)
- `tests/unit/ticketCounter.test.ts`: Authored covering `PROJECT_REGISTRY`, curved step elevation (`0.0 m → 0.1 m → 0.2 m → 0.3 m`), wall collision, and open staff doorway entry. (Note: local `vitest` / `vite build` execution is blocked by Windows Application Control policy on `@rollup/rollup-win32-x64-msvc.node`; production Vite build is executed remotely on Vercel.)

## 3. Known Limitations
- DWG binary decoding (`AC1032`) is unavailable in this environment; vertical heights, wall thickness (`150 mm`), and step radii are provisional parameters pending DXF export.
- Note Section 22: *"Do not overwrite the current production application until the updated build passes regression testing and the deployment is authorized."* — Ready for your authorization to run `npx vercel --prod` to publish to **https://archviz.vmakitec.tech**.
