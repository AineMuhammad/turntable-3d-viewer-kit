/**
 * Seeds the demo content: procedurally built GLB models (no third-party
 * assets, so no licensing questions) and the product catalog the docs use.
 *
 *   npm run seed       # models + catalog
 *   npm run posters    # poster images (renders the models with the built viewer)
 */
import { mkdir, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { NodeIO } from '@gltf-transform/core';
import { KHRMaterialsVariants } from '@gltf-transform/extensions';
import { buildArmchair } from './armchair';
import { buildCatalog } from './catalog';
import { buildLamp } from './lamp';
import { buildMug } from './mug';

const root = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const modelsDir = join(root, 'apps/docs/public/models');
const catalogFile = join(root, 'apps/docs/src/data/catalog.json');

const io = new NodeIO().registerExtensions([KHRMaterialsVariants]);

await mkdir(modelsDir, { recursive: true });
for (const [file, build] of [
  ['armchair.glb', buildArmchair],
  ['mug.glb', buildMug],
  ['lamp.glb', buildLamp],
] as const) {
  const bytes = await io.writeBinary(build().document);
  await writeFile(join(modelsDir, file), bytes);
  console.log(`✓ ${file} (${(bytes.byteLength / 1024).toFixed(0)} KB)`);
}

await mkdir(dirname(catalogFile), { recursive: true });
await writeFile(catalogFile, `${JSON.stringify(buildCatalog(), null, 2)}\n`);
console.log('✓ catalog.json');
