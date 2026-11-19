# Turntable — 3D Product Viewer Starter Kit

Turntable is a 3D product viewer you can put on any storefront. One TypeScript codebase builds two npm packages: `<product-viewer>`, a web component that works on any site from a single script tag, and a typed React component. The viewer loads GLB/glTF models and includes orbit controls, material variants with swatches, hotspots, a promise-based camera API ("show the back"), HDR lighting presets, fullscreen and AR. It downloads about 26 KB gzipped before three.js, and it waits until it scrolls into view before loading three.js and the model. The kit also includes a static Next.js docs site with live examples and copy-paste snippets for plain HTML, React, Shopify Liquid and WordPress, plus demo models that a script generates (no third-party assets).

## Screenshots

<!-- Add screenshots here: docs home (hero viewer), variants example, hotspots example, showcase on mobile. -->

## Features

- **Web component + React** from one codebase, both publishable to npm. Web component: ESM for bundlers (three.js shared with your app) and a CDN build that needs one `<script type="module">` tag.
- **GLB/glTF loading** with Draco and Meshopt support, automatic framing, a poster image while loading, a progress bar, and error, empty and retry states.
- **Orbit controls**: drag, pinch and scroll, plus keyboard (arrows, +/−, Home). Zoom limits, polar-angle limits and optional panning are configurable. Auto-rotate pauses on interaction.
- **Material variants**: `KHR_materials_variants` works out of the box, with swatches coloured from each variant's material. For models without the extension, a JSON **manual variant config** patches materials by name (colour, roughness, metalness, emissive, opacity, texture) and toggles node visibility.
- **Configurable swatch UI**: any edge or hidden, circle/square/pill, optional labels, image swatches, ARIA radio group with arrow-key navigation, and `::part()` styling.
- **Hotspots** with labels and descriptions. They fade when facing away, and selecting one turns the camera to it (named view, explicit orbit, or its surface normal).
- **Camera API**: `showView('back')`, `animateCamera({ orbit, target, duration })`, `focusHotspot(id)`, `resetCamera()`, `getCameraOrbit()` and `camera-change` events.
- **Lighting**: five HDR environment presets generated on the GPU (studio, soft, warm, dusk, contrast), custom `.hdr` files, exposure, an environment backdrop and a soft contact shadow.
- **Fullscreen and AR**: AR Quick Look on iOS (uses `ios-src`, or generates a USDZ of the current variant) and Scene Viewer on Android.
- **Performance**: lazy initialisation within 200px of the viewport, `reveal="interaction"` for tap-to-load, rendering only when something changes, and a paused render loop while off-screen. A **size budget** in CI keeps the web component under 150 KB gzipped, excluding three.js.
- **Accessible and rebrandable**: screen reader labels and live announcements, visible focus rings, reduced-motion support, 44px touch targets, and every colour, radius and size exposed as a `--pv-*` CSS variable.
- **Docs site**: Next.js static export with live examples, an API reference, a showcase built from the seeded demo catalog, and copy-paste snippets for HTML, React, Shopify and WordPress.

## Stack

| Area | Choice |
| --- | --- |
| Viewer | TypeScript (strict), three.js (peer dependency), zod (`zod/mini`) for config validation, esbuild |
| React wrapper | React 18.2+ / 19, esbuild |
| Docs | Next.js 16 (App Router, `output: 'export'`), Tailwind CSS 4, Shiki (build-time highlighting) |
| Demo content | glTF Transform + three.js geometry (seed script), Playwright-rendered posters |
| Tests | Vitest (+ jsdom), Playwright (Chromium, WebGL via SwiftShader) |
| Quality | ESLint 9 + typescript-eslint, TypeScript 6, GitHub Actions |
| Hosting | Any static host; `vercel.json` included |

There is no database or server. The brief asked for none, so the usual Postgres/Drizzle setup is left out (see [DECISIONS.md](DECISIONS.md)).

## Quickstart

Requires Node.js 20.19+ (22 recommended, see `.nvmrc`).

```bash
npm install                              # install all workspaces
cp .env.example apps/docs/.env.local     # optional: every variable has a default
npm run seed                             # optional: regenerate demo models + catalog (already committed)
npm run build:packages                   # build the web component and React packages
npm run dev                              # docs at http://localhost:3000, packages rebuild on change
```

Tests:

```bash
npx playwright install chromium          # once
npm run build && npm run test:e2e        # e2e runs against the static export
npm run lint && npm run typecheck && npm test && npm run size
```

`npm run posters` re-renders the poster images from the models. It needs `npm run build:packages` first.

## Environment variables

All of them are optional and public (they are inlined at build time). Put local overrides in `apps/docs/.env.local`.

| Variable | Default | Purpose |
| --- | --- | --- |
| `NEXT_PUBLIC_SITE_URL` | `http://localhost:3000` | Canonical URL of the docs site, used for metadata and `sitemap.xml`. |
| `NEXT_PUBLIC_CDN_URL` | `https://cdn.jsdelivr.net/npm/@turntable/viewer@1/dist/cdn` | Base URL that copy-paste snippets load the web component from. Point it at your published package. |
| `E2E_PORT` | `3110` | Port the Playwright tests serve the static export on. |

## Deploying the docs to Vercel

1. Push the repository to GitHub and import it in Vercel.
2. Keep **Root Directory** set to the repository root. `vercel.json` already sets install `npm ci`, build `npm run build` and output `apps/docs/out`, with clean URLs.
3. Add `NEXT_PUBLIC_SITE_URL` (your production URL) and, once you've published the package, `NEXT_PUBLIC_CDN_URL`.
4. Deploy. The output is plain static files, so the same `apps/docs/out` folder also works on Netlify, Cloudflare Pages, S3 or any web server.

## Publishing the packages to npm

1. Rename the scope: replace `@turntable/` in `packages/*/package.json`, `apps/docs/package.json`, `packages/react/src`, `apps/docs/src` and the snippets in `apps/docs/src/lib` (search for `@turntable`).
2. `npm run build:packages && npm run size`
3. `npm publish -w @your-scope/viewer --access public`, then `npm publish -w @your-scope/react --access public`.

After publishing, the CDN build is available at `https://cdn.jsdelivr.net/npm/@your-scope/viewer@1/dist/cdn/product-viewer.js`.

## Project structure

```
.
├── packages/
│   ├── viewer/                  # @turntable/viewer: the <product-viewer> web component
│   │   ├── src/core/            # pure logic: attributes, orbit maths, variants, hotspots, AR (unit tested)
│   │   ├── src/element/         # the custom element: lifecycle, lazy init, public API, events
│   │   ├── src/ui/              # shadow DOM template, styles (--pv-* tokens), swatches, hotspot layer, icons
│   │   ├── src/render/          # lazily loaded three.js runtime: renderer, camera rig, environments, variant applier
│   │   ├── build.mjs            # esbuild: dist/ (three external) + dist/cdn/ (three bundled, lazy chunk)
│   │   └── test/
│   └── react/                   # @turntable/react: <ProductViewer> wrapper
│       ├── src/                 # props → attributes, events → callbacks, ref → element
│       └── test/
├── apps/docs/                   # Next.js static docs site
│   ├── src/app/                 # routes: home, docs, API, examples/[slug], integrations/[slug], showcase
│   ├── src/demos/               # live example components
│   ├── src/lib/                 # snippets, integrations (Shopify/WordPress), API reference data, catalog, env
│   ├── src/data/catalog.json    # generated demo catalog
│   └── public/                  # models/, posters/, playground/ (plain HTML page), cdn/ (copied at build)
├── scripts/
│   ├── seed/                    # builds the demo GLBs (armchair with KHR variants, mug, lamp) + catalog
│   ├── render-posters.ts        # renders posters with the built viewer in headless Chromium
│   ├── check-size.mjs           # 150 KB gzip budget check
│   └── serve-static.mjs         # tiny static server for preview and e2e
├── e2e/                         # Playwright specs (web component page, React pages, site, 375px)
└── .github/workflows/ci.yml     # lint, build, typecheck, unit, size, docs build, e2e
```

## Customising

**Branding.** The viewer reads only `--pv-*` custom properties (including `--pv-accent-2` for gradients and `--pv-blur` for the glass controls). Set them on `product-viewer` or any ancestor (`--pv-accent`, `--pv-surface`, `--pv-radius`, `--pv-swatch-size` and so on; the full list is on the API reference page). For deeper changes, style shadow parts such as `product-viewer::part(swatch)`. The docs site's palette is a set of CSS variables at the top of `apps/docs/src/app/globals.css`: light tokens in `:root`, dark tokens for the OS preference and for `[data-theme="dark"]`. It maps onto the viewer's variables. The theme toggle in the header switches between system, light and dark.

**Your own models.** Drop `.glb` files anywhere you can serve them and set `src`. Use meters, +Y up and the front facing +Z. Name materials clearly so manual variants can target them. Variants authored with `KHR_materials_variants` appear automatically.

**Variants.** Pass a `VariantDefinition[]` (React `variants` prop, element `variants` property, `variants` attribute, or an inline `<script type="application/json">` child). An entry whose `name` matches a KHR variant adds a label or swatch to it. Other entries become their own variants. The validation rules live in `packages/viewer/src/core/variants.ts`.

**Hotspots.** Same input routes as variants. Positions are in model units. Add a `normal` so a hotspot fades when it faces away and the camera can turn towards it. Add `view` or `orbit` to choose exactly where the camera goes.

**Lighting presets.** Presets are data in `packages/viewer/src/render/environments.ts` (gradient colours plus soft-box panels). Add one there, then add its name to `ENVIRONMENT_PRESETS` in `core/attributes.ts`.

**Tag name.** `import { defineProductViewer } from '@turntable/viewer'; defineProductViewer('acme-viewer');` registers the element under your own tag name. The CDN build registers `product-viewer`.

**Docs content.** Example snippets are in `apps/docs/src/lib/examples.ts`, the Shopify/WordPress code is in `lib/integrations.ts`, the API tables are in `lib/api-reference.ts` and the navigation is in `lib/nav.ts`. Demo products come from `scripts/seed/catalog.ts`; run `npm run seed` after editing it.

## License

Commercial license — see [LICENSE.md](LICENSE.md). Not for redistribution or resale as source code. Third-party credits are in [CREDITS.md](CREDITS.md).
