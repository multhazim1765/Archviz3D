import { expect, test } from '@playwright/test';
import fs from 'node:fs';
import path from 'node:path';

const SHOT_DIR = path.join(process.cwd(), 'docs', 'screenshots', 'temple-ticket-counter');
fs.mkdirSync(SHOT_DIR, { recursive: true });

test.describe('VMAKITEC ArchViz 3D — Multi-Project & Temple Ticket Counter E2E', () => {
  test('navigates gallery, verifies Aurelia Villa and Temple Ticket Counter, and captures screenshots', async ({
    page,
  }) => {
    const errors: string[] = [];
    page.on('pageerror', (err) => errors.push(err.message));
    page.on('console', (msg) => {
      if (msg.type() === 'error') errors.push(msg.text());
    });

    await page.setViewportSize({ width: 1280, height: 800 });

    // 1. Project Gallery at /
    await page.goto('/');
    await expect(page.getByText('The Aurelia Villa')).toBeVisible();
    await expect(page.getByText('Temple Ticket Counter')).toBeVisible();
    await page.screenshot({ path: path.join(SHOT_DIR, 'gallery.png') });

    // 2. Temple Ticket Counter at /projects/temple-ticket-counter
    await page.goto('/projects/temple-ticket-counter');
    await expect(page.locator('canvas')).toBeVisible();
    await page.waitForTimeout(1400);
    await page.screenshot({ path: path.join(SHOT_DIR, 'exterior-home.png') });

    // Save clean exterior thumbnail to public/projects/temple-ticket-counter/thumbnail.png
    await page.screenshot({
      path: path.join(process.cwd(), 'public', 'projects', 'temple-ticket-counter', 'thumbnail.png'),
    });

    // Camera presets
    for (const preset of ['front', 'back', 'left', 'right']) {
      await page.getByRole('button', { name: preset, exact: true }).click();
      await page.waitForTimeout(1100);
      await page.screenshot({ path: path.join(SHOT_DIR, `exterior-${preset}.png`) });
    }

    // Underside check (drag camera up/down or enter walkthrough looking up at 90mm soffit)
    await page.getByRole('button', { name: 'Walk', exact: true }).click();
    await page.waitForTimeout(500);
    await page.mouse.move(640, 400);
    await page.mouse.down();
    await page.mouse.move(640, 560, { steps: 8 });
    await page.mouse.up();
    await page.waitForTimeout(300);
    await page.screenshot({ path: path.join(SHOT_DIR, 'underside-check.png') });
    await page.getByRole('button', { name: 'Exit walk' }).click();

    // Dollhouse
    await page.getByRole('button', { name: 'Doll', exact: true }).click();
    await page.waitForTimeout(700);
    await page.screenshot({ path: path.join(SHOT_DIR, 'dollhouse.png') });

    // Plan
    await page.getByRole('button', { name: 'Plan', exact: true }).click();
    await page.waitForTimeout(700);
    await page.screenshot({ path: path.join(SHOT_DIR, 'plan.png') });

    // Walkthrough
    await page.getByRole('button', { name: 'Walk', exact: true }).click();
    await page.waitForTimeout(600);
    await page.screenshot({ path: path.join(SHOT_DIR, 'walkthrough.png') });
    await page.getByRole('button', { name: 'Exit walk' }).click();

    // Guided Cinematic Tour
    await page.getByRole('button', { name: 'Tour', exact: true }).click();
    await page.waitForTimeout(1200);
    await expect(page.getByRole('button', { name: 'Exit tour' })).toBeVisible();
    await page.screenshot({ path: path.join(SHOT_DIR, 'guided-tour.png') });
    await page.getByRole('button', { name: 'Exit tour' }).click();

    // Interactive 360° Dimensions mode
    await page.getByRole('button', { name: 'Show', exact: true }).click();
    await page.waitForTimeout(500);
    await page.screenshot({ path: path.join(SHOT_DIR, 'dimensions-overall-roof.png') });
    await page.getByRole('button', { name: 'mm', exact: true }).click();
    await page.waitForTimeout(300);
    await page.screenshot({ path: path.join(SHOT_DIR, 'dimensions-mm.png') });
    await page.getByRole('button', { name: 'Hide', exact: true }).click();

    // Mobile responsive layout
    await page.setViewportSize({ width: 390, height: 844 });
    await page.waitForTimeout(500);
    await page.screenshot({ path: path.join(SHOT_DIR, 'mobile.png') });

    // 3. Regression check: Aurelia Villa at /projects/aurelia-villa
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto('/projects/aurelia-villa');
    await expect(page.locator('canvas')).toBeVisible();
    await page.waitForTimeout(1200);

    expect(errors).toEqual([]);
  });
});
