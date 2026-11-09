export interface ApiRow {
  name: string;
  type: string;
  default?: string;
  description: string;
}

export const ATTRIBUTES: ApiRow[] = [
  { name: 'src', type: 'URL', description: 'The .glb or .gltf file to load. Draco and Meshopt compression are supported.' },
  { name: 'alt', type: 'string', default: '"3D model"', description: 'Accessible description of the model, announced by screen readers.' },
  { name: 'poster', type: 'URL', description: 'Image shown until the model has rendered.' },
  { name: 'loading', type: '"lazy" | "eager"', default: '"lazy"', description: 'lazy waits until the viewer is within 200px of the viewport.' },
  { name: 'reveal', type: '"auto" | "interaction"', default: '"auto"', description: 'interaction shows a “View in 3D” button and loads nothing until it is pressed.' },
  { name: 'camera-orbit', type: '"θ φ r"', default: '"30deg 75deg auto"', description: 'Initial camera azimuth, polar angle and distance (deg/rad, m/cm/mm or auto). Changing it animates the camera.' },
  { name: 'camera-target', type: '"x y z"', default: 'model centre', description: 'Point the camera orbits around, in model units.' },
  { name: 'field-of-view', type: 'number', default: '30', description: 'Vertical field of view in degrees (10–90).' },
  { name: 'auto-rotate', type: 'boolean', default: 'off', description: 'Slowly spin the model while idle. Disabled when the user prefers reduced motion.' },
  { name: 'auto-rotate-speed', type: 'number', default: '20', description: 'Degrees per second; negative values spin the other way.' },
  { name: 'auto-rotate-delay', type: 'number', default: '3000', description: 'Milliseconds after an interaction before auto-rotate resumes.' },
  { name: 'disable-zoom', type: 'boolean', default: 'off', description: 'Turn off scroll/pinch zoom.' },
  { name: 'disable-pan', type: 'boolean', default: 'off', description: 'Turn off right-drag / two-finger panning.' },
  { name: 'zoom-min', type: 'number', default: '0.6', description: 'Furthest zoom-out as a fraction of the framed distance (0.05–1).' },
  { name: 'zoom-max', type: 'number', default: '3', description: 'Closest zoom-in as a multiple of the framed distance (1–20).' },
  { name: 'polar-min / polar-max', type: 'angle', default: '5deg / 100deg', description: 'Limits how far above or below the model the camera can go.' },
  { name: 'environment', type: 'preset | URL', default: '"studio"', description: 'Lighting: studio, soft, warm, dusk, contrast, or an equirectangular .hdr URL.' },
  { name: 'exposure', type: 'number', default: '1', description: 'Tone-mapping exposure (0–10).' },
  { name: 'background', type: '"transparent" | "environment"', default: '"transparent"', description: 'Show the (blurred) environment behind the model.' },
  { name: 'shadow-intensity', type: 'number', default: '0.5', description: 'Opacity of the soft contact shadow (0–1).' },
  { name: 'variant', type: 'string', default: 'first variant', description: 'Name of the variant to show. Reflects the current selection.' },
  { name: 'variants', type: 'JSON', description: 'Manual variant config (see below). Also settable as a property or inline JSON.' },
  { name: 'hotspots', type: 'JSON', description: 'Hotspot definitions (see below). Also settable as a property or inline JSON.' },
  { name: 'swatches', type: '"bottom" | "top" | "left" | "right" | "none"', default: '"bottom"', description: 'Where the built-in swatch picker sits; none hides it.' },
  { name: 'swatch-shape', type: '"circle" | "square" | "pill"', default: '"circle"', description: 'Shape of each swatch chip.' },
  { name: 'swatch-labels', type: 'boolean', default: 'off', description: 'Show variant labels next to chips.' },
  { name: 'fullscreen', type: 'boolean', default: 'off', description: 'Show a fullscreen toggle (hidden where the Fullscreen API is unavailable).' },
  { name: 'ar', type: 'boolean', default: 'off', description: 'Show a “View in your space” button on iOS (Quick Look) and Android (Scene Viewer).' },
  { name: 'ios-src', type: 'URL', description: 'A .usdz for Quick Look. Without it, one is generated from the current variant on demand.' },
  { name: 'draco-decoder', type: 'URL', default: 'Google CDN', description: 'Folder containing the Draco decoder, for self-hosting.' },
];

export const MEMBERS: ApiRow[] = [
  { name: 'variant', type: 'string | null', description: 'Get or set the active variant.' },
  { name: 'variants', type: 'VariantDefinition[]', description: 'Manual variant config; takes precedence over the attribute.' },
  { name: 'hotspots', type: 'HotspotInput[]', description: 'Hotspot definitions; take precedence over the attribute.' },
  { name: 'availableVariants', type: '{ name, label, swatch }[]', description: 'Variants of the loaded model (read-only).' },
  { name: 'state', type: '"empty" | "idle" | "loading" | "ready" | "error"', description: 'Current lifecycle state; also mirrored to data-state.' },
  { name: 'whenLoaded()', type: 'Promise<void>', description: 'Resolves when the model is ready; rejects if it fails.' },
  { name: 'load()', type: 'Promise<void>', description: 'Start loading now, bypassing lazy loading and reveal="interaction".' },
  { name: 'showView(view, { duration? })', type: 'Promise<boolean>', description: 'Animate to front, back, left, right, top or bottom.' },
  { name: 'animateCamera({ orbit?, target?, duration? })', type: 'Promise<boolean>', description: 'Animate to any orbit ("90deg 60deg 1.5m" or { theta, phi, radius }). Resolves false if the user interrupts.' },
  { name: 'focusHotspot(id)', type: 'Promise<boolean>', description: 'Open a hotspot and move the camera to it.' },
  { name: 'resetCamera()', type: 'Promise<boolean>', description: 'Return to camera-orbit / camera-target.' },
  { name: 'getCameraOrbit()', type: '{ theta, phi, radius } | null', description: 'Current camera position in degrees and meters.' },
  { name: 'toDataURL(type?, quality?)', type: 'string | null', description: 'Render the current view to an image.' },
  { name: 'enterFullscreen() / exitFullscreen()', type: 'Promise<void>', description: 'Toggle fullscreen on the viewer.' },
  { name: 'activateAR()', type: 'Promise<boolean>', description: 'Open Quick Look or Scene Viewer (call from a user gesture).' },
];

export const EVENTS: ApiRow[] = [
  { name: 'load', type: '{ src, variants }', description: 'The model rendered for the first time.' },
  { name: 'error', type: '{ reason, message }', description: 'reason is load-failed, webgl-unavailable or invalid-config.' },
  { name: 'progress', type: '{ progress }', description: 'Download progress from 0 to 1.' },
  { name: 'variant-change', type: '{ name, label, source }', description: 'source is user (swatch) or api.' },
  { name: 'camera-change', type: '{ theta, phi, radius, source }', description: 'Fires every frame the camera moves; source is user, api or auto-rotate.' },
  { name: 'hotspot-select', type: '{ id, label }', description: 'A hotspot was opened.' },
  { name: 'ar-status', type: '{ mode, status }', description: 'AR launched or failed.' },
];

export const CSS_PROPERTIES: ApiRow[] = [
  { name: '--pv-accent', type: 'color', default: '#4f46e5', description: 'Selected swatch ring, buttons, progress bar, hotspot border.' },
  { name: '--pv-accent-2', type: 'color', default: '#06b6d4', description: 'End colour of the progress-bar gradient.' },
  { name: '--pv-blur', type: 'length', default: '18px', description: 'Backdrop blur of the glass controls.' },
  { name: '--pv-accent-contrast', type: 'color', default: '#ffffff', description: 'Text on accent backgrounds.' },
  { name: '--pv-surface', type: 'color', default: 'rgba(255,255,255,.72)', description: 'Swatch tray, buttons, labels.' },
  { name: '--pv-surface-foreground', type: 'color', default: '#111827', description: 'Text on surfaces.' },
  { name: '--pv-muted', type: 'color', default: '#4b5563', description: 'Secondary text.' },
  { name: '--pv-border', type: 'color', default: 'rgba(17,24,39,.12)', description: 'Hairline borders.' },
  { name: '--pv-focus-ring', type: 'color', default: '#2563eb', description: 'Keyboard focus outline.' },
  { name: '--pv-background', type: 'background', default: 'transparent', description: 'Behind the model.' },
  { name: '--pv-placeholder-background', type: 'background', default: 'light gradient', description: 'Shown while loading when there is no poster.' },
  { name: '--pv-fullscreen-background', type: 'background', default: '#f8fafc', description: 'Background in fullscreen.' },
  { name: '--pv-aspect-ratio', type: 'ratio', default: '4 / 3', description: 'Default size; any explicit height wins.' },
  { name: '--pv-radius / --pv-control-radius', type: 'length', default: '12px / 999px', description: 'Corner radii of the viewer and its controls.' },
  { name: '--pv-swatch-size / --pv-hotspot-size', type: 'length', default: '32px / 28px', description: 'Size of swatch chips and hotspot dots.' },
  { name: '--pv-hotspot-background / -foreground / -border', type: 'color', description: 'Hotspot dot colours.' },
  { name: '--pv-font-family', type: 'font', default: 'system-ui', description: 'Font for labels and messages.' },
  { name: '--pv-shadow', type: 'box-shadow', description: 'Elevation of floating controls.' },
];

export const PARTS =
  'stage, canvas, poster, placeholder, progress, toolbar, button, ar-button, fullscreen-button, reveal-button, retry-button, message, swatches, swatch, swatch-selected, hotspots, hotspot, hotspot-button, hotspot-label';

export const VARIANT_SCHEMA = `type VariantDefinition = {
  name: string;               // unique; used by variant="…" and events
  label?: string;             // shown in the UI (defaults to name)
  swatch?: string | { image: string }; // "#hex" or a thumbnail URL
  materials?: Record<string /* material name */, {
    color?: string;           // "#hex" (sRGB)
    roughness?: number;       // 0–1
    metalness?: number;       // 0–1
    emissive?: string;
    emissiveIntensity?: number;
    opacity?: number;         // 0–1
    map?: string;             // base colour texture URL
  }>;
  visibility?: Record<string /* node name */, boolean>;
};
// A definition whose name matches a KHR variant decorates it (label, swatch)
// and its patches are applied on top of the KHR material swap.`;

export const HOTSPOT_SCHEMA = `type HotspotInput = {
  id: string;                        // letters, digits, - and _
  position: [x, y, z] | "x y z";     // model units (usually meters)
  normal?: [x, y, z] | "x y z";      // surface direction; hides the hotspot's emphasis when facing away
  label: string;
  description?: string;
  orbit?: string;                    // camera orbit to animate to, e.g. "0deg 40deg 0.7m"
  view?: 'front' | 'back' | 'left' | 'right' | 'top' | 'bottom';
};
// Without orbit or view, selecting a hotspot turns the model so its normal faces the camera.`;
