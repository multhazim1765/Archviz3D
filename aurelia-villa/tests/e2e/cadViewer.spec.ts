import { expect, test } from '@playwright/test';

test.describe('Phase 2 Interactive 2D CAD Viewer & Region Isolation', () => {
  test('layer toggle, rectangle/polygon multi-region select, isolated preview, zero out-of-region JSON leakage, and DWG error honesty', async ({ page }) => {
    await page.setViewportSize({ width: 1366, height: 820 });
    await page.goto('/cad-viewer');

    // Wait for Ticket Counter multi-view DXF to load via real Phase 1 cad-engine proxy
    await expect(page.getByText('temple-ticket-counter-drawings.dxf')).toBeVisible({ timeout: 15000 });
    await page.waitForTimeout(300);

    // 1. Verify layer visibility toggle (ROOF off -> on)
    const roofToggle = page.getByTestId('layer-toggle-ROOF');
    await expect(roofToggle).toHaveAttribute('aria-pressed', 'true');
    await roofToggle.click();
    await expect(roofToggle).toHaveAttribute('aria-pressed', 'false');
    await roofToggle.click();
    await expect(roofToggle).toHaveAttribute('aria-pressed', 'true');

    // 2. Rectangle select ONLY the left-side floor plan region of the multi-view DXF
    await page.getByTestId('fit-view-btn').click();
    await page.waitForTimeout(150);
    await page.getByTestId('tool-rect').click();
    const canvas = page.getByTestId('cad-canvas');
    const box = await canvas.boundingBox();
    expect(box).not.toBeNull();

    // Drag rectangle around left-side floor plan only (X ~ -2.5..+2.5 out of overall -2.5..+16.5)
    const rx1 = box!.x + box!.width * 0.05;
    const ry1 = box!.y + box!.height * 0.14;
    const rx2 = box!.x + box!.width * 0.36;
    const ry2 = box!.y + box!.height * 0.90;
    await page.mouse.move(rx1, ry1);
    await page.mouse.down();
    await page.mouse.move(rx2, ry2, { steps: 10 });
    await page.mouse.up();

    // Confirm isolated entities captured & preview JSON
    await expect(page.getByTestId('isolated-count-badge')).toBeVisible();
    await page.getByTestId('preview-json-btn').click();
    const jsonText = await page.getByTestId('isolated-json-preview').innerText();
    const exported = JSON.parse(jsonText);

    expect(exported.schema_version).toBe('2.0.0-isolated-region');
    expect(exported.template_fallback_used).toBe(false);
    expect(exported.isolated_entity_count).toBeGreaterThan(5);
    expect(exported.excluded_entity_count).toBeGreaterThan(5);

    // STRICT ASSERTION: ZERO out-of-region entity IDs (front elev is at X>=5, side elev at X>=12)
    for (const ent of exported.entities) {
      if (ent.bounds) {
        expect(ent.bounds[2], `Out-of-region entity leaked: ${ent.id}`).toBeLessThan(4.0);
      }
    }
    await page.getByTestId('close-json-modal').click();

    // 3. Toggle Isolated Preview ON and capture screenshot
    await page.getByTestId('toggle-isolated-preview').click();
    await expect(page.getByTestId('toggle-isolated-preview')).toContainText('Isolated View ON');
    await page.waitForTimeout(200);
    await page.screenshot({ path: 'docs/screenshots/phase2/isolated-floor-plan.png' });

    // Switch back to full view to add a second region using Polygon tool
    await page.getByTestId('toggle-isolated-preview').click();
    await page.getByTestId('fit-view-btn').click();
    await page.waitForTimeout(150);

    // 4. Polygon select around front elevation (middle of sheet) in Multi-Region mode
    await page.getByTestId('region-tag-select').selectOption('front-elevation');
    await page.getByTestId('tool-polygon').click();
    const polyPts = [
      [0.42, 0.25],
      [0.65, 0.25],
      [0.65, 0.72],
      [0.42, 0.72],
    ];
    for (const [fx, fy] of polyPts) {
      await page.mouse.click(box!.x + box!.width * fx, box!.y + box!.height * fy);
    }
    await page.getByTestId('polygon-commit').click();
    await expect(page.getByTestId('regions-list')).toContainText('polygon (4 pts)');
    await expect(page.getByTestId('regions-list')).toContainText('rectangle');
    await page.screenshot({ path: 'docs/screenshots/phase2/multi-region-selection.png' });

    // 4b. Open Phase 3 Reconciliation panel, run background job, verify paused confirmation gate & entity tagging
    await page.getByTestId('open-reconcile-btn').click();
    await page.getByTestId('run-reconcile-btn').click();
    await expect(page.getByTestId('reconcile-status-banner')).toContainText('Phase 4 gate: PAUSED', { timeout: 10000 });
    await expect(page.getByTestId('reconcile-status-banner')).toContainText('drawing_left_server: false');
    await expect(page.getByTestId('semantic-counts')).toContainText('wall');
    await expect(page.getByTestId('semantic-counts')).toContainText('curved_barrier');
    await expect(page.getByTestId('reconciliation-table')).toBeVisible();
    await page.screenshot({ path: 'docs/screenshots/phase3/reconciliation-table.png' });
    await page.getByTestId('close-reconcile-modal').click();

    // 5. Real binary DWG (AC1032) must show honest diagnostic error with zero template fallback
    await page.getByTestId('sample-temple-dwg').click();
    await expect(page.getByTestId('cad-error-banner')).toContainText('DWG_CONVERTER_NOT_INSTALLED', { timeout: 10000 });
    await expect(page.getByTestId('cad-error-banner')).toContainText('AC1032');
    await page.screenshot({ path: 'docs/screenshots/phase2/dwg-diagnostic-banner.png' });
  });
});
