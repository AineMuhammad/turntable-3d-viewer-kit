import { expect, type Locator } from '@playwright/test';

/** Typed view of the element's public API inside page.evaluate. */
interface ViewerHandle {
  state: string;
  variant: string | null;
  getCameraOrbit(): { theta: number; phi: number; radius: number } | null;
  toDataURL(): string | null;
}

export async function waitForReady(viewer: Locator): Promise<void> {
  await viewer.scrollIntoViewIfNeeded();
  await expect.poll(() => viewer.evaluate((el) => (el as unknown as ViewerHandle).state)).toBe('ready');
}

export function variantOf(viewer: Locator): Promise<string | null> {
  return viewer.evaluate((el) => (el as unknown as ViewerHandle).variant);
}

export function snapshot(viewer: Locator): Promise<string | null> {
  return viewer.evaluate((el) => (el as unknown as ViewerHandle).toDataURL());
}

/** Azimuth in degrees, normalised to (-180, 180]. */
export async function thetaOf(viewer: Locator): Promise<number> {
  const theta = await viewer.evaluate((el) => (el as unknown as ViewerHandle).getCameraOrbit()?.theta ?? NaN);
  const normalised = ((theta % 360) + 360) % 360;
  return normalised > 180 ? normalised - 360 : normalised;
}

/** Waits until the camera has settled at an azimuth (±3°), accounting for ±180 equivalence. */
export async function expectTheta(viewer: Locator, degrees: number): Promise<void> {
  await expect
    .poll(async () => {
      const delta = Math.abs((await thetaOf(viewer)) - degrees) % 360;
      return Math.min(delta, 360 - delta);
    })
    .toBeLessThan(3);
}
