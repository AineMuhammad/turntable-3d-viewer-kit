// Minimal static file server for the exported docs site (used by `npm run preview` and Playwright).
// Usage: node scripts/serve-static.mjs <dir> [port]
import { createReadStream } from 'node:fs';
import { stat } from 'node:fs/promises';
import { createServer } from 'node:http';
import { extname, join, normalize, resolve, sep } from 'node:path';

const root = resolve(process.argv[2] ?? 'apps/docs/out');
const port = Number(process.argv[3] ?? process.env.PORT ?? 3000);

const TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json',
  '.map': 'application/json',
  '.txt': 'text/plain; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.webp': 'image/webp',
  '.ico': 'image/x-icon',
  '.glb': 'model/gltf-binary',
  '.gltf': 'model/gltf+json',
  '.hdr': 'application/octet-stream',
  '.usdz': 'model/vnd.usdz+zip',
  '.woff2': 'font/woff2',
};

async function resolveFile(urlPath) {
  const base = normalize(join(root, decodeURIComponent(urlPath)));
  if (base !== root && !base.startsWith(root + sep)) return null;
  // Next's static export writes /foo as foo.html (or foo/index.html).
  for (const candidate of [base, `${base}.html`, join(base, 'index.html')]) {
    const info = await stat(candidate).catch(() => null);
    if (info?.isFile()) return candidate;
  }
  return null;
}

createServer(async (req, res) => {
  const path = new URL(req.url ?? '/', 'http://localhost').pathname;
  const found = await resolveFile(path);
  const file = found ?? (await resolveFile('/404'));
  if (!file) {
    res.writeHead(404).end('Not found');
    return;
  }
  const info = await stat(file);
  res.writeHead(found ? 200 : 404, {
    'Content-Type': TYPES[extname(file)] ?? 'application/octet-stream',
    'Content-Length': info.size,
    'Cache-Control': 'no-cache',
  });
  createReadStream(file).pipe(res);
}).listen(port, () => console.log(`Serving ${root} at http://localhost:${port}`));
