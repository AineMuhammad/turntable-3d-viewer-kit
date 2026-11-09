/**
 * Renders a poster image for each demo model with the built web component in
 * headless Chromium, so posters always match what the viewer shows.
 * Requires `npm run build:packages` and `npm run seed` first.
 */
import { createReadStream } from 'node:fs';
import { mkdir, stat, writeFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import type { AddressInfo } from 'node:net';
import { dirname, extname, join, normalize, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from '@playwright/test';
import type { ProductViewerElement } from '../packages/viewer/src/index';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const MOUNTS: Record<string, string> = {
  '/cdn/': join(root, 'packages/viewer/dist/cdn'),
  '/models/': join(root, 'apps/docs/public/models'),
};
const outDir = join(root, 'apps/docs/public/posters');
const MODELS = ['armchair', 'mug', 'lamp'];

const PAGE = `<!doctype html><html><head><script type="module" src="/cdn/product-viewer.js"></script>
<style>html,body{margin:0}product-viewer{width:800px;height:800px;--pv-radius:0}</style></head>
<body><product-viewer loading="eager" swatches="none" alt="poster"></product-viewer></body></html>`;

const server = createServer(async (req, res) => {
  const path = new URL(req.url ?? '/', 'http://localhost').pathname;
  if (path === '/') {
    res.writeHead(200, { 'Content-Type': 'text/html' }).end(PAGE);
    return;
  }
  const mount = Object.keys(MOUNTS).find((prefix) => path.startsWith(prefix));
  const base = mount ? MOUNTS[mount]! : null;
  const file = base ? normalize(join(base, path.slice(mount!.length))) : null;
  if (!base || !file || !file.startsWith(base + sep) || !(await stat(file).catch(() => null))) {
    res.writeHead(404).end();
    return;
  }
  res.writeHead(200, { 'Content-Type': extname(file) === '.js' ? 'text/javascript' : 'application/octet-stream' });
  createReadStream(file).pipe(res);
});
await new Promise<void>((resolve) => server.listen(0, resolve));
const origin = `http://localhost:${(server.address() as AddressInfo).port}`;

const browser = await chromium.launch();
try {
  const page = await browser.newPage({ deviceScaleFactor: 1 });
  await page.goto(origin);
  await mkdir(outDir, { recursive: true });
  for (const name of MODELS) {
    const dataUrl = await page.evaluate(async (src) => {
      const viewer = document.querySelector('product-viewer') as unknown as ProductViewerElement;
      viewer.setAttribute('src', src);
      await viewer.whenLoaded();
      await new Promise((resolve) => setTimeout(resolve, 300)); // let the environment map settle
      return viewer.toDataURL('image/webp', 0.86);
    }, `/models/${name}.glb`);
    if (!dataUrl?.startsWith('data:image/webp')) throw new Error(`Could not render ${name}`);
    const bytes = Buffer.from(dataUrl.split(',')[1]!, 'base64');
    await writeFile(join(outDir, `${name}.webp`), bytes);
    console.log(`✓ posters/${name}.webp (${(bytes.byteLength / 1024).toFixed(0)} KB)`);
  }
} finally {
  await browser.close();
  server.close();
}
