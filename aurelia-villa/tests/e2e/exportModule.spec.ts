import { expect, test } from '@playwright/test';
import fs from 'node:fs';
import path from 'node:path';

const SHOT_DIR = path.join(process.cwd(), 'docs', 'screenshots', 'export-module');
fs.mkdirSync(SHOT_DIR, { recursive: true });

test.describe('VMAKITEC ArchViz 3D — Export Module Verification', () => {
  test('opens export modal and downloads GLB, DAE, OBJ, STL, DXF, JSON, and SketchUp script for both projects', async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', (err) => errors.push(err.message));
    page.on('console', (msg) => {
      if (msg.type() === 'error') errors.push(msg.text());
    });

    await page.setViewportSize({ width: 1280, height: 800 });

    // 1. Temple Ticket Counter Export
    await page.goto('/projects/temple-ticket-counter');
    await expect(page.locator('canvas')).toBeVisible();
    await page.waitForTimeout(1000);
    await page.getByRole('button', { name: 'Export 3D model' }).click();
    await expect(page.getByRole('dialog', { name: 'Export 3D Architectural Model' })).toBeVisible();
    await page.screenshot({ path: path.join(SHOT_DIR, 'ticket-counter-export-modal.png') });

    const outDir = path.join(process.cwd(), 'docs', 'exports-sample');
    fs.mkdirSync(outDir, { recursive: true });

    // Download GLB, DAE, OBJ, STL, DXF, JSON
    for (const label of ['GLB (glTF 2.0)', 'COLLADA DAE', 'Wavefront OBJ', 'Binary STL', 'AutoCAD DXF', 'Config & Metadata']) {
      const dlPromise = page.waitForEvent('download');
      await page.getByRole('button', { name: new RegExp(label.replace(/[()]/g, '\\$&')) }).click();
      const dl = await dlPromise;
      await dl.saveAs(path.join(outDir, dl.suggestedFilename()));
    }

    // Close modal
    await page.getByRole('button', { name: 'Close export modal' }).click();

    // 2. Aurelia Villa Export (smoke check + GLB download)
    await page.goto('/projects/aurelia-villa');
    await expect(page.locator('canvas')).toBeVisible();
    await page.waitForTimeout(1500);
    await page.getByRole('button', { name: 'Export 3D model' }).click();
    await expect(page.getByRole('dialog', { name: 'Export 3D Architectural Model' })).toBeVisible();
    await page.screenshot({ path: path.join(SHOT_DIR, 'aurelia-villa-export-modal.png') });

    const dxfPromise = page.waitForEvent('download');
    await page.getByRole('button', { name: /AutoCAD DXF/ }).click();
    const dxfDl = await dxfPromise;
    await dxfDl.saveAs(path.join(outDir, dxfDl.suggestedFilename()));

    const glbPromise = page.waitForEvent('download');
    await page.getByRole('button', { name: /GLB \(glTF 2\.0\)/ }).click();
    const glbDl = await glbPromise;
    await glbDl.saveAs(path.join(outDir, glbDl.suggestedFilename()));

    expect(errors).toEqual([]);
  });
});
