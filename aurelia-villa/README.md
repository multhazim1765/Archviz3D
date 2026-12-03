# VMAKITEC ArchViz 3D — The Aurelia Villa (`VMK-VILLA-001`)

Interactive 3D architectural visualization web application for **The Aurelia Villa**, a 4BHK modern luxury duplex on a 50×70 ft east-facing plot (`40×45 ft` building footprint, Ground + First + Walkable Roof Terrace).

## Installation & Development
```bash
npm install
npm run dev
```

## Production Build & Packaging
```bash
npm run build
npm run package
```
Generates `aurelia-villa-deployment.zip`, `aurelia-villa-editable-source.zip`, and `aurelia-villa-template.zip`.

## Testing
```bash
npm test        # Vitest unit tests
npm run test:e2e # Playwright browser E2E tests
```

## Controls
- **1 / 2 / 3 / 4**: Exterior / Dollhouse / Plan / Walkthrough modes
- **PageUp / PageDown**: Switch floor level (Ground, First, Roof)
- **L / F / R / H**: Toggle Labels, Furniture, Auto-Rotate, Home Camera
- **WASD / Arrow Keys + Shift**: First-person movement & sprint in Walkthrough
- **Mouse / Touch Drag**: Orbit or look around
- **Escape**: Exit Walkthrough or close open dialog

## Supported Devices
Desktop and mobile web browsers with WebGL2/WebGL support.
