import type { ComponentType } from 'react';
import { ArFullscreenDemo } from './ArFullscreenDemo';
import { BasicDemo } from './BasicDemo';
import { CameraDemo } from './CameraDemo';
import { EnvironmentDemo } from './EnvironmentDemo';
import { HotspotsDemo } from './HotspotsDemo';
import { LazyDemo } from './LazyDemo';
import { ManualVariantsDemo } from './ManualVariantsDemo';
import { VariantsDemo } from './VariantsDemo';

export const DEMOS: Record<string, ComponentType> = {
  basic: BasicDemo,
  variants: VariantsDemo,
  'manual-variants': ManualVariantsDemo,
  hotspots: HotspotsDemo,
  camera: CameraDemo,
  environment: EnvironmentDemo,
  'ar-fullscreen': ArFullscreenDemo,
  'lazy-loading': LazyDemo,
};
