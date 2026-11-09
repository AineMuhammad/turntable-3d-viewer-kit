import { expect, test } from '@playwright/test';
import { expectTheta, snapshot, variantOf, waitForReady } from './helpers';

test.describe('web component (plain HTML, CDN build)', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/playground/web-component.html');
  });

  test('switches KHR material variants from the swatches', async ({ page }) => {
    const chair = page.locator('#chair');
    await waitForReady(chair);

    const swatches = chair.getByRole('radio');
    await expect(swatches).toHaveCount(4);
    await expect(chair.getByRole('radio', { name: 'Sand' })).toHaveAttribute('aria-checked', 'true');
    const before = await snapshot(chair);

    await chair.getByRole('radio', { name: 'Charcoal' }).click();
    await expect(chair.getByRole('radio', { name: 'Charcoal' })).toHaveAttribute('aria-checked', 'true');
    await expect(chair.getByRole('radio', { name: 'Sand' })).toHaveAttribute('aria-checked', 'false');
    await expect(page.locator('#chair-status')).toHaveText('variant-change: Charcoal (user)');
    expect(await variantOf(chair)).toBe('Charcoal');
    await expect(chair).toHaveAttribute('variant', 'Charcoal');
    await expect.poll(() => snapshot(chair)).not.toBe(before);

    // Radio-group keyboard support: arrows move and select.
    await chair.getByRole('radio', { name: 'Charcoal' }).press('ArrowRight');
    await expect(chair.getByRole('radio', { name: 'Sage' })).toHaveAttribute('aria-checked', 'true');
    await expect(chair.getByRole('radio', { name: 'Sage' })).toBeFocused();
  });

  test('switches variants through the property API', async ({ page }) => {
    const chair = page.locator('#chair');
    await waitForReady(chair);
    await chair.evaluate((el) => {
      (el as unknown as { variant: string }).variant = 'Terracotta';
    });
    await expect(chair.getByRole('radio', { name: 'Terracotta' })).toHaveAttribute('aria-checked', 'true');
    await expect(page.locator('#chair-status')).toHaveText('variant-change: Terracotta (api)');
  });

  test('opens hotspots and animates the camera', async ({ page }) => {
    const lamp = page.locator('#lamp');
    await waitForReady(lamp);

    const hotspots = lamp.locator('[part~="hotspot-button"]');
    await expect(hotspots).toHaveCount(3);

    const cable = lamp.getByRole('button', { name: 'Braided fabric cable' });
    await cable.click();
    await expect(cable).toHaveAttribute('aria-expanded', 'true');
    await expect(lamp.getByText('2 m cable exits at the back.')).toBeVisible();
    await expect(page.locator('#lamp-status')).toHaveText('hotspot-select: cable');
    await expectTheta(lamp, 180); // hotspot is configured with view: "back"

    await page.getByRole('button', { name: 'Front' }).click();
    await expectTheta(lamp, 0);

    await cable.focus();
    await page.keyboard.press('Escape');
    await expect(cable).toHaveAttribute('aria-expanded', 'false');
  });

  test('"show the back" via the camera API', async ({ page }) => {
    const lamp = page.locator('#lamp');
    await waitForReady(lamp);
    await page.getByRole('button', { name: 'Show the back' }).click();
    await expectTheta(lamp, 180);
    await page.getByRole('button', { name: 'Reset' }).click();
    await expectTheta(lamp, 30);
  });
});
