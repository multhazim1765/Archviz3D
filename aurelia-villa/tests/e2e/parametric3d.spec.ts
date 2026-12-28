import { expect, test } from '@playwright/test';

test('Phase 4 renders deterministic 3D presets and passes <= 0.01 m quality gate', async ({ page }) => {
  await page.setViewportSize({ width: 1366, height: 820 });
  await page.goto('/parametric-3d');

  // 1. Flat-soffit H corner pillars benchmark
  await expect(page.getByTestId('quality-gate-status')).toContainText('QUALITY GATE PASSED', { timeout: 15000 });
  await page.waitForTimeout(1200);
  await page.screenshot({ path: 'docs/screenshots/phase4/ticket-flat-soffit-both.png' });

  // 2. Left-only 0.60 m wall projection option
  await page.getByTestId('preset-ticket-flat-soffit-left-only').click();
  await expect(page.getByTestId('quality-gate-status')).toContainText('QUALITY GATE PASSED', { timeout: 10000 });
  await expect(page.getByText('3.100 m')).toBeVisible();
  await page.waitForTimeout(800);
  await page.screenshot({ path: 'docs/screenshots/phase4/ticket-flat-soffit-left-only.png' });

  // 3. Unrelated irregular L-shaped pavilion with curved wall
  await page.getByTestId('preset-irregular-curved-pavilion').click();
  await expect(page.getByTestId('quality-gate-status')).toContainText('QUALITY GATE PASSED', { timeout: 10000 });
  await expect(page.getByText('6.800 m')).toBeVisible();
  await page.waitForTimeout(900);
  await page.screenshot({ path: 'docs/screenshots/phase4/irregular-curved-pavilion.png' });
});
