import { expect, test } from '@playwright/test';

test.describe('375px layout', () => {
  for (const path of ['/', '/showcase', '/examples/hotspots', '/integrations/wordpress', '/docs/api']) {
    test(`${path} has no horizontal scroll`, async ({ page }) => {
      await page.goto(path);
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
      expect(overflow).toBeLessThanOrEqual(0);
    });
  }

  test('mobile menu opens, navigates and closes', async ({ page }) => {
    await page.goto('/');
    await page.getByRole('button', { name: 'Open menu' }).click();
    const menu = page.locator('#mobile-nav');
    await expect(menu).toBeVisible();
    await menu.getByRole('link', { name: 'Hotspots & camera' }).click();
    await expect(page).toHaveURL(/\/examples\/hotspots$/);
    await expect(menu).toBeHidden();
  });
});
