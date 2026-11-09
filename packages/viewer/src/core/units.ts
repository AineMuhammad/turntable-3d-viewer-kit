const DEG_TO_RAD = Math.PI / 180;

const ANGLE_PATTERN = /^(-?\d*\.?\d+)(deg|rad)?$/;
const LENGTH_PATTERN = /^(\d*\.?\d+)(m|cm|mm)?$/;

const LENGTH_FACTORS = { m: 1, cm: 0.01, mm: 0.001 } as const;

/** Parses "30deg", "0.5rad" or a bare number (degrees) into radians. */
export function parseAngle(token: string): number | null {
  const match = ANGLE_PATTERN.exec(token.trim());
  if (!match) return null;
  const value = Number(match[1]);
  return match[2] === 'rad' ? value : value * DEG_TO_RAD;
}

/** Parses "2.5m", "250cm", "300mm" or a bare number (meters) into meters. */
export function parseLength(token: string): number | null {
  const match = LENGTH_PATTERN.exec(token.trim());
  if (!match) return null;
  const unit = (match[2] ?? 'm') as keyof typeof LENGTH_FACTORS;
  return Number(match[1]) * LENGTH_FACTORS[unit];
}

export function degrees(value: number): number {
  return value * DEG_TO_RAD;
}

export function toDegrees(radians: number): number {
  return radians / DEG_TO_RAD;
}

export type Vec3 = [number, number, number];

/** Parses "x y z" (whitespace or comma separated) or a 3-number array. */
export function parseVec3(input: unknown): Vec3 | null {
  const parts = typeof input === 'string' ? input.trim().split(/[\s,]+/).map(Number) : input;
  if (!Array.isArray(parts) || parts.length !== 3) return null;
  if (!parts.every((n) => typeof n === 'number' && Number.isFinite(n))) return null;
  return [parts[0], parts[1], parts[2]] as Vec3;
}
