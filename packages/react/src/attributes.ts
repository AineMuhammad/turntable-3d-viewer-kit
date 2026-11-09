import type { EnvironmentPreset, SwatchPosition, SwatchShape } from '@turntable/viewer';

/** Props that map 1:1 onto <product-viewer> attributes. */
export interface ViewerAttributeProps {
  src?: string;
  alt?: string;
  poster?: string;
  loading?: 'lazy' | 'eager';
  reveal?: 'auto' | 'interaction';
  /** "theta phi radius", e.g. "30deg 75deg 2.5m". */
  cameraOrbit?: string;
  /** "x y z" in model units. */
  cameraTarget?: string;
  fieldOfView?: number;
  autoRotate?: boolean;
  /** Degrees per second; negative spins the other way. */
  autoRotateSpeed?: number;
  /** Milliseconds to wait after interaction before spinning again. */
  autoRotateDelay?: number;
  disableZoom?: boolean;
  disablePan?: boolean;
  /** Furthest zoom-out as a fraction of the framed distance (0.05–1). */
  zoomMin?: number;
  /** Closest zoom-in as a multiple of the framed distance (1–20). */
  zoomMax?: number;
  /** Lowest/highest camera polar angle, e.g. "10deg" or a number of degrees. */
  polarMin?: string | number;
  polarMax?: string | number;
  /** A preset name or the URL of an equirectangular .hdr file. */
  environment?: EnvironmentPreset | (string & {});
  exposure?: number;
  background?: 'transparent' | 'environment';
  shadowIntensity?: number;
  variant?: string;
  swatches?: SwatchPosition;
  swatchShape?: SwatchShape;
  swatchLabels?: boolean;
  fullscreen?: boolean;
  ar?: boolean;
  iosSrc?: string;
  dracoDecoder?: string;
}

const ATTRIBUTE_NAMES: Record<keyof ViewerAttributeProps, string> = {
  src: 'src',
  alt: 'alt',
  poster: 'poster',
  loading: 'loading',
  reveal: 'reveal',
  cameraOrbit: 'camera-orbit',
  cameraTarget: 'camera-target',
  fieldOfView: 'field-of-view',
  autoRotate: 'auto-rotate',
  autoRotateSpeed: 'auto-rotate-speed',
  autoRotateDelay: 'auto-rotate-delay',
  disableZoom: 'disable-zoom',
  disablePan: 'disable-pan',
  zoomMin: 'zoom-min',
  zoomMax: 'zoom-max',
  polarMin: 'polar-min',
  polarMax: 'polar-max',
  environment: 'environment',
  exposure: 'exposure',
  background: 'background',
  shadowIntensity: 'shadow-intensity',
  variant: 'variant',
  swatches: 'swatches',
  swatchShape: 'swatch-shape',
  swatchLabels: 'swatch-labels',
  fullscreen: 'fullscreen',
  ar: 'ar',
  iosSrc: 'ios-src',
  dracoDecoder: 'draco-decoder',
};

export const ATTRIBUTE_PROP_KEYS = Object.keys(ATTRIBUTE_NAMES) as (keyof ViewerAttributeProps)[];

/**
 * Converts camelCase props to the element's kebab-case attributes. Booleans
 * become present ("") or absent, matching HTML boolean attribute semantics.
 */
export function toAttributes(props: ViewerAttributeProps): Record<string, string> {
  const attributes: Record<string, string> = {};
  for (const key of ATTRIBUTE_PROP_KEYS) {
    const value = props[key];
    if (value === undefined || value === null || value === false) continue;
    attributes[ATTRIBUTE_NAMES[key]] = value === true ? '' : String(value);
  }
  return attributes;
}
