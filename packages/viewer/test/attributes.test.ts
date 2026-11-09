import { describe, expect, it } from 'vitest';
import {
  parseBooleanAttribute,
  parseEnumAttribute,
  parseNumberAttribute,
  readOptions,
  type ObservedAttribute,
} from '../src/core/attributes';
import { degrees } from '../src/core/units';

const options = (attributes: Partial<Record<ObservedAttribute, string>>) =>
  readOptions((name) => attributes[name] ?? null);

describe('attribute parsing', () => {
  it('follows HTML boolean semantics, with "false" as an escape hatch', () => {
    expect(parseBooleanAttribute(null)).toBe(false);
    expect(parseBooleanAttribute('')).toBe(true);
    expect(parseBooleanAttribute('auto-rotate')).toBe(true);
    expect(parseBooleanAttribute('false')).toBe(false);
    expect(parseBooleanAttribute(' FALSE ')).toBe(false);
  });

  it('parses and clamps numbers, falling back on garbage', () => {
    expect(parseNumberAttribute('1.5', 1)).toBe(1.5);
    expect(parseNumberAttribute('abc', 1)).toBe(1);
    expect(parseNumberAttribute('', 1)).toBe(1);
    expect(parseNumberAttribute('5', 1, { max: 2 })).toBe(2);
    expect(parseNumberAttribute('-5', 1, { min: 0 })).toBe(0);
  });

  it('accepts only known enum values, case-insensitively', () => {
    expect(parseEnumAttribute('TOP', ['top', 'bottom'] as const, 'bottom')).toBe('top');
    expect(parseEnumAttribute('middle', ['top', 'bottom'] as const, 'bottom')).toBe('bottom');
  });
});

describe('readOptions', () => {
  it('provides sensible defaults for a bare element', () => {
    const result = options({});
    expect(result).toMatchObject({
      src: null,
      alt: '3D model',
      loading: 'lazy',
      reveal: 'auto',
      autoRotate: false,
      zoomEnabled: true,
      environment: 'studio',
      swatches: 'bottom',
      swatchShape: 'circle',
      fullscreen: false,
      ar: false,
    });
    expect(result.cameraOrbit.radius).toBeNull();
  });

  it('maps kebab-case attributes onto options', () => {
    const result = options({
      src: ' /chair.glb ',
      'auto-rotate': '',
      'disable-zoom': '',
      'camera-orbit': '90deg 60deg 2m',
      'camera-target': '0 0.5 0',
      swatches: 'left',
      'swatch-shape': 'pill',
      'shadow-intensity': '2',
      exposure: '1.4',
    });
    expect(result.src).toBe('/chair.glb');
    expect(result.autoRotate).toBe(true);
    expect(result.zoomEnabled).toBe(false);
    expect(result.cameraOrbit.theta).toBeCloseTo(degrees(90));
    expect(result.cameraOrbit.radius).toBe(2);
    expect(result.cameraTarget).toEqual([0, 0.5, 0]);
    expect(result.swatches).toBe('left');
    expect(result.swatchShape).toBe('pill');
    expect(result.shadowIntensity).toBe(1);
    expect(result.exposure).toBe(1.4);
  });

  it('keeps defaults for an invalid camera orbit', () => {
    expect(options({ 'camera-orbit': 'sideways' }).cameraOrbit.theta).toBeCloseTo(degrees(30));
  });

  it('recognises environment presets and .hdr URLs', () => {
    expect(options({ environment: 'Dusk' }).environment).toBe('dusk');
    expect(options({ environment: '/hdri/room.hdr?v=2' }).environment).toEqual({ url: '/hdri/room.hdr?v=2' });
    expect(options({ environment: 'neon' }).environment).toBe('studio');
  });

  it('orders polar limits even if given backwards, within 0–180°', () => {
    const result = options({ 'polar-min': '120deg', 'polar-max': '30deg' });
    expect(result.polarMin).toBeCloseTo(degrees(30));
    expect(result.polarMax).toBeCloseTo(degrees(120));
  });

  it('clamps zoom limits to their ranges', () => {
    const result = options({ 'zoom-min': '5', 'zoom-max': '0.1' });
    expect(result.zoomMin).toBe(1);
    expect(result.zoomMax).toBe(1);
  });
});
