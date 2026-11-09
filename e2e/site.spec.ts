import { expect, test } from '@playwright/test';

test.describe('docs site', () => {
  test('every page in the sidebar renders', async ({ page }) => {
    test.setTimeout(180_000); // visits every page, each starting WebGL viewers
    await page.goto('/docs');
    const links = await page.getByRole('navigation', { name: 'Documentation' }).getByRole('link').evaluateAll((els) =>
      els.map((el) => el.getAttribute('href')!),
    );
    expect(links.length).toBeGreaterThan(10);
    for (const href of links) {
      const response = await page.goto(href, { waitUntil: 'domcontentloaded' });
      expect(response?.status(), href).toBe(200);
      await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    }
  });

  test('copy buttons copy the snippet', async ({ page, context }) => {
    await context.grantPermissions(['clipboard-read', 'clipboard-write']);
    await page.goto('/integrations/shopify');
    await page.getByRole('button', { name: 'Copy' }).first().click();
    await expect(page.getByRole('button', { name: 'Copied' })).toBeVisible();
    const copied = await page.evaluate(() => navigator.clipboard.readText());
    expect(copied).toContain('<product-viewer');
    expect(copied).toContain("product.media | where: 'media_type', 'model'");
  });

  test('unknown pages show the 404 page', async ({ page }) => {
    const response = await page.goto('/does-not-exist');
    expect(response?.status()).toBe(404);
    await expect(page.getByRole('heading', { name: 'Page not found' })).toBeVisible();
  });

  test('a viewer without src shows the empty state, and a broken src shows the error state', async ({ page }) => {
    await page.goto('/playground/web-component.html');
    await page.evaluate(() => {
      const empty = document.createElement('product-viewer');
      empty.id = 'empty';
      const broken = document.createElement('product-viewer');
      broken.id = 'broken';
      broken.setAttribute('src', '/models/missing.glb');
      broken.setAttribute('loading', 'eager');
      document.body.prepend(empty, broken);
    });
    await expect(page.locator('#empty').getByText('No 3D model')).toBeVisible();
    await expect(page.locator('#broken').getByRole('alert')).toContainText("Couldn't load the 3D model");
    await expect(page.locator('#broken').getByRole('button', { name: 'Try again' })).toBeVisible();
  });

  test('reveal="interaction" loads only after the button is pressed', async ({ page }) => {
    await page.goto('/examples/lazy-loading');
    const viewer = page.locator('product-viewer');
    await expect(viewer.getByRole('button', { name: 'View in 3D' })).toBeVisible();
    expect(await viewer.evaluate((el) => (el as unknown as { state: string }).state)).toBe('idle');
    await viewer.getByRole('button', { name: 'View in 3D' }).click();
    await expect.poll(() => viewer.evaluate((el) => (el as unknown as { state: string }).state)).toBe('ready');
  });
});
