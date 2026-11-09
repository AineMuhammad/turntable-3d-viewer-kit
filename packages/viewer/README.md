# @turntable/viewer

`<product-viewer>` — a lazy, accessible 3D product viewer web component for glTF/GLB models, with material variants (`KHR_materials_variants` or a JSON config), swatches, hotspots, a camera animation API, HDR lighting presets, fullscreen and AR.

```html
<script type="module" src="https://cdn.jsdelivr.net/npm/@turntable/viewer@1/dist/cdn/product-viewer.js"></script>

<product-viewer src="/models/chair.glb" alt="Lounge chair" auto-rotate fullscreen ar></product-viewer>
```

With a bundler (three.js is a peer dependency):

```bash
npm install @turntable/viewer three
```

```ts
import '@turntable/viewer/define';
```

The element is about 26 KB gzipped (three.js excluded) and loads three.js and the model only when it nears the viewport. Full documentation, live examples and Shopify/WordPress snippets are in the docs site.
