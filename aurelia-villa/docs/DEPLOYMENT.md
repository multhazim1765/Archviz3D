# Deployment Guide — VMAKITEC ArchViz 3D (The Aurelia Villa)

## 1. Build & Package
Run:
```bash
npm run build
npm run package
```
This produces:
- `aurelia-villa-deployment.zip`: Self-contained static bundle (`index.html` at root, relative `./assets/*`, `projects/aurelia-villa/house-config.json`, `prompt.txt`, `THIRD-PARTY-NOTICES.txt`).
- `aurelia-villa-editable-source.zip`: Complete TypeScript/React/Three.js source repository.
- `aurelia-villa-template.zip`: Reusable architectural visualization engine & schema package.

## 2. Manual Upload to Tiiny Host
1. Download `aurelia-villa-deployment.zip` (do not extract it).
2. Open https://tiiny.host.
3. Drag `aurelia-villa-deployment.zip` into the upload area.
4. Choose a website link name (e.g., `aurelia-villa-archviz`).
5. Complete sign-in or email verification if prompted.
6. Click **Publish**.
7. Open the resulting URL and verify Desktop & Mobile 3D rendering, View Modes, Walkthrough, and `See the prompt`.
