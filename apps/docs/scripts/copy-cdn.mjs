// Copies the CDN build of the web component into public/cdn so the docs can
// serve plain-HTML examples exactly as a customer's site would load them.
import { cp, rm, stat } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';

const source = fileURLToPath(new URL('../../../packages/viewer/dist/cdn', import.meta.url));
const target = fileURLToPath(new URL('../public/cdn', import.meta.url));

if (!(await stat(source).catch(() => null))) {
  console.error('Missing packages/viewer/dist/cdn. Run `npm run build:packages` from the repo root first.');
  process.exit(1);
}
await rm(target, { recursive: true, force: true });
await cp(source, target, { recursive: true, filter: (path) => !path.endsWith('.map') });
console.log('Copied web component CDN build to public/cdn');
