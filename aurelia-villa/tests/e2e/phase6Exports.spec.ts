import { expect, test } from '@playwright/test';

test('Phase 6 export preview separates CAD/BIM vs Mesh, reflects edits, and stays honest on SKP', async ({ page }) => {
  await page.setViewportSize({ width: 1366, height: 820 });
  await page.goto('/parametric-editor');

  await expect(page.getByTestId('derived-bounds-readout')).toContainText('4.30 m', { timeout: 15000 });
  // Apply AI diff so roof depth becomes 4.90 m
  await page.getByTestId('ai-propose-btn').click();
  await page.getByTestId('ai-apply-btn').click();
  await expect(page.getByTestId('derived-bounds-readout')).toContainText('4.90 m');

  // Open Phase 6 Export Preview modal
  await page.getByTestId('open-export-btn').click();
  await expect(page.getByTestId('export-preview-dims')).toContainText('3.70 m × 4.90 m');
  await expect(page.getByTestId('cad-bim-section')).toContainText('Editable CAD / BIM Formats');
  await expect(page.getByTestId('cad-bim-section')).toContainText('NEVER renames another format to .skp');
  await expect(page.getByTestId('mesh-section')).toContainText('glTF Binary (GLB)');
  await expect(page.getByTestId('export-btn-dxf')).toBeVisible();
  await expect(page.getByTestId('export-btn-glb')).toBeVisible();
  await page.screenshot({ path: 'docs/screenshots/phase6/export-preview-modal.png' });
});
