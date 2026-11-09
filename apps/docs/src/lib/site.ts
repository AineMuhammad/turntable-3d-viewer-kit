import * as z from 'zod';

// Public, build-time configuration. Validated once so a typo fails the build instead of shipping broken links.
const env = z
  .object({
    NEXT_PUBLIC_SITE_URL: z.url().default('http://localhost:3000'),
    NEXT_PUBLIC_CDN_URL: z.url().default('https://cdn.jsdelivr.net/npm/@turntable/viewer@1/dist/cdn'),
  })
  .parse({
    NEXT_PUBLIC_SITE_URL: process.env.NEXT_PUBLIC_SITE_URL || undefined,
    NEXT_PUBLIC_CDN_URL: process.env.NEXT_PUBLIC_CDN_URL || undefined,
  });

export const SITE = {
  name: 'Turntable',
  tagline: 'A 3D product viewer for any website',
  description:
    'Drop-in 3D product viewer: a <product-viewer> web component and a React component with variants, hotspots, AR and lazy loading.',
  url: env.NEXT_PUBLIC_SITE_URL.replace(/\/$/, ''),
  cdnScript: `${env.NEXT_PUBLIC_CDN_URL.replace(/\/$/, '')}/product-viewer.js`,
  npm: { viewer: '@turntable/viewer', react: '@turntable/react' },
};
