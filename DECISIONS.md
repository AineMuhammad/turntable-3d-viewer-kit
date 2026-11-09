# Decisions

These are choices made where the brief left room, or where it conflicted with the default kit standards.

## Scope and stack

1. **No database, no Postgres, no Drizzle.** The brief says "No database", which overrides the default stack. As a result, CI has no Postgres service container and `.env.example` holds only optional public variables. The "seed script with realistic demo data" generates the demo models, posters and a product catalog (`apps/docs/src/data/catalog.json`) in place of database rows.
2. **Zod at the input boundary.** There is no server, so validation sits where untrusted input enters. In the component that means the `variants` and `hotspots` attributes, properties and inline JSON (`zod/mini` keeps it small). In the docs it means environment variables and the catalog, which are checked at build time.
3. **npm workspaces monorepo**: `packages/viewer`, `packages/react` and `apps/docs`. The package names `@turntable/viewer` and `@turntable/react` are placeholders to rename before publishing (the README explains how).
4. **TypeScript 6.0, not 7.** TypeScript 7 (the native port) is current, but typescript-eslint supports only versions below 6.1, so the kit is pinned to `~6.0.3`. ESLint stays on 9.x because `eslint-config-next`'s React plugin doesn't support 10 yet.
5. **The packages are built with esbuild, not Vite.** Vite 8 (Rolldown) produced a 2.4 MB three.js chunk for the CDN build, against 740 KB from esbuild for the same input. esbuild with code splitting gives predictable output for both builds.

## Builds and size

6. **Two outputs from one source.** `dist/` is ESM for bundlers, with `three` external so apps share one copy. `dist/cdn/` is the "one script tag" build: `<script type="module">` with three.js bundled into a chunk that is imported lazily. A module script is the only way to code-split from a single tag. Classic `<script>` (UMD) is not provided.
7. **The size budget counts all of the component's own code, eagerly or lazily loaded, gzipped, with three.js excluded.** It is currently about 26 KB against the 150 KB budget. `npm run size` enforces it in CI. three.js addons (GLTFLoader, OrbitControls, USDZExporter and so on) are counted as three.js.
8. **Lazy initialisation.** An `IntersectionObserver` with a 200px root margin triggers the runtime import. `loading="eager"` starts at once and `reveal="interaction"` waits for a tap. The render loop pauses off-screen and frames render only when something changed.

## Rendering

9. **The HDRI presets are generated, not downloaded.** Five presets (studio, soft, warm, dusk, contrast) are rendered on the GPU into half-float PMREM maps: three.js `RoomEnvironment`, plus gradient domes with emissive soft boxes. This avoids shipping several MB of HDR files or tracking image licenses. Custom equirectangular `.hdr` files are supported through `environment="/path.hdr"`. EXR is not.
10. **The ground shadow is a soft radial blob, not a shadow map.** It is cheaper on mobile and reads well for product shots. Its strength is set by `shadow-intensity`.
11. **Neutral tone mapping** (Khronos PBR Neutral) is used because it keeps product colours close to their authored values.
12. **The Draco decoder defaults to Google's CDN** (`gstatic.com`, v1.5.7). It is fetched only for Draco-compressed files, and `draco-decoder` lets you self-host it. The Meshopt decoder is bundled.

## Variants and swatches

13. **Initial variant.** When `variant` is not set, the first variant is selected, so swatches always show a selection and the model matches it.
14. **KHR and manual variants merge.** A manual entry whose `name` matches a KHR variant decorates it (label, swatch) and its patches are applied on top of the KHR material swap. Other manual entries are listed after the KHR variants.
15. **Swatch colour for KHR variants** is the sRGB conversion of the base colour factor of the first material the variant maps to. Textured materials fall back to a text label unless the config supplies a `swatch`.
16. **The `variant` property reflects to the attribute**, so React can drive it as a prop. If the shopper clicks a built-in swatch, the element changes and fires `variant-change(source: 'user')`. Controlled React usage syncs state from that event, as the docs demo shows.

## Hotspots and camera

17. **Hotspots are configured as data** (property, JSON attribute or inline `<script type="application/json">`), not as light-DOM children. Data works the same from React, Liquid and PHP, and it validates cleanly. The trade-off is that hotspot markup can't be fully customised; it is styled through `::part(hotspot-button)` and `::part(hotspot-label)` and the `--pv-hotspot-*` variables.
18. **Hotspots facing away fade to 35% opacity** instead of disappearing, so they stay reachable by keyboard. Selecting one turns the camera towards it.
19. **Zoom limits are relative to the auto-framed distance**: `zoom-min` is the furthest zoom-out as a fraction, `zoom-max` the closest zoom-in as a multiple. This works for any model scale without knowing its size in meters.
20. **`camera-change` fires on every frame the camera moves**, including during auto-rotate. It carries a `source` so listeners can filter.
21. **With `prefers-reduced-motion`**, auto-rotate is disabled and camera moves are instant.

## AR and fullscreen

22. **iOS** uses AR Quick Look with `ios-src` if provided. Otherwise it generates a USDZ of the current scene, including the active variant, with three.js' `USDZExporter` on tap. Some iOS versions need the link opened directly from the gesture, so production sites should supply `ios-src` (Shopify generates one automatically, and the Liquid snippet uses it).
23. **Android** uses Scene Viewer with the original `src`. Scene Viewer can't receive variant changes, so Android AR shows the model's default materials. WebXR is not implemented.
24. **The AR button appears only on devices that can use it.** The fullscreen button is hidden where the Fullscreen API is unavailable (iPhone Safari).

## Demo content

25. **The demo models are generated by code** (`scripts/seed`): an armchair with four KHR variants that swap fabric and leg wood, a mug for the manual-variant demo, and a lamp for hotspots. Because they are built from code, the kit contains no third-party assets. Hotspot positions are computed from the same dimensions as the geometry. The generated files are committed so a fresh clone works without running the seed.
26. **The posters are rendered with the viewer itself** (`npm run posters`), so they match what users see on first render.

## Docs and tests

27. **The docs are a static export.** Code is highlighted with Shiki at build time, so no highlighter ships to the browser. Dark mode follows the OS. The plain-HTML playground (`public/playground/web-component.html`) loads the real CDN build from `/cdn`, which is copied from the package at build time.
28. **E2E tests run against the static export** using a dependency-free static server, in Chromium only (WebGL through SwiftShader). They cover the web component build (plain HTML page) and the React build (docs example pages), plus the site, empty/error states and 375px layouts. Firefox and WebKit are left out of CI to keep it fast; the component uses only standard APIs.
29. **Variant switches are verified by rendered output.** E2E tests compare `toDataURL()` snapshots before and after a switch, so they check what is actually drawn as well as the attributes.

## Visual design

30. **Visual language.** The look is a "glass and light" style: frosted glass surfaces, an indigo-to-cyan accent gradient, a subtle engineering grid and aurora glow behind page tops, hairline gradient borders, and mono labels for metadata. It is built only from CSS variables, so a rebrand is a token edit.
31. **Light, dark and system themes.** The header toggle cycles system → light → dark. The choice is a per-browser preference stored in `localStorage`, and a tiny inline script applies it before first paint so there's no flash. Without a stored choice, the site follows the OS.
32. **No web fonts.** The system font stack is used, so there's no font licensing to track and no extra download. Mono labels use the platform's monospace font.
33. **The viewer's default controls match the docs:** glass swatch tray and labels, an offset ring on the selected swatch, a radar "ping" on hotspots (turned off for reduced motion and for hotspots facing away), a gradient progress bar and a shimmer placeholder. All of it is still driven by `--pv-*` variables; `--pv-accent-2` (gradient end) and `--pv-blur` (glass blur) are new.
