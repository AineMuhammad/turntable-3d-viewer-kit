import { describe, expect, it } from 'vitest';
import {
  buildVariantOptions,
  deriveKhrSwatches,
  linearToHex,
  materialForVariant,
  parseKhrVariants,
  parseVariantConfig,
  resolveInitialVariant,
} from '../src/core/variants';

const gltf = {
  extensions: { KHR_materials_variants: { variants: [{ name: 'Red' }, { name: 'Blue' }, { name: ' ' }] } },
  materials: [
    { pbrMetallicRoughness: { baseColorFactor: [1, 0, 0, 1] } },
    { pbrMetallicRoughness: { baseColorFactor: [0, 0, 1, 1] } },
    { pbrMetallicRoughness: { baseColorTexture: { index: 0 } } },
  ],
  meshes: [
    {
      primitives: [
        {
          extensions: {
            KHR_materials_variants: {
              mappings: [
                { material: 0, variants: [0] },
                { material: 1, variants: [1] },
                { material: 2, variants: [2] },
              ],
            },
          },
        },
        {},
      ],
    },
    {
      primitives: [
        {
          extensions: {
            KHR_materials_variants: {
              mappings: [
                { material: 99, variants: [0] }, // missing material
                { material: 1, variants: [7] }, // missing variant
              ],
            },
          },
        },
      ],
    },
  ],
};

describe('parseKhrVariants', () => {
  it('reads variant names and per-primitive mappings', () => {
    const info = parseKhrVariants(gltf);
    expect(info.names).toEqual(['Red', 'Blue', 'Variant 3']);
    expect(info.primitives).toHaveLength(1);
    expect(info.primitives[0]).toMatchObject({ mesh: 0, primitive: 0 });
    expect(info.primitives[0]!.mappings).toHaveLength(3);
  });

  it('drops mappings that point at missing materials or variants', () => {
    const info = parseKhrVariants(gltf);
    expect(info.primitives.find((p) => p.mesh === 1)).toBeUndefined();
  });

  it('returns nothing for models without the extension or with malformed data', () => {
    expect(parseKhrVariants({})).toEqual({ names: [], primitives: [] });
    expect(parseKhrVariants(null)).toEqual({ names: [], primitives: [] });
    expect(parseKhrVariants({ extensions: { KHR_materials_variants: { variants: 'nope' } } })).toEqual({
      names: [],
      primitives: [],
    });
  });

  it('looks up the material for a variant, or null for the default', () => {
    const mappings = parseKhrVariants(gltf).primitives[0]!.mappings;
    expect(materialForVariant(mappings, 1)).toBe(1);
    expect(materialForVariant(mappings, 5)).toBeNull();
  });
});

describe('swatch colours', () => {
  it('converts linear colour factors to sRGB hex', () => {
    expect(linearToHex([1, 0, 0])).toBe('#ff0000');
    expect(linearToHex([0.21586, 0.21586, 0.21586])).toBe('#808080');
    expect(linearToHex([2, -1, 0])).toBe('#ff0000');
  });

  it('derives a swatch per KHR variant, skipping textured materials', () => {
    expect(deriveKhrSwatches(gltf, parseKhrVariants(gltf))).toEqual([
      { kind: 'color', color: '#ff0000' },
      { kind: 'color', color: '#0000ff' },
      null,
    ]);
  });
});

describe('parseVariantConfig', () => {
  const valid = [
    { name: 'ink', label: 'Ink', swatch: '#1f2a44', materials: { Glaze: { color: '#1f2a44', roughness: 0.2 } } },
    { name: 'speckle', swatch: { image: '/speckle.jpg' }, visibility: { Lid: false } },
  ];

  it('accepts arrays and JSON strings', () => {
    expect(parseVariantConfig(valid)).toEqual({ ok: true, value: valid });
    expect(parseVariantConfig(JSON.stringify(valid))).toEqual({ ok: true, value: valid });
    expect(parseVariantConfig('')).toEqual({ ok: true, value: [] });
    expect(parseVariantConfig(null)).toEqual({ ok: true, value: [] });
  });

  it('rejects invalid JSON', () => {
    const result = parseVariantConfig('[{ name: ');
    expect(result).toEqual({ ok: false, error: 'variants is not valid JSON' });
  });

  it('reports the path of invalid fields', () => {
    const result = parseVariantConfig([{ name: 'x', materials: { Glaze: { color: 'red', roughness: 2 } } }]);
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.error).toContain('0.materials.Glaze.color');
      expect(result.error).toContain('0.materials.Glaze.roughness');
    }
  });

  it('rejects duplicate names and empty names', () => {
    expect(parseVariantConfig([{ name: 'a' }, { name: 'a' }])).toEqual({
      ok: false,
      error: 'variants: duplicate name "a"',
    });
    expect(parseVariantConfig([{ name: '' }]).ok).toBe(false);
  });
});

describe('buildVariantOptions', () => {
  const khrSwatches = [{ kind: 'color', color: '#ff0000' } as const, null];

  it('lists KHR variants first, decorated by matching manual entries', () => {
    const options = buildVariantOptions(['Red', 'Blue'], khrSwatches, [
      { name: 'Blue', label: 'Ocean blue', swatch: '#0044ff' },
      { name: 'Gold', materials: { Trim: { metalness: 1 } } },
    ]);
    expect(options.map((o) => [o.name, o.label, o.khrIndex])).toEqual([
      ['Red', 'Red', 0],
      ['Blue', 'Ocean blue', 1],
      ['Gold', 'Gold', null],
    ]);
    expect(options[0]!.swatch).toEqual({ kind: 'color', color: '#ff0000' });
    expect(options[1]!.swatch).toEqual({ kind: 'color', color: '#0044ff' });
    expect(options[1]!.patch).toBeNull();
    expect(options[2]!.patch).toEqual({ materials: { Trim: { metalness: 1 } }, visibility: undefined });
  });

  it('supports image swatches', () => {
    const [option] = buildVariantOptions([], [], [{ name: 'Oak', swatch: { image: '/oak.jpg' } }]);
    expect(option!.swatch).toEqual({ kind: 'image', url: '/oak.jpg' });
  });

  it('picks the requested initial variant or falls back to the first', () => {
    const options = buildVariantOptions(['Red', 'Blue'], khrSwatches, []);
    expect(resolveInitialVariant(options, 'Blue')).toBe('Blue');
    expect(resolveInitialVariant(options, 'Green')).toBe('Red');
    expect(resolveInitialVariant([], 'Blue')).toBeNull();
  });
});
