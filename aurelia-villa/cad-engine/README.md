# VMAKITEC ArchViz CAD Intelligence Engine (Phase 1)

Real, unit-preserving CAD/BIM/vector/raster ingestion service built strictly with commercial-safe libraries. **Zero generic building template fallbacks.**

## Supported Formats
| Format | Importer | License | Notes |
|---|---|---|---|
| `.dxf` | `ezdxf` + `Shapely` | MIT / BSD-3-Clause | Extracts model space, layouts, `$INSUNITS`, layers, nested `INSERT` block transforms, `LINE`, `LWPOLYLINE`, `POLYLINE`, `ARC`, `CIRCLE`, `ELLIPSE`, `SPLINE`, `HATCH`, `TEXT`, `MTEXT`, `DIMENSION`, `SOLID`, `3DFACE`, `POINT`, bounds, exact handles. |
| `.dwg` | `DWGConverterAdapter` → `ezdxf` | LibreDWG (`GPL-3.0`, isolated CLI/Docker) or user-installed ODA (`Proprietary`, never bundled) | Inspects `AC1015`–`AC1032` signature. Returns explicit HTTP 422 if no converter is installed — never substitutes a template. |
| `.ifc` | `IfcOpenShell` (optional) | LGPL-3.0-or-later core only | Preserves `GlobalId` & IFC units. Excludes GPL-3.0 Bonsai/Blender add-on. |
| `.pdf` | `pdfplumber` + `pypdfium2` | MIT / Apache-2.0 / BSD-3-Clause | Replaces AGPL-3.0 `pymupdf`/`fitz`. Requires explicit scale confirmation. |
| `.svg` | Python stdlib XML + path parser | PSF | Preserves transforms & IDs; strips `<script>`/`<foreignObject>`. |
| `.png`/`.jpg` | `Pillow` | MIT-CMU | Extracts dimensions/DPI only; requires explicit scale calibration. |

## License Compliance Gate
Run before every PR/phase:
```powershell
cad-engine\.venv\Scripts\python.exe -m app.license_check
```
Hard-blocks: `text2cad` (`CC BY-NC-SA 4.0`), `pymupdf`/`fitz` (`AGPL-3.0`), `cubicasa5k` (`CC BY-NC 4.0`), `floorplantoblender3d` (`GPL-3.0`).

## Local Setup & Tests
```powershell
python -m venv cad-engine\.venv
cad-engine\.venv\Scripts\python.exe -m pip install -r cad-engine\requirements.txt
cd cad-engine
.\.venv\Scripts\python.exe -m pytest -v
.\.venv\Scripts\python.exe -m uvicorn app.main:app --host localhost --port 8010
```

## Optional LibreDWG Docker Worker (GPL-3.0 Isolated)
When Docker Desktop is running:
```powershell
docker build -f cad-engine/Dockerfile.libredwg-worker -t vmakitec/libredwg-worker .
```
