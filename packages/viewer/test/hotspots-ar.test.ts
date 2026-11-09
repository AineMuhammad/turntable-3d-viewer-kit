import { describe, expect, it } from 'vitest';
import { buildSceneViewerIntent, detectArMode, toAbsoluteUrl } from '../src/core/ar';
import { isFacingCamera, parseHotspots } from '../src/core/hotspots';
import { degrees } from '../src/core/units';

describe('parseHotspots', () => {
  it('normalises positions, normals and camera settings', () => {
    const result = parseHotspots([
      { id: 'seat', position: '0 0.5 0.2', normal: [0, 2, 0], label: 'Seat', orbit: '0deg 40deg auto' },
      { id: 'back', position: [0, 0.6, -0.3], label: 'Back', view: 'back', description: 'Finished on all sides' },
      { id: 'leg', position: [0, 0, 0], label: 'Leg' },
    ]);
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    const [seat, back, leg] = result.value;
    expect(seat).toMatchObject({ position: [0, 0.5, 0.2], normal: [0, 1, 0], camera: { theta: 0, phi: degrees(40), radius: null } });
    expect(back).toMatchObject({ camera: 'back', description: 'Finished on all sides', normal: null });
    expect(leg).toMatchObject({ camera: null, description: null });
  });

  it('accepts JSON strings', () => {
    const result = parseHotspots('[{"id":"a","position":"1 2 3","label":"A"}]');
    expect(result.ok && result.value[0]!.position).toEqual([1, 2, 3]);
  });

  it('rejects bad ids, positions, orbits, views and duplicates', () => {
    expect(parseHotspots([{ id: 'has space', position: [0, 0, 0], label: 'x' }]).ok).toBe(false);
    expect(parseHotspots([{ id: 'a', position: '0 0', label: 'x' }])).toEqual({
      ok: false,
      error: 'hotspots.0.position: expected "x y z"',
    });
    expect(parseHotspots([{ id: 'a', position: [0, 0, 0], label: 'x', orbit: 'spin' }]).ok).toBe(false);
    expect(parseHotspots([{ id: 'a', position: [0, 0, 0], label: 'x', view: 'behind' }]).ok).toBe(false);
    expect(
      parseHotspots([
        { id: 'a', position: [0, 0, 0], label: 'x' },
        { id: 'a', position: [1, 0, 0], label: 'y' },
      ]),
    ).toEqual({ ok: false, error: 'hotspots: duplicate id "a"' });
  });

  it('knows when a hotspot faces the camera', () => {
    expect(isFacingCamera([0, 0, 1], [0, 0, 1], [0, 0, 5])).toBe(true);
    expect(isFacingCamera([0, 0, -1], [0, 0, -1], [0, 0, 5])).toBe(false);
    expect(isFacingCamera([0, 0, -1], null, [0, 0, 5])).toBe(true);
  });
});

describe('AR', () => {
  const ANDROID = 'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 Chrome/130 Mobile Safari/537.36';
  const ANDROID_FIREFOX = 'Mozilla/5.0 (Android 14; Mobile; rv:130.0) Gecko/130.0 Firefox/130.0';
  const DESKTOP = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 14_0) AppleWebKit/605.1.15 Safari/605.1.15';

  it('picks Quick Look, Scene Viewer or nothing', () => {
    expect(detectArMode({ userAgent: DESKTOP, quickLookSupported: true })).toBe('quick-look');
    expect(detectArMode({ userAgent: ANDROID, quickLookSupported: false })).toBe('scene-viewer');
    expect(detectArMode({ userAgent: ANDROID_FIREFOX, quickLookSupported: false })).toBeNull();
    expect(detectArMode({ userAgent: DESKTOP, quickLookSupported: false })).toBeNull();
  });

  it('builds a Scene Viewer intent with an encoded model URL and fallback', () => {
    const intent = buildSceneViewerIntent({
      modelUrl: 'https://shop.example/models/chair.glb?v=2',
      title: 'Lounge chair',
      fallbackUrl: 'https://shop.example/p/chair',
    });
    expect(intent.startsWith('intent://arvr.google.com/scene-viewer/1.0?')).toBe(true);
    expect(intent).toContain('file=https%3A%2F%2Fshop.example%2Fmodels%2Fchair.glb%3Fv%3D2');
    expect(intent).toContain('mode=ar_preferred');
    expect(intent).toContain('title=Lounge+chair');
    expect(intent).toContain('S.browser_fallback_url=https%3A%2F%2Fshop.example%2Fp%2Fchair;end;');
  });

  it('resolves relative model URLs against the page', () => {
    expect(toAbsoluteUrl('/models/a.glb', 'https://shop.example/p/a')).toBe('https://shop.example/models/a.glb');
  });
});
