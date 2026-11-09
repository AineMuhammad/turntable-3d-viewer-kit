// ESM build; React and the viewer stay external.
import { build, context } from 'esbuild';

const config = {
  entryPoints: ['src/index.ts'],
  outdir: 'dist',
  bundle: true,
  format: 'esm',
  target: 'es2022',
  jsx: 'automatic',
  sourcemap: true,
  packages: 'external',
  banner: { js: "'use client';" },
  logLevel: 'info',
};

if (process.argv.includes('--watch')) await (await context(config)).watch();
else await build(config);
