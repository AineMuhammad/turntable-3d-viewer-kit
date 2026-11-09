import { describe, expect, it } from 'vitest';
import { toAttributes } from '../src/attributes';

describe('toAttributes', () => {
  it('maps camelCase props to kebab-case attributes', () => {
    expect(
      toAttributes({
        src: '/a.glb',
        cameraOrbit: '0deg 75deg auto',
        autoRotateSpeed: 30,
        shadowIntensity: 0,
        swatchShape: 'pill',
        iosSrc: '/a.usdz',
      }),
    ).toEqual({
      src: '/a.glb',
      'camera-orbit': '0deg 75deg auto',
      'auto-rotate-speed': '30',
      'shadow-intensity': '0',
      'swatch-shape': 'pill',
      'ios-src': '/a.usdz',
    });
  });

  it('renders true booleans as empty attributes and omits false/undefined', () => {
    expect(toAttributes({ autoRotate: true, ar: false, fullscreen: undefined, disableZoom: true })).toEqual({
      'auto-rotate': '',
      'disable-zoom': '',
    });
  });

  it('ignores props that are not viewer attributes', () => {
    expect(toAttributes({ className: 'x', id: 'y' } as never)).toEqual({});
  });
});
