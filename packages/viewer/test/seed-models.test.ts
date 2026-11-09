import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { deriveKhrSwatches, parseKhrVariants } from '../src/core/variants';

/** Extracts the JSON chunk from a GLB (12-byte header, then chunk length + type + data). */
async function readGlbJson(name: string): Promise<unknown> {
  const path = fileURLToPath(new URL(`../../../apps/docs/public/models/${name}`, import.meta.url));
  const buffer = await readFile(path);
  const length = buffer.readUInt32LE(12);
  return JSON.parse(buffer.subarray(20, 20 + length).toString('utf8'));
}

describe('seeded demo models', () => {
  it('armchair exposes four KHR variants that swap fabric and wood', async () => {
    const json = await readGlbJson('armchair.glb');
    const info = parseKhrVariants(json);
    expect(info.names).toEqual(['Sand', 'Charcoal', 'Sage', 'Terracotta']);
    // 6 upholstery pieces + 4 legs, every one mapped.
    expect(info.primitives).toHaveLength(10);
    for (const primitive of info.primitives) {
      const covered = primitive.mappings.flatMap((m) => m.variants).sort();
      expect(covered).toEqual([0, 1, 2, 3]);
    }
    const swatches = deriveKhrSwatches(json, info);
    expect(swatches.map((s) => s && s.kind === 'color' && s.color)).toEqual(['#d9c8a9', '#3a3c41', '#8ea489', '#b5603d']);
  });

  it('mug has no KHR variants and the material names the manual config patches', async () => {
    const json = (await readGlbJson('mug.glb')) as { materials: { name: string }[] };
    expect(parseKhrVariants(json).names).toEqual([]);
    expect(json.materials.map((m) => m.name)).toEqual(['Glaze', 'Clay']);
  });
});
