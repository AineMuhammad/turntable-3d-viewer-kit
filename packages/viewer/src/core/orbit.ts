import { degrees, parseAngle, parseLength } from './units';

/**
 * Camera position on a sphere around the target, glTF conventions:
 * theta is the azimuth around +Y (0 = looking at the model's front, +Z),
 * phi is the polar angle from +Y (90deg = level with the target).
 * A null radius means "frame the model automatically".
 */
export interface Orbit {
  theta: number;
  phi: number;
  radius: number | null;
}

export interface PartialOrbit {
  theta?: number;
  phi?: number;
  radius?: number | null;
}

export const DEFAULT_ORBIT: Orbit = { theta: degrees(30), phi: degrees(75), radius: null };

/**
 * Parses "theta phi radius", e.g. "30deg 75deg 2.5m". Any token may be "auto"
 * to keep the default. Returns null when the string is malformed.
 */
export function parseOrbit(input: string | null | undefined): PartialOrbit | null {
  if (input == null) return null;
  const tokens = input.trim().split(/\s+/).filter(Boolean);
  if (tokens.length === 0 || tokens.length > 3) return null;

  const [thetaToken, phiToken, radiusToken] = tokens;
  const orbit: PartialOrbit = {};

  if (thetaToken && thetaToken !== 'auto') {
    const theta = parseAngle(thetaToken);
    if (theta === null) return null;
    orbit.theta = theta;
  }
  if (phiToken && phiToken !== 'auto') {
    const phi = parseAngle(phiToken);
    if (phi === null) return null;
    orbit.phi = phi;
  }
  if (radiusToken) {
    if (radiusToken === 'auto') {
      orbit.radius = null;
    } else {
      const radius = parseLength(radiusToken);
      if (radius === null || radius <= 0) return null;
      orbit.radius = radius;
    }
  }
  return orbit;
}

export function mergeOrbit(base: Orbit, patch: PartialOrbit | null | undefined): Orbit {
  if (!patch) return { ...base };
  return {
    theta: patch.theta ?? base.theta,
    phi: patch.phi ?? base.phi,
    radius: patch.radius === undefined ? base.radius : patch.radius,
  };
}

export interface PolarLimits {
  min: number;
  max: number;
}

export function clampPhi(phi: number, limits: PolarLimits): number {
  return Math.min(Math.max(phi, limits.min), limits.max);
}

/** Interpolates between two angles along the shortest arc. */
export function lerpAngle(from: number, to: number, t: number): number {
  const delta = shortestAngleDelta(from, to);
  return from + delta * t;
}

export function shortestAngleDelta(from: number, to: number): number {
  const full = Math.PI * 2;
  let delta = (to - from) % full;
  if (delta > Math.PI) delta -= full;
  if (delta < -Math.PI) delta += full;
  return delta;
}

export function easeInOutCubic(t: number): number {
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}
