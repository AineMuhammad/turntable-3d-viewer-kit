import { expect, test } from '@playwright/test';
import { expectTheta, snapshot, variantOf, waitForReady } from './helpers';

test.describe('React component (docs site)', () => {
  test('controlled variant prop and swatches stay in sync', async ({ page }) => {
    await page.goto('/examples/variants');
    const viewer = page.getByTestId('viewer');
    await waitForReady(viewer);

    // Initial variant comes from the prop.
    await expect(viewer.getByRole('radio', { name: 'Charcoal' })).toHaveAttribute('aria-checked', 'true');
    const before = await snapshot(viewer);

    // External React UI → element.
    const picker = page.getByRole('group', { name: 'Upholstery (your own UI)' });
    await picker.getByRole('button', { name: 'Sage' }).click();
    await expect(viewer.getByRole('radio', { name: 'Sage' })).toHaveAttribute('aria-checked', 'true');
    expect(await variantOf(viewer)).toBe('Sage');
    await expect(page.getByTestId('event-log')).toContainText('variant-change: Sage (api)');
    await expect.poll(() => snapshot(viewer)).not.toBe(before);

    // Element swatch → React state.
    await viewer.getByRole('radio', { name: 'Terracotta' }).click();
    await expect(picker.getByRole('button', { name: 'Terracotta' })).toHaveAttribute('aria-pressed', 'true');
    await expect(page.getByTestId('event-log')).toContainText('variant-change: Terracotta (user)');
  });

  test('manual variants with configurable swatches', async ({ page }) => {
    await page.goto('/examples/manual-variants');
    const viewer = page.locator('product-viewer');
    await waitForReady(viewer);

    await expect(viewer.getByRole('radio')).toHaveCount(5);
    const before = await snapshot(viewer);
    await viewer.getByRole('radio', { name: 'Ink' }).click();
    await expect(viewer.getByRole('radio', { name: 'Ink' })).toHaveAttribute('aria-checked', 'true');
    await expect.poll(() => snapshot(viewer)).not.toBe(before);

    const tray = viewer.locator('[part="swatches"]');
    await page.getByLabel('Position').selectOption('top');
    await expect(tray).toHaveAttribute('data-position', 'top');
    await page.getByLabel('Shape').selectOption('pill');
    await expect(tray).toHaveAttribute('data-shape', 'pill');
    await page.getByLabel('Show labels').uncheck();
    await expect(viewer.getByText('Ink', { exact: true })).toHaveCount(0);
    await page.getByLabel('Position').selectOption('none');
    await expect(tray).toBeHidden();
  });

  test('hotspots and camera views', async ({ page }) => {
    await page.goto('/examples/hotspots');
    const viewer = page.getByTestId('viewer');
    await waitForReady(viewer);
    await expect(viewer.locator('[part~="hotspot-button"]')).toHaveCount(4);

    await page.getByRole('group', { name: 'Camera views' }).getByRole('button', { name: 'Show the back' }).click();
    await expectTheta(viewer, 180);
    await expect(page.getByTestId('orbit')).toContainText('180');

    const dimmer = viewer.getByRole('button', { name: 'Touch dimmer' });
    await dimmer.click();
    await expect(dimmer).toHaveAttribute('aria-expanded', 'true');
    await expect(page.getByTestId('event-log')).toContainText('hotspot-select: dimmer');
    await expectTheta(viewer, 0); // dimmer has orbit "0deg 40deg 0.7m"

    // focusHotspot() from outside the viewer opens it and closes the previous one.
    await page.getByRole('group', { name: 'Hotspots' }).getByRole('button', { name: 'Braided fabric cable' }).click();
    await expect(viewer.getByRole('button', { name: 'Braided fabric cable' })).toHaveAttribute('aria-expanded', 'true');
    await expect(dimmer).toHaveAttribute('aria-expanded', 'false');
    await expectTheta(viewer, 180);
  });
});
