export { ProductViewerElement } from './element/product-viewer';
export type { AnimateCameraOptions, PublicVariant } from './element/product-viewer';
export type {
  CameraOrbitDegrees,
  ProductViewerEventMap,
  ProductViewerEventName,
  VariantChangeSource,
  ViewerErrorReason,
  ViewerState,
} from './element/events';
export type { HotspotInput } from './core/hotspots';
export type { MaterialPatch, Swatch, VariantDefinition } from './core/variants';
export type { ViewName } from './core/views';
export type { EnvironmentPreset, SwatchPosition, SwatchShape } from './core/attributes';
export { ENVIRONMENT_PRESETS, SWATCH_POSITIONS, SWATCH_SHAPES } from './core/attributes';
export { VIEW_NAMES } from './core/views';
export { defineProductViewer } from './register';
