import { DEFAULT_ORBIT, mergeOrbit, parseOrbit, type Orbit } from './orbit';
import { degrees, parseAngle, parseVec3, type Vec3 } from './units';

export const ENVIRONMENT_PRESETS = ['studio', 'soft', 'warm', 'dusk', 'contrast'] as const;
export type EnvironmentPreset = (typeof ENVIRONMENT_PRESETS)[number];

export const SWATCH_POSITIONS = ['bottom', 'top', 'left', 'right', 'none'] as const;
export type SwatchPosition = (typeof SWATCH_POSITIONS)[number];

export const SWATCH_SHAPES = ['circle', 'square', 'pill'] as const;
export type SwatchShape = (typeof SWATCH_SHAPES)[number];

export const LOADING_MODES = ['lazy', 'eager'] as const;
export type LoadingMode = (typeof LOADING_MODES)[number];

export const REVEAL_MODES = ['auto', 'interaction'] as const;
export type RevealMode = (typeof REVEAL_MODES)[number];

export const BACKGROUND_MODES = ['transparent', 'environment'] as const;
export type BackgroundMode = (typeof BACKGROUND_MODES)[number];

/** Every attribute the element observes, kebab-case as written in HTML. */
export const OBSERVED_ATTRIBUTES = [
  'src',
  'alt',
  'poster',
  'loading',
  'reveal',
  'camera-orbit',
  'camera-target',
  'field-of-view',
  'auto-rotate',
  'auto-rotate-speed',
  'auto-rotate-delay',
  'disable-zoom',
  'disable-pan',
  'zoom-min',
  'zoom-max',
  'polar-min',
  'polar-max',
  'environment',
  'exposure',
  'background',
  'shadow-intensity',
  'variant',
  'variants',
  'hotspots',
  'swatches',
  'swatch-shape',
  'swatch-labels',
  'fullscreen',
  'ar',
  'ios-src',
  'draco-decoder',
] as const;

export type ObservedAttribute = (typeof OBSERVED_ATTRIBUTES)[number];

/** Resolved, validated settings derived from the element's attributes. */
export interface ViewerOptions {
  src: string | null;
  alt: string;
  poster: string | null;
  loading: LoadingMode;
  reveal: RevealMode;
  cameraOrbit: Orbit;
  cameraTarget: Vec3 | null;
  fieldOfView: number;
  autoRotate: boolean;
  autoRotateSpeed: number;
  autoRotateDelay: number;
  zoomEnabled: boolean;
  panEnabled: boolean;
  zoomMin: number;
  zoomMax: number;
  polarMin: number;
  polarMax: number;
  environment: EnvironmentPreset | { url: string };
  exposure: number;
  background: BackgroundMode;
  shadowIntensity: number;
  variant: string | null;
  swatches: SwatchPosition;
  swatchShape: SwatchShape;
  swatchLabels: boolean;
  fullscreen: boolean;
  ar: boolean;
  iosSrc: string | null;
  dracoDecoder: string;
}

export const DEFAULT_DRACO_DECODER = 'https://www.gstatic.com/draco/versioned/decoders/1.5.7/';

type AttributeReader = (name: ObservedAttribute) => string | null;

/**
 * HTML boolean semantics, plus "false" so frameworks that stringify
 * booleans (auto-rotate="false") behave as authors expect.
 */
export function parseBooleanAttribute(value: string | null): boolean {
  return value !== null && value.trim().toLowerCase() !== 'false';
}

export function parseNumberAttribute(
  value: string | null,
  fallback: number,
  range: { min?: number; max?: number } = {},
): number {
  if (value === null || value.trim() === '') return fallback;
  const parsed = Number(value);
  if (!Number.isFinite(parsed)) return fallback;
  const { min = -Infinity, max = Infinity } = range;
  return Math.min(Math.max(parsed, min), max);
}

export function parseEnumAttribute<T extends string>(
  value: string | null,
  allowed: readonly T[],
  fallback: T,
): T {
  const normalized = value?.trim().toLowerCase();
  return (allowed as readonly string[]).includes(normalized ?? '') ? (normalized as T) : fallback;
}

function parseAngleAttribute(value: string | null, fallback: number): number {
  if (value === null) return fallback;
  return parseAngle(value) ?? fallback;
}

function parseEnvironment(value: string | null): ViewerOptions['environment'] {
  const trimmed = value?.trim();
  if (!trimmed) return 'studio';
  const preset = parseEnumAttribute(trimmed, ENVIRONMENT_PRESETS, 'studio');
  if (preset === trimmed.toLowerCase()) return preset;
  return /\.(hdr)(\?.*)?$/i.test(trimmed) ? { url: trimmed } : 'studio';
}

function nonEmpty(value: string | null): string | null {
  const trimmed = value?.trim();
  return trimmed ? trimmed : null;
}

export function readOptions(read: AttributeReader): ViewerOptions {
  const zoomMin = parseNumberAttribute(read('zoom-min'), 0.6, { min: 0.05, max: 1 });
  const zoomMax = parseNumberAttribute(read('zoom-max'), 3, { min: 1, max: 20 });
  const polarMin = parseAngleAttribute(read('polar-min'), degrees(5));
  const polarMax = parseAngleAttribute(read('polar-max'), degrees(100));

  return {
    src: nonEmpty(read('src')),
    alt: nonEmpty(read('alt')) ?? '3D model',
    poster: nonEmpty(read('poster')),
    loading: parseEnumAttribute(read('loading'), LOADING_MODES, 'lazy'),
    reveal: parseEnumAttribute(read('reveal'), REVEAL_MODES, 'auto'),
    cameraOrbit: mergeOrbit(DEFAULT_ORBIT, parseOrbit(read('camera-orbit'))),
    cameraTarget: parseVec3(read('camera-target')),
    fieldOfView: parseNumberAttribute(read('field-of-view'), 30, { min: 10, max: 90 }),
    autoRotate: parseBooleanAttribute(read('auto-rotate')),
    autoRotateSpeed: parseNumberAttribute(read('auto-rotate-speed'), 20, { min: -360, max: 360 }),
    autoRotateDelay: parseNumberAttribute(read('auto-rotate-delay'), 3000, { min: 0 }),
    zoomEnabled: !parseBooleanAttribute(read('disable-zoom')),
    panEnabled: !parseBooleanAttribute(read('disable-pan')),
    zoomMin,
    zoomMax,
    polarMin: Math.max(0, Math.min(polarMin, polarMax)),
    polarMax: Math.min(Math.PI, Math.max(polarMin, polarMax)),
    environment: parseEnvironment(read('environment')),
    exposure: parseNumberAttribute(read('exposure'), 1, { min: 0, max: 10 }),
    background: parseEnumAttribute(read('background'), BACKGROUND_MODES, 'transparent'),
    shadowIntensity: parseNumberAttribute(read('shadow-intensity'), 0.5, { min: 0, max: 1 }),
    variant: nonEmpty(read('variant')),
    swatches: parseEnumAttribute(read('swatches'), SWATCH_POSITIONS, 'bottom'),
    swatchShape: parseEnumAttribute(read('swatch-shape'), SWATCH_SHAPES, 'circle'),
    swatchLabels: parseBooleanAttribute(read('swatch-labels')),
    fullscreen: parseBooleanAttribute(read('fullscreen')),
    ar: parseBooleanAttribute(read('ar')),
    iosSrc: nonEmpty(read('ios-src')),
    dracoDecoder: nonEmpty(read('draco-decoder')) ?? DEFAULT_DRACO_DECODER,
  };
}

/** Attributes whose change requires reloading the model rather than a live update. */
export const RELOAD_ATTRIBUTES: ReadonlySet<ObservedAttribute> = new Set(['src', 'draco-decoder']);
