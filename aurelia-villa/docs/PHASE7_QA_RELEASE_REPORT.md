# Phase 7 — End-to-End QA & Release Readiness Report
**Project**: VMAKITEC ArchViz AI Studio (`archviz.vmakitec.tech`)  
**Branch**: `feat/cad-intelligence-engine` *(branched from `main` @ `ead89f0`; production NOT deployed yet)*  
**Date**: 2026-12-29

---

## 1. Localhost Preview URLs
- **Phase 5 & 6 Walkthrough, 9-View Editor & Export Center** (defaults to verified OG `ticket-sloped-gable`, `3.39 m` GL ridge): `http://localhost:5173/parametric-editor`
- **Phase 4 Parametric 3D Engine & Quality Gate** (switchable presets incl. irregular L-shaped curved pavilion): `http://localhost:5173/parametric-3d`
- **Phase 2 & 3 Interactive 2D CAD Viewer & AI Reconciliation**: `http://localhost:5173/cad-viewer`
- **Existing Preserved Apps**: `http://localhost:5173/` (Gallery), `/projects/aurelia-villa`, `/solaris`, `/login`, `/dashboard`
- **CAD & AI Engine API / Swagger**: `http://localhost:8010/health` · `http://localhost:8010/docs`
- **Auth / RBAC API**: `http://localhost:3001/api/health`

## 2. Automated Test Results (All Green)
| Suite | Command | Result |
|---|---|---|
| **Commercial License Gate** | `cad-engine\.venv\Scripts\python.exe -m app.license_check` | **PASS** (0 banned packages/imports) |
| **Python Backend (Phases 1–6)** | `cad-engine\.venv\Scripts\python.exe -m pytest -v` | **PASS (`46/46 passed`)** |
| **Frontend Unit Tests** | `npx vitest run tests/unit/cadRegionGeometry.test.ts tests/unit/phase5Editor.test.ts tests/unit/phase6WorkspaceRbac.test.ts` | **PASS (`9/9 passed`)** |
| **TypeScript Compile** | `npx tsc -b` | **PASS (`exit 0`)** |
| **Playwright E2E (Sequential)** | `npx playwright test --workers=1 tests/e2e/cadViewer.spec.ts tests/e2e/parametric3d.spec.ts tests/e2e/phase5Editor.spec.ts tests/e2e/phase6Exports.spec.ts` | **PASS (`4/4 passed`)** |

## 3. OG Reference Verification (Handwritten Drawing + `temple-ticket-counter.stl`)
- **Uploaded `.stl`**: `9,280` triangles, `464,084` bytes → `X: [-2.245, +1.850]`, `Y: [0.000, 3.390]`, `Z: [-5.135, +2.150]`.
- **Verified `ticket-sloped-gable` default**: `2.10 × 2.10 m` internal, `0.20 m` walls, `0.60 m` left & right projections (`3.70 m` span), `0.90 m` front & rear overhangs (`4.30 m` length), `1.00 m FFL` eave → `3.00 m FFL` ridge + `0.09 m` concrete slab = **`3.390 m` GL**, **no outer corner pillars**, flush dark teak arched window frames (`1.80 m`), `2 × 0.15 m` staff steps, 3 curved queue barriers.
- **Unrelated drawing proof**: `irregular-curved-pavilion` (L-shaped `22.50 m²` footprint + curved wall + flat slab, `6.80 × 5.80 m`, `diff = 0.00 mm`, `PASS`) + `aurelia-villa-drawings.dxf` round-trip equality.

## 4. Commercial License Audit
- **Core Python deps (`cad-engine/requirements.txt`)**: `fastapi` (MIT), `uvicorn` (BSD-3), `pydantic` (MIT), `python-multipart` (Apache-2.0), `ezdxf` (MIT), `shapely` (BSD-3), `pdfplumber` (MIT), `pypdfium2` (Apache-2.0/BSD-3), `pillow` (MIT-CMU).
- **Hard-blocked by CI gate (`license_check.py`)**: `text2cad` (`CC BY-NC-SA 4.0`), `pymupdf`/`fitz` (`AGPL-3.0`), `cubicasa5k` (`CC BY-NC 4.0`), `floorplantoblender3d` (`GPL-3.0`).
- **Held pending legal sign-off**: `CADTransformer` (FloorPlanCAD `CC BY-NC 4.0`), `Yytsi/floorplan-to-3d-walls` (CubiCasa5K `CC BY-NC 4.0`).

## 5. Setup, Environment & Remaining Optional Items
- **Required frontend/auth env** (`.env.local`, never committed): `BETTER_AUTH_URL`, `BETTER_AUTH_SECRET`, `DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASSWORD`, `DB_NAME=vmakitec_archviz`, `DB_SSL=true`, `RESEND_API_KEY`, `RESEND_FROM_EMAIL`, `ADMIN_EMAIL`.
- **Database migration** (additive Phase 6 tables `studio_workspaces`, `studio_versions`, `studio_export_history`): `npm run db:migrate`.
- **Optional CAD/AI/BIM workers**:
  - **Binary DWG (`AC1032`)**: Start Docker Desktop and build `cad-engine/Dockerfile.libredwg-worker` (isolated GPL-3.0 CLI), or export ASCII `.dxf` from AutoCAD.
  - **PaddleOCR (Apache-2.0)**: Use a separate Python worker venv (`paddleocr 3.8.0` requires `numpy<2.4`, whereas `cad-engine/.venv` uses `numpy 2.6.0`).
  - **Qwen3-VL-4B (Apache-2.0)**: Set `QWEN3_VL_ENDPOINT` (external endpoints blocked with HTTP `403` unless `allow_external_ai=true`).
  - **IfcOpenShell / CadQuery / Blender / FreeCAD**: Optional Python 3.11/3.12 Docker workers for native `.ifc`, `.step`, `.blend`, `.fcstd`.
  - **Cloudflare R2**: Adapter placeholder ready (`STORAGE_BACKEND=r2`); local-private disk active until R2 credentials are provided.

## 6. Release Gate
- **Do NOT merge to `main` or deploy to `https://archviz.vmakitec.tech`** until explicitly approved by the project owner.
