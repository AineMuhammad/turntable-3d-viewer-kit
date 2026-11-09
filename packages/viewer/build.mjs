// Builds the package with esbuild:
//  - dist/       ESM for bundlers; `three` stays external so apps share one copy.
//  - dist/cdn/   ESM for a single <script type="module"> tag; three.js is bundled
//                into the lazily imported runtime chunk.
import { context, build } from 'esbuild';
import { rm } from 'node:fs/promises';

const watch = process.argv.includes('--watch');

const shared = {
  bundle: true,
  splitting: true,
  format: 'esm',
  target: 'es2022',
  minify: true,
  sourcemap: true,
  legalComments: 'linked',
  chunkNames: 'chunks/[name]-[hash]',
  logLevel: 'info',
};

const configs = [
  {
    ...shared,
    entryPoints: { index: 'src/index.ts', define: 'src/define.ts' },
    outdir: 'dist',
    external: ['three', 'three/*'],
  },
  {
    ...shared,
    entryPoints: { 'product-viewer': 'src/define.ts' },
    outdir: 'dist/cdn',
  },
];

if (!watch) await rm('dist', { recursive: true, force: true });

if (watch) {
  for (const config of configs) await (await context(config)).watch();
} else {
  await Promise.all(configs.map((config) => build(config)));
}
