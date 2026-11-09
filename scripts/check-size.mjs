// Enforces the size budget: the web component (all of its own code, three.js excluded)
// must stay under 150 KB gzipped. Run after `npm run build:packages`.
import { readdir, readFile } from 'node:fs/promises';
import { join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import { gzipSync } from 'node:zlib';

const BUDGET_KB = 150;
const dist = fileURLToPath(new URL('../packages/viewer/dist/', import.meta.url));

async function jsFiles(dir) {
  const entries = await readdir(dir, { withFileTypes: true });
  const files = await Promise.all(
    entries.map((entry) => {
      const path = join(dir, entry.name);
      if (entry.isDirectory()) return entry.name === 'cdn' || entry.name === 'types' ? [] : jsFiles(path);
      return entry.name.endsWith('.js') ? [path] : [];
    }),
  );
  return files.flat();
}

const gzipKb = async (file) => gzipSync(await readFile(file), { level: 9 }).byteLength / 1024;

const files = await jsFiles(dist).catch(() => []);
if (files.length === 0) {
  console.error('No build found. Run `npm run build:packages` first.');
  process.exit(1);
}

let total = 0;
for (const file of files) {
  const size = await gzipKb(file);
  total += size;
  console.log(`${relative(dist, file).padEnd(40)} ${size.toFixed(1).padStart(6)} KB gz`);
}
const initial = await gzipKb(join(dist, 'cdn/product-viewer.js'));
console.log(`\nWeb component total (three.js excluded): ${total.toFixed(1)} KB gz (budget ${BUDGET_KB} KB)`);
console.log(`CDN entry downloaded before a viewer is visible: ${initial.toFixed(1)} KB gz (+ shared chunks)`);

if (total > BUDGET_KB) {
  console.error(`Over budget by ${(total - BUDGET_KB).toFixed(1)} KB`);
  process.exit(1);
}
