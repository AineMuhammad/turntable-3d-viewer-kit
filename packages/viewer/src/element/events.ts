import type { CameraChangeSource } from '../render/camera-rig';

export type VariantChangeSource = 'user' | 'api';
export type ViewerState = 'empty' | 'idle' | 'loading' | 'ready' | 'error';
export type ViewerErrorReason = 'load-failed' | 'webgl-unavailable' | 'invalid-config';

export interface CameraOrbitDegrees {
  /** Azimuth in degrees; 0 looks at the model's front. */
  theta: number;
  /** Polar angle in degrees; 90 is level with the target. */
  phi: number;
  /** Distance from the target in meters. */
  radius: number;
}

/** `detail` payloads of the CustomEvents dispatched by <product-viewer>. */
export interface ProductViewerEventMap {
  load: { src: string; variants: string[] };
  error: { reason: ViewerErrorReason; message: string };
  progress: { progress: number };
  'variant-change': { name: string; label: string; source: VariantChangeSource };
  'camera-change': CameraOrbitDegrees & { source: CameraChangeSource };
  'hotspot-select': { id: string; label: string };
  'ar-status': { status: 'launched' | 'failed'; mode: 'quick-look' | 'scene-viewer' };
}

export type ProductViewerEventName = keyof ProductViewerEventMap;
