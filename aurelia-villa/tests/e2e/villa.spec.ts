import { expect, test } from '@playwright/test';
import fs from 'node:fs';
import path from 'node:path';

const SCREENSHOT_DIR = path.join(process.cwd(), 'docs', 'screenshots', 'after');
fs.mkdirSync(SCREENSHOT_DIR, { recursive: true });

test.describe('VMAKITEC ArchViz 3D — The Aurelia Villa E2E', () => {
  test('loads villa, verifies VMAKITEC branding, view modes, quality presets, prompt dialog, and captures screenshots', async ({
    page,
  }) => {
    const errors: string[] = [];
    page.on('pageerror', (err) => errors.push(err.message));
    page.on('console', (msg) => {
      if (msg.type() === 'error') errors.push(msg.text());
    });

    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto('/');

    // Document title & Top Banners
    await expect(page).toHaveTitle('VMAKITEC ArchViz 3D — The Aurelia Villa');
    await expect(page.getByText(/archviz\.vmakitec\.tech/i)).toBeVisible();
    const promptBtn = page.getByRole('button', { name: 'See the prompt' });
    await expect(promptBtn).toBeVisible();

    // Graphics Quality Preset check
    await page.getByRole('button', { name: 'high', exact: true }).click();
    await page.getByRole('button', { name: 'medium', exact: true }).click();

    // Wait for WebGL canvas to render
    const canvas = page.locator('canvas');
    await expect(canvas).toBeVisible();
    await page.waitForTimeout(1200);
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, 'desktop-ui-exterior.png') });

    // Camera presets
    for (const preset of ['Front', 'Left', 'Back', 'Right']) {
      await page.getByRole('button', { name: preset, exact: true }).click();
      await page.waitForTimeout(600);
      await page.screenshot({ path: path.join(SCREENSHOT_DIR, `exterior-${preset.toLowerCase()}.png`) });
    }
    await page.getByRole('button', { name: 'Home', exact: true }).click();
    await page.waitForTimeout(500);

    // Dollhouse Mode - Ground & First Floor
    await page.getByRole('button', { name: 'Dollhouse' }).click();
    await page.waitForTimeout(700);
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, 'dollhouse-ground.png') });

    // Wall section slider
    const cutSlider = page.getByLabel('Wall section cut height');
    await expect(cutSlider).toBeVisible();
    await cutSlider.fill('6');

    await page.getByRole('button', { name: 'First' }).click();
    await page.waitForTimeout(700);
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, 'dollhouse-first.png') });

    // Plan Mode - Ground, First, Roof
    await page.getByRole('button', { name: 'Plan' }).click();
    await page.getByRole('button', { name: 'Ground' }).click();
    await page.waitForTimeout(700);
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, 'plan-ground.png') });

    await page.getByRole('button', { name: 'First' }).click();
    await page.waitForTimeout(700);
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, 'plan-first.png') });

    await page.getByRole('button', { name: 'Roof' }).click();
    await page.waitForTimeout(700);
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, 'plan-roof.png') });

    // Sunlight slider
    const sunSlider = page.getByLabel('Sunlight time of day');
    await sunSlider.fill('16.5');

    // Room selection & Walk inside
    await page.getByRole('button', { name: 'Ground' }).click();
    await page.getByRole('button', { name: 'Exterior' }).click();
    await page.getByRole('button', { name: /Double-Height Living/i }).first().click();
    await expect(page.getByRole('button', { name: 'Walk inside' })).toBeVisible();
    await page.getByRole('button', { name: 'Walk inside' }).click();
    await page.waitForTimeout(600);
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, 'walkthrough-living.png') });

    // Exit walkthrough
    await page.getByRole('button', { name: 'Exit Walkthrough' }).click();
    await page.waitForTimeout(400);

    // Toggles
    await page.getByLabel('Toggle room labels').click();
    await page.getByLabel('Toggle furniture visibility').click();
    await page.getByLabel('Toggle furniture visibility').click();
    await page.getByLabel('Toggle room labels').click();

    // Screenshot PNG Export
    const [download] = await Promise.all([
      page.waitForEvent('download'),
      page.getByLabel('Export PNG screenshot').click(),
    ]);
    expect(download.suggestedFilename()).toMatch(/^aurelia-villa-.*\.png$/);

    // Prompt Dialog: Open, Scroll, Copy, Close & Focus restoration
    await promptBtn.click();
    const dialog = page.getByRole('dialog');
    await expect(dialog).toBeVisible();
    await expect(page.getByLabel('Recreation prompt text')).toBeVisible();
    await page.getByRole('button', { name: 'Copy prompt' }).click();
    await page.getByRole('button', { name: 'Close' }).click();
    await expect(dialog).not.toBeVisible();
    await expect(promptBtn).toBeFocused();

    // Mobile Responsive Layout
    await page.setViewportSize({ width: 390, height: 844 });
    await page.waitForTimeout(500);
    await expect(page.getByLabel('Mobile villa controls')).toBeVisible();
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, 'mobile-ui.png') });

    expect(errors).toEqual([]);
  });
});
