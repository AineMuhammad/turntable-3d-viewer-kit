import * as z from 'zod/mini';
import { parseOrbit, type PartialOrbit } from './orbit';
import { parseVec3, type Vec3 } from './units';
import { isViewName, VIEW_NAMES, type ViewName } from './views';
import { decodeJsonInput, formatIssues, type ParseResult } from './validation';

const vec3Input = z.union([z.string(), z.tuple([z.number(), z.number(), z.number()])]);

const hotspotSchema = z.object({
  id: z.string().check(z.regex(/^[a-z0-9][a-z0-9_-]{0,63}$/i, 'must be letters, digits, - or _')),
  position: vec3Input,
  normal: z.optional(vec3Input),
  label: z.string().check(z.minLength(1), z.maxLength(80)),
  description: z.optional(z.string().check(z.maxLength(400))),
  /** Camera orbit to animate to when selected, e.g. "180deg 70deg 1.2m". */
  orbit: z.optional(z.string()),
  /** Named view to animate to when selected; ignored when `orbit` is set. */
  view: z.optional(z.enum(VIEW_NAMES)),
});

const hotspotListSchema = z.array(hotspotSchema).check(z.maxLength(50));

export type HotspotInput = z.input<typeof hotspotSchema>;

export interface Hotspot {
  id: string;
  position: Vec3;
  normal: Vec3 | null;
  label: string;
  description: string | null;
  camera: PartialOrbit | ViewName | null;
}

/** Validates hotspot definitions from a property value or JSON attribute. */
export function parseHotspots(input: unknown): ParseResult<Hotspot[]> {
  const decoded = decodeJsonInput(input);
  if (!decoded.ok) return { ok: false, error: `hotspots ${decoded.error}` };
  if (decoded.value == null) return { ok: true, value: [] };

  const result = hotspotListSchema.safeParse(decoded.value);
  if (!result.success) return { ok: false, error: `hotspots ${formatIssues(result.error.issues)}` };

  const hotspots: Hotspot[] = [];
  const ids = new Set<string>();
  for (const [index, raw] of result.data.entries()) {
    if (ids.has(raw.id)) return { ok: false, error: `hotspots: duplicate id "${raw.id}"` };
    ids.add(raw.id);

    const position = parseVec3(raw.position);
    if (!position) return { ok: false, error: `hotspots.${index}.position: expected "x y z"` };

    const normal = raw.normal === undefined ? null : parseVec3(raw.normal);
    if (raw.normal !== undefined && !normal) {
      return { ok: false, error: `hotspots.${index}.normal: expected "x y z"` };
    }

    let camera: Hotspot['camera'] = null;
    if (raw.orbit !== undefined) {
      camera = parseOrbit(raw.orbit);
      if (!camera) return { ok: false, error: `hotspots.${index}.orbit: expected "theta phi radius"` };
    } else if (isViewName(raw.view)) {
      camera = raw.view;
    }

    hotspots.push({
      id: raw.id,
      position,
      normal: normal && normalize(normal),
      label: raw.label,
      description: raw.description ?? null,
      camera,
    });
  }
  return { ok: true, value: hotspots };
}

function normalize([x, y, z]: Vec3): Vec3 | null {
  const length = Math.hypot(x, y, z);
  return length === 0 ? null : [x / length, y / length, z / length];
}

/**
 * A hotspot is shown when its surface faces the camera. Without a normal it is
 * always shown. Inputs are world-space.
 */
export function isFacingCamera(position: Vec3, normal: Vec3 | null, cameraPosition: Vec3): boolean {
  if (!normal) return true;
  const toCamera = [
    cameraPosition[0] - position[0],
    cameraPosition[1] - position[1],
    cameraPosition[2] - position[2],
  ];
  return normal[0] * toCamera[0]! + normal[1] * toCamera[1]! + normal[2] * toCamera[2]! > 0;
}
