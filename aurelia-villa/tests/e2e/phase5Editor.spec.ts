import { expect, test } from '@playwright/test';

test('Phase 5 editor syncs 2D plan, overlays, AI diff preview/apply, and undo/redo', async ({ page }) => {
  await page.setViewportSize({ width: 1366, height: 820 });
  await page.goto('/parametric-editor');

  await expect(page.getByTestId('derived-bounds-readout')).toContainText('Roof: 3.70 m × 4.30 m', { timeout: 15000 });
  await page.waitForTimeout(900);
  await page.screenshot({ path: 'docs/screenshots/phase5/editor-orbit.png' });

  // 1. Test AI Chat Diff Preview does NOT mutate before Apply
  await page.getByTestId('ai-propose-btn').click();
  await expect(page.getByTestId('ai-diff-preview')).toContainText('Proposed Changes (2)');
  await expect(page.getByTestId('derived-bounds-readout')).toContainText('4.30 m');
  await page.screenshot({ path: 'docs/screenshots/phase5/editor-ai-diff-preview.png' });

  // 2. Apply AI Diff -> updates 2D plan + derived bounds simultaneously (4.30 -> 4.90 m)
  await page.getByTestId('ai-apply-btn').click();
  await expect(page.getByTestId('derived-bounds-readout')).toContainText('Roof: 3.70 m × 4.90 m');

  // 3. Undo rolls back cleanly to 4.30 m
  await page.getByTestId('undo-btn').click();
  await expect(page.getByTestId('derived-bounds-readout')).toContainText('Roof: 3.70 m × 4.30 m');

  // 4. Redo reapplies 4.90 m
  await page.getByTestId('redo-btn').click();
  await expect(page.getByTestId('derived-bounds-readout')).toContainText('Roof: 3.70 m × 4.90 m');

  // 5. Switch to dollhouse view and capture screenshot
  await page.getByTestId('view-dollhouse').click();
  await page.waitForTimeout(700);
  await page.screenshot({ path: 'docs/screenshots/phase5/editor-dollhouse.png' });
});

