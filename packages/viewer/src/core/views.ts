import { degrees } from './units';
import type { PartialOrbit } from './orbit';

export const VIEW_NAMES = ['front', 'back', 'left', 'right', 'top', 'bottom'] as const;
export type ViewName = (typeof VIEW_NAMES)[number];

// Polar angles stop short of the poles so OrbitControls keeps a stable "up".
const VIEWS: Record<ViewName, PartialOrbit> = {
  front: { theta: degrees(0), phi: degrees(80) },
  back: { theta: degrees(180), phi: degrees(80) },
  left: { theta: degrees(-90), phi: degrees(80) },
  right: { theta: degrees(90), phi: degrees(80) },
  top: { theta: degrees(0), phi: degrees(1) },
  bottom: { theta: degrees(0), phi: degrees(179) },
};

export function isViewName(value: unknown): value is ViewName {
  return typeof value === 'string' && (VIEW_NAMES as readonly string[]).includes(value);
}

export function resolveView(name: ViewName): PartialOrbit {
  return { ...VIEWS[name] };
}
