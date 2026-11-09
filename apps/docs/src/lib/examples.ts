import { SITE } from './site';

export interface ExampleSnippets {
  html: string;
  react: string;
}

export interface Example {
  slug: string;
  title: string;
  summary: string;
  snippets: ExampleSnippets;
}

const script = `<script type="module" src="${SITE.cdnScript}"></script>`;

export const EXAMPLES: Example[] = [
  {
    slug: 'basic',
    title: 'Basic viewer',
    summary:
      'Load a GLB with a poster, a starting camera angle and idle auto-rotate. Drag to orbit, scroll or pinch to zoom, or focus the model and use the arrow keys.',
    snippets: {
      html: `${script}

<product-viewer
  src="/models/armchair.glb"
  poster="/posters/armchair.webp"
  alt="Hollis lounge chair in sand upholstery"
  camera-orbit="30deg 75deg auto"
  auto-rotate
></product-viewer>`,
      react: `import { ProductViewer } from '@turntable/react';

export function ChairViewer() {
  return (
    <ProductViewer
      src="/models/armchair.glb"
      poster="/posters/armchair.webp"
      alt="Hollis lounge chair in sand upholstery"
      cameraOrbit="30deg 75deg auto"
      autoRotate
    />
  );
}`,
    },
  },
  {
    slug: 'variants',
    title: 'Material variants (KHR_materials_variants)',
    summary:
      'Models that ship the KHR_materials_variants extension get swatches automatically, coloured from each variant’s material. Drive the variant from your own UI with the variant attribute/prop and listen for variant-change.',
    snippets: {
      html: `${script}

<product-viewer
  id="chair"
  src="/models/armchair.glb"
  alt="Hollis lounge chair"
  variant="Charcoal"
  swatch-labels
></product-viewer>

<script type="module">
  const viewer = document.getElementById('chair');

  viewer.addEventListener('load', () => {
    console.log(viewer.availableVariants); // [{ name: 'Sand', label: 'Sand', swatch: {...} }, ...]
  });

  viewer.addEventListener('variant-change', (event) => {
    console.log('Now showing', event.detail.label, 'via', event.detail.source);
  });

  // From your own buttons or the product form:
  // viewer.variant = 'Sage';
</script>`,
      react: `import { useState } from 'react';
import { ProductViewer } from '@turntable/react';

const FINISHES = ['Sand', 'Charcoal', 'Sage', 'Terracotta'];

export function ChairConfigurator() {
  const [finish, setFinish] = useState('Charcoal');

  return (
    <>
      <ProductViewer
        src="/models/armchair.glb"
        alt="Hollis lounge chair"
        variant={finish}
        swatchLabels
        onVariantChange={({ name }) => setFinish(name)}
      />
      <fieldset>
        <legend>Upholstery</legend>
        {FINISHES.map((name) => (
          <button key={name} aria-pressed={finish === name} onClick={() => setFinish(name)}>
            {name}
          </button>
        ))}
      </fieldset>
    </>
  );
}`,
    },
  },
  {
    slug: 'manual-variants',
    title: 'Manual variants & swatch UI',
    summary:
      'For models without the extension, describe variants as material patches (by material name) and node visibility. Swatches can sit on any edge, be circles, squares or pills, show labels, or be hidden in favour of your own UI.',
    snippets: {
      html: `${script}

<product-viewer
  src="/models/mug.glb"
  alt="Fold stoneware mug"
  swatches="bottom"
  swatch-shape="circle"
  swatch-labels
>
  <script type="application/json">
    {
      "variants": [
        { "name": "cloud", "label": "Cloud", "swatch": "#f1ede6",
          "materials": { "Glaze": { "color": "#f1ede6", "roughness": 0.28 } } },
        { "name": "ink", "label": "Ink", "swatch": "#1f2a44",
          "materials": { "Glaze": { "color": "#1f2a44", "roughness": 0.18 } } },
        { "name": "matte-black", "label": "Matte black", "swatch": "#26262a",
          "materials": {
            "Glaze": { "color": "#26262a", "roughness": 0.85 },
            "Clay": { "color": "#6f5a48" }
          } }
      ]
    }
  </script>
</product-viewer>`,
      react: `import { ProductViewer, type VariantDefinition } from '@turntable/react';

// Defined outside the component so the array is stable between renders.
const GLAZES: VariantDefinition[] = [
  { name: 'cloud', label: 'Cloud', swatch: '#f1ede6', materials: { Glaze: { color: '#f1ede6', roughness: 0.28 } } },
  { name: 'ink', label: 'Ink', swatch: '#1f2a44', materials: { Glaze: { color: '#1f2a44', roughness: 0.18 } } },
  {
    name: 'matte-black',
    label: 'Matte black',
    swatch: '#26262a',
    materials: { Glaze: { color: '#26262a', roughness: 0.85 }, Clay: { color: '#6f5a48' } },
  },
];

export function MugViewer() {
  return (
    <ProductViewer
      src="/models/mug.glb"
      alt="Fold stoneware mug"
      variants={GLAZES}
      swatches="bottom"
      swatchShape="circle"
      swatchLabels
    />
  );
}`,
    },
  },
  {
    slug: 'hotspots',
    title: 'Hotspots & camera animation',
    summary:
      'Pin labelled hotspots to points on the model. Selecting one opens its description and turns the camera towards it. The camera API animates to named views ("show the back"), explicit orbits, or a hotspot.',
    snippets: {
      html: `${script}

<product-viewer id="lamp" src="/models/lamp.glb" alt="Arden table lamp">
  <script type="application/json">
    {
      "hotspots": [
        { "id": "shade", "position": [0, 0.42, 0.13], "normal": [0, 0.33, 1],
          "label": "Hand-stitched linen shade",
          "description": "Belgian linen diffuses light into a warm, even glow." },
        { "id": "cable", "position": [0, 0.009, -0.14], "normal": [0, 0.5, -1],
          "label": "Braided fabric cable", "view": "back" }
      ]
    }
  </script>
</product-viewer>

<button type="button" data-view="front">Front</button>
<button type="button" data-view="back">Show the back</button>
<button type="button" data-hotspot="shade">Shade detail</button>

<script type="module">
  const lamp = document.getElementById('lamp');
  document.querySelectorAll('[data-view]').forEach((button) =>
    button.addEventListener('click', () => lamp.showView(button.dataset.view)),
  );
  document.querySelector('[data-hotspot]').addEventListener('click', () => lamp.focusHotspot('shade'));
  lamp.addEventListener('hotspot-select', (event) => console.log('Selected', event.detail.id));

  // Any orbit, animated over 1.2s:
  // await lamp.animateCamera({ orbit: '120deg 60deg 0.9m', duration: 1200 });
</script>`,
      react: `import { useRef } from 'react';
import { ProductViewer, type HotspotInput, type ProductViewerElement } from '@turntable/react';

const HOTSPOTS: HotspotInput[] = [
  {
    id: 'shade',
    position: [0, 0.42, 0.13],
    normal: [0, 0.33, 1],
    label: 'Hand-stitched linen shade',
    description: 'Belgian linen diffuses light into a warm, even glow.',
  },
  { id: 'cable', position: [0, 0.009, -0.14], normal: [0, 0.5, -1], label: 'Braided fabric cable', view: 'back' },
];

export function LampViewer() {
  const viewer = useRef<ProductViewerElement>(null);

  return (
    <>
      <ProductViewer ref={viewer} src="/models/lamp.glb" alt="Arden table lamp" hotspots={HOTSPOTS} />
      <button onClick={() => viewer.current?.showView('back')}>Show the back</button>
      <button onClick={() => viewer.current?.focusHotspot('shade')}>Shade detail</button>
      <button onClick={() => viewer.current?.resetCamera()}>Reset</button>
    </>
  );
}`,
    },
  },
  {
    slug: 'camera',
    title: 'Controls & zoom limits',
    summary:
      'Limit how far shoppers can zoom and how high or low they can orbit, tune auto-rotate, and read the live camera position from camera-change events.',
    snippets: {
      html: `${script}

<product-viewer
  id="viewer"
  src="/models/armchair.glb"
  alt="Hollis lounge chair"
  zoom-min="0.8"
  zoom-max="2"
  polar-min="40deg"
  polar-max="95deg"
  disable-pan
  auto-rotate
  auto-rotate-speed="30"
  auto-rotate-delay="2000"
></product-viewer>

<script type="module">
  document.getElementById('viewer').addEventListener('camera-change', (event) => {
    const { theta, phi, radius, source } = event.detail; // degrees, degrees, meters
    console.log(theta, phi, radius, source); // source: 'user' | 'api' | 'auto-rotate'
  });
</script>`,
      react: `import { ProductViewer } from '@turntable/react';

export function LimitedViewer() {
  return (
    <ProductViewer
      src="/models/armchair.glb"
      alt="Hollis lounge chair"
      zoomMin={0.8}
      zoomMax={2}
      polarMin="40deg"
      polarMax="95deg"
      disablePan
      autoRotate
      autoRotateSpeed={30}
      autoRotateDelay={2000}
      onCameraChange={({ theta, phi, radius }) => console.log(theta, phi, radius)}
    />
  );
}`,
    },
  },
  {
    slug: 'environment',
    title: 'Lighting & environments',
    summary:
      'Five built-in HDR lighting presets are generated on the GPU, so there are no image files to host. Use your own equirectangular .hdr for exact lighting, adjust exposure and the contact shadow, or show the environment as a blurred backdrop.',
    snippets: {
      html: `${script}

<!-- Presets: studio (default), soft, warm, dusk, contrast -->
<product-viewer
  src="/models/mug.glb"
  alt="Fold stoneware mug"
  environment="warm"
  exposure="1.1"
  shadow-intensity="0.7"
></product-viewer>

<!-- Your own HDRI, shown behind the model -->
<product-viewer
  src="/models/mug.glb"
  alt="Fold stoneware mug"
  environment="/hdri/showroom.hdr"
  background="environment"
></product-viewer>`,
      react: `import { ProductViewer } from '@turntable/react';

export function LitMug() {
  return (
    <ProductViewer
      src="/models/mug.glb"
      alt="Fold stoneware mug"
      environment="warm"
      exposure={1.1}
      shadowIntensity={0.7}
    />
  );
}`,
    },
  },
  {
    slug: 'ar-fullscreen',
    title: 'AR & fullscreen',
    summary:
      'Add ar to show a “View in your space” button on supported phones: AR Quick Look on iOS (USDZ generated on the fly, or your own ios-src) and Scene Viewer on Android. Add fullscreen for an expand button.',
    snippets: {
      html: `${script}

<product-viewer
  src="/models/armchair.glb"
  ios-src="/models/armchair.usdz"
  alt="Hollis lounge chair"
  ar
  fullscreen
></product-viewer>

<script type="module">
  const viewer = document.querySelector('product-viewer');
  viewer.addEventListener('ar-status', (event) => {
    console.log(event.detail.mode, event.detail.status); // 'quick-look' | 'scene-viewer', 'launched' | 'failed'
  });
  // viewer.activateAR();  viewer.enterFullscreen();
</script>`,
      react: `import { ProductViewer } from '@turntable/react';

export function ArViewer() {
  return (
    <ProductViewer
      src="/models/armchair.glb"
      iosSrc="/models/armchair.usdz"
      alt="Hollis lounge chair"
      ar
      fullscreen
      onArStatus={({ mode, status }) => console.log(mode, status)}
    />
  );
}`,
    },
  },
  {
    slug: 'lazy-loading',
    title: 'Lazy loading & posters',
    summary:
      'Viewers initialise when they come within 200px of the viewport, so three.js and the model download only when needed. Use reveal="interaction" to wait for a tap, or loading="eager" for above-the-fold heroes.',
    snippets: {
      html: `${script}

<!-- Default: loads when scrolled near the viewport -->
<product-viewer src="/models/lamp.glb" poster="/posters/lamp.webp" alt="Arden table lamp"></product-viewer>

<!-- Shows the poster and a "View in 3D" button; nothing loads until it's pressed -->
<product-viewer
  src="/models/lamp.glb"
  poster="/posters/lamp.webp"
  alt="Arden table lamp"
  reveal="interaction"
></product-viewer>

<!-- Hero: start immediately -->
<product-viewer src="/models/armchair.glb" alt="Hollis lounge chair" loading="eager"></product-viewer>`,
      react: `import { ProductViewer } from '@turntable/react';

export function LampOnDemand() {
  return (
    <ProductViewer
      src="/models/lamp.glb"
      poster="/posters/lamp.webp"
      alt="Arden table lamp"
      reveal="interaction"
      onProgress={({ progress }) => console.log(Math.round(progress * 100) + '%')}
    />
  );
}`,
    },
  },
];

export function getExample(slug: string): Example | undefined {
  return EXAMPLES.find((example) => example.slug === slug);
}
